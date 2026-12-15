// Alat uji tampilan contoh Panel Ustad & Panel Admin selama login belum ada: peran dipilih
// lewat cookie. Dipakai server (sesi-contoh.ts) dan browser (PilihPeranContoh). Hapus saat
// auth dipasang.

// Nama cookie alat uji tampilan contoh (lihat PilihPeranContoh). Bukan sesi sungguhan.
export const COOKIE_PERAN_CONTOH = "contoh_peran";

export const peranContoh = {
  ustad: "Ustad (punya profil)",
  ustad_tanpa_profil: "Ustad tanpa profil",
  murid: "Murid",
  admin: "Admin",
  keluar: "Belum masuk",
} as const;
export type PeranContoh = keyof typeof peranContoh;
