import "server-only";

import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  kelas,
  mapel,
  muridProfiles,
  pendaftaran,
  users,
  type ModeKelas,
  type StatusKelas,
  type StatusPendaftaran,
} from "@/db/schema";

export type MuridDiKelas = {
  pendaftaranId: string;
  status: StatusPendaftaran;
  // Nama dan wilayah umum; alamat dan titik rumah tidak dikirim di daftar ini.
  nama: string;
  wilayah: string;
  catatan: string;
  alasanDitolak: string | null;
  dibuatPada: string;
  diputuskanPada: string | null;
};

export type KelasDenganMuridUstad = {
  kelas: {
    id: string;
    judul: string;
    mode: ModeKelas;
    mulaiPada: string;
    durasiMenit: number;
    kapasitas: number;
    status: StatusKelas;
  };
  mapel: { id: string; nama: string };
  // Jumlah per status setelah filter cari (tanpa filter status), untuk angka di tombol filter.
  jumlah: Record<StatusPendaftaran, number>;
  murid: MuridDiKelas[];
};

export type SaringMuridUstad = {
  kelas?: string;
  status: StatusPendaftaran | "semua";
  cari?: string;
};

// % dan _ di kata pencarian dibaca apa adanya, bukan sebagai wildcard.
const polaCari = (kata: string) =>
  `%${kata.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

// Kelas berakhir: ditandai selesai, atau jam selesainya sudah lewat.
const berakhir = sql`(${kelas.status} = 'selesai' or ${kelas.mulaiPada} + make_interval(mins => ${kelas.durasiMenit}) <= now())`;

// Murid per kelas milik satu ustad. Kelas yang masih berjalan dulu (urut jadwal), murid urut
// waktu daftar. Tanpa filter kelas, kelas tanpa murid yang cocok tidak ikut.
// null bila filter kelas menunjuk kelas yang bukan milik ustad ini.
export async function muridPerKelasUstad(
  ustadId: string,
  saring: SaringMuridUstad,
): Promise<KelasDenganMuridUstad[] | null> {
  const daftarKelas = await db
    .select({
      id: kelas.id,
      judul: kelas.judul,
      mode: kelas.mode,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      kapasitas: kelas.kapasitas,
      status: kelas.status,
      mapelId: mapel.id,
      mapelNama: mapel.nama,
    })
    .from(kelas)
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .where(
      and(
        eq(kelas.ustadId, ustadId),
        saring.kelas ? eq(kelas.id, saring.kelas) : undefined,
      ),
    )
    .orderBy(
      sql`case when ${berakhir} then 1 else 0 end`,
      // Yang masih berjalan: jadwal terdekat dulu. Yang sudah berakhir: terbaru dulu.
      sql`case when ${berakhir} then null else ${kelas.mulaiPada} end asc`,
      sql`${kelas.mulaiPada} desc`,
    );
  if (saring.kelas && daftarKelas.length === 0) return null;
  if (daftarKelas.length === 0) return [];

  const kata = saring.cari?.trim();
  const baris = await db
    .select({
      pendaftaranId: pendaftaran.id,
      kelasId: pendaftaran.kelasId,
      status: pendaftaran.status,
      nama: users.nama,
      wilayah: muridProfiles.wilayah,
      catatan: pendaftaran.catatan,
      alasanDitolak: pendaftaran.alasanDitolak,
      dibuatPada: pendaftaran.dibuatPada,
      diputuskanPada: pendaftaran.diputuskanPada,
    })
    .from(pendaftaran)
    .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
    .innerJoin(muridProfiles, eq(pendaftaran.muridId, muridProfiles.id))
    .innerJoin(users, eq(muridProfiles.userId, users.id))
    .where(
      and(
        eq(kelas.ustadId, ustadId),
        saring.kelas ? eq(kelas.id, saring.kelas) : undefined,
        kata
          ? or(
              ilike(users.nama, polaCari(kata)),
              ilike(muridProfiles.wilayah, polaCari(kata)),
            )
          : undefined,
      ),
    )
    .orderBy(asc(pendaftaran.dibuatPada), asc(pendaftaran.id));

  const hasil: KelasDenganMuridUstad[] = [];
  for (const k of daftarKelas) {
    const milik = baris.filter((b) => b.kelasId === k.id);
    const jumlah: Record<StatusPendaftaran, number> = {
      menunggu: 0,
      disetujui: 0,
      ditolak: 0,
      selesai: 0,
    };
    for (const b of milik) jumlah[b.status] += 1;
    const murid = milik
      .filter((b) => saring.status === "semua" || b.status === saring.status)
      .map((b) => ({
        pendaftaranId: b.pendaftaranId,
        status: b.status,
        nama: b.nama,
        wilayah: b.wilayah,
        catatan: b.catatan,
        alasanDitolak: b.alasanDitolak,
        dibuatPada: b.dibuatPada.toISOString(),
        diputuskanPada: b.diputuskanPada?.toISOString() ?? null,
      }));
    if (!saring.kelas && murid.length === 0) continue;
    hasil.push({
      kelas: {
        id: k.id,
        judul: k.judul,
        mode: k.mode,
        mulaiPada: k.mulaiPada.toISOString(),
        durasiMenit: k.durasiMenit,
        kapasitas: k.kapasitas,
        status: k.status,
      },
      mapel: { id: k.mapelId, nama: k.mapelNama },
      jumlah,
      murid,
    });
  }
  return hasil;
}
