// Mengisi ustad CONTOH (fiktif) beserta mapel & tarifnya, atau menghapusnya (--hapus).
// Semua baris contoh dikenali dari email berakhiran @contoh.test, jadi aman dihapus tanpa
// menyentuh data asli. Butuh tabel mapel sudah terisi (npm run db:seed).
// Tiap ustad contoh juga mendapat akun uji untuk masuk: ustad.contoh1@contoh.test dst.,
// password uji demoagama. Hanya untuk pengembangan; password yang sudah ada tidak ditimpa.
// Juga dua akun murid uji: murid.contoh1@contoh.test dan murid.contoh2@contoh.test, dengan
// password uji yang sama, untuk mencoba pendaftaran kelas dan ruang kelas dari sisi murid.
//   npm run db:seed:contoh        → isi/perbarui
//   npm run db:seed:hapus-contoh  → hapus semua ustad contoh
import nextEnv from "@next/env";
import pg from "pg";
import { hashPassword } from "better-auth/crypto";
import { ustadContoh } from "../src/db/data-awal/ustad-contoh.ts";

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) {
  console.error("DATABASE_URL_UNPOOLED belum diatur di .env.local.");
  process.exit(1);
}

const DOMAIN_CONTOH = "@contoh.test";
const PASSWORD_UJI = "demoagama";
const hapus = process.argv.includes("--hapus");
const klien = new pg.Client({ connectionString: url });
await klien.connect();
try {
  await klien.query("begin");
  if (hapus) {
    // Profil & ampuan ikut terhapus (cascade). Kelas milik ustad contoh harus dihapus dulu.
    const r = await klien.query("delete from users where email like $1", [
      `%${DOMAIN_CONTOH}`,
    ]);
    console.log(`Ustad contoh dihapus: ${r.rowCount} akun.`);
  } else {
    for (const [i, u] of ustadContoh.entries()) {
      const userId = `contoh-user-${u.id}`;
      const profilId = `contoh-${u.id}`;
      await klien.query(
        `insert into users (id, nama, email, role) values ($1, $2, $3, 'ustad')
         on conflict (id) do update set nama = excluded.nama, email = excluded.email,
           role = 'ustad', diperbarui_pada = now()`,
        [userId, u.nama, `ustad.contoh${i + 1}${DOMAIN_CONTOH}`],
      );
      await klien.query(
        // Koordinat contoh berupa titik perkiraan wilayah, bukan alamat sungguhan.
        `insert into ustad_profiles (id, user_id, bio, wilayah, latitude, longitude)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (id) do update set bio = excluded.bio, wilayah = excluded.wilayah,
           latitude = excluded.latitude, longitude = excluded.longitude,
           status_aktif = true, diperbarui_pada = now()`,
        [
          profilId,
          userId,
          `[Data contoh] ${u.bio}`,
          u.wilayah,
          u.lokasi.lat,
          u.lokasi.lng,
        ],
      );
      await klien.query(
        `insert into akun_auth (user_id, account_id, provider_id, password)
         values ($1, $1, 'credential', $2)
         on conflict (provider_id, account_id) do nothing`,
        [userId, await hashPassword(PASSWORD_UJI)],
      );
      // Ampuan disamakan persis dengan data awal: hapus lalu isi ulang.
      await klien.query("delete from ustad_mapel where ustad_id = $1", [
        profilId,
      ]);
      for (const a of u.mengampu) {
        await klien.query(
          "insert into ustad_mapel (ustad_id, mapel_id, mode, tarif_per_sesi) values ($1, $2, $3, $4)",
          [profilId, a.mapelId, a.mode, a.tarifPerSesi],
        );
      }
    }
    // Murid uji. Alamatnya titik perkiraan wilayah, bukan alamat sungguhan.
    const muridUji = [
      {
        nama: "Murid Contoh 1",
        wilayah: "Kebayoran Baru, Jakarta Selatan",
        lat: -6.2433,
        lng: 106.7998,
      },
      {
        nama: "Murid Contoh 2",
        wilayah: "Tebet, Jakarta Selatan",
        lat: -6.2259,
        lng: 106.8582,
      },
    ];
    for (const [i, m] of muridUji.entries()) {
      const userId = `contoh-murid-${i + 1}`;
      await klien.query(
        `insert into users (id, nama, email, role) values ($1, $2, $3, 'murid')
         on conflict (id) do update set nama = excluded.nama, email = excluded.email,
           role = 'murid', diperbarui_pada = now()`,
        [userId, m.nama, `murid.contoh${i + 1}${DOMAIN_CONTOH}`],
      );
      await klien.query(
        `insert into murid_profiles (user_id, alamat, wilayah, latitude, longitude)
         values ($1, $2, $3, $4, $5)
         on conflict (user_id) do update set alamat = excluded.alamat,
           wilayah = excluded.wilayah, latitude = excluded.latitude,
           longitude = excluded.longitude, status_aktif = true, diperbarui_pada = now()`,
        [userId, `[Data contoh] ${m.wilayah}`, m.wilayah, m.lat, m.lng],
      );
      await klien.query(
        `insert into akun_auth (user_id, account_id, provider_id, password)
         values ($1, $1, 'credential', $2)
         on conflict (provider_id, account_id) do nothing`,
        [userId, await hashPassword(PASSWORD_UJI)],
      );
    }
    console.log(`Murid uji terisi: ${muridUji.length} akun.`);
    console.log(
      `Ustad contoh terisi: ${ustadContoh.length} akun beserta mapel, tarif, dan password uji.`,
    );
  }
  await klien.query("commit");
  console.log(
    "Catatan: data katalog di-cache aplikasi hingga 1 jam; restart server dev untuk melihatnya segera.",
  );
} catch (galat) {
  await klien.query("rollback");
  console.error("Seed dibatalkan:", (galat as Error).message);
  process.exitCode = 1;
} finally {
  await klien.end();
}
