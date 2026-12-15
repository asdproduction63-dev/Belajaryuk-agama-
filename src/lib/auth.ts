import "server-only";

import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import {
  akunAuth,
  muridProfiles,
  sesiAuth,
  users,
  verifikasiAuth,
} from "@/db/schema";

// Login email & password (PRD R1). Akun dibuat admin atau lewat seed (npm run db:seed),
// jadi pendaftaran mandiri dimatikan: peran dan profil tidak boleh dipilih sendiri.
export const auth = betterAuth({
  appName: "Akademi Islam",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  // Alamat lain yang boleh mengirim permintaan login selain BETTER_AUTH_URL, dipisah koma
  // (mis. dev server di port lain). Kosong = hanya BETTER_AUTH_URL.
  trustedOrigins: (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { users, sesiAuth, akunAuth, verifikasiAuth },
  }),
  // Tabel users sudah ada sebelum auth dipasang; kolomnya dipetakan ke nama Better Auth.
  user: {
    modelName: "users",
    fields: {
      name: "nama",
      emailVerified: "emailTerverifikasi",
      image: "foto",
      createdAt: "dibuatPada",
      updatedAt: "diperbaruiPada",
    },
    additionalFields: {
      role: { type: "string", input: false },
      wajibGantiPassword: { type: "boolean", input: false },
    },
  },
  session: {
    modelName: "sesiAuth",
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  account: { modelName: "akunAuth" },
  verification: { modelName: "verifikasiAuth" },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
  },
  advanced: { database: { generateId: "uuid" } },
  rateLimit: { enabled: true, window: 60, max: 30 },
  databaseHooks: {
    session: {
      create: {
        // PRD R3: murid yang dinonaktifkan admin tidak bisa masuk. Sesi lamanya dicabut saat
        // dinonaktifkan (ubahStatusMuridDb); di sini sesi baru ditolak.
        before: async (sesi) => {
          const [murid] = await db
            .select({ aktif: muridProfiles.statusAktif })
            .from(muridProfiles)
            .where(eq(muridProfiles.userId, sesi.userId));
          if (murid && !murid.aktif) {
            throw new APIError("FORBIDDEN", {
              code: "AKUN_NONAKTIF",
              message: "Akun ini sedang dinonaktifkan admin.",
            });
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});
