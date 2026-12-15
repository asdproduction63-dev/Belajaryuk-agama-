import { z } from "zod";

// Titik peta (derajat desimal). z.number() menolak NaN dan Infinity.
export const skemaTitik = z.object({
  lat: z
    .number()
    .min(-90, "Lintang tidak valid.")
    .max(90, "Lintang tidak valid."),
  lng: z
    .number()
    .min(-180, "Bujur tidak valid.")
    .max(180, "Bujur tidak valid."),
});

// Body PUT /api/murid/lokasi-rumah. lokasi null = hapus tanda rumah.
export const skemaLokasiRumah = z.object({
  alamat: z.string().trim().max(500, "Alamat maksimal 500 karakter."),
  lokasi: skemaTitik.nullable(),
});

export type DataLokasiRumah = z.infer<typeof skemaLokasiRumah>;

// Body POST /api/transport/hitung. rumah kosong = pakai titik rumah tersimpan (perlu login).
export const skemaHitungTransport = z.object({
  ustadId: z.string().trim().min(1).max(100),
  mapelId: z.string().trim().min(1).max(60).optional(),
  rumah: skemaTitik.optional(),
});
