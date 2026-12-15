import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL belum diatur. Isi .env.local (koneksi pooled Neon), lihat README bagian Database.",
  );
}

// Satu pool per proses; di mode dev, simpan di globalThis agar hot reload tidak membuka pool baru.
const globalUntukDb = globalThis as unknown as { poolAkademi?: Pool };
const pool = globalUntukDb.poolAkademi ?? new Pool({ connectionString: url, max: 5 });
if (process.env.NODE_ENV !== "production") globalUntukDb.poolAkademi = pool;

export const db = drizzle(pool, { schema, casing: "snake_case" });
export { schema };
