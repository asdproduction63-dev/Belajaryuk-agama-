import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { users, type Peran } from "@/db/schema";
import { auth } from "@/lib/auth";

// Data akun yang boleh sampai ke browser (menu akun di header): akun pemilik sesi sendiri.
export type AkunRingkas = {
  nama: string;
  email: string;
  peran: Peran;
  wajibGantiPassword: boolean;
};

// Akun yang sedang masuk, untuk navigasi. Membaca cookie, jadi pemanggilnya harus di dalam
// <Suspense>. Peran dibaca ulang dari database, sama dengan penggunaSaatIni().
export async function akunSaatIni(): Promise<AkunRingkas | null> {
  const sesi = await auth.api.getSession({ headers: await headers() });
  if (!sesi) return null;
  const [u] = await db
    .select({
      nama: users.nama,
      email: users.email,
      peran: users.role,
      wajibGantiPassword: users.wajibGantiPassword,
    })
    .from(users)
    .where(eq(users.id, sesi.user.id));
  return u ?? null;
}
