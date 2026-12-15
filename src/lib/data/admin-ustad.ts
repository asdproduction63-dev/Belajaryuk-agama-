import "server-only";

import { hashPassword } from "better-auth/crypto";
import { and, asc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  akunAuth,
  kelas,
  mapel,
  pendaftaran,
  ustadMapel,
  ustadProfiles,
  users,
  type ModeMengajar,
} from "@/db/schema";
import {
  buangCacheKatalog as buangCache,
  buatPasswordSementara,
  galatUnik,
  polaCari,
  rapikanTelepon,
} from "@/lib/data/admin-umum";
import type { DataTambahUstad, DataUbahUstad } from "@/lib/validasi/ustad";

export type UstadAdminDb = {
  id: string;
  nama: string;
  email: string;
  telepon: string;
  wilayah: string;
  statusAktif: boolean;
  punyaLokasi: boolean;
  mengampu: {
    mapelId: string;
    mapelNama: string;
    mode: ModeMengajar;
    tarifPerSesi: number;
  }[];
  // Kelas yang belum berakhir dan pendaftaran menunggu di kelas-kelas ustad ini.
  kelasAktif: number;
  menunggu: number;
};

export type FormUstadDb = DataUbahUstad & {
  email: string;
  statusAktif: boolean;
};

export type GagalUstad =
  | { ok: false; kode: "tidak_ditemukan" }
  | { ok: false; kode: "email_terpakai" }
  | { ok: false; kode: "mapel_tidak_ada"; mapel: string[] }
  | { ok: false; kode: "mapel_masih_dipakai"; mapel: string[] }
  | { ok: false; kode: "mode_masih_dipakai"; mapel: string[] }
  | { ok: false; kode: "pernah_punya_kelas" };

const kelasBerjalan = sql`(${kelas.status} <> 'selesai' and ${kelas.mulaiPada} + make_interval(mins => ${kelas.durasiMenit}) > now())`;

export async function daftarUstadAdminDb(saring: {
  status: "semua" | "aktif" | "nonaktif";
  cari?: string;
}): Promise<UstadAdminDb[]> {
  const baris = await db
    .select({
      id: ustadProfiles.id,
      nama: users.nama,
      email: users.email,
      telepon: users.noHp,
      wilayah: ustadProfiles.wilayah,
      statusAktif: ustadProfiles.statusAktif,
      punyaLokasi: sql<boolean>`${ustadProfiles.latitude} is not null`,
      kelasAktif: sql<number>`(select count(*)::int from ${kelas} where ${kelas.ustadId} = ${ustadProfiles.id} and ${kelasBerjalan})`,
      menunggu: sql<number>`(select count(*)::int from ${pendaftaran} p join ${kelas} on ${kelas.id} = p.kelas_id where ${kelas.ustadId} = ${ustadProfiles.id} and p.status = 'menunggu')`,
    })
    .from(ustadProfiles)
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .where(
      and(
        saring.status === "semua"
          ? undefined
          : eq(ustadProfiles.statusAktif, saring.status === "aktif"),
        saring.cari
          ? or(
              ilike(users.nama, polaCari(saring.cari)),
              ilike(ustadProfiles.wilayah, polaCari(saring.cari)),
              ilike(users.email, polaCari(saring.cari)),
            )
          : undefined,
      ),
    )
    .orderBy(sql`${ustadProfiles.statusAktif} desc`, asc(users.nama))
    .limit(500);

  const ampu = baris.length
    ? await db
        .select({
          ustadId: ustadMapel.ustadId,
          mapelId: mapel.id,
          mapelNama: mapel.nama,
          mode: ustadMapel.mode,
          tarifPerSesi: ustadMapel.tarifPerSesi,
        })
        .from(ustadMapel)
        .innerJoin(mapel, eq(ustadMapel.mapelId, mapel.id))
        .where(
          inArray(
            ustadMapel.ustadId,
            baris.map((b) => b.id),
          ),
        )
        .orderBy(asc(mapel.urutan), asc(mapel.nama))
    : [];

  return baris.map((b) => ({
    ...b,
    telepon: b.telepon ?? "",
    mengampu: ampu
      .filter((a) => a.ustadId === b.id)
      .map((a) => ({
        mapelId: a.mapelId,
        mapelNama: a.mapelNama,
        mode: a.mode,
        tarifPerSesi: a.tarifPerSesi,
      })),
  }));
}

export async function formUstadDb(
  ustadId: string,
): Promise<FormUstadDb | null> {
  const [u] = await db
    .select({
      nama: users.nama,
      email: users.email,
      telepon: users.noHp,
      wilayah: ustadProfiles.wilayah,
      bio: ustadProfiles.bio,
      lat: ustadProfiles.latitude,
      lng: ustadProfiles.longitude,
      statusAktif: ustadProfiles.statusAktif,
    })
    .from(ustadProfiles)
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .where(eq(ustadProfiles.id, ustadId));
  if (!u) return null;

  const mengampu = await db
    .select({
      mapelId: ustadMapel.mapelId,
      mode: ustadMapel.mode,
      tarifPerSesi: ustadMapel.tarifPerSesi,
    })
    .from(ustadMapel)
    .innerJoin(mapel, eq(ustadMapel.mapelId, mapel.id))
    .where(eq(ustadMapel.ustadId, ustadId))
    .orderBy(asc(mapel.urutan), asc(mapel.nama));

  return {
    nama: u.nama,
    email: u.email,
    telepon: u.telepon ?? "",
    wilayah: u.wilayah,
    bio: u.bio,
    lokasi:
      u.lat === null || u.lng === null ? null : { lat: u.lat, lng: u.lng },
    mengampu,
    statusAktif: u.statusAktif,
  };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function mapelTidakAda(tx: Tx, ids: string[]) {
  const ada = await tx
    .select({ id: mapel.id })
    .from(mapel)
    .where(inArray(mapel.id, ids));
  const set = new Set(ada.map((m) => m.id));
  return ids.filter((id) => !set.has(id));
}

// Tambah ustad: akun masuk (peran ustad, wajib ganti password), profil, dan mapel yang diampu,
// dalam satu transaksi. Password sementara dikembalikan sekali untuk diberikan admin ke ustad.
export async function tambahUstadDb(
  data: DataTambahUstad,
): Promise<{ ok: true; id: string; passwordSementara: string } | GagalUstad> {
  const passwordSementara = buatPasswordSementara();
  const hash = await hashPassword(passwordSementara);
  try {
    const hasil = await db.transaction(async (tx) => {
      const kosong = await mapelTidakAda(
        tx,
        data.mengampu.map((m) => m.mapelId),
      );
      if (kosong.length)
        return {
          ok: false as const,
          kode: "mapel_tidak_ada" as const,
          mapel: kosong,
        };

      const [user] = await tx
        .insert(users)
        .values({
          nama: data.nama,
          email: data.email,
          role: "ustad",
          noHp: rapikanTelepon(data.telepon),
          wajibGantiPassword: true,
        })
        .returning({ id: users.id });
      await tx.insert(akunAuth).values({
        userId: user.id,
        accountId: user.id,
        providerId: "credential",
        password: hash,
      });
      const [profil] = await tx
        .insert(ustadProfiles)
        .values({
          userId: user.id,
          bio: data.bio,
          wilayah: data.wilayah,
          latitude: data.lokasi?.lat ?? null,
          longitude: data.lokasi?.lng ?? null,
        })
        .returning({ id: ustadProfiles.id });
      await tx.insert(ustadMapel).values(
        data.mengampu.map((m) => ({
          ustadId: profil.id,
          mapelId: m.mapelId,
          mode: m.mode,
          tarifPerSesi: m.tarifPerSesi,
        })),
      );
      return { ok: true as const, id: profil.id, passwordSementara };
    });
    if (hasil.ok) buangCache();
    return hasil;
  } catch (e) {
    if (galatUnik(e)) return { ok: false, kode: "email_terpakai" };
    throw e;
  }
}

// Ubah data ustad (email/akun tidak diubah). Mapel yang masih dipakai kelas berjalan tidak boleh
// dilepas, dan mapel dengan kelas di rumah yang berjalan tidak boleh diubah menjadi online saja.
export async function ubahUstadDb(
  ustadId: string,
  data: DataUbahUstad,
): Promise<{ ok: true } | GagalUstad> {
  const hasil = await db.transaction(async (tx) => {
    const [profil] = await tx
      .select({ id: ustadProfiles.id, userId: ustadProfiles.userId })
      .from(ustadProfiles)
      .where(eq(ustadProfiles.id, ustadId))
      .for("update");
    if (!profil)
      return { ok: false as const, kode: "tidak_ditemukan" as const };

    const baru = new Map(data.mengampu.map((m) => [m.mapelId, m]));
    const kosong = await mapelTidakAda(tx, [...baru.keys()]);
    if (kosong.length)
      return {
        ok: false as const,
        kode: "mapel_tidak_ada" as const,
        mapel: kosong,
      };

    // Kelas berjalan ustad ini per mapel, dengan mode kelasnya.
    const berjalan = await tx
      .select({
        mapelId: kelas.mapelId,
        mapelNama: mapel.nama,
        mode: kelas.mode,
      })
      .from(kelas)
      .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
      .where(and(eq(kelas.ustadId, ustadId), kelasBerjalan));
    const dilepas = [
      ...new Set(
        berjalan.filter((k) => !baru.has(k.mapelId)).map((k) => k.mapelNama),
      ),
    ];
    if (dilepas.length)
      return {
        ok: false as const,
        kode: "mapel_masih_dipakai" as const,
        mapel: dilepas,
      };
    const jadiOnline = [
      ...new Set(
        berjalan
          .filter(
            (k) =>
              k.mode === "privat_offline" &&
              baru.get(k.mapelId)?.mode === "online",
          )
          .map((k) => k.mapelNama),
      ),
    ];
    if (jadiOnline.length)
      return {
        ok: false as const,
        kode: "mode_masih_dipakai" as const,
        mapel: jadiOnline,
      };

    await tx
      .update(users)
      .set({
        nama: data.nama,
        noHp: rapikanTelepon(data.telepon),
        diperbaruiPada: new Date(),
      })
      .where(eq(users.id, profil.userId));
    await tx
      .update(ustadProfiles)
      .set({
        bio: data.bio,
        wilayah: data.wilayah,
        latitude: data.lokasi?.lat ?? null,
        longitude: data.lokasi?.lng ?? null,
        diperbaruiPada: new Date(),
      })
      .where(eq(ustadProfiles.id, ustadId));

    // Ganti daftar mapel: yang dilepas dihapus, sisanya ditambah atau diperbarui.
    const lama = await tx
      .select({ mapelId: ustadMapel.mapelId })
      .from(ustadMapel)
      .where(eq(ustadMapel.ustadId, ustadId));
    const hapus = lama.map((l) => l.mapelId).filter((id) => !baru.has(id));
    if (hapus.length) {
      await tx
        .delete(ustadMapel)
        .where(
          and(
            eq(ustadMapel.ustadId, ustadId),
            inArray(ustadMapel.mapelId, hapus),
          ),
        );
    }
    await tx
      .insert(ustadMapel)
      .values(
        data.mengampu.map((m) => ({
          ustadId,
          mapelId: m.mapelId,
          mode: m.mode,
          tarifPerSesi: m.tarifPerSesi,
        })),
      )
      .onConflictDoUpdate({
        target: [ustadMapel.ustadId, ustadMapel.mapelId],
        set: {
          mode: sql`excluded.mode`,
          tarifPerSesi: sql`excluded.tarif_per_sesi`,
          diperbaruiPada: new Date(),
        },
      });
    return { ok: true as const };
  });
  if (hasil.ok) buangCache();
  return hasil;
}

// Nonaktif: tidak tampil di katalog, tidak bisa dipilih untuk kelas baru, dan tidak bisa
// membuka Panel Ustad. Kelas yang sudah ada tetap berjalan.
export async function ubahStatusUstadDb(
  ustadId: string,
  aktif: boolean,
): Promise<{ ok: true; statusAktif: boolean } | GagalUstad> {
  const [b] = await db
    .update(ustadProfiles)
    .set({ statusAktif: aktif, diperbaruiPada: new Date() })
    .where(eq(ustadProfiles.id, ustadId))
    .returning({ statusAktif: ustadProfiles.statusAktif });
  if (!b) return { ok: false, kode: "tidak_ditemukan" };
  buangCache();
  return { ok: true, statusAktif: b.statusAktif };
}

// Hapus permanen hanya untuk data yang salah input: ustad yang belum pernah punya kelas.
// Akun, profil, mapel yang diampu, dan sesinya ikut terhapus (cascade).
export async function hapusUstadDb(
  ustadId: string,
): Promise<{ ok: true } | GagalUstad> {
  const hasil = await db.transaction(async (tx) => {
    const [profil] = await tx
      .select({ userId: ustadProfiles.userId })
      .from(ustadProfiles)
      .where(eq(ustadProfiles.id, ustadId))
      .for("update");
    if (!profil)
      return { ok: false as const, kode: "tidak_ditemukan" as const };
    const [punya] = await tx
      .select({ id: kelas.id })
      .from(kelas)
      .where(eq(kelas.ustadId, ustadId))
      .limit(1);
    if (punya)
      return { ok: false as const, kode: "pernah_punya_kelas" as const };
    await tx.delete(users).where(eq(users.id, profil.userId));
    return { ok: true as const };
  });
  if (hasil.ok) buangCache();
  return hasil;
}
