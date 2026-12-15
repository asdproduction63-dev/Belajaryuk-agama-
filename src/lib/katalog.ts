import "server-only";

// Akses data katalog untuk halaman publik (katalog, jadwal, detail mapel/ustad, daftar
// kelas, peta transport). Membaca database lewat modul src/lib/data/*, lalu membentuknya
// menjadi tipe yang dipakai komponen (src/lib/tipe-katalog.ts).
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { users, ustadMapel, ustadProfiles } from "@/db/schema";
import { daftarKelasTersedia, TAG_KELAS } from "@/lib/data/kelas";
import {
  ambilDaftarMapel,
  ambilDetailMapel,
  TAG_MAPEL,
  TAG_USTAD,
} from "@/lib/data/mapel";
import type {
  KelasRingkas,
  Mapel,
  Ustad,
  UstadMapel,
} from "@/lib/tipe-katalog";

export async function semuaMapel(): Promise<Mapel[]> {
  return ambilDaftarMapel();
}

// Titik ustad untuk publik dibulatkan ke 2 desimal (sekitar 1 km): cukup untuk perkiraan
// biaya transport tanpa membuka alamat persisnya. Biaya final dihitung server saat mendaftar.
const bulatkan = (n: number) => Math.round(n * 100) / 100;

// Semua ustad aktif beserta ampuannya, termasuk yang belum punya ampuan.
export async function semuaUstad(): Promise<Ustad[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_USTAD, TAG_MAPEL);

  const baris = await db
    .select({
      id: ustadProfiles.id,
      nama: users.nama,
      bio: ustadProfiles.bio,
      wilayah: ustadProfiles.wilayah,
      lat: ustadProfiles.latitude,
      lng: ustadProfiles.longitude,
      mapelId: ustadMapel.mapelId,
      mode: ustadMapel.mode,
      tarifPerSesi: ustadMapel.tarifPerSesi,
    })
    .from(ustadProfiles)
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .leftJoin(ustadMapel, eq(ustadMapel.ustadId, ustadProfiles.id))
    .where(eq(ustadProfiles.statusAktif, true))
    .orderBy(asc(users.nama));

  const perUstad = new Map<string, Ustad>();
  for (const b of baris) {
    const u = perUstad.get(b.id) ?? {
      id: b.id,
      nama: b.nama,
      bio: b.bio,
      wilayah: b.wilayah,
      lokasi:
        b.lat !== null && b.lng !== null
          ? { lat: bulatkan(b.lat), lng: bulatkan(b.lng) }
          : null,
      mengampu: [],
    };
    if (b.mapelId && b.mode && b.tarifPerSesi !== null) {
      u.mengampu.push({
        mapelId: b.mapelId,
        mode: b.mode,
        tarifPerSesi: b.tarifPerSesi,
      });
    }
    perUstad.set(b.id, u);
  }
  return [...perUstad.values()];
}

// Kelas yang masih bisa didaftari (dibuka atau penuh, belum mulai), urut jadwal terdekat.
// Di-cache beberapa menit; mendaftar dan keputusan admin membuang cache-nya (TAG_KELAS).
export async function kelasTersedia(): Promise<KelasRingkas[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG_KELAS, TAG_MAPEL, TAG_USTAD);

  const daftar = await daftarKelasTersedia({ cara: "semua", penuh: "tampil" });
  return daftar.map((k) => ({
    id: k.id,
    mapelId: k.mapelId,
    ustadId: k.ustadId,
    judul: k.judul,
    mode: k.mode,
    platform: k.platform,
    mulaiPada: k.mulaiPada,
    durasiMenit: k.durasiMenit,
    kapasitas: k.kapasitas,
    // Kelas yang ditandai penuh oleh admin tampil penuh walau kursinya belum habis.
    terisi: k.status === "penuh" ? Math.max(k.terisi, k.kapasitas) : k.terisi,
  }));
}

export type DetailKelas = {
  kelas: KelasRingkas;
  mapel: Mapel;
  ustad: Ustad;
  // Tarif ustad untuk mapel kelas ini (tabel ustad_mapel).
  tarifPerSesi: number | null;
};

function tarifUntuk(ustad: Ustad, k: KelasRingkas) {
  const cocok = ustad.mengampu.filter((a) => a.mapelId === k.mapelId);
  const mode = k.mode === "privat_offline" ? "offline" : "online";
  return (
    cocok.find((a) => a.mode === mode)?.tarifPerSesi ??
    cocok.find((a) => a.mode === "keduanya")?.tarifPerSesi ??
    cocok[0]?.tarifPerSesi ??
    null
  );
}

// Rincian satu kelas yang masih bisa didaftari; null bila tidak ada atau sudah tertutup.
export async function detailKelas(id: string): Promise<DetailKelas | null> {
  const [daftar, mapel, ustad] = await Promise.all([
    kelasTersedia(),
    semuaMapel(),
    semuaUstad(),
  ]);
  const k = daftar.find((x) => x.id === id);
  if (!k) return null;
  const m = mapel.find((x) => x.id === k.mapelId);
  const u = ustad.find((x) => x.id === k.ustadId);
  if (!m || !u) return null;
  return { kelas: k, mapel: m, ustad: u, tarifPerSesi: tarifUntuk(u, k) };
}

// Kelas lain dengan mapel yang sama (termasuk kelas itu sendiri), untuk pilihan "ganti kelas".
export async function pilihanKelasSerupa(
  kelasId: string,
): Promise<DetailKelas[]> {
  const daftar = await kelasTersedia();
  const asal = daftar.find((k) => k.id === kelasId);
  if (!asal) return [];
  const hasil = await Promise.all(
    daftar
      .filter((k) => k.mapelId === asal.mapelId)
      .map((k) => detailKelas(k.id)),
  );
  return hasil.filter((d): d is DetailKelas => d !== null);
}

export type DetailMapel = {
  mapel: Mapel;
  induk: Mapel | null;
  subMapel: Mapel[];
  // Sub-mapel lain di bawah induk yang sama (mis. Shorof saat membuka Nahwu).
  saudara: Mapel[];
  pengampu: { ustad: Ustad; ampuan: UstadMapel[] }[];
  kelas: KelasRingkas[];
};

export async function detailMapel(id: string): Promise<DetailMapel | null> {
  const [detail, ustad, daftar] = await Promise.all([
    ambilDetailMapel(id),
    semuaUstad(),
    kelasTersedia(),
  ]);
  if (!detail) return null;
  const ids = new Set([id, ...detail.subMapel.map((s) => s.id)]);

  return {
    mapel: detail.mapel,
    induk: detail.induk,
    subMapel: detail.subMapel,
    saudara: detail.saudara,
    pengampu: ustad
      .map((u) => ({
        ustad: u,
        ampuan: u.mengampu.filter((a) => ids.has(a.mapelId)),
      }))
      .filter((p) => p.ampuan.length > 0),
    kelas: daftar.filter((k) => ids.has(k.mapelId)),
  };
}

export type DetailUstad = {
  ustad: Ustad;
  ampuan: { mapel: Mapel; mode: UstadMapel["mode"]; tarifPerSesi: number }[];
  kelas: KelasRingkas[];
};

export async function detailUstad(id: string): Promise<DetailUstad | null> {
  const [ustad, mapel, daftar] = await Promise.all([
    semuaUstad(),
    semuaMapel(),
    kelasTersedia(),
  ]);
  const u = ustad.find((x) => x.id === id);
  if (!u) return null;

  return {
    ustad: u,
    ampuan: u.mengampu.flatMap((a) => {
      const m = mapel.find((x) => x.id === a.mapelId);
      return m
        ? [{ mapel: m, mode: a.mode, tarifPerSesi: a.tarifPerSesi }]
        : [];
    }),
    kelas: daftar.filter((k) => k.ustadId === id),
  };
}
