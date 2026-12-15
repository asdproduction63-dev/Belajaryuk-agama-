// Data tiruan Panel Ustad untuk fase frontend. Bentuknya mengikuti tabel `pendaftaran`
// + `murid_profiles` di PRD; di fase backend diganti query yang dibatasi ke kelas milik
// ustad yang sedang masuk.

// Sebelum login ada, panel ditampilkan sebagai Ustad Contoh 2 (punya kelas di rumah murid,
// privat online, dan kelas grup).
export const ID_USTAD_CONTOH = "u2";

export type MuridRingkas = {
  nama: string;
  // Hanya wilayah (kecamatan/kota). Koordinat rumah tidak ditampilkan di ringkasan.
  wilayah: string;
};

export type PendaftaranMasuk = {
  id: string;
  kelasId: string;
  status: "menunggu" | "disetujui" | "ditolak";
  alasanDitolak?: string;
  murid: MuridRingkas;
  catatan: string;
  dibuatPada: string;
  // Kelas di rumah: snapshot hitung transport saat murid mendaftar (tabel
  // perhitungan_transport). asal = titik ustad, tujuan = titik rumah murid.
  transport?: {
    jarakKm: number;
    tarifPerKm: number;
    biaya: number;
    dihitungPada: string;
    asal: { lat: number; lng: number };
    tujuan: { lat: number; lng: number };
  };
};

export const pendaftaranMasukContoh: PendaftaranMasuk[] = [
  {
    // Sama dengan pendaftaran contoh-5 di Kelas Saya.
    id: "masuk-1",
    kelasId: "k2",
    status: "disetujui",
    murid: { nama: "Murid Contoh A", wilayah: "Beji, Depok" },
    catatan: "Mohon kabari lewat WhatsApp.",
    dibuatPada: "2026-12-08T10:15:00+07:00",
    transport: {
      jarakKm: 6.4,
      tarifPerKm: 15000,
      biaya: 96000,
      dihitungPada: "2026-12-08T10:15:00+07:00",
      asal: { lat: -6.402, lng: 106.794 },
      tujuan: { lat: -6.367, lng: 106.84 },
    },
  },
  {
    // Sama dengan pendaftaran contoh-2 di Kelas Saya.
    id: "masuk-2",
    kelasId: "k3",
    status: "menunggu",
    murid: { nama: "Murid Contoh A", wilayah: "Beji, Depok" },
    catatan: "Saya baru mulai belajar.",
    dibuatPada: "2026-12-10T20:05:00+07:00",
  },
  {
    id: "masuk-3",
    kelasId: "k3",
    status: "menunggu",
    murid: { nama: "Murid Contoh B", wilayah: "Cilandak, Jakarta Selatan" },
    catatan: "Sudah hafal sebagian Juz 30, ingin muraja'ah.",
    dibuatPada: "2026-12-12T06:40:00+07:00",
  },
  {
    id: "masuk-4",
    kelasId: "k13",
    status: "menunggu",
    murid: { nama: "Murid Contoh C", wilayah: "Bogor Tengah, Bogor" },
    catatan: "",
    dibuatPada: "2026-12-13T21:10:00+07:00",
  },
  // Peserta kelas grup k13 (terisi 6) dan satu pendaftaran yang ditolak.
  {
    id: "masuk-5",
    kelasId: "k13",
    status: "disetujui",
    murid: { nama: "Murid Contoh D", wilayah: "Tebet, Jakarta Selatan" },
    catatan: "",
    dibuatPada: "2026-11-30T19:05:00+07:00",
  },
  {
    id: "masuk-6",
    kelasId: "k13",
    status: "disetujui",
    murid: { nama: "Murid Contoh E", wilayah: "Pancoran Mas, Depok" },
    catatan: "",
    dibuatPada: "2026-12-01T08:20:00+07:00",
  },
  {
    id: "masuk-7",
    kelasId: "k13",
    status: "disetujui",
    murid: { nama: "Murid Contoh F", wilayah: "Bekasi Selatan, Bekasi" },
    catatan: "",
    dibuatPada: "2026-12-02T12:45:00+07:00",
  },
  {
    id: "masuk-8",
    kelasId: "k13",
    status: "disetujui",
    murid: { nama: "Murid Contoh G", wilayah: "Ciputat, Tangerang Selatan" },
    catatan: "",
    dibuatPada: "2026-12-03T16:30:00+07:00",
  },
  {
    id: "masuk-9",
    kelasId: "k13",
    status: "disetujui",
    murid: { nama: "Murid Contoh H", wilayah: "Pasar Minggu, Jakarta Selatan" },
    catatan: "",
    dibuatPada: "2026-12-05T20:10:00+07:00",
  },
  {
    id: "masuk-10",
    kelasId: "k13",
    status: "disetujui",
    murid: { nama: "Murid Contoh I", wilayah: "Sawangan, Depok" },
    catatan: "",
    dibuatPada: "2026-12-07T09:00:00+07:00",
  },
  {
    id: "masuk-11",
    kelasId: "k2",
    status: "ditolak",
    alasanDitolak: "Kelas sudah penuh. Silakan pilih jadwal lain.",
    murid: { nama: "Murid Contoh J", wilayah: "Cimanggis, Depok" },
    catatan: "Bisa sore hari setelah Ashar.",
    dibuatPada: "2026-12-09T15:30:00+07:00",
    transport: {
      jarakKm: 8.6,
      tarifPerKm: 15000,
      biaya: 129000,
      dihitungPada: "2026-12-09T15:30:00+07:00",
      asal: { lat: -6.402, lng: 106.794 },
      tujuan: { lat: -6.3712, lng: 106.8655 },
    },
  },
  {
    id: "masuk-12",
    kelasId: "k14",
    status: "menunggu",
    murid: { nama: "Murid Contoh K", wilayah: "Sukmajaya, Depok" },
    catatan: "Anak saya usia 9 tahun, sudah lancar Iqro 6.",
    dibuatPada: "2026-12-11T13:25:00+07:00",
    transport: {
      jarakKm: 5.7,
      tarifPerKm: 15000,
      biaya: 85500,
      dihitungPada: "2026-12-11T13:25:00+07:00",
      asal: { lat: -6.402, lng: 106.794 },
      tujuan: { lat: -6.4035, lng: 106.8452 },
    },
  },
];
