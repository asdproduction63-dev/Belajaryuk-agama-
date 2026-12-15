import "server-only";

import { and, asc, desc, eq, inArray, ne, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  kelas,
  muridProfiles,
  pembayaran,
  pendaftaran,
  perhitunganTransport,
  ustadProfiles,
  users,
  type StatusBayar,
  type StatusPendaftaran,
} from "@/db/schema";
import type { SaringRekap } from "@/lib/validasi/rekap";

export type BarisRekap = {
  id: string;
  mulaiPada: string;
  murid: string;
  ustad: { id: string; nama: string };
  kelas: string;
  keRumah: boolean;
  status: StatusPendaftaran;
  // Biaya per pertemuan yang dikunci saat mendaftar.
  biayaKelas: number;
  // Hanya kelas di rumah; null bila titik rumah belum ditandai.
  transport: { jarakKm: number; tarifPerKm: number; biaya: number } | null;
  // Status tagihan; null bila tagihan belum dibuat (pendaftaran belum disetujui).
  bayar: { kelas: StatusBayar; transport?: StatusBayar } | null;
};

export type DataRekap = {
  baris: BarisRekap[];
  // true bila baris dipotong di BATAS_BARIS; angka ringkas lalu tidak lengkap.
  terpotong: boolean;
  // Bulan (YYYY-MM, WIB) yang punya pendaftaran, terbaru dulu, untuk pilihan saringan.
  periodeTersedia: string[];
  ustad: { id: string; nama: string }[];
};

export const BATAS_BARIS = 2000;

const userUstad = alias(users, "ustad_user");
// Bulan jadwal kelas menurut WIB, agar kelas 1 Januari pukul 06.00 WIB tidak masuk
// Desember (UTC).
const bulanWib = sql<string>`to_char(${kelas.mulaiPada} at time zone 'Asia/Jakarta', 'YYYY-MM')`;

// Rekap pendaftaran dan biaya untuk Panel Admin (PRD fitur 17): saring per periode, ustad,
// dan cara belajar. Angka ringkas dihitung pemanggil dari baris.
export async function rekapAdminDb(saring: SaringRekap): Promise<DataRekap> {
  const syarat: (SQL | undefined)[] = [
    saring.periode === "semua"
      ? undefined
      : sql`${bulanWib} = ${saring.periode}`,
    saring.ustad === "semua" ? undefined : eq(kelas.ustadId, saring.ustad),
    saring.cara === "semua"
      ? undefined
      : saring.cara === "rumah"
        ? eq(kelas.mode, "privat_offline")
        : ne(kelas.mode, "privat_offline"),
  ];

  const [barisDb, periode, daftarUstad] = await Promise.all([
    db
      .select({
        id: pendaftaran.id,
        status: pendaftaran.status,
        biayaKelas: pendaftaran.tarifKelas,
        mulaiPada: kelas.mulaiPada,
        judul: kelas.judul,
        mode: kelas.mode,
        murid: users.nama,
        ustadId: ustadProfiles.id,
        ustadNama: userUstad.nama,
        jarakKm: perhitunganTransport.jarakKm,
        tarifPerKm: perhitunganTransport.tarifPerKm,
        biayaTransport: perhitunganTransport.biayaTransport,
      })
      .from(pendaftaran)
      .innerJoin(kelas, eq(kelas.id, pendaftaran.kelasId))
      .innerJoin(muridProfiles, eq(muridProfiles.id, pendaftaran.muridId))
      .innerJoin(users, eq(users.id, muridProfiles.userId))
      .innerJoin(ustadProfiles, eq(ustadProfiles.id, kelas.ustadId))
      .innerJoin(userUstad, eq(userUstad.id, ustadProfiles.userId))
      .leftJoin(
        perhitunganTransport,
        eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
      )
      .where(and(...syarat))
      .orderBy(desc(kelas.mulaiPada), asc(pendaftaran.id))
      .limit(BATAS_BARIS + 1),
    db
      .selectDistinct({ bulan: bulanWib })
      .from(pendaftaran)
      .innerJoin(kelas, eq(kelas.id, pendaftaran.kelasId))
      .orderBy(desc(bulanWib)),
    db
      .select({ id: ustadProfiles.id, nama: users.nama })
      .from(ustadProfiles)
      .innerJoin(users, eq(users.id, ustadProfiles.userId))
      .orderBy(asc(users.nama)),
  ]);

  const terpotong = barisDb.length > BATAS_BARIS;
  const dipakai = barisDb.slice(0, BATAS_BARIS);
  const tagihan = dipakai.length
    ? await db
        .select({
          pendaftaranId: pembayaran.pendaftaranId,
          jenis: pembayaran.jenis,
          status: pembayaran.status,
        })
        .from(pembayaran)
        .where(
          inArray(
            pembayaran.pendaftaranId,
            dipakai.map((b) => b.id),
          ),
        )
    : [];
  const bayarPer = new Map<string, NonNullable<BarisRekap["bayar"]>>();
  for (const t of tagihan) {
    const b = bayarPer.get(t.pendaftaranId) ?? {
      kelas: "belum_bayar" as StatusBayar,
    };
    if (t.jenis === "biaya_kelas") b.kelas = t.status;
    else b.transport = t.status;
    bayarPer.set(t.pendaftaranId, b);
  }

  return {
    baris: dipakai.map((b) => ({
      id: b.id,
      mulaiPada: b.mulaiPada.toISOString(),
      murid: b.murid,
      ustad: { id: b.ustadId, nama: b.ustadNama },
      kelas: b.judul,
      keRumah: b.mode === "privat_offline",
      status: b.status,
      biayaKelas: b.biayaKelas,
      transport:
        b.jarakKm !== null && b.tarifPerKm !== null && b.biayaTransport !== null
          ? {
              jarakKm: b.jarakKm,
              tarifPerKm: b.tarifPerKm,
              biaya: b.biayaTransport,
            }
          : null,
      bayar: bayarPer.get(b.id) ?? null,
    })),
    terpotong,
    periodeTersedia: periode.map((p) => p.bulan),
    ustad: daftarUstad,
  };
}
