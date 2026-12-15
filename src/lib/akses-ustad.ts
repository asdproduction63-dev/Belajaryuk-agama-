import "server-only";
import { penggunaSaatIni, type PenggunaMasuk } from "@/lib/sesi";
import { penggunaContoh } from "@/lib/sesi-contoh";

export type AlasanDitolak =
  | "belum_masuk"
  | "bukan_ustad"
  | "admin"
  | "profil_belum_ada"
  | "nonaktif"
  | "wajib_ganti_password";

export type AksesPanelUstad =
  { boleh: true; ustadId: string } | { boleh: false; alasan: AlasanDitolak };

// Aturan akses Panel Ustad: hanya pengguna berperan ustad yang punya profil ustad.
// Fungsi murni agar bisa dipakai ulang oleh API ustad di fase backend.
export function periksaAksesUstad(
  pengguna: PenggunaMasuk | null,
): AksesPanelUstad {
  if (!pengguna) return { boleh: false, alasan: "belum_masuk" };
  if (pengguna.peran === "admin") return { boleh: false, alasan: "admin" };
  if (pengguna.peran !== "ustad")
    return { boleh: false, alasan: "bukan_ustad" };
  if (pengguna.nonaktif) return { boleh: false, alasan: "nonaktif" };
  if (pengguna.wajibGantiPassword)
    return { boleh: false, alasan: "wajib_ganti_password" };
  if (!pengguna.ustadId) return { boleh: false, alasan: "profil_belum_ada" };
  return { boleh: true, ustadId: pengguna.ustadId };
}

// Dipanggil setiap halaman Panel Ustad sebelum membaca data (bukan di layout, karena
// layout tidak menghentikan halaman di bawahnya dirender). Membaca cookie, jadi pemanggilnya
// harus berada di dalam <Suspense>.
// Pengguna yang sudah masuk selalu diperiksa dari sesi aslinya. Hanya pengunjung yang belum
// masuk yang masih memakai alat uji peran (tampilan contoh) sampai halaman memakai API.
export async function aksesPanelUstad(): Promise<AksesPanelUstad> {
  const pengguna = (await penggunaSaatIni()) ?? (await penggunaContoh("ustad"));
  return periksaAksesUstad(pengguna);
}
