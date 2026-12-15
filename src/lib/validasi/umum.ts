import { z } from "zod";

// Aturan isian yang sama untuk data ustad dan murid di Panel Admin.

export const skemaNama = z
  .string()
  .trim()
  .min(3, "Tulis nama lengkap, minimal 3 huruf.")
  .max(100, "Nama paling banyak 100 huruf.");

// Boleh kosong; bila diisi harus nomor HP Indonesia (spasi dan tanda minus diabaikan).
export const skemaTelepon = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || /^(\+62|62|0)8\d{7,12}$/.test(v.replace(/[\s-]/g, "")),
    "Nomor WhatsApp diawali 08 atau +62, mis. 0812 3456 7890.",
  );

export const skemaWilayah = z
  .string()
  .trim()
  .min(3, "Tulis wilayah, mis. Depok.")
  .max(100, "Wilayah paling banyak 100 huruf.");

export const skemaEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email("Tulis email yang benar, mis. nama@gmail.com.")
  .max(254, "Email terlalu panjang.");

// Query daftar ustad/murid di API admin.
export const skemaQueryDataAdmin = z.object({
  status: z.enum(["semua", "aktif", "nonaktif"]).default("semua"),
  cari: z.string().trim().max(100).optional(),
});

// Body PATCH /api/admin/{ustad|murid}/:id/status.
export const skemaStatusAktif = z.object({ aktif: z.boolean() });
