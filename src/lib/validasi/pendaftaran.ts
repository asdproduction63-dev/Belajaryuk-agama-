import { z } from "zod";

// Dipakai form (browser) dan nanti juga oleh server action/API pendaftaran.
export const BATAS_CATATAN = 500;

export const skemaPendaftaran = z.object({
  kelasId: z.string().min(1),
  catatan: z
    .string()
    .trim()
    .max(BATAS_CATATAN, `Catatan maksimal ${BATAS_CATATAN} karakter.`),
  setujuBiaya: z.literal(true, {
    error: "Centang dulu untuk menyetujui tarif kelas ini.",
  }),
});

export type DataPendaftaran = z.infer<typeof skemaPendaftaran>;

// Body API: selain isi form, klien mengirim angka biaya yang dilihat & disetujui murid.
// Server menghitung ulang; bila berbeda (tarif berubah / rumah dipindah) pendaftaran ditolak
// agar murid tidak pernah terikat pada biaya yang belum ia lihat.
export const skemaKirimPendaftaran = skemaPendaftaran.extend({
  biayaDisetujui: z.object({
    tarifKelas: z.number().int().min(0),
    // null untuk kelas online (tanpa transport).
    transport: z.number().int().min(0).nullable(),
  }),
});

export type DataKirimPendaftaran = z.infer<typeof skemaKirimPendaftaran>;
