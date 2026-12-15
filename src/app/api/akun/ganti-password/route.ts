import { eq } from "drizzle-orm";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { auth } from "@/lib/auth";
import { penggunaSaatIni } from "@/lib/sesi";
import {
  passwordSamaDenganEmail,
  skemaGantiPassword,
} from "@/lib/validasi/akun";

const tanpaCache = { "Cache-Control": "private, no-store" };
const galat = (
  status: number,
  kode: string,
  pesan: string,
  rincian?: Record<string, string[]>,
) =>
  Response.json(
    { error: { kode, pesan, ...(rincian && { rincian }) } },
    { status, headers: tanpaCache },
  );

const berandaPeran = {
  admin: "/panel-admin",
  ustad: "/panel-ustad",
  murid: "/kelas-saya",
} as const;

// POST /api/akun/ganti-password { passwordLama, passwordBaru, ulangiPassword }
// Mengganti password pengguna yang sedang masuk, mencabut sesi di perangkat lain, lalu
// menghapus tanda wajib_ganti_password (admin bawaan baru bisa membuka Panel Admin setelah ini).
// 200 { data: { beranda } } | 400 parameter_tidak_valid / password_lama_salah | 401 belum_masuk
// | 429 terlalu_sering.
export async function POST(request: Request) {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) {
    return galat(401, "belum_masuk", "Silakan masuk terlebih dahulu.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galat(400, "parameter_tidak_valid", "Isi permintaan harus JSON.");
  }
  const hasil = skemaGantiPassword.safeParse(body);
  if (!hasil.success) {
    return galat(
      400,
      "parameter_tidak_valid",
      "Periksa lagi isian password.",
      hasil.error.flatten().fieldErrors as Record<string, string[]>,
    );
  }

  const sesi = await auth.api.getSession({ headers: await headers() });
  if (
    sesi &&
    passwordSamaDenganEmail(hasil.data.passwordBaru, sesi.user.email)
  ) {
    const pesan = "Password tidak boleh sama dengan email Anda.";
    return galat(400, "parameter_tidak_valid", pesan, {
      passwordBaru: [pesan],
    });
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: hasil.data.passwordLama,
        newPassword: hasil.data.passwordBaru,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch (e) {
    if (e instanceof APIError) {
      if (e.statusCode === 429) {
        return galat(
          429,
          "terlalu_sering",
          "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
        );
      }
      if (e.body?.code === "INVALID_PASSWORD") {
        return galat(
          400,
          "password_lama_salah",
          "Password yang sekarang tidak cocok.",
          {
            passwordLama: ["Password yang sekarang tidak cocok."],
          },
        );
      }
      return galat(
        400,
        "password_ditolak",
        "Password baru tidak bisa dipakai. Coba password lain.",
      );
    }
    throw e;
  }

  await db
    .update(users)
    .set({ wajibGantiPassword: false, diperbaruiPada: new Date() })
    .where(eq(users.id, pengguna.userId));

  return Response.json(
    { data: { beranda: berandaPeran[pengguna.peran] } },
    { headers: tanpaCache },
  );
}
