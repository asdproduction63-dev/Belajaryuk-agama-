import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  customType,
  check,
  index,
  integer,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Kolom waktu standar PRD: semua tabel punya dibuat_pada & diperbarui_pada (timestamptz).
const kolomWaktu = {
  dibuatPada: timestamp("dibuat_pada", { withTimezone: true })
    .notNull()
    .defaultNow(),
  diperbaruiPada: timestamp("diperbarui_pada", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// UUID dibuat oleh Postgres, jadi insert lewat SQL biasa (seed, admin) juga mendapat id.
const idAcak = sql`gen_random_uuid()::text`;

export const PERAN = ["admin", "ustad", "murid"] as const;
export type Peran = (typeof PERAN)[number];

export const MODE_MENGAJAR = ["online", "offline", "keduanya"] as const;
export type ModeMengajar = (typeof MODE_MENGAJAR)[number];

// Akun login semua pengguna. Kolom inti mengikuti tabel user Better Auth (dipetakan ke nama
// Indonesia saat auth dipasang); password TIDAK disimpan di sini melainkan di tabel akun auth.
export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey().default(idAcak),
    nama: text("nama").notNull(),
    email: text("email").notNull().unique(),
    emailTerverifikasi: boolean("email_terverifikasi").notNull().default(false),
    foto: text("foto"),
    role: text("role").$type<Peran>().notNull().default("murid"),
    noHp: text("no_hp"),
    wajibGantiPassword: boolean("wajib_ganti_password")
      .notNull()
      .default(false),
    ...kolomWaktu,
  },
  (t) => [
    check("users_role_valid", sql`${t.role} in ('admin', 'ustad', 'murid')`),
    // Sama dengan skemaEmail di src/lib/validasi/umum.ts: disimpan huruf kecil tanpa spasi,
    // sehingga email unik tanpa membedakan huruf besar/kecil.
    check(
      "users_email_valid",
      sql`${t.email} = lower(btrim(${t.email})) and length(${t.email}) <= 254 and ${t.email} ~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$'`,
    ),
    // Sama dengan skemaNama: 3 sampai 100 huruf setelah spasi tepi dibuang.
    check("users_nama_valid", sql`length(btrim(${t.nama})) between 3 and 100`),
    // Sama dengan skemaTelepon setelah rapikanTelepon: nomor HP Indonesia tanpa spasi/minus.
    check(
      "users_no_hp_valid",
      sql`${t.noHp} is null or ${t.noHp} ~ '^(\\+62|62|0)8[0-9]{7,12}$'`,
    ),
  ],
);

// Tabel milik Better Auth (lihat src/lib/auth.ts). Nama properti mengikuti nama bawaan
// Better Auth agar tidak perlu dipetakan satu per satu; kolom tetap snake_case.
// Sesi login: satu baris per perangkat yang sedang masuk. Token disimpan di cookie httpOnly.
export const sesiAuth = pgTable(
  "sesi_auth",
  {
    id: text("id").primaryKey().default(idAcak),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sesi_auth_user_id_idx").on(t.userId)],
);

// Cara masuk sebuah akun. Untuk email & password: provider_id = 'credential' dan password
// berisi hash (scrypt), tidak pernah teks asli.
export const akunAuth = pgTable(
  "akun_auth",
  {
    id: text("id").primaryKey().default(idAcak),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("akun_auth_user_id_idx").on(t.userId),
    uniqueIndex("akun_auth_provider_unik").on(t.providerId, t.accountId),
  ],
);

// Token sementara Better Auth (mis. reset password).
export const verifikasiAuth = pgTable(
  "verifikasi_auth",
  {
    id: text("id").primaryKey().default(idAcak),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("verifikasi_auth_identifier_idx").on(t.identifier)],
);

// Data tambahan khusus ustad (satu profil per akun).
export const ustadProfiles = pgTable(
  "ustad_profiles",
  {
    id: text("id").primaryKey().default(idAcak),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    bio: text("bio").notNull().default(""),
    // Alamat lengkap & koordinat hanya untuk hitung jarak; tidak ditampilkan di katalog publik.
    alamat: text("alamat").notNull().default(""),
    // Tambahan di luar PRD: wilayah umum (kota/kecamatan) yang aman ditampilkan di katalog.
    wilayah: text("wilayah").notNull().default(""),
    latitude: real("latitude"),
    longitude: real("longitude"),
    statusAktif: boolean("status_aktif").notNull().default(true),
    ...kolomWaktu,
  },
  (t) => [
    check(
      "ustad_latitude_valid",
      sql`${t.latitude} is null or ${t.latitude} between -90 and 90`,
    ),
    check(
      "ustad_longitude_valid",
      sql`${t.longitude} is null or ${t.longitude} between -180 and 180`,
    ),
    // Titik lokasi harus lengkap (keduanya terisi) atau belum ada sama sekali.
    check(
      "ustad_koordinat_lengkap",
      sql`(${t.latitude} is null) = (${t.longitude} is null)`,
    ),
  ],
);

// Mapel yang diampu ustad beserta cara mengajar dan tarif per sesi (Rupiah).
export const ustadMapel = pgTable(
  "ustad_mapel",
  {
    id: text("id").primaryKey().default(idAcak),
    ustadId: text("ustad_id")
      .notNull()
      .references(() => ustadProfiles.id, { onDelete: "cascade" }),
    mapelId: text("mapel_id")
      .notNull()
      .references(() => mapel.id, { onDelete: "restrict" }),
    mode: text("mode").$type<ModeMengajar>().notNull(),
    tarifPerSesi: integer("tarif_per_sesi").notNull(),
    ...kolomWaktu,
  },
  (t) => [
    unique("ustad_mapel_unik").on(t.ustadId, t.mapelId),
    index("ustad_mapel_mapel_id_idx").on(t.mapelId),
    check(
      "ustad_mapel_mode_valid",
      sql`${t.mode} in ('online', 'offline', 'keduanya')`,
    ),
    check("ustad_mapel_tarif_valid", sql`${t.tarifPerSesi} >= 0`),
  ],
);

// Data tambahan khusus murid (satu profil per akun). Titik rumah dipakai hitung transport.
export const muridProfiles = pgTable(
  "murid_profiles",
  {
    id: text("id").primaryKey().default(idAcak),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    alamat: text("alamat").notNull().default(""),
    // Tambahan di luar PRD: wilayah umum (kecamatan, kota) yang dilihat ustad pengampu dan
    // admin di daftar murid, tanpa membuka alamat lengkap.
    wilayah: text("wilayah").notNull().default(""),
    latitude: real("latitude"),
    longitude: real("longitude"),
    namaWali: text("nama_wali"),
    // PRD R3: admin bisa menonaktifkan murid. Murid nonaktif tidak bisa masuk dan mendaftar
    // kelas; riwayat pendaftarannya tetap tersimpan.
    statusAktif: boolean("status_aktif").notNull().default(true),
    ...kolomWaktu,
  },
  (t) => [
    check(
      "murid_latitude_valid",
      sql`${t.latitude} is null or ${t.latitude} between -90 and 90`,
    ),
    check(
      "murid_longitude_valid",
      sql`${t.longitude} is null or ${t.longitude} between -180 and 180`,
    ),
    check(
      "murid_koordinat_lengkap",
      sql`(${t.latitude} is null) = (${t.longitude} is null)`,
    ),
  ],
);

export const MODE_KELAS = [
  "online_grup",
  "privat_online",
  "privat_offline",
] as const;
export type ModeKelas = (typeof MODE_KELAS)[number];
// ruang_kelas: ruang video di dalam web Belajar Yuk (Agora), tanpa tautan luar.
export const PLATFORM = ["zoom", "google_meet", "ruang_kelas"] as const;
export type Platform = (typeof PLATFORM)[number];
export const STATUS_KELAS = ["dibuka", "penuh", "selesai"] as const;
export type StatusKelas = (typeof STATUS_KELAS)[number];

// Kelas yang dibuka. Jadwal = mulai_pada + durasi_menit. Jumlah kursi terisi dihitung dari
// pendaftaran yang disetujui/menunggu, tidak disimpan di sini agar tidak bisa berselisih.
export const kelas = pgTable(
  "kelas",
  {
    id: text("id").primaryKey().default(idAcak),
    mapelId: text("mapel_id")
      .notNull()
      .references(() => mapel.id, { onDelete: "restrict" }),
    ustadId: text("ustad_id")
      .notNull()
      .references(() => ustadProfiles.id, { onDelete: "restrict" }),
    judul: text("judul").notNull(),
    mode: text("mode").$type<ModeKelas>().notNull(),
    // Kosong untuk kelas privat di rumah.
    platform: text("platform").$type<Platform>(),
    // Hanya diberikan ke murid yang pendaftarannya disetujui.
    linkMeeting: text("link_meeting"),
    mulaiPada: timestamp("mulai_pada", { withTimezone: true }).notNull(),
    durasiMenit: integer("durasi_menit").notNull(),
    kapasitas: integer("kapasitas").notNull(),
    status: text("status").$type<StatusKelas>().notNull().default("dibuka"),
    ...kolomWaktu,
  },
  (t) => [
    index("kelas_mulai_pada_idx").on(t.mulaiPada),
    index("kelas_mapel_id_idx").on(t.mapelId),
    // Jadwal mengajar per pekan di Panel Ustad: kelas milik satu ustad dalam rentang waktu.
    index("kelas_ustad_jadwal_idx").on(t.ustadId, t.mulaiPada),
    check(
      "kelas_mode_valid",
      sql`${t.mode} in ('online_grup', 'privat_online', 'privat_offline')`,
    ),
    check(
      "kelas_platform_valid",
      sql`${t.platform} is null or ${t.platform} in ('zoom', 'google_meet', 'ruang_kelas')`,
    ),
    check(
      "kelas_status_valid",
      sql`${t.status} in ('dibuka', 'penuh', 'selesai')`,
    ),
    check(
      "kelas_judul_valid",
      sql`char_length(btrim(${t.judul})) between 3 and 120`,
    ),
    check("kelas_durasi_valid", sql`${t.durasiMenit} > 0`),
    check("kelas_kapasitas_valid", sql`${t.kapasitas} >= 1`),
    // Kelas privat selalu untuk satu murid.
    check(
      "kelas_privat_satu_murid",
      sql`${t.mode} = 'online_grup' or ${t.kapasitas} = 1`,
    ),
    // Tautan meeting harus https dan sesuai platformnya; ruang_kelas tidak boleh punya tautan (sama dengan skemaTautanMeeting di
    // src/lib/validasi/kelas.ts), agar tidak ada tautan javascript:/http biasa/domain lain.
    check(
      "kelas_link_meeting_valid",
      sql`${t.linkMeeting} is null or (char_length(${t.linkMeeting}) <= 500 and (
        (${t.platform} = 'zoom' and ${t.linkMeeting} ~ '^https://([a-z0-9-]+\\.)*zoom\\.us/[^[:space:]]+$')
        or (${t.platform} = 'google_meet' and ${t.linkMeeting} ~ '^https://meet\\.google\\.com/[^[:space:]]+$')))`,
    ),
    // Kelas online wajib punya platform; kelas di rumah tidak memakai platform/tautan.
    check(
      "kelas_platform_sesuai_mode",
      sql`(${t.mode} = 'privat_offline' and ${t.platform} is null and ${t.linkMeeting} is null) or (${t.mode} <> 'privat_offline' and ${t.platform} is not null)`,
    ),
  ],
);

export const STATUS_PENDAFTARAN = [
  "menunggu",
  "disetujui",
  "ditolak",
  "selesai",
] as const;
export type StatusPendaftaran = (typeof STATUS_PENDAFTARAN)[number];

// Murid mendaftar kelas. Riwayat tetap tersimpan: kelas tidak bisa dihapus selama
// masih punya pendaftaran; akun murid yang dihapus ikut menghapus pendaftarannya.
export const pendaftaran = pgTable(
  "pendaftaran",
  {
    id: text("id").primaryKey().default(idAcak),
    kelasId: text("kelas_id")
      .notNull()
      .references(() => kelas.id, { onDelete: "restrict" }),
    muridId: text("murid_id")
      .notNull()
      .references(() => muridProfiles.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<StatusPendaftaran>()
      .notNull()
      .default("menunggu"),
    catatan: text("catatan").notNull().default(""),
    // Tambahan di luar PRD: alasan yang ditampilkan ke murid saat pendaftaran ditolak.
    alasanDitolak: text("alasan_ditolak"),
    // Pengguna (ustad pengampu atau admin) yang menyetujui atau menolak pendaftaran.
    disetujuiOleh: text("disetujui_oleh").references(() => users.id, {
      onDelete: "set null",
    }),
    // Tambahan di luar PRD: kapan pendaftaran disetujui atau ditolak; kosong selama menunggu.
    diputuskanPada: timestamp("diputuskan_pada", { withTimezone: true }),
    // Tambahan di luar PRD: biaya yang dikunci saat murid menyetujui rincian biaya.
    // tarif_kelas = tarif per sesi ustad saat mendaftar; tidak berubah walau ustad mengubah
    // tarifnya. Keduanya dijaga trigger pendaftaran_biaya_terkunci (lihat migrasi 0007).
    tarifKelas: integer("tarif_kelas").notNull(),
    biayaDisetujuiPada: timestamp("biaya_disetujui_pada", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
    ...kolomWaktu,
  },
  (t) => [
    // Satu murid hanya boleh punya satu pendaftaran aktif per kelas; setelah ditolak boleh daftar lagi.
    uniqueIndex("pendaftaran_aktif_unik")
      .on(t.kelasId, t.muridId)
      .where(sql`${t.status} in ('menunggu', 'disetujui')`),
    index("pendaftaran_murid_id_idx").on(t.muridId),
    index("pendaftaran_kelas_status_idx").on(t.kelasId, t.status),
    check(
      "pendaftaran_status_valid",
      sql`${t.status} in ('menunggu', 'disetujui', 'ditolak', 'selesai')`,
    ),
    check("pendaftaran_catatan_maks", sql`char_length(${t.catatan}) <= 500`),
    // Penolakan wajib beralasan (5–300 huruf, sama dengan form tolak di Panel Ustad).
    check(
      "pendaftaran_alasan_ditolak_valid",
      sql`(${t.status} <> 'ditolak' or char_length(btrim(coalesce(${t.alasanDitolak}, ''))) between 5 and 300) and (${t.alasanDitolak} is null or char_length(${t.alasanDitolak}) <= 300)`,
    ),
    // Pendaftaran yang sudah diputuskan selalu punya waktu keputusan.
    check(
      "pendaftaran_diputuskan_pada_ada",
      sql`${t.status} = 'menunggu' or ${t.diputuskanPada} is not null`,
    ),
    check("pendaftaran_tarif_kelas_valid", sql`${t.tarifKelas} >= 0`),
  ],
);

// Hasil hitung jarak & biaya transport untuk kelas di rumah (privat_offline), dibuat sekali
// saat pendaftaran. Tarif dan koordinat disalin saat itu agar riwayat biaya tidak berubah
// ketika admin mengubah tarif atau murid/ustad memindahkan titik lokasinya.
export const perhitunganTransport = pgTable(
  "perhitungan_transport",
  {
    id: text("id").primaryKey().default(idAcak),
    pendaftaranId: text("pendaftaran_id")
      .notNull()
      .unique()
      .references(() => pendaftaran.id, { onDelete: "cascade" }),
    ustadId: text("ustad_id")
      .notNull()
      .references(() => ustadProfiles.id, { onDelete: "restrict" }),
    muridId: text("murid_id")
      .notNull()
      .references(() => muridProfiles.id, { onDelete: "cascade" }),
    // Tambahan di luar PRD: salinan titik asal (ustad) dan tujuan (rumah murid).
    asalLatitude: real("asal_latitude").notNull(),
    asalLongitude: real("asal_longitude").notNull(),
    tujuanLatitude: real("tujuan_latitude").notNull(),
    tujuanLongitude: real("tujuan_longitude").notNull(),
    jarakKm: real("jarak_km").notNull(),
    tarifPerKm: integer("tarif_per_km").notNull(),
    biayaTransport: integer("biaya_transport").notNull(),
    dihitungPada: timestamp("dihitung_pada", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ...kolomWaktu,
  },
  (t) => [
    index("perhitungan_transport_murid_id_idx").on(t.muridId),
    index("perhitungan_transport_ustad_id_idx").on(t.ustadId),
    check("perhitungan_jarak_valid", sql`${t.jarakKm} >= 0`),
    check("perhitungan_tarif_valid", sql`${t.tarifPerKm} >= 0`),
    check("perhitungan_biaya_valid", sql`${t.biayaTransport} >= 0`),
    check(
      "perhitungan_koordinat_valid",
      sql`${t.asalLatitude} between -90 and 90 and ${t.tujuanLatitude} between -90 and 90
        and ${t.asalLongitude} between -180 and 180 and ${t.tujuanLongitude} between -180 and 180`,
    ),
  ],
);

export const JENIS_TAGIHAN = ["biaya_kelas", "biaya_transport"] as const;
export type JenisTagihan = (typeof JENIS_TAGIHAN)[number];
export const STATUS_BAYAR = [
  "belum_bayar",
  "menunggu_verifikasi",
  "lunas",
] as const;
export type StatusBayar = (typeof STATUS_BAYAR)[number];

// Rincian biaya per pendaftaran: satu baris per jenis biaya.
export const pembayaran = pgTable(
  "pembayaran",
  {
    id: text("id").primaryKey().default(idAcak),
    pendaftaranId: text("pendaftaran_id")
      .notNull()
      .references(() => pendaftaran.id, { onDelete: "cascade" }),
    jenis: text("jenis").$type<JenisTagihan>().notNull(),
    jumlah: integer("jumlah").notNull(),
    status: text("status")
      .$type<StatusBayar>()
      .notNull()
      .default("belum_bayar"),
    // Alamat internal berkas bukti (endpoint yang memeriksa hak akses), bukan URL publik.
    // Isi berkasnya ada di tabel berkas_bukti_bayar.
    buktiBayar: text("bukti_bayar"),
    tanggalBayar: timestamp("tanggal_bayar", { withTimezone: true }),
    // Catatan murid saat mengunggah bukti (mis. nama pemilik rekening pengirim).
    catatanBukti: text("catatan_bukti"),
    // Diisi admin saat bukti ditolak; status kembali belum_bayar agar murid mengunggah ulang.
    alasanBuktiDitolak: text("alasan_bukti_ditolak"),
    diverifikasiOleh: text("diverifikasi_oleh").references(() => users.id, {
      onDelete: "set null",
    }),
    diverifikasiPada: timestamp("diverifikasi_pada", { withTimezone: true }),
    ...kolomWaktu,
  },
  (t) => [
    // Satu tagihan per jenis per pendaftaran; unique ini juga menjadi index pendaftaran_id.
    unique("pembayaran_jenis_unik").on(t.pendaftaranId, t.jenis),
    check(
      "pembayaran_jenis_valid",
      sql`${t.jenis} in ('biaya_kelas', 'biaya_transport')`,
    ),
    check(
      "pembayaran_status_valid",
      sql`${t.status} in ('belum_bayar', 'menunggu_verifikasi', 'lunas')`,
    ),
    check("pembayaran_jumlah_valid", sql`${t.jumlah} >= 0`),
    // Tagihan yang sudah dibayar (diperiksa atau lunas) wajib punya tanggal bayar.
    check(
      "pembayaran_tanggal_wajib",
      sql`${t.status} = 'belum_bayar' or ${t.tanggalBayar} is not null`,
    ),
    // Bukti yang sedang diperiksa harus ada berkasnya.
    check(
      "pembayaran_bukti_wajib",
      sql`${t.status} <> 'menunggu_verifikasi' or ${t.buktiBayar} is not null`,
    ),
    // Lunas hanya lewat verifikasi admin (termasuk pembayaran tunai tanpa bukti).
    check(
      "pembayaran_lunas_terverifikasi",
      sql`${t.status} <> 'lunas' or ${t.diverifikasiPada} is not null`,
    ),
    check(
      "pembayaran_catatan_bukti_maks",
      sql`${t.catatanBukti} is null or char_length(${t.catatanBukti}) <= 200`,
    ),
    check(
      "pembayaran_alasan_bukti_valid",
      sql`${t.alasanBuktiDitolak} is null or char_length(btrim(${t.alasanBuktiDitolak})) between 5 and 300`,
    ),
    // Antrean verifikasi admin.
    index("pembayaran_menunggu_verifikasi_idx")
      .on(t.tanggalBayar)
      .where(sql`${t.status} = 'menunggu_verifikasi'`),
  ],
);

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

// Isi berkas bukti bayar (maks. 2 MB, aturan di src/lib/validasi/bukti-bayar.ts). Disimpan di
// database agar tidak pernah bisa dibuka lewat URL publik dan ikut terhapus bersama
// tagihannya. Satu berkas aktif per tagihan: unggah ulang mengganti berkas lama.
export const berkasBuktiBayar = pgTable(
  "berkas_bukti_bayar",
  {
    pembayaranId: text("pembayaran_id")
      .primaryKey()
      .references(() => pembayaran.id, { onDelete: "cascade" }),
    namaBerkas: text("nama_berkas").notNull(),
    tipe: text("tipe").notNull(),
    ukuran: integer("ukuran").notNull(),
    isi: bytea("isi").notNull(),
    diunggahOleh: text("diunggah_oleh").references(() => users.id, {
      onDelete: "set null",
    }),
    dibuatPada: timestamp("dibuat_pada", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "berkas_bukti_tipe_valid",
      sql`${t.tipe} in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')`,
    ),
    check(
      "berkas_bukti_ukuran_valid",
      sql`${t.ukuran} between 1 and 2097152 and octet_length(${t.isi}) = ${t.ukuran}`,
    ),
    check(
      "berkas_bukti_nama_valid",
      sql`char_length(btrim(${t.namaBerkas})) between 1 and 200`,
    ),
  ],
);

// Konfigurasi yang bisa diubah admin tanpa deploy, mis. tarif_per_km. Nilai disimpan
// sebagai teks dan divalidasi di aplikasi sesuai kuncinya.
export const pengaturan = pgTable(
  "pengaturan",
  {
    id: text("id").primaryKey().default(idAcak),
    kunci: text("kunci").notNull().unique(),
    nilai: text("nilai").notNull(),
    keterangan: text("keterangan").notNull().default(""),
    // Admin yang terakhir mengubah nilai (kosong untuk nilai bawaan dari seed).
    diubahOleh: text("diubah_oleh").references(() => users.id, {
      onDelete: "set null",
    }),
    ...kolomWaktu,
  },
  (t) => [
    // Tarif transport per km: bilangan bulat Rupiah 0 sampai 100.000 (MAKS_TARIF_PER_KM di
    // src/lib/validasi/pengaturan.ts). Dibaca sebagai angka saat menghitung biaya.
    check(
      "pengaturan_tarif_per_km_valid",
      sql`${t.kunci} <> 'tarif_per_km' or (${t.nilai} ~ '^[0-9]{1,6}$' and ${t.nilai}::integer <= 100000)`,
    ),
  ],
);

export const KUNCI_TARIF_PER_KM = "tarif_per_km";

// Riwayat tarif transport per km: satu baris setiap kali tarif berlaku (baris pertama = tarif
// awal dari migrasi 0013). Hanya ditambah, tidak pernah diubah atau dihapus (trigger di 0013),
// supaya perhitungan lama bisa dicocokkan dengan tarif yang berlaku saat itu.
export const riwayatTarifTransport = pgTable(
  "riwayat_tarif_transport",
  {
    id: text("id").primaryKey().default(idAcak),
    tarifPerKm: integer("tarif_per_km").notNull(),
    // Kosong untuk baris pertama.
    tarifSebelumnya: integer("tarif_sebelumnya"),
    berlakuMulai: timestamp("berlaku_mulai", { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Admin yang mengubah (kosong untuk tarif awal, atau bila akunnya dihapus).
    diubahOleh: text("diubah_oleh").references(() => users.id, {
      onDelete: "set null",
    }),
    dibuatPada: timestamp("dibuat_pada", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("riwayat_tarif_berlaku_idx").on(t.berlakuMulai),
    check(
      "riwayat_tarif_valid",
      sql`${t.tarifPerKm} between 0 and 100000 and (${t.tarifSebelumnya} is null or ${t.tarifSebelumnya} between 0 and 100000)`,
    ),
  ],
);

// Daftar mata pelajaran. Sub-mapel (Nahwu, Shorof) menunjuk ke induknya (Bahasa Arab)
// lewat induk_id. id berupa slug yang mudah dibaca, mis. "bahasa-arab", dan dipakai di URL.
export const mapel = pgTable(
  "mapel",
  {
    id: text("id").primaryKey(),
    nama: text("nama").notNull(),
    indukId: text("induk_id").references((): AnyPgColumn => mapel.id, {
      onDelete: "restrict",
    }),
    deskripsi: text("deskripsi").notNull().default(""),
    // Penanda visual di kartu katalog; saat ini berisi nama Arab mapel.
    ikon: text("ikon").notNull().default(""),
    // Tambahan di luar PRD: urutan tampil di katalog agar tidak bergantung pada abjad.
    urutan: integer("urutan").notNull().default(0),
    ...kolomWaktu,
  },
  (t) => [
    index("mapel_induk_id_idx").on(t.indukId),
    // Nama mapel unik tanpa membedakan huruf besar/kecil dan spasi di ujung (sama dengan
    // pemeriksaan di form Kelola Mapel). Sub-mapel hanya satu tingkat: dijaga trigger
    // mapel_satu_tingkat di migrasi 0012.
    uniqueIndex("mapel_nama_unik").on(sql`lower(btrim(${t.nama}))`),
    check(
      "mapel_nama_valid",
      sql`char_length(btrim(${t.nama})) between 2 and 60`,
    ),
    check(
      "mapel_bukan_induk_sendiri",
      sql`${t.indukId} is null or ${t.indukId} <> ${t.id}`,
    ),
  ],
);

export type Mapel = typeof mapel.$inferSelect;
export type MapelBaru = typeof mapel.$inferInsert;

export type User = typeof users.$inferSelect;
export type UstadProfile = typeof ustadProfiles.$inferSelect;
export type UstadMapel = typeof ustadMapel.$inferSelect;
export type Kelas = typeof kelas.$inferSelect;
export type MuridProfile = typeof muridProfiles.$inferSelect;
export type Pendaftaran = typeof pendaftaran.$inferSelect;
export type PerhitunganTransport = typeof perhitunganTransport.$inferSelect;
export type Pembayaran = typeof pembayaran.$inferSelect;
export type Pengaturan = typeof pengaturan.$inferSelect;
export type RiwayatTarifTransport = typeof riwayatTarifTransport.$inferSelect;
