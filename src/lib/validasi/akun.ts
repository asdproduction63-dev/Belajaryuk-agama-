import { z } from "zod";

export const MIN_PASSWORD = 8;
export const MAKS_PASSWORD = 128;

// Ganti password (wajib untuk admin bawaan dan akun buatan admin, PRD R2). Dipakai form di
// browser dan endpoint POST /api/akun/ganti-password, jadi pesannya sama.
export const skemaGantiPassword = z
  .object({
    passwordLama: z.string().min(1, "Isi password yang sekarang."),
    passwordBaru: z
      .string()
      .min(MIN_PASSWORD, `Password baru minimal ${MIN_PASSWORD} karakter.`)
      .max(
        MAKS_PASSWORD,
        `Password baru paling banyak ${MAKS_PASSWORD} karakter.`,
      ),
    ulangiPassword: z.string().min(1, "Ketik ulang password baru."),
  })
  .refine((d) => d.passwordBaru !== d.passwordLama, {
    path: ["passwordBaru"],
    message: "Password baru harus berbeda dari password yang sekarang.",
  })
  .refine((d) => d.ulangiPassword === d.passwordBaru, {
    path: ["ulangiPassword"],
    message: "Ketikan ulang belum sama dengan password baru.",
  });

export type IsianGantiPassword = z.infer<typeof skemaGantiPassword>;
