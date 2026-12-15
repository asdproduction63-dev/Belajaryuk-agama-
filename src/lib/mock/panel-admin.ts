import type { Ustad } from "@/lib/mock/katalog";

// Data contoh khusus Panel Admin untuk status nonaktif (kolom ustad_profiles.status_aktif).
// Ustad nonaktif tidak ada di data katalog, sama seperti query backend yang hanya membaca
// ustad aktif, jadi hanya admin yang melihatnya.
export const ustadNonaktifContoh: Ustad[] = [
  {
    id: "u6",
    nama: "Ustad Contoh 6",
    bio: "Pernah mengajar fiqh ibadah untuk remaja. Sedang cuti mengajar.",
    wilayah: "Bekasi",
    lokasi: { lat: -6.238, lng: 106.975 },
    mengampu: [{ mapelId: "fiqh", mode: "online", tarifPerSesi: 50000 }],
  },
];

// Murid contoh yang dinonaktifkan admin (nama sebagai kunci, seperti daftar murid admin).
export const muridNonaktifContoh = new Set(["Murid Contoh J"]);
