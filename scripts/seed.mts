// Data awal wajib Akademi Islam (PRD R2 dan bagian Tech Stack): akun admin bawaan, daftar
// mapel resmi, dan tarif transport. Jalankan setelah migrasi: npm run db:siapkan
// (= db:migrate lalu db:seed). Aman dijalankan berulang: hanya mengisi yang belum ada, tidak
// pernah menimpa perubahan admin (nama mapel, tarif, atau password yang sudah diganti).
//
// Admin bawaan: admin123@gmail.com, password demoagama (PRD), wajib diganti setelah masuk
// pertama. Untuk server sungguhan, isi ADMIN_PASSWORD_AWAL di environment agar password awal
// tidak memakai nilai yang tertulis di PRD.
import nextEnv from "@next/env";
import pg from "pg";
import { hashPassword } from "better-auth/crypto";
import { mapelAwal } from "../src/db/data-awal/mapel.ts";

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) {
  console.error("DATABASE_URL_UNPOOLED belum diatur di .env.local.");
  process.exit(1);
}

const ADMIN_EMAIL = "admin123@gmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD_AWAL || "demoagama";
const TARIF_PER_KM_AWAL = "15000";

const klien = new pg.Client({ connectionString: url });
await klien.connect();
try {
  await klien.query("begin");

  // 1. Mapel: induk dulu, baru sub-mapel, supaya induk_id selalu terpenuhi. Baris yang id-nya
  //    atau namanya sudah ada dilewati, jadi mapel yang diubah admin tetap seperti adanya.
  const urut = [...mapelAwal].sort(
    (a, b) => Number(a.indukId !== null) - Number(b.indukId !== null),
  );
  let mapelBaru = 0;
  for (const m of urut) {
    const r = await klien.query(
      `insert into mapel (id, nama, induk_id, deskripsi, ikon, urutan)
       values ($1, $2, $3, $4, $5, $6)
       on conflict do nothing`,
      [m.id, m.nama, m.indukId, m.deskripsi, m.ikon, mapelAwal.indexOf(m)],
    );
    mapelBaru += r.rowCount ?? 0;
  }
  console.log(
    `Mapel: ${mapelBaru} baru, ${mapelAwal.length - mapelBaru} sudah ada.`,
  );

  // 2. Tarif transport per km (juga diisi migrasi 0005; di sini untuk database yang
  //    barisnya terhapus).
  const tarif = await klien.query(
    `insert into pengaturan (kunci, nilai, keterangan)
     values ('tarif_per_km', $1, 'Tarif transport kelas privat di rumah, Rupiah per km.')
     on conflict (kunci) do nothing`,
    [TARIF_PER_KM_AWAL],
  );
  if (tarif.rowCount) {
    // Riwayat tarif dimulai dari tarif awal ini (lihat tabel riwayat_tarif_transport).
    await klien.query(
      "insert into riwayat_tarif_transport (tarif_per_km) values ($1)",
      [Number(TARIF_PER_KM_AWAL)],
    );
  }
  console.log(
    tarif.rowCount
      ? `Tarif transport diisi: Rp${TARIF_PER_KM_AWAL}/km.`
      : "Tarif transport sudah ada; tidak diubah.",
  );

  // 3. Admin bawaan beserta password email-nya (hash scrypt Better Auth).
  const { rows } = await klien.query(
    `insert into users (nama, email, role, email_terverifikasi, wajib_ganti_password)
     values ('Admin', $1, 'admin', true, true)
     on conflict (email) do update set role = 'admin', diperbarui_pada = now()
     returning id`,
    [ADMIN_EMAIL],
  );
  const akun = await klien.query(
    `insert into akun_auth (user_id, account_id, provider_id, password)
     values ($1, $1, 'credential', $2)
     on conflict (provider_id, account_id) do nothing`,
    [rows[0].id, await hashPassword(ADMIN_PASSWORD)],
  );
  console.log(
    akun.rowCount
      ? `Admin bawaan dibuat: ${ADMIN_EMAIL} (wajib ganti password setelah masuk).`
      : `Admin bawaan sudah ada: ${ADMIN_EMAIL}; password tidak diubah.`,
  );

  await klien.query("commit");
} catch (galat) {
  await klien.query("rollback");
  console.error(
    "Seed dibatalkan, tidak ada yang diubah:",
    (galat as Error).message,
  );
  process.exitCode = 1;
} finally {
  await klien.end();
}
