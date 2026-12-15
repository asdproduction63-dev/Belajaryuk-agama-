// Daftar mapel resmi Akademi Islam (bukan data contoh). Dipakai seed database
// (npm run db:seed) dan sementara oleh data tiruan katalog di frontend.
// File ini sengaja tanpa import agar bisa dijalankan langsung oleh Node saat seed.
export type MapelAwal = {
  id: string;
  nama: string;
  indukId: string | null;
  deskripsi: string;
  ikon: string;
};

export const mapelAwal: MapelAwal[] = [
  {
    id: "bahasa-arab",
    nama: "Bahasa Arab",
    indukId: null,
    deskripsi: "Dasar membaca dan memahami teks Arab, dibagi ke Nahwu dan Shorof.",
    ikon: "العربية",
  },
  {
    id: "nahwu",
    nama: "Nahwu",
    indukId: "bahasa-arab",
    deskripsi: "Kedudukan kata dalam kalimat dan perubahan harakat akhir.",
    ikon: "النحو",
  },
  {
    id: "shorof",
    nama: "Shorof",
    indukId: "bahasa-arab",
    deskripsi: "Perubahan bentuk kata dari akarnya (tashrif).",
    ikon: "الصرف",
  },
  {
    id: "fiqh",
    nama: "Fiqh",
    indukId: null,
    deskripsi: "Hukum ibadah sehari-hari: thaharah, shalat, puasa, zakat.",
    ikon: "الفقه",
  },
  {
    id: "aqidah",
    nama: "Aqidah",
    indukId: null,
    deskripsi: "Pokok-pokok keimanan berdasarkan Al-Qur'an dan Sunnah.",
    ikon: "العقيدة",
  },
  {
    id: "sirah",
    nama: "Sirah Nabawiyah",
    indukId: null,
    deskripsi: "Perjalanan hidup Rasulullah ﷺ dari kelahiran hingga wafat.",
    ikon: "السيرة",
  },
  {
    id: "hadits-arbain",
    nama: "Hadits Arbain",
    indukId: null,
    deskripsi: "Kajian 42 hadits pilihan Imam An-Nawawi beserta syarahnya.",
    ikon: "الأربعين",
  },
  {
    id: "tajwid",
    nama: "Tajwid",
    indukId: null,
    deskripsi: "Teori hukum bacaan: makharijul huruf, mad, ghunnah, waqaf.",
    ikon: "التجويد",
  },
  {
    id: "tahsin",
    nama: "Tahsin",
    indukId: null,
    deskripsi: "Praktik memperbaiki bacaan Al-Qur'an langsung di depan ustad.",
    ikon: "التحسين",
  },
  {
    id: "tahfidz",
    nama: "Tahfidz",
    indukId: null,
    deskripsi: "Program menghafal Al-Qur'an dengan setoran dan muraja'ah terjadwal.",
    ikon: "التحفيظ",
  },
];
