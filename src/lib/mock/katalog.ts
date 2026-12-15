import { mapelAwal } from "@/db/data-awal/mapel";
import { ustadContoh } from "@/db/data-awal/ustad-contoh";

// Data tiruan untuk fase frontend. Bentuknya mengikuti tabel `mapel`,
// `ustad_profiles` + `users`, `ustad_mapel`, dan `kelas` di PRD agar nanti
// tinggal diganti dengan hasil query Drizzle tanpa mengubah komponen.

export type ModeMengajar = "online" | "offline" | "keduanya";
export type ModeKelas = "online_grup" | "privat_online" | "privat_offline";

export type Mapel = {
  id: string;
  nama: string;
  indukId: string | null;
  deskripsi: string;
  // Kolom `ikon` di PRD; diisi nama Arab mapel sebagai penanda visual kartu.
  ikon: string;
};

export type UstadMapel = {
  mapelId: string;
  mode: ModeMengajar;
  tarifPerSesi: number;
};

export type Ustad = {
  id: string;
  nama: string;
  bio: string;
  wilayah: string;
  lokasi: { lat: number; lng: number };
  mengampu: UstadMapel[];
};

export type KelasRingkas = {
  id: string;
  mapelId: string;
  ustadId: string;
  judul: string;
  mode: ModeKelas;
  platform: "zoom" | "google_meet" | null;
  // Kolom link_meeting; hanya diberikan ke murid yang pendaftarannya disetujui.
  linkMeeting?: string;
  // Kelas yang sudah lewat (status "selesai" di PRD); tidak tampil di katalog/jadwal.
  selesai?: boolean;
  mulaiPada: string; // ISO, timestamptz
  durasiMenit: number;
  kapasitas: number;
  terisi: number;
};

export const daftarMapel: Mapel[] = mapelAwal;

export const daftarUstad: Ustad[] = ustadContoh;

export const daftarKelas: KelasRingkas[] = [
  {
    id: "k1",
    mapelId: "nahwu",
    ustadId: "u1",
    judul: "Nahwu Dasar (Jurumiyah)",
    mode: "online_grup",
    platform: "zoom",
    mulaiPada: "2027-01-05T19:30:00+07:00",
    durasiMenit: 90,
    kapasitas: 20,
    terisi: 12,
  },
  {
    id: "k2",
    mapelId: "tahsin",
    ustadId: "u2",
    judul: "Tahsin Privat Pemula",
    mode: "privat_offline",
    platform: null,
    mulaiPada: "2027-01-06T16:00:00+07:00",
    durasiMenit: 60,
    kapasitas: 1,
    // Sudah diisi pendaftaran contoh-5 (lihat src/lib/pendaftaran.ts).
    terisi: 1,
  },
  {
    id: "k3",
    mapelId: "tahfidz",
    ustadId: "u2",
    judul: "Tahfidz Juz 30 Privat",
    mode: "privat_online",
    platform: "google_meet",
    mulaiPada: "2027-01-07T05:30:00+07:00",
    durasiMenit: 45,
    kapasitas: 1,
    terisi: 0,
  },
  {
    id: "k4",
    mapelId: "fiqh",
    ustadId: "u3",
    judul: "Fiqh Thaharah & Shalat",
    mode: "online_grup",
    platform: "google_meet",
    mulaiPada: "2027-01-08T20:00:00+07:00",
    durasiMenit: 60,
    kapasitas: 40,
    terisi: 40,
  },
  {
    id: "k5",
    mapelId: "sirah",
    ustadId: "u4",
    judul: "Sirah Periode Makkah",
    mode: "online_grup",
    platform: "zoom",
    mulaiPada: "2027-01-09T09:00:00+07:00",
    durasiMenit: 75,
    kapasitas: 30,
    terisi: 8,
  },
  {
    id: "k6",
    mapelId: "tajwid",
    ustadId: "u5",
    judul: "Tajwid untuk Orang Tua",
    mode: "online_grup",
    platform: "zoom",
    mulaiPada: "2027-01-10T08:00:00+07:00",
    durasiMenit: 60,
    kapasitas: 15,
    terisi: 5,
  },
  {
    id: "k7",
    mapelId: "aqidah",
    ustadId: "u3",
    judul: "Aqidah: Mengenal Rukun Iman",
    mode: "online_grup",
    platform: "google_meet",
    linkMeeting: "https://meet.google.com/contoh-tautan",
    mulaiPada: "2027-01-05T20:00:00+07:00",
    durasiMenit: 60,
    kapasitas: 40,
    terisi: 22,
  },
  {
    id: "k8",
    mapelId: "hadits-arbain",
    ustadId: "u4",
    judul: "Hadits Arbain 1–10",
    mode: "online_grup",
    platform: "zoom",
    mulaiPada: "2027-01-07T19:30:00+07:00",
    durasiMenit: 75,
    kapasitas: 30,
    terisi: 14,
  },
  {
    id: "k9",
    mapelId: "shorof",
    ustadId: "u1",
    judul: "Shorof Dasar: Tashrif Istilahi",
    mode: "online_grup",
    platform: "zoom",
    mulaiPada: "2027-01-08T19:30:00+07:00",
    durasiMenit: 90,
    kapasitas: 20,
    terisi: 20,
  },
  {
    id: "k10",
    mapelId: "tahsin",
    ustadId: "u5",
    judul: "Tahsin Privat Lansia",
    mode: "privat_offline",
    platform: null,
    mulaiPada: "2027-01-09T08:00:00+07:00",
    durasiMenit: 60,
    kapasitas: 1,
    terisi: 0,
  },
  {
    id: "k11",
    mapelId: "nahwu",
    ustadId: "u1",
    judul: "Nahwu Dasar (Jurumiyah) — Kelas Pagi",
    mode: "online_grup",
    platform: "zoom",
    mulaiPada: "2027-01-10T06:00:00+07:00",
    durasiMenit: 90,
    kapasitas: 20,
    terisi: 3,
  },
  {
    id: "k13",
    mapelId: "tajwid",
    ustadId: "u2",
    judul: "Tajwid Dasar: Hukum Nun Sukun",
    mode: "online_grup",
    platform: "google_meet",
    linkMeeting: "https://meet.google.com/contoh-tajwid",
    mulaiPada: "2027-01-08T19:30:00+07:00",
    durasiMenit: 60,
    kapasitas: 15,
    terisi: 6,
  },
  {
    id: "k14",
    mapelId: "tahfidz",
    ustadId: "u2",
    judul: "Tahfidz Anak Privat di Rumah",
    mode: "privat_offline",
    platform: null,
    mulaiPada: "2027-01-09T15:30:00+07:00",
    durasiMenit: 60,
    kapasitas: 1,
    terisi: 0,
  },
  {
    id: "k12",
    mapelId: "fiqh",
    ustadId: "u3",
    judul: "Fiqh Puasa",
    mode: "online_grup",
    platform: "zoom",
    mulaiPada: "2026-11-20T20:00:00+07:00",
    durasiMenit: 60,
    kapasitas: 40,
    terisi: 31,
    selesai: true,
  },
];

export const labelModeMengajar: Record<ModeMengajar, string> = {
  online: "Online",
  offline: "Datang ke rumah",
  keduanya: "Online & datang ke rumah",
};

export const labelModeKelas: Record<ModeKelas, string> = {
  online_grup: "Online grup",
  privat_online: "Privat online",
  privat_offline: "Privat di rumah",
};

export const labelPlatform = {
  zoom: "Zoom",
  google_meet: "Google Meet",
  ruang_kelas: "Ruang Belajar Yuk",
} as const;

// Nilai awal tabel `pengaturan` (kunci `tarif_per_km`) sesuai PRD; nanti dibaca dari database.
export const tarifTransportPerKm = 15000;
