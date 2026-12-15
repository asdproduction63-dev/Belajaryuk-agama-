import "server-only";

import { and, asc, eq, gt, ne, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  kelas,
  mapel,
  pendaftaran,
  users,
  ustadProfiles,
  type ModeKelas,
  type Platform,
  type StatusKelas,
} from "@/db/schema";
import { ambilDaftarMapel, TAG_MAPEL, TAG_USTAD } from "@/lib/data/mapel";
import { cocokModeKelas } from "@/lib/filter-katalog";

export const TAG_KELAS = "kelas";

// Tautan meeting sengaja tidak ada di sini: hanya untuk murid yang pendaftarannya disetujui.
// Kursi terisi = pendaftaran yang masih menunggu atau sudah disetujui. Kelas dianggap penuh
// bila admin menandainya penuh atau kursinya habis.
export type KelasTersedia = {
  id: string;
  judul: string;
  mapelId: string;
  mapelNama: string;
  ustadId: string;
  ustadNama: string;
  mode: ModeKelas;
  platform: Platform | null;
  mulaiPada: string;
  durasiMenit: number;
  kapasitas: number;
  terisi: number;
  sisaKursi: number;
  status: Exclude<StatusKelas, "selesai">;
};

export const skemaFilterKelas = z.object({
  mapel: z.string().trim().max(60).optional(),
  ustad: z.string().trim().max(60).optional(),
  cara: z.enum(["semua", "online", "offline"]).default("semua"),
  penuh: z.enum(["tampil", "sembunyi"]).default("tampil"),
});
export type FilterKelas = z.infer<typeof skemaFilterKelas>;

// Kelas yang belum selesai dan belum lewat, urut waktu mulai. Di-cache sebentar karena
// daftar ini berubah setiap kali kelas dimulai atau statusnya diubah.
async function kelasBelumLewat(): Promise<KelasTersedia[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAG_KELAS, TAG_MAPEL, TAG_USTAD);

  const baris = await db
    .select({
      id: kelas.id,
      judul: kelas.judul,
      mapelId: kelas.mapelId,
      mapelNama: mapel.nama,
      ustadId: kelas.ustadId,
      ustadNama: users.nama,
      mode: kelas.mode,
      platform: kelas.platform,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      kapasitas: kelas.kapasitas,
      status: kelas.status,
      terisi: sql<number>`(
        select count(*)::int from ${pendaftaran}
        where ${pendaftaran.kelasId} = ${kelas.id}
          and ${pendaftaran.status} in ('menunggu', 'disetujui')
      )`,
    })
    .from(kelas)
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .innerJoin(ustadProfiles, eq(kelas.ustadId, ustadProfiles.id))
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .where(
      and(
        ne(kelas.status, "selesai"),
        eq(ustadProfiles.statusAktif, true),
        gt(kelas.mulaiPada, new Date(Date.now() - 60 * 60 * 1000)),
      ),
    )
    .orderBy(asc(kelas.mulaiPada));

  return baris.map((b) => ({
    ...b,
    mulaiPada: b.mulaiPada.toISOString(),
    sisaKursi: Math.max(0, b.kapasitas - b.terisi),
    status:
      b.status === "penuh" || b.terisi >= b.kapasitas ? "penuh" : "dibuka",
  }));
}

export async function daftarKelasTersedia(
  filter: FilterKelas,
): Promise<KelasTersedia[]> {
  const [semua, daftarMapel] = await Promise.all([
    kelasBelumLewat(),
    ambilDaftarMapel(),
  ]);
  const idMapel = filter.mapel
    ? new Set([
        filter.mapel,
        ...daftarMapel
          .filter((m) => m.indukId === filter.mapel)
          .map((m) => m.id),
      ])
    : null;
  const sekarang = Date.now();

  return semua.filter(
    (k) =>
      Date.parse(k.mulaiPada) > sekarang &&
      (!idMapel || idMapel.has(k.mapelId)) &&
      (!filter.ustad || k.ustadId === filter.ustad) &&
      cocokModeKelas(k.mode, filter.cara) &&
      (filter.penuh === "tampil" || k.status !== "penuh"),
  );
}
