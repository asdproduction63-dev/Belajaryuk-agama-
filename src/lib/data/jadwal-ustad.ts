import "server-only";

import { and, asc, eq, gte, inArray, lt, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  kelas,
  mapel,
  muridProfiles,
  pendaftaran,
  users,
  type ModeKelas,
  type Platform,
  type StatusKelas,
} from "@/db/schema";
import { kunciHari } from "@/lib/format";

const SATU_HARI = 86_400_000;

// ?pekan=YYYY-MM-DD: tanggal mana saja di pekan yang diminta (WIB). Kosong = pekan ini.
export const skemaQueryJadwal = z.object({
  pekan: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD.")
    .refine(
      // Bolak-balik harus sama, agar 2027-02-30 tidak diam-diam menjadi 2 Maret.
      (v) => {
        const t = Date.parse(`${v}T00:00:00Z`);
        return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v;
      },
      "Tanggal tidak valid.",
    )
    .optional(),
});

export type PekanWib = {
  // Senin pekan itu, mis. "2027-01-04".
  senin: string;
  // Rentang [mulai, selesai): Senin 00.00 WIB sampai Senin berikutnya 00.00 WIB.
  mulai: string;
  selesai: string;
};

// Pekan Senin–Minggu menurut WIB yang memuat tanggal (YYYY-MM-DD, WIB) tersebut.
export function pekanWib(tanggal: string): PekanWib {
  const hari = new Date(`${tanggal}T00:00:00Z`).getUTCDay(); // 0 = Minggu
  const mundur = (hari + 6) % 7;
  const seninMs = Date.parse(`${tanggal}T00:00:00+07:00`) - mundur * SATU_HARI;
  const senin = kunciHari(new Date(seninMs).toISOString());
  return {
    senin,
    mulai: new Date(seninMs).toISOString(),
    selesai: new Date(seninMs + 7 * SATU_HARI).toISOString(),
  };
}

export type PesertaJadwal = {
  pendaftaranId: string;
  nama: string;
  // Wilayah umum saja; alamat dan titik rumah tidak dikirim di jadwal.
  wilayah: string;
};

export type KelasJadwalUstad = {
  id: string;
  judul: string;
  mapel: { id: string; nama: string };
  mode: ModeKelas;
  platform: Platform | null;
  // Ustad pengampu boleh melihat tautan kelasnya sendiri (aturan di src/lib/data/tautan.ts).
  linkMeeting: string | null;
  mulaiPada: string;
  selesaiPada: string;
  durasiMenit: number;
  kapasitas: number;
  // Kursi terisi = menunggu + disetujui, sama dengan katalog.
  terisi: number;
  menunggu: number;
  peserta: PesertaJadwal[];
  status: StatusKelas;
  sedangBerlangsung: boolean;
  sudahBerakhir: boolean;
};

export type JadwalPekanUstad = {
  pekan: PekanWib;
  kelas: KelasJadwalUstad[];
  // Kelas pertama sesudah pekan ini yang belum selesai; untuk tombol "Lihat pekan itu".
  berikutnya: { id: string; judul: string; mulaiPada: string } | null;
};

// Jadwal mengajar satu ustad dalam satu pekan (WIB), urut waktu mulai. Kelas yang sudah
// berakhir di pekan itu tetap ikut (ditandai sudahBerakhir) agar pekan terlihat utuh.
export async function jadwalMengajarPekan(
  ustadId: string,
  tanggal: string | undefined,
  sekarang = Date.now(),
): Promise<JadwalPekanUstad> {
  const pekan = pekanWib(
    tanggal ?? kunciHari(new Date(sekarang).toISOString()),
  );
  const mulai = new Date(pekan.mulai);
  const selesai = new Date(pekan.selesai);

  const [baris, [lanjut]] = await Promise.all([
    db
      .select({
        id: kelas.id,
        judul: kelas.judul,
        mapelId: mapel.id,
        mapelNama: mapel.nama,
        mode: kelas.mode,
        platform: kelas.platform,
        linkMeeting: kelas.linkMeeting,
        mulaiPada: kelas.mulaiPada,
        durasiMenit: kelas.durasiMenit,
        kapasitas: kelas.kapasitas,
        status: kelas.status,
      })
      .from(kelas)
      .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
      .where(
        and(
          eq(kelas.ustadId, ustadId),
          gte(kelas.mulaiPada, mulai),
          lt(kelas.mulaiPada, selesai),
        ),
      )
      .orderBy(asc(kelas.mulaiPada)),
    db
      .select({ id: kelas.id, judul: kelas.judul, mulaiPada: kelas.mulaiPada })
      .from(kelas)
      .where(
        and(
          eq(kelas.ustadId, ustadId),
          gte(kelas.mulaiPada, selesai),
          ne(kelas.status, "selesai"),
        ),
      )
      .orderBy(asc(kelas.mulaiPada))
      .limit(1),
  ]);

  const daftar =
    baris.length === 0
      ? []
      : await db
          .select({
            id: pendaftaran.id,
            kelasId: pendaftaran.kelasId,
            status: pendaftaran.status,
            nama: users.nama,
            wilayah: muridProfiles.wilayah,
          })
          .from(pendaftaran)
          .innerJoin(muridProfiles, eq(pendaftaran.muridId, muridProfiles.id))
          .innerJoin(users, eq(muridProfiles.userId, users.id))
          .where(
            and(
              inArray(
                pendaftaran.kelasId,
                baris.map((b) => b.id),
              ),
              inArray(pendaftaran.status, ["menunggu", "disetujui"]),
            ),
          )
          .orderBy(asc(pendaftaran.dibuatPada));

  return {
    pekan,
    kelas: baris.map((b) => {
      const milik = daftar.filter((p) => p.kelasId === b.id);
      const awal = b.mulaiPada.getTime();
      const akhir = awal + b.durasiMenit * 60_000;
      return {
        id: b.id,
        judul: b.judul,
        mapel: { id: b.mapelId, nama: b.mapelNama },
        mode: b.mode,
        platform: b.platform,
        linkMeeting: b.linkMeeting,
        mulaiPada: b.mulaiPada.toISOString(),
        selesaiPada: new Date(akhir).toISOString(),
        durasiMenit: b.durasiMenit,
        kapasitas: b.kapasitas,
        terisi: milik.length,
        menunggu: milik.filter((p) => p.status === "menunggu").length,
        peserta: milik
          .filter((p) => p.status === "disetujui")
          .map((p) => ({
            pendaftaranId: p.id,
            nama: p.nama,
            wilayah: p.wilayah,
          })),
        status: b.status,
        sedangBerlangsung:
          b.status !== "selesai" && awal <= sekarang && sekarang < akhir,
        sudahBerakhir: b.status === "selesai" || akhir <= sekarang,
      };
    }),
    berikutnya: lanjut
      ? {
          id: lanjut.id,
          judul: lanjut.judul,
          mulaiPada: lanjut.mulaiPada.toISOString(),
        }
      : null,
  };
}
