import "server-only";

// Data Panel Ustad dari database, selalu dibatasi ke kelas milik ustad yang sedang masuk.
// Bentuknya disesuaikan dengan komponen panel (jadwal, persetujuan, daftar murid).
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  kelas,
  mapel,
  muridProfiles,
  pendaftaran,
  perhitunganTransport,
  ustadMapel,
  ustadProfiles,
  users,
  type ModeKelas,
  type ModeMengajar,
  type StatusPendaftaran,
} from "@/db/schema";
import { pendaftaranMasukUstad } from "@/lib/data/keputusan-pendaftaran";
import { muridPerKelasUstad } from "@/lib/data/murid-ustad";

type Platform = "zoom" | "google_meet" | "ruang_kelas";

export type KelasPanel = {
  id: string;
  judul: string;
  mode: ModeKelas;
  platform: Platform | null;
  // Ustad pengampu boleh melihat tautan kelasnya sendiri.
  linkMeeting: string | null;
  mulaiPada: string;
  durasiMenit: number;
  kapasitas: number;
  // Kursi yang sudah disetujui.
  terisi: number;
  selesai?: boolean;
};

export type MapelPanel = { id: string; nama: string };

export type PendaftaranMasuk = {
  id: string;
  kelasId: string;
  status: StatusPendaftaran;
  alasanDitolak?: string;
  catatan: string;
  // Nama dan wilayah umum saja; alamat dan titik rumah tidak dikirim di daftar ini.
  murid: { nama: string; wilayah: string };
  dibuatPada: string;
  // Kelas di rumah: biaya transport yang dikunci saat murid mendaftar.
  transport?: { jarakKm: number; biaya: number };
};

export type KelasAmpu = {
  kelas: KelasPanel;
  mapel: MapelPanel;
  // Pendaftaran yang sudah disetujui (peserta) dan jumlah yang masih menunggu keputusan.
  peserta: PendaftaranMasuk[];
  menunggu: number;
};

export type PendaftaranPerluKeputusan = PendaftaranMasuk & {
  kelas: KelasPanel;
  mapel: MapelPanel;
};

export type BerandaPanelUstad = {
  ustad: { id: string; nama: string };
  // Kelas yang belum berakhir, urut dari jadwal terdekat.
  kelasMendatang: KelasAmpu[];
  // Pendaftaran berstatus menunggu, yang paling lama menunggu di atas.
  perluKeputusan: PendaftaranPerluKeputusan[];
  mengampu: {
    mapelId: string;
    mode: ModeMengajar;
    tarifPerSesi: number;
    mapel: MapelPanel;
  }[];
};

// Kelas berakhir: ditandai selesai, atau jam selesainya sudah lewat.
const berakhir = sql`(${kelas.status} = 'selesai' or ${kelas.mulaiPada} + make_interval(mins => ${kelas.durasiMenit}) <= now())`;

export async function berandaPanelUstad(
  ustadId: string,
): Promise<BerandaPanelUstad | null> {
  const [profil] = await db
    .select({ id: ustadProfiles.id, nama: users.nama })
    .from(ustadProfiles)
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .where(eq(ustadProfiles.id, ustadId))
    .limit(1);
  if (!profil) return null;

  const [daftarKelas, menungguKeputusan, mengampu] = await Promise.all([
    db
      .select({
        id: kelas.id,
        judul: kelas.judul,
        mode: kelas.mode,
        platform: kelas.platform,
        linkMeeting: kelas.linkMeeting,
        mulaiPada: kelas.mulaiPada,
        durasiMenit: kelas.durasiMenit,
        kapasitas: kelas.kapasitas,
        mapelId: mapel.id,
        mapelNama: mapel.nama,
      })
      .from(kelas)
      .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
      .where(and(eq(kelas.ustadId, ustadId), sql`not ${berakhir}`))
      .orderBy(asc(kelas.mulaiPada)),
    pendaftaranMasukUstad(ustadId, { status: "menunggu" }),
    db
      .select({
        mapelId: ustadMapel.mapelId,
        mode: ustadMapel.mode,
        tarifPerSesi: ustadMapel.tarifPerSesi,
        mapelNama: mapel.nama,
      })
      .from(ustadMapel)
      .innerJoin(mapel, eq(ustadMapel.mapelId, mapel.id))
      .where(eq(ustadMapel.ustadId, ustadId))
      .orderBy(asc(mapel.nama)),
  ]);

  const idKelas = daftarKelas.map((k) => k.id);
  const baris = idKelas.length
    ? await db
        .select({
          id: pendaftaran.id,
          kelasId: pendaftaran.kelasId,
          status: pendaftaran.status,
          catatan: pendaftaran.catatan,
          dibuatPada: pendaftaran.dibuatPada,
          nama: users.nama,
          wilayah: muridProfiles.wilayah,
          jarakKm: perhitunganTransport.jarakKm,
          biaya: perhitunganTransport.biayaTransport,
        })
        .from(pendaftaran)
        .innerJoin(muridProfiles, eq(pendaftaran.muridId, muridProfiles.id))
        .innerJoin(users, eq(muridProfiles.userId, users.id))
        .leftJoin(
          perhitunganTransport,
          eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
        )
        .where(
          and(
            inArray(pendaftaran.kelasId, idKelas),
            inArray(pendaftaran.status, ["menunggu", "disetujui"]),
          ),
        )
        .orderBy(asc(pendaftaran.dibuatPada))
    : [];

  const kelasMendatang: KelasAmpu[] = daftarKelas.map((k) => {
    const milik = baris.filter((b) => b.kelasId === k.id);
    const peserta = milik
      .filter((b) => b.status === "disetujui")
      .map(
        (b): PendaftaranMasuk => ({
          id: b.id,
          kelasId: b.kelasId,
          status: b.status,
          catatan: b.catatan,
          murid: { nama: b.nama, wilayah: b.wilayah },
          dibuatPada: b.dibuatPada.toISOString(),
          ...(b.jarakKm !== null && b.biaya !== null
            ? { transport: { jarakKm: b.jarakKm, biaya: b.biaya } }
            : {}),
        }),
      );
    return {
      kelas: {
        id: k.id,
        judul: k.judul,
        mode: k.mode,
        platform: k.platform,
        linkMeeting: k.linkMeeting,
        mulaiPada: k.mulaiPada.toISOString(),
        durasiMenit: k.durasiMenit,
        kapasitas: k.kapasitas,
        terisi: peserta.length,
      },
      mapel: { id: k.mapelId, nama: k.mapelNama },
      peserta,
      menunggu: milik.length - peserta.length,
    };
  });

  const perluKeputusan: PendaftaranPerluKeputusan[] = menungguKeputusan.map(
    (p) => ({
      id: p.id,
      kelasId: p.kelas.id,
      status: p.status,
      catatan: p.catatan,
      murid: p.murid,
      dibuatPada: p.dibuatPada,
      ...(p.transport
        ? {
            transport: {
              jarakKm: p.transport.jarakKm,
              biaya: p.transport.biaya,
            },
          }
        : {}),
      kelas: {
        id: p.kelas.id,
        judul: p.kelas.judul,
        mode: p.kelas.mode,
        platform: null,
        linkMeeting: null,
        mulaiPada: p.kelas.mulaiPada,
        durasiMenit: p.kelas.durasiMenit,
        kapasitas: p.kelas.kapasitas,
        terisi: p.kelas.disetujui,
      },
      mapel: p.mapel,
    }),
  );

  return {
    ustad: profil,
    kelasMendatang,
    perluKeputusan,
    mengampu: mengampu.map((a) => ({
      mapelId: a.mapelId,
      mode: a.mode,
      tarifPerSesi: a.tarifPerSesi,
      mapel: { id: a.mapelId, nama: a.mapelNama },
    })),
  };
}

export type KelasDenganMurid = {
  kelas: KelasPanel;
  mapel: MapelPanel;
  // Semua pendaftaran ke kelas ini, urut waktu daftar.
  pendaftaran: PendaftaranMasuk[];
};

// Daftar murid per kelas milik ustad, untuk /panel-ustad/murid. Kelas yang masih berjalan
// di atas, kelas yang sudah berakhir paling bawah. Filter dilakukan di browser.
export async function muridPerKelas(
  ustadId: string,
): Promise<KelasDenganMurid[]> {
  const data = (await muridPerKelasUstad(ustadId, { status: "semua" })) ?? [];
  const sekarang = Date.now();
  return data.map((d) => {
    const mulai = Date.parse(d.kelas.mulaiPada);
    return {
      kelas: {
        id: d.kelas.id,
        judul: d.kelas.judul,
        mode: d.kelas.mode,
        platform: null,
        linkMeeting: null,
        mulaiPada: d.kelas.mulaiPada,
        durasiMenit: d.kelas.durasiMenit,
        kapasitas: d.kelas.kapasitas,
        terisi: d.jumlah.disetujui,
        selesai:
          d.kelas.status === "selesai" ||
          mulai + d.kelas.durasiMenit * 60_000 <= sekarang,
      },
      mapel: d.mapel,
      pendaftaran: d.murid.map((m) => ({
        id: m.pendaftaranId,
        kelasId: d.kelas.id,
        status: m.status,
        catatan: m.catatan,
        ...(m.alasanDitolak ? { alasanDitolak: m.alasanDitolak } : {}),
        murid: { nama: m.nama, wilayah: m.wilayah },
        dibuatPada: m.dibuatPada,
      })),
    };
  });
}
