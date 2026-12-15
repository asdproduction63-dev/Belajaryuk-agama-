import "server-only";

import { and, asc, eq, isNull, like, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { kelas, mapel, ustadMapel } from "@/db/schema";
import { buangCacheKatalog, galatUnik } from "@/lib/data/admin-umum";
import { idMapelDariNama, type DataMapel } from "@/lib/validasi/mapel";

export type MapelAdminDb = {
  id: string;
  nama: string;
  indukId: string | null;
  deskripsi: string;
  ikon: string;
  urutan: number;
  // Mapel yang masih diampu ustad atau dipakai kelas tidak boleh dihapus.
  jumlahUstad: number;
  jumlahKelas: number;
  jumlahSub: number;
};

export type GagalMapel =
  | { ok: false; kode: "tidak_ditemukan" }
  | { ok: false; kode: "nama_terpakai" }
  | { ok: false; kode: "induk_tidak_valid" }
  | { ok: false; kode: "punya_sub_mapel"; jumlah: number }
  | {
      ok: false;
      kode: "masih_dipakai";
      jumlahUstad: number;
      jumlahKelas: number;
    };

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Pada query satu tabel Drizzle menulis kolom tanpa nama tabel ("id"), sehingga di dalam
// subquery "id" terbaca sebagai kolom tabel subquery. Rujukan ke baris mapel luar ditulis
// lengkap agar hitungan per mapel benar.
const idMapelLuar = sql.raw('"mapel"."id"');

const gagal = <K extends GagalMapel["kode"]>(
  kode: K,
  tambahan?: Omit<Extract<GagalMapel, { kode: K }>, "ok" | "kode">,
) =>
  ({ ok: false as const, kode, ...tambahan }) as Extract<
    GagalMapel,
    { kode: K }
  >;

// Urutan katalog: mapel utama dulu menurut urutan, sub-mapel langsung di bawah induknya.
export async function daftarMapelAdminDb(): Promise<MapelAdminDb[]> {
  return db
    .select({
      id: mapel.id,
      nama: mapel.nama,
      indukId: mapel.indukId,
      deskripsi: mapel.deskripsi,
      ikon: mapel.ikon,
      urutan: mapel.urutan,
      jumlahUstad: sql<number>`(select count(distinct um.ustad_id)::int from ${ustadMapel} um where um.mapel_id = ${idMapelLuar})`,
      jumlahKelas: sql<number>`(select count(*)::int from ${kelas} k where k.mapel_id = ${idMapelLuar})`,
      jumlahSub: sql<number>`(select count(*)::int from ${mapel} s where s.induk_id = ${idMapelLuar})`,
    })
    .from(mapel)
    .orderBy(asc(mapel.urutan), asc(mapel.nama));
}

// Induk harus mapel utama yang ada (sub-mapel hanya satu tingkat, sama dengan trigger
// mapel_satu_tingkat di database).
async function indukSah(tx: Tx, indukId: string, selain?: string) {
  if (indukId === selain) return false;
  const [induk] = await tx
    .select({ id: mapel.id })
    .from(mapel)
    .where(and(eq(mapel.id, indukId), isNull(mapel.indukId)));
  return Boolean(induk);
}

async function namaTerpakai(tx: Tx, nama: string, selain?: string) {
  const [ada] = await tx
    .select({ id: mapel.id })
    .from(mapel)
    .where(
      and(
        sql`lower(btrim(${mapel.nama})) = lower(btrim(${nama}))`,
        selain ? ne(mapel.id, selain) : undefined,
      ),
    );
  return Boolean(ada);
}

// Id dari nama (dipakai di URL katalog); diberi akhiran -2, -3, ... bila sudah ada.
async function idBaru(tx: Tx, nama: string) {
  const dasar = idMapelDariNama(nama) || "mapel";
  const ada = new Set(
    (
      await tx
        .select({ id: mapel.id })
        .from(mapel)
        .where(or(eq(mapel.id, dasar), like(mapel.id, `${dasar}-%`)))
    ).map((m) => m.id),
  );
  if (!ada.has(dasar)) return dasar;
  for (let i = 2; ; i++) if (!ada.has(`${dasar}-${i}`)) return `${dasar}-${i}`;
}

export async function tambahMapelDb(
  data: DataMapel,
): Promise<{ ok: true; id: string } | GagalMapel> {
  const indukId = data.indukId || null;
  try {
    const hasil = await db.transaction(async (tx) => {
      if (indukId && !(await indukSah(tx, indukId)))
        return gagal("induk_tidak_valid");
      if (await namaTerpakai(tx, data.nama)) return gagal("nama_terpakai");
      const id = await idBaru(tx, data.nama);
      // Ditaruh paling akhir di kelompoknya (mapel utama, atau sub-mapel induk yang sama).
      const [{ urutan }] = await tx
        .select({
          urutan: sql<number>`coalesce(max(${mapel.urutan}), -1)::int + 1`,
        })
        .from(mapel)
        .where(indukId ? eq(mapel.indukId, indukId) : isNull(mapel.indukId));
      await tx.insert(mapel).values({
        id,
        nama: data.nama,
        indukId,
        deskripsi: data.deskripsi,
        ikon: data.ikon,
        urutan,
      });
      return { ok: true as const, id };
    });
    if (hasil.ok) buangCacheKatalog();
    return hasil;
  } catch (e) {
    if (galatUnik(e)) return gagal("nama_terpakai");
    throw e;
  }
}

// Ubah nama, deskripsi, penanda, atau induk. Id tetap supaya tautan katalog tidak putus.
export async function ubahMapelDb(
  id: string,
  data: DataMapel,
): Promise<{ ok: true } | GagalMapel> {
  const indukId = data.indukId || null;
  try {
    const hasil = await db.transaction(async (tx) => {
      const [lama] = await tx
        .select({ id: mapel.id })
        .from(mapel)
        .where(eq(mapel.id, id))
        .for("update");
      if (!lama) return gagal("tidak_ditemukan");
      if (indukId) {
        if (!(await indukSah(tx, indukId, id)))
          return gagal("induk_tidak_valid");
        const [{ jumlah }] = await tx
          .select({ jumlah: sql<number>`count(*)::int` })
          .from(mapel)
          .where(eq(mapel.indukId, id));
        if (jumlah > 0) return gagal("punya_sub_mapel", { jumlah });
      }
      if (await namaTerpakai(tx, data.nama, id)) return gagal("nama_terpakai");
      await tx
        .update(mapel)
        .set({
          nama: data.nama,
          indukId,
          deskripsi: data.deskripsi,
          ikon: data.ikon,
          diperbaruiPada: new Date(),
        })
        .where(eq(mapel.id, id));
      return { ok: true as const };
    });
    if (hasil.ok) buangCacheKatalog();
    return hasil;
  } catch (e) {
    if (galatUnik(e)) return gagal("nama_terpakai");
    throw e;
  }
}

// Hapus hanya mapel yang tidak diampu ustad, tidak dipakai kelas, dan tidak punya sub-mapel.
export async function hapusMapelDb(
  id: string,
): Promise<{ ok: true } | GagalMapel> {
  const hasil = await db.transaction(async (tx) => {
    const [m] = await tx
      .select({
        id: mapel.id,
        jumlahUstad: sql<number>`(select count(*)::int from ${ustadMapel} um where um.mapel_id = ${idMapelLuar})`,
        jumlahKelas: sql<number>`(select count(*)::int from ${kelas} k where k.mapel_id = ${idMapelLuar})`,
        jumlahSub: sql<number>`(select count(*)::int from ${mapel} s where s.induk_id = ${idMapelLuar})`,
      })
      .from(mapel)
      .where(eq(mapel.id, id))
      .for("update");
    if (!m) return gagal("tidak_ditemukan");
    if (m.jumlahUstad > 0 || m.jumlahKelas > 0) {
      return gagal("masih_dipakai", {
        jumlahUstad: m.jumlahUstad,
        jumlahKelas: m.jumlahKelas,
      });
    }
    if (m.jumlahSub > 0)
      return gagal("punya_sub_mapel", { jumlah: m.jumlahSub });
    await tx.delete(mapel).where(eq(mapel.id, id));
    return { ok: true as const };
  });
  if (hasil.ok) buangCacheKatalog();
  return hasil;
}
