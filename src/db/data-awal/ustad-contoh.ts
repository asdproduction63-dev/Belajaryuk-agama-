// Ustad CONTOH (orang fiktif) untuk mencoba aplikasi sebelum data ustad asli diisi admin.
// Dipakai seed "npm run db:seed:contoh" dan data tiruan frontend. Tanpa import agar bisa
// dijalankan langsung oleh Node. Hapus dari database: npm run db:seed:hapus-contoh
export type UstadContoh = {
  id: string;
  nama: string;
  bio: string;
  wilayah: string;
  // Titik perkiraan (pusat wilayah, dibulatkan), bukan alamat rumah ustad.
  lokasi: { lat: number; lng: number };
  mengampu: { mapelId: string; mode: "online" | "offline" | "keduanya"; tarifPerSesi: number }[];
};

export const ustadContoh: UstadContoh[] = [
  {
    id: "u1",
    nama: "Ustad Contoh 1",
    bio: "Lulusan LIPIA jurusan Bahasa Arab. Mengajar nahwu-shorof untuk pemula.",
    wilayah: "Jakarta Selatan",
    lokasi: { lat: -6.261, lng: 106.81 },
    mengampu: [
      { mapelId: "nahwu", mode: "online", tarifPerSesi: 75000 },
      { mapelId: "shorof", mode: "online", tarifPerSesi: 75000 },
    ],
  },
  {
    id: "u2",
    nama: "Ustad Contoh 2",
    bio: "Hafizh 30 juz bersanad. Fokus tahsin dan tahfidz anak serta dewasa.",
    wilayah: "Depok",
    lokasi: { lat: -6.402, lng: 106.794 },
    mengampu: [
      { mapelId: "tahsin", mode: "keduanya", tarifPerSesi: 100000 },
      { mapelId: "tahfidz", mode: "keduanya", tarifPerSesi: 120000 },
      { mapelId: "tajwid", mode: "online", tarifPerSesi: 60000 },
    ],
  },
  {
    id: "u3",
    nama: "Ustad Contoh 3",
    bio: "Pengajar fiqh ibadah dan aqidah di majelis taklim pekanan.",
    wilayah: "Bekasi",
    lokasi: { lat: -6.238, lng: 106.976 },
    mengampu: [
      { mapelId: "fiqh", mode: "online", tarifPerSesi: 50000 },
      { mapelId: "aqidah", mode: "online", tarifPerSesi: 50000 },
    ],
  },
  {
    id: "u4",
    nama: "Ustad Contoh 4",
    bio: "Mengampu kajian sirah dan hadits arbain untuk remaja.",
    wilayah: "Tangerang Selatan",
    lokasi: { lat: -6.288, lng: 106.712 },
    mengampu: [
      { mapelId: "sirah", mode: "online", tarifPerSesi: 50000 },
      { mapelId: "hadits-arbain", mode: "online", tarifPerSesi: 50000 },
    ],
  },
  {
    id: "u5",
    nama: "Ustad Contoh 5",
    bio: "Pembimbing tahsin metode talaqqi, terbiasa mengajar lansia.",
    wilayah: "Jakarta Timur",
    lokasi: { lat: -6.225, lng: 106.9 },
    mengampu: [
      { mapelId: "tahsin", mode: "offline", tarifPerSesi: 90000 },
      { mapelId: "tajwid", mode: "keduanya", tarifPerSesi: 60000 },
    ],
  },
];
