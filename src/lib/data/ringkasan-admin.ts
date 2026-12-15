import "server-only";

import { and, asc, eq, isNull, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  kelas,
  mapel,
  muridProfiles,
  pendaftaran,
  perhitunganTransport,
  ustadProfiles,
  users,
  type ModeKelas,
} from "@/db/schema";

// Batas daftar di dasbor; angka di metrik tetap menghitung semuanya.
export const MAKS_DAFTAR_RINGKASAN = 50;

export type RingkasanAdminDb = {
  metrik: {
    // Hanya ustad dan murid berstatus aktif. keRumah: ustad aktif yang mau mengajar di rumah.
    ustad: { total: number; keRumah: number };
    // disetujui: murid aktif yang punya minimal satu pendaftaran disetujui.
    murid: { total: number; disetujui: number };
    // Kelas yang belum berakhir; penuh bila kursi terisi (menunggu + disetujui) >= kapasitas.
    kelasAktif: { total: number; penuh: number };
    menunggu: { total: number; terlamaPada: string | null };
    mapel: { total: number };
  };
  // Pendaftaran menunggu dari semua ustad, yang paling lama menunggu di atas.
  menunggu: {
    id: string;
    catatan: string;
    dibuatPada: string;
    murid: { nama: string; wilayah: string };
    kelas: { id: string; judul: string; mode: ModeKelas; mulaiPada: string };
    mapel: { id: string; nama: string };
    ustad: { id: string; nama: string };
    tarifKelas: number;
    transport: { jarakKm: number; tarifPerKm: number; biaya: number } | null;
  }[];
  // Kelas online yang belum berakhir tetapi tautan meeting-nya belum diisi.
  tanpaTautan: {
    kelas: { id: string; judul: string; mode: ModeKelas; mulaiPada: string };
    mapel: { id: string; nama: string };
    ustad: { id: string; nama: string };
  }[];
};

// Kelas belum berakhir: bukan "selesai" dan waktu selesainya belum lewat.
const kelasBerjalan = sql`(${kelas.status} <> 'selesai' and ${kelas.mulaiPada} + make_interval(mins => ${kelas.durasiMenit}) > now())`;

// Angka dan daftar untuk halaman Ringkasan di Panel Admin, langsung dari database.
export async function ringkasanAdminDb(): Promise<RingkasanAdminDb> {
  const [m] = await db
    .execute<{
      ustad_total: number;
      ustad_ke_rumah: number;
      murid_total: number;
      murid_disetujui: number;
      kelas_aktif: number;
      kelas_penuh: number;
      menunggu_total: number;
      menunggu_terlama: Date | string | null;
      mapel_total: number;
    }>(
      sql`
    select
      (select count(*)::int from ${ustadProfiles} where status_aktif) as ustad_total,
      (select count(*)::int from ${ustadProfiles} u where u.status_aktif and exists (
        select 1 from ustad_mapel um where um.ustad_id = u.id and um.mode in ('offline', 'keduanya')
      )) as ustad_ke_rumah,
      (select count(*)::int from ${muridProfiles} where status_aktif) as murid_total,
      (select count(distinct p.murid_id)::int from ${pendaftaran} p
        join ${muridProfiles} mp on mp.id = p.murid_id
        where p.status = 'disetujui' and mp.status_aktif) as murid_disetujui,
      (select count(*)::int from ${kelas} where ${kelasBerjalan}) as kelas_aktif,
      (select count(*)::int from ${kelas} where ${kelasBerjalan} and ${kelas.kapasitas} <= (
        select count(*) from ${pendaftaran} p
        where p.kelas_id = ${kelas.id} and p.status in ('menunggu', 'disetujui')
      )) as kelas_penuh,
      (select count(*)::int from ${pendaftaran} where status = 'menunggu') as menunggu_total,
      (select min(dibuat_pada) from ${pendaftaran} where status = 'menunggu') as menunggu_terlama,
      (select count(*)::int from ${mapel}) as mapel_total
  `,
    )
    .then((r) => r.rows);

  const ustadUser = alias(users, "ustad_user");
  const [menunggu, tanpaTautan] = await Promise.all([
    db
      .select({
        id: pendaftaran.id,
        catatan: pendaftaran.catatan,
        dibuatPada: pendaftaran.dibuatPada,
        tarifKelas: pendaftaran.tarifKelas,
        muridNama: users.nama,
        muridWilayah: muridProfiles.wilayah,
        kelasId: kelas.id,
        kelasJudul: kelas.judul,
        kelasMode: kelas.mode,
        kelasMulai: kelas.mulaiPada,
        mapelId: mapel.id,
        mapelNama: mapel.nama,
        ustadId: ustadProfiles.id,
        ustadNama: ustadUser.nama,
        jarakKm: perhitunganTransport.jarakKm,
        tarifPerKm: perhitunganTransport.tarifPerKm,
        biayaTransport: perhitunganTransport.biayaTransport,
      })
      .from(pendaftaran)
      .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
      .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
      .innerJoin(ustadProfiles, eq(kelas.ustadId, ustadProfiles.id))
      .innerJoin(ustadUser, eq(ustadProfiles.userId, ustadUser.id))
      .innerJoin(muridProfiles, eq(pendaftaran.muridId, muridProfiles.id))
      .innerJoin(users, eq(muridProfiles.userId, users.id))
      .leftJoin(
        perhitunganTransport,
        eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
      )
      .where(eq(pendaftaran.status, "menunggu"))
      .orderBy(asc(pendaftaran.dibuatPada), asc(pendaftaran.id))
      .limit(MAKS_DAFTAR_RINGKASAN),
    db
      .select({
        kelasId: kelas.id,
        kelasJudul: kelas.judul,
        kelasMode: kelas.mode,
        kelasMulai: kelas.mulaiPada,
        mapelId: mapel.id,
        mapelNama: mapel.nama,
        ustadId: ustadProfiles.id,
        ustadNama: ustadUser.nama,
      })
      .from(kelas)
      .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
      .innerJoin(ustadProfiles, eq(kelas.ustadId, ustadProfiles.id))
      .innerJoin(ustadUser, eq(ustadProfiles.userId, ustadUser.id))
      .where(
        and(
          ne(kelas.mode, "privat_offline"),
          isNull(kelas.linkMeeting),
          kelasBerjalan,
        ),
      )
      .orderBy(asc(kelas.mulaiPada), asc(kelas.id))
      .limit(MAKS_DAFTAR_RINGKASAN),
  ]);

  const iso = (d: Date | string | null) =>
    d === null ? null : new Date(d).toISOString();

  return {
    metrik: {
      ustad: { total: m.ustad_total, keRumah: m.ustad_ke_rumah },
      murid: { total: m.murid_total, disetujui: m.murid_disetujui },
      kelasAktif: { total: m.kelas_aktif, penuh: m.kelas_penuh },
      menunggu: {
        total: m.menunggu_total,
        terlamaPada: iso(m.menunggu_terlama),
      },
      mapel: { total: m.mapel_total },
    },
    menunggu: menunggu.map((b) => ({
      id: b.id,
      catatan: b.catatan,
      dibuatPada: b.dibuatPada.toISOString(),
      murid: { nama: b.muridNama, wilayah: b.muridWilayah },
      kelas: {
        id: b.kelasId,
        judul: b.kelasJudul,
        mode: b.kelasMode,
        mulaiPada: b.kelasMulai.toISOString(),
      },
      mapel: { id: b.mapelId, nama: b.mapelNama },
      ustad: { id: b.ustadId, nama: b.ustadNama },
      tarifKelas: b.tarifKelas,
      transport:
        b.jarakKm === null || b.tarifPerKm === null || b.biayaTransport === null
          ? null
          : {
              jarakKm: b.jarakKm,
              tarifPerKm: b.tarifPerKm,
              biaya: b.biayaTransport,
            },
    })),
    tanpaTautan: tanpaTautan.map((b) => ({
      kelas: {
        id: b.kelasId,
        judul: b.kelasJudul,
        mode: b.kelasMode,
        mulaiPada: b.kelasMulai.toISOString(),
      },
      mapel: { id: b.mapelId, nama: b.mapelNama },
      ustad: { id: b.ustadId, nama: b.ustadNama },
    })),
  };
}
