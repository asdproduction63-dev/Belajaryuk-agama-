import "server-only";

import { and, asc, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  kelas,
  mapel,
  pendaftaran,
  ustadMapel,
  ustadProfiles,
  users,
  type ModeKelas,
  type Platform,
  type StatusKelas,
} from "@/db/schema";
import { buangCacheKatalog, polaCari } from "@/lib/data/admin-umum";
import {
  dariIsoWib,
  keIsoWib,
  type HasilKelasAdmin,
} from "@/lib/validasi/kelas";

export type StatusKelasAdmin = "dibuka" | "penuh" | "selesai";

export type KelasAdminDb = {
  id: string;
  judul: string;
  mode: ModeKelas;
  platform: Platform | null;
  mulaiPada: string;
  durasiMenit: number;
  kapasitas: number;
  // Kursi terpakai = pendaftaran menunggu + disetujui (sama dengan aturan daftar kelas).
  terisi: number;
  menunggu: number;
  // selesai bila ditandai selesai atau waktunya sudah lewat; penuh bila kursi habis.
  status: StatusKelasAdmin;
  // Kelas online yang belum berakhir tetapi belum punya tautan meeting.
  tanpaTautan: boolean;
  mapel: { id: string; nama: string };
  ustad: { id: string; nama: string };
};

export type FormKelasDb = {
  judul: string;
  mapelId: string;
  ustadId: string;
  mode: ModeKelas;
  platform: Platform | null;
  linkMeeting: string;
  tanggal: string;
  jam: string;
  durasiMenit: number;
  kapasitas: number;
  // Untuk form ubah: batas bawah kapasitas dan apakah kelas masih bisa diubah.
  terisi: number;
  jumlahPendaftaran: number;
  status: StatusKelasAdmin;
  // Waktu kelas sudah lewat: kelas yang ditandai selesai tidak bisa dibuka lagi.
  sudahLewat: boolean;
};

export type GagalKelas =
  | { ok: false; kode: "tidak_ditemukan" }
  | { ok: false; kode: "mapel_tidak_ada" }
  | { ok: false; kode: "ustad_tidak_aktif" }
  | { ok: false; kode: "ustad_tidak_mengampu" }
  | { ok: false; kode: "lokasi_ustad_kosong" }
  | {
      ok: false;
      kode: "jadwal_bentrok";
      kelas: { id: string; judul: string; mulaiPada: string };
    }
  | { ok: false; kode: "kapasitas_kurang"; terisi: number }
  | { ok: false; kode: "kelas_berakhir" }
  | { ok: false; kode: "mode_terkunci" }
  | { ok: false; kode: "ustad_terkunci" }
  | { ok: false; kode: "sudah_ada_pendaftaran"; jumlah: number }
  | { ok: false; kode: "sudah_lewat" };

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const berakhirPada = sql`(${kelas.mulaiPada} + make_interval(mins => ${kelas.durasiMenit}))`;
const sudahBerakhir = sql`(${kelas.status} = 'selesai' or ${berakhirPada} <= now())`;
// Rujukan ke baris kelas luar ditulis lengkap: pada query satu tabel Drizzle menulis "id" tanpa
// nama tabel, dan di dalam subquery itu terbaca sebagai p.id.
const idKelasLuar = sql.raw('"kelas"."id"');
const terisiSql = sql<number>`(select count(*)::int from ${pendaftaran} p where p.kelas_id = ${idKelasLuar} and p.status in ('menunggu', 'disetujui'))`;
const menungguSql = sql<number>`(select count(*)::int from ${pendaftaran} p where p.kelas_id = ${idKelasLuar} and p.status = 'menunggu')`;

// Status kolom kelas mengikuti kursi: penuh bila terisi >= kapasitas, selain itu dibuka.
const statusKursi = (terisi: number, kapasitas: number): StatusKelas =>
  terisi >= kapasitas ? "penuh" : "dibuka";

export async function daftarKelasAdminDb(saring: {
  status: "semua" | StatusKelasAdmin;
  mapel?: string;
  ustad?: string;
  cari?: string;
}): Promise<KelasAdminDb[]> {
  const statusSql = sql<StatusKelasAdmin>`case when ${sudahBerakhir} then 'selesai' when ${terisiSql} >= ${kelas.kapasitas} then 'penuh' else 'dibuka' end`;
  const baris = await db
    .select({
      id: kelas.id,
      judul: kelas.judul,
      mode: kelas.mode,
      platform: kelas.platform,
      linkMeeting: kelas.linkMeeting,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      kapasitas: kelas.kapasitas,
      terisi: terisiSql,
      menunggu: menungguSql,
      status: statusSql,
      mapelId: mapel.id,
      mapelNama: mapel.nama,
      ustadId: ustadProfiles.id,
      ustadNama: users.nama,
    })
    .from(kelas)
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .innerJoin(ustadProfiles, eq(kelas.ustadId, ustadProfiles.id))
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .where(
      and(
        saring.status === "semua"
          ? undefined
          : sql`${statusSql} = ${saring.status}`,
        saring.mapel
          ? or(eq(mapel.id, saring.mapel), eq(mapel.indukId, saring.mapel))
          : undefined,
        saring.ustad ? eq(ustadProfiles.id, saring.ustad) : undefined,
        saring.cari
          ? or(
              ilike(kelas.judul, polaCari(saring.cari)),
              ilike(users.nama, polaCari(saring.cari)),
              ilike(mapel.nama, polaCari(saring.cari)),
            )
          : undefined,
      ),
    )
    // Yang belum berakhir dulu (jadwal terdekat di atas), lalu yang sudah selesai (terbaru dulu).
    .orderBy(
      sql`case when ${sudahBerakhir} then 1 else 0 end`,
      sql`case when ${sudahBerakhir} then null else ${kelas.mulaiPada} end asc`,
      desc(kelas.mulaiPada),
    )
    .limit(500);

  return baris.map((b) => ({
    id: b.id,
    judul: b.judul,
    mode: b.mode,
    platform: b.platform,
    mulaiPada: b.mulaiPada.toISOString(),
    durasiMenit: b.durasiMenit,
    kapasitas: b.kapasitas,
    terisi: b.terisi,
    menunggu: b.menunggu,
    status: b.status,
    tanpaTautan:
      b.mode !== "privat_offline" &&
      b.platform !== "ruang_kelas" &&
      !b.linkMeeting &&
      b.status !== "selesai",
    mapel: { id: b.mapelId, nama: b.mapelNama },
    ustad: { id: b.ustadId, nama: b.ustadNama },
  }));
}

export async function formKelasDb(
  kelasId: string,
): Promise<FormKelasDb | null> {
  const [k] = await db
    .select({
      judul: kelas.judul,
      mapelId: kelas.mapelId,
      ustadId: kelas.ustadId,
      mode: kelas.mode,
      platform: kelas.platform,
      linkMeeting: kelas.linkMeeting,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      kapasitas: kelas.kapasitas,
      terisi: terisiSql,
      jumlahPendaftaran: sql<number>`(select count(*)::int from ${pendaftaran} p where p.kelas_id = ${idKelasLuar})`,
      berakhir: sql<boolean>`${sudahBerakhir}`,
      lewat: sql<boolean>`${berakhirPada} <= now()`,
    })
    .from(kelas)
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .where(eq(kelas.id, kelasId));
  if (!k) return null;
  const { tanggal, jam } = dariIsoWib(k.mulaiPada.toISOString());
  return {
    judul: k.judul,
    mapelId: k.mapelId,
    ustadId: k.ustadId,
    mode: k.mode,
    platform: k.platform,
    linkMeeting: k.linkMeeting ?? "",
    tanggal,
    jam,
    durasiMenit: k.durasiMenit,
    kapasitas: k.kapasitas,
    terisi: k.terisi,
    jumlahPendaftaran: k.jumlahPendaftaran,
    status: k.berakhir
      ? "selesai"
      : statusKursi(k.terisi, k.kapasitas) === "penuh"
        ? "penuh"
        : "dibuka",
    sudahLewat: k.lewat,
  };
}

// Pemeriksaan bersama buat & ubah: mapel ada, ustad aktif dan mengampu mapel itu dengan cara
// yang cocok (online, atau di rumah dengan titik berangkat), dan jadwalnya tidak bentrok
// dengan kelas lain ustad yang sama.
async function periksaKelas(
  tx: Tx,
  data: HasilKelasAdmin,
  mulai: Date,
  selain?: string,
): Promise<GagalKelas | null> {
  const [m] = await tx
    .select({ id: mapel.id })
    .from(mapel)
    .where(eq(mapel.id, data.mapelId));
  if (!m) return { ok: false, kode: "mapel_tidak_ada" };

  const [u] = await tx
    .select({
      aktif: ustadProfiles.statusAktif,
      lat: ustadProfiles.latitude,
    })
    .from(ustadProfiles)
    .where(eq(ustadProfiles.id, data.ustadId));
  if (!u || !u.aktif) return { ok: false, kode: "ustad_tidak_aktif" };

  const keRumah = data.mode === "privat_offline";
  const [ampu] = await tx
    .select({ id: ustadMapel.id })
    .from(ustadMapel)
    .where(
      and(
        eq(ustadMapel.ustadId, data.ustadId),
        eq(ustadMapel.mapelId, data.mapelId),
        inArray(
          ustadMapel.mode,
          keRumah ? ["offline", "keduanya"] : ["online", "keduanya"],
        ),
      ),
    );
  if (!ampu) return { ok: false, kode: "ustad_tidak_mengampu" };
  if (keRumah && u.lat === null)
    return { ok: false, kode: "lokasi_ustad_kosong" };

  const selesai = new Date(mulai.getTime() + data.durasiMenit * 60_000);
  const [bentrok] = await tx
    .select({ id: kelas.id, judul: kelas.judul, mulaiPada: kelas.mulaiPada })
    .from(kelas)
    .where(
      and(
        eq(kelas.ustadId, data.ustadId),
        ne(kelas.status, "selesai"),
        selain ? ne(kelas.id, selain) : undefined,
        sql`${kelas.mulaiPada} < ${selesai.toISOString()}::timestamptz`,
        sql`${berakhirPada} > ${mulai.toISOString()}::timestamptz`,
      ),
    )
    .orderBy(asc(kelas.mulaiPada))
    .limit(1);
  if (bentrok) {
    return {
      ok: false,
      kode: "jadwal_bentrok",
      kelas: {
        id: bentrok.id,
        judul: bentrok.judul,
        mulaiPada: bentrok.mulaiPada.toISOString(),
      },
    };
  }
  return null;
}

const kolomKelas = (data: HasilKelasAdmin, mulai: Date) =>
  data.mode === "privat_offline"
    ? {
        judul: data.judul,
        mapelId: data.mapelId,
        ustadId: data.ustadId,
        mode: data.mode,
        platform: null,
        linkMeeting: null,
        mulaiPada: mulai,
        durasiMenit: data.durasiMenit,
        kapasitas: 1,
      }
    : {
        judul: data.judul,
        mapelId: data.mapelId,
        ustadId: data.ustadId,
        mode: data.mode,
        platform: data.platform,
        linkMeeting: data.linkMeeting,
        mulaiPada: mulai,
        durasiMenit: data.durasiMenit,
        kapasitas: data.kapasitas,
      };

export async function buatKelasDb(
  data: HasilKelasAdmin,
): Promise<{ ok: true; id: string } | GagalKelas> {
  const mulai = new Date(keIsoWib(data.tanggal, data.jam));
  const hasil = await db.transaction(async (tx) => {
    // Kunci baris ustad agar dua kelas bentrok tidak lolos bersamaan.
    await tx
      .select({ id: ustadProfiles.id })
      .from(ustadProfiles)
      .where(eq(ustadProfiles.id, data.ustadId))
      .for("update");
    const g = await periksaKelas(tx, data, mulai);
    if (g) return g;
    const [baru] = await tx
      .insert(kelas)
      .values({ ...kolomKelas(data, mulai), status: "dibuka" })
      .returning({ id: kelas.id });
    return { ok: true as const, id: baru.id };
  });
  if (hasil.ok) buangCacheKatalog();
  return hasil;
}

// Data kelas yang dikunci untuk pemeriksaan ubah (dipakai route untuk memilih skema).
export async function infoUbahKelas(kelasId: string) {
  const [k] = await db
    .select({
      mode: kelas.mode,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      terisi: terisiSql,
    })
    .from(kelas)
    .where(eq(kelas.id, kelasId));
  return k ?? null;
}

// Ubah kelas yang belum berakhir. Kapasitas tidak boleh di bawah kursi terisi. Kelas di rumah
// yang sudah punya pendaftaran tidak bisa ganti jenis atau ustad, karena biaya transportnya
// dihitung dari titik ustad itu dan sudah dikunci.
export async function ubahKelasDb(
  kelasId: string,
  data: HasilKelasAdmin,
): Promise<{ ok: true } | GagalKelas> {
  const mulai = new Date(keIsoWib(data.tanggal, data.jam));
  const hasil = await db.transaction(async (tx) => {
    const [k] = await tx
      .select({
        mode: kelas.mode,
        ustadId: kelas.ustadId,
        berakhir: sql<boolean>`${sudahBerakhir}`,
      })
      .from(kelas)
      .where(eq(kelas.id, kelasId))
      .for("update");
    if (!k) return { ok: false as const, kode: "tidak_ditemukan" as const };
    if (k.berakhir)
      return { ok: false as const, kode: "kelas_berakhir" as const };

    const [{ terisi, jumlah }] = await tx
      .select({
        terisi: sql<number>`count(*) filter (where ${pendaftaran.status} in ('menunggu', 'disetujui'))::int`,
        jumlah: sql<number>`count(*)::int`,
      })
      .from(pendaftaran)
      .where(eq(pendaftaran.kelasId, kelasId));

    const keRumahLama = k.mode === "privat_offline";
    const keRumahBaru = data.mode === "privat_offline";
    if (jumlah > 0 && keRumahLama !== keRumahBaru) {
      return { ok: false as const, kode: "mode_terkunci" as const };
    }
    if (jumlah > 0 && keRumahLama && k.ustadId !== data.ustadId) {
      return { ok: false as const, kode: "ustad_terkunci" as const };
    }
    const kapasitas = keRumahBaru ? 1 : data.kapasitas;
    if (kapasitas < terisi) {
      return { ok: false as const, kode: "kapasitas_kurang" as const, terisi };
    }

    await tx
      .select({ id: ustadProfiles.id })
      .from(ustadProfiles)
      .where(eq(ustadProfiles.id, data.ustadId))
      .for("update");
    const g = await periksaKelas(tx, data, mulai, kelasId);
    if (g) return g;

    await tx
      .update(kelas)
      .set({
        ...kolomKelas(data, mulai),
        status: statusKursi(terisi, kapasitas),
        diperbaruiPada: new Date(),
      })
      .where(eq(kelas.id, kelasId));
    return { ok: true as const };
  });
  if (hasil.ok) buangCacheKatalog();
  return hasil;
}

// Tandai selesai (kelas ditutup: tidak menerima pendaftaran, tautan tidak dibagikan lagi), atau
// buka lagi kelas yang ditandai selesai selama waktunya belum lewat.
export async function ubahStatusKelasDb(
  kelasId: string,
  selesai: boolean,
): Promise<{ ok: true; status: StatusKelasAdmin } | GagalKelas> {
  const hasil = await db.transaction(async (tx) => {
    const [k] = await tx
      .select({
        kapasitas: kelas.kapasitas,
        lewat: sql<boolean>`${berakhirPada} <= now()`,
        terisi: terisiSql,
      })
      .from(kelas)
      .where(eq(kelas.id, kelasId))
      .for("update");
    if (!k) return { ok: false as const, kode: "tidak_ditemukan" as const };
    if (!selesai && k.lewat)
      return { ok: false as const, kode: "sudah_lewat" as const };
    const status: StatusKelas = selesai
      ? "selesai"
      : statusKursi(k.terisi, k.kapasitas);
    await tx
      .update(kelas)
      .set({ status, diperbaruiPada: new Date() })
      .where(eq(kelas.id, kelasId));
    return {
      ok: true as const,
      status: (k.lewat ? "selesai" : status) as StatusKelasAdmin,
    };
  });
  if (hasil.ok) buangCacheKatalog();
  return hasil;
}

// Hapus hanya kelas yang belum pernah didaftari (mis. salah buat). Selain itu tandai selesai.
export async function hapusKelasDb(
  kelasId: string,
): Promise<{ ok: true } | GagalKelas> {
  const hasil = await db.transaction(async (tx) => {
    const [k] = await tx
      .select({ id: kelas.id })
      .from(kelas)
      .where(eq(kelas.id, kelasId))
      .for("update");
    if (!k) return { ok: false as const, kode: "tidak_ditemukan" as const };
    const [{ jumlah }] = await tx
      .select({ jumlah: sql<number>`count(*)::int` })
      .from(pendaftaran)
      .where(eq(pendaftaran.kelasId, kelasId));
    if (jumlah > 0) {
      return {
        ok: false as const,
        kode: "sudah_ada_pendaftaran" as const,
        jumlah,
      };
    }
    await tx.delete(kelas).where(eq(kelas.id, kelasId));
    return { ok: true as const };
  });
  if (hasil.ok) buangCacheKatalog();
  return hasil;
}
