// Tipe data katalog yang dipakai komponen, beserta label tampilannya. Diisi dari database
// oleh src/lib/katalog.ts.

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
  // Titik perkiraan wilayah ustad (dibulatkan), null bila admin belum mengisinya.
  lokasi: { lat: number; lng: number } | null;
  mengampu: UstadMapel[];
};

export type KelasRingkas = {
  id: string;
  mapelId: string;
  ustadId: string;
  judul: string;
  mode: ModeKelas;
  platform: "zoom" | "google_meet" | "ruang_kelas" | null;
  // Kolom link_meeting; hanya diberikan ke murid yang pendaftarannya disetujui.
  linkMeeting?: string;
  // Kelas yang sudah lewat (status "selesai" di PRD); tidak tampil di katalog/jadwal.
  selesai?: boolean;
  mulaiPada: string; // ISO, timestamptz
  durasiMenit: number;
  kapasitas: number;
  terisi: number;
};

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
