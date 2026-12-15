import { z } from "zod";

// Body POST /api/ustad/pendaftaran/:id/keputusan. Batas alasan sama dengan check
// pendaftaran_alasan_ditolak_valid di database dan form tolak di Panel Ustad.
export const skemaKeputusan = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("setujui") }),
  z.object({
    aksi: z.literal("tolak"),
    alasan: z
      .string({ error: "Tulis alasan penolakan." })
      .trim()
      .min(
        5,
        "Tulis alasan singkat, minimal 5 huruf, agar murid tahu langkah berikutnya.",
      )
      .max(300, "Alasan paling banyak 300 huruf."),
  }),
  // Mengembalikan keputusan ke "menunggu", hanya sebentar setelah keputusan dibuat.
  z.object({ aksi: z.literal("batalkan") }),
]);

export type DataKeputusan = z.infer<typeof skemaKeputusan>;

export const MENIT_BOLEH_BATAL = 15;

export const skemaQueryPendaftaranMasuk = z.object({
  status: z
    .enum(["menunggu", "disetujui", "ditolak", "semua"])
    .default("menunggu"),
  kelas: z.string().trim().min(1).max(100).optional(),
});

// GET /api/ustad/murid: filter daftar murid per kelas.
export const skemaQueryMuridUstad = z.object({
  kelas: z.string().trim().min(1).max(100).optional(),
  status: z
    .enum(["semua", "menunggu", "disetujui", "ditolak", "selesai"])
    .default("semua"),
  // Cari nama atau wilayah murid.
  cari: z
    .string()
    .trim()
    .max(100, "Kata pencarian paling banyak 100 huruf.")
    .optional(),
});

// GET /api/admin/pendaftaran dan halaman Pendaftaran di Panel Admin.
export const skemaQueryPendaftaranAdmin = z.object({
  status: z
    .enum(["menunggu", "disetujui", "ditolak", "semua"])
    .catch("menunggu"),
  cara: z.enum(["semua", "rumah", "online"]).catch("semua"),
  cari: z.string().trim().max(100).optional().catch(undefined),
});
