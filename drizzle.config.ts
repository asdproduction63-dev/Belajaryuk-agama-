import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Baca .env.local seperti Next.js, supaya drizzle-kit memakai kredensial yang sama.
loadEnvConfig(process.cwd());

// Migrasi wajib lewat koneksi langsung (tanpa -pooler); pooler PgBouncer tidak cocok untuk DDL.
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) {
  throw new Error("DATABASE_URL_UNPOOLED belum diatur di .env.local (koneksi langsung Neon).");
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
