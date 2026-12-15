import { z } from "zod";

// Query halaman Rekap admin (dan nanti GET /api/admin/rekap). Nilai yang tidak dikenal
// dikembalikan ke bawaan, jadi tautan lama atau ketikan salah tetap membuka halaman.
export const skemaQueryRekap = z.object({
  // "YYYY-MM" (bulan jadwal kelas) atau "semua".
  periode: z
    .string()
    .regex(/^(\d{4}-(0[1-9]|1[0-2])|semua)$/)
    .catch("semua"),
  // id profil ustad, atau "semua".
  ustad: z.string().trim().min(1).max(64).catch("semua"),
  cara: z.enum(["semua", "rumah", "online"]).catch("semua"),
});

export type SaringRekap = z.infer<typeof skemaQueryRekap>;
