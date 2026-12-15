// Beranda tiap peran setelah masuk.
export const berandaPeran: Record<string, string> = {
  admin: "/panel-admin",
  ustad: "/panel-ustad",
  murid: "/kelas-saya",
};

// Halaman yang memang untuk peran tertentu. Tujuan ?ke= ke halaman peran lain diabaikan,
// supaya ustad yang masuk dari tautan panel admin tidak mendarat di halaman "ditolak".
const awalanPeran: Record<string, string> = {
  "/panel-admin": "admin",
  "/panel-ustad": "ustad",
};

// Tujuan ?ke= hanya boleh jalur di situs ini sendiri (bukan //domain-lain atau URL penuh).
export function tujuanAman(ke: string | null | undefined): string | null {
  if (!ke || !ke.startsWith("/") || ke.startsWith("//") || ke.includes("\\"))
    return null;
  if (ke === "/masuk" || ke.startsWith("/masuk?")) return null;
  return ke;
}

export function tujuanSetelahMasuk(
  peran: string | undefined,
  ke: string | null,
): string {
  const beranda = berandaPeran[peran ?? "murid"] ?? "/katalog";
  const aman = tujuanAman(ke);
  if (!aman) return beranda;
  const pemilik = Object.entries(awalanPeran).find(
    ([awalan]) => aman === awalan || aman.startsWith(`${awalan}/`),
  )?.[1];
  return pemilik && pemilik !== peran ? beranda : aman;
}
