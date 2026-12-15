import { z } from "zod";

// Aturan mapel yang diisi admin. Mapel hanya dua tingkat: mapel utama dan sub-mapelnya.
export const skemaMapel = z.object({
  nama: z
    .string()
    .trim()
    .min(2, "Tulis nama mapel, minimal 2 huruf.")
    .max(60, "Nama mapel paling banyak 60 huruf."),
  // "" = mapel utama; selain itu id mapel utama yang menjadi induknya.
  indukId: z.string(),
  deskripsi: z
    .string()
    .trim()
    .min(10, "Tulis deskripsi singkat, minimal 10 huruf.")
    .max(200, "Deskripsi paling banyak 200 huruf."),
  ikon: z.string().trim().max(30, "Penanda paling banyak 30 huruf."),
});

export type DataMapel = z.infer<typeof skemaMapel>;

// Id mapel dari namanya, mis. "Sirah Nabawiyah" -> "sirah-nabawiyah".
export const idMapelDariNama = (nama: string) =>
  nama
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
