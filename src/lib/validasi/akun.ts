import { z } from "zod";

export const MIN_PASSWORD = 8;
export const MAKS_PASSWORD = 128;

// Password yang terlalu mudah ditebak, termasuk password awal admin di PRD (demoagama) yang
// diketahui banyak orang. Dibandingkan tanpa membedakan huruf besar/kecil.
const PASSWORD_TERLALU_UMUM = new Set([
  "demoagama",
  "password",
  "password1",
  "12345678",
  "123456789",
  "1234567890",
  "87654321",
  "11111111",
  "00000000",
  "qwertyui",
  "qwerty123",
  "bismillah",
  "admin123",
  "akademiislam",
]);

export const pesanPasswordUmum =
  "Password ini terlalu mudah ditebak. Pilih password lain, mis. gabungan beberapa kata.";

export function passwordTerlaluUmum(password: string) {
  return PASSWORD_TERLALU_UMUM.has(password.trim().toLowerCase());
}

// Dicek di server (perlu email pengguna): password tidak boleh sama dengan email atau
// bagian sebelum @.
export function passwordSamaDenganEmail(password: string, email: string) {
  const p = password.trim().toLowerCase();
  const e = email.trim().toLowerCase();
  return p === e || p === e.split("@")[0];
}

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
  .refine((d) => !passwordTerlaluUmum(d.passwordBaru), {
    path: ["passwordBaru"],
    message: pesanPasswordUmum,
  })
  .refine((d) => d.ulangiPassword === d.passwordBaru, {
    path: ["ulangiPassword"],
    message: "Ketikan ulang belum sama dengan password baru.",
  });

export type IsianGantiPassword = z.infer<typeof skemaGantiPassword>;
