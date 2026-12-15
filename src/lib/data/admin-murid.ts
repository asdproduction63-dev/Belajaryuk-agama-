import "server-only";

import { hashPassword } from "better-auth/crypto";
import { and, asc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  akunAuth,
  kelas,
  muridProfiles,
  pendaftaran,
  sesiAuth,
  users,
} from "@/db/schema";
import {
  buangCacheKatalog,
  buatPasswordSementara,
  galatUnik,
  polaCari,
  rapikanTelepon,
} from "@/lib/data/admin-umum";
import type { DataTambahMurid, DataUbahMurid } from "@/lib/validasi/murid";

export type MuridAdminDb = {
  id: string;
  nama: string;
  email: string;
  telepon: string;
  wilayah: string;
  statusAktif: boolean;
  // true bila titik rumah sudah ditandai (perlu untuk kelas privat di rumah).
  titikRumah: boolean;
  // Waktu pendaftaran kelas pertama; null bila belum pernah mendaftar.
  pertamaDaftar: string | null;
  jumlah: { disetujui: number; menunggu: number; ditolak: number };
  // Judul kelas yang sedang diikuti atau ditunggu (pendaftaran menunggu/disetujui).
  kelas: string[];
};

export type FormMuridDb = DataUbahMurid & {
  email: string;
  statusAktif: boolean;
};

export type GagalMurid =
  | { ok: false; kode: "tidak_ditemukan" }
  | { ok: false; kode: "email_terpakai" }
  | { ok: false; kode: "pernah_mendaftar" };

export async function daftarMuridAdminDb(saring: {
  status: "semua" | "aktif" | "nonaktif";
  cari?: string;
}): Promise<MuridAdminDb[]> {
  const jumlah = (status: string) =>
    sql<number>`(select count(*)::int from ${pendaftaran} p where p.murid_id = ${muridProfiles.id} and p.status = ${status})`;
  const baris = await db
    .select({
      id: muridProfiles.id,
      nama: users.nama,
      email: users.email,
      telepon: users.noHp,
      wilayah: muridProfiles.wilayah,
      statusAktif: muridProfiles.statusAktif,
      titikRumah: sql<boolean>`${muridProfiles.latitude} is not null`,
      pertamaDaftar: sql<
        string | null
      >`(select min(p.dibuat_pada) from ${pendaftaran} p where p.murid_id = ${muridProfiles.id})`,
      disetujui: jumlah("disetujui"),
      menunggu: jumlah("menunggu"),
      ditolak: jumlah("ditolak"),
    })
    .from(muridProfiles)
    .innerJoin(users, eq(muridProfiles.userId, users.id))
    .where(
      and(
        saring.status === "semua"
          ? undefined
          : eq(muridProfiles.statusAktif, saring.status === "aktif"),
        saring.cari
          ? or(
              ilike(users.nama, polaCari(saring.cari)),
              ilike(muridProfiles.wilayah, polaCari(saring.cari)),
              ilike(users.email, polaCari(saring.cari)),
            )
          : undefined,
      ),
    )
    .orderBy(asc(users.nama), asc(muridProfiles.id))
    .limit(500);

  const ikut = baris.length
    ? await db
        .selectDistinct({ muridId: pendaftaran.muridId, judul: kelas.judul })
        .from(pendaftaran)
        .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
        .where(
          and(
            inArray(
              pendaftaran.muridId,
              baris.map((b) => b.id),
            ),
            inArray(pendaftaran.status, ["menunggu", "disetujui"]),
          ),
        )
        .orderBy(asc(kelas.judul))
    : [];

  return baris.map((b) => ({
    id: b.id,
    nama: b.nama,
    email: b.email,
    telepon: b.telepon ?? "",
    wilayah: b.wilayah,
    statusAktif: b.statusAktif,
    titikRumah: b.titikRumah,
    pertamaDaftar: b.pertamaDaftar
      ? new Date(b.pertamaDaftar).toISOString()
      : null,
    jumlah: {
      disetujui: b.disetujui,
      menunggu: b.menunggu,
      ditolak: b.ditolak,
    },
    kelas: ikut.filter((k) => k.muridId === b.id).map((k) => k.judul),
  }));
}

export async function formMuridDb(
  muridId: string,
): Promise<FormMuridDb | null> {
  const [m] = await db
    .select({
      nama: users.nama,
      email: users.email,
      telepon: users.noHp,
      wilayah: muridProfiles.wilayah,
      alamat: muridProfiles.alamat,
      lat: muridProfiles.latitude,
      lng: muridProfiles.longitude,
      statusAktif: muridProfiles.statusAktif,
    })
    .from(muridProfiles)
    .innerJoin(users, eq(muridProfiles.userId, users.id))
    .where(eq(muridProfiles.id, muridId));
  if (!m) return null;
  return {
    nama: m.nama,
    email: m.email,
    telepon: m.telepon ?? "",
    wilayah: m.wilayah,
    alamat: m.alamat,
    lokasi:
      m.lat === null || m.lng === null ? null : { lat: m.lat, lng: m.lng },
    statusAktif: m.statusAktif,
  };
}

// Tambah murid: akun masuk (peran murid, wajib ganti password) dan profilnya dalam satu
// transaksi. Password sementara dikembalikan sekali untuk diberikan admin ke murid.
export async function tambahMuridDb(
  data: DataTambahMurid,
): Promise<{ ok: true; id: string; passwordSementara: string } | GagalMurid> {
  const passwordSementara = buatPasswordSementara();
  const hash = await hashPassword(passwordSementara);
  try {
    const id = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          nama: data.nama,
          email: data.email,
          role: "murid",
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
        .insert(muridProfiles)
        .values({
          userId: user.id,
          wilayah: data.wilayah,
          alamat: data.alamat,
          latitude: data.lokasi?.lat ?? null,
          longitude: data.lokasi?.lng ?? null,
        })
        .returning({ id: muridProfiles.id });
      return profil.id;
    });
    return { ok: true, id, passwordSementara };
  } catch (e) {
    if (galatUnik(e)) return { ok: false, kode: "email_terpakai" };
    throw e;
  }
}

// Ubah data murid (email/akun tidak diubah). Biaya transport yang sudah dihitung tidak ikut
// berubah bila titik rumah dipindah: perhitungan_transport adalah salinan yang dikunci.
export async function ubahMuridDb(
  muridId: string,
  data: DataUbahMurid,
): Promise<{ ok: true } | GagalMurid> {
  const hasil = await db.transaction(async (tx) => {
    const [profil] = await tx
      .update(muridProfiles)
      .set({
        wilayah: data.wilayah,
        alamat: data.alamat,
        latitude: data.lokasi?.lat ?? null,
        longitude: data.lokasi?.lng ?? null,
        diperbaruiPada: new Date(),
      })
      .where(eq(muridProfiles.id, muridId))
      .returning({ userId: muridProfiles.userId });
    if (!profil)
      return { ok: false as const, kode: "tidak_ditemukan" as const };
    await tx
      .update(users)
      .set({
        nama: data.nama,
        noHp: rapikanTelepon(data.telepon),
        diperbaruiPada: new Date(),
      })
      .where(eq(users.id, profil.userId));
    return { ok: true as const };
  });
  // Nama/wilayah murid tampil di daftar peserta kelas.
  if (hasil.ok) buangCacheKatalog();
  return hasil;
}

// PRD R3: murid nonaktif tidak bisa masuk dan mendaftar kelas. Semua sesinya dicabut saat itu
// juga; pendaftaran yang sudah ada tidak dibatalkan otomatis.
export async function ubahStatusMuridDb(
  muridId: string,
  aktif: boolean,
): Promise<
  { ok: true; statusAktif: boolean; sesiDicabut: number } | GagalMurid
> {
  return db.transaction(async (tx) => {
    const [b] = await tx
      .update(muridProfiles)
      .set({ statusAktif: aktif, diperbaruiPada: new Date() })
      .where(eq(muridProfiles.id, muridId))
      .returning({
        userId: muridProfiles.userId,
        statusAktif: muridProfiles.statusAktif,
      });
    if (!b) return { ok: false as const, kode: "tidak_ditemukan" as const };
    const dicabut = aktif
      ? []
      : await tx
          .delete(sesiAuth)
          .where(eq(sesiAuth.userId, b.userId))
          .returning({ id: sesiAuth.id });
    return {
      ok: true as const,
      statusAktif: b.statusAktif,
      sesiDicabut: dicabut.length,
    };
  });
}

// Hapus permanen hanya untuk data yang salah input: murid yang belum pernah mendaftar kelas.
// Akun, profil, dan sesinya ikut terhapus (cascade).
export async function hapusMuridDb(
  muridId: string,
): Promise<{ ok: true } | GagalMurid> {
  return db.transaction(async (tx) => {
    const [profil] = await tx
      .select({ userId: muridProfiles.userId })
      .from(muridProfiles)
      .where(eq(muridProfiles.id, muridId))
      .for("update");
    if (!profil)
      return { ok: false as const, kode: "tidak_ditemukan" as const };
    const [punya] = await tx
      .select({ id: pendaftaran.id })
      .from(pendaftaran)
      .where(eq(pendaftaran.muridId, muridId))
      .limit(1);
    if (punya) return { ok: false as const, kode: "pernah_mendaftar" as const };
    await tx.delete(users).where(eq(users.id, profil.userId));
    return { ok: true as const };
  });
}
