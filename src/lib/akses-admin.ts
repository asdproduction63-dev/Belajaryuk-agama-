import "server-only";
import { penggunaSaatIni, type PenggunaMasuk } from "@/lib/sesi";
import { penggunaContoh } from "@/lib/sesi-contoh";

export type AlasanAdminDitolak =
  "belum_masuk" | "bukan_admin" | "wajib_ganti_password";

export type AksesPanelAdmin =
  | { boleh: true; userId: string }
  | { boleh: false; alasan: AlasanAdminDitolak };

// Aturan akses Panel Admin: hanya pengguna berperan admin. Fungsi murni agar bisa dipakai
// ulang oleh API admin di fase backend.
export function periksaAksesAdmin(
  pengguna: PenggunaMasuk | null,
): AksesPanelAdmin {
  if (!pengguna) return { boleh: false, alasan: "belum_masuk" };
  if (pengguna.peran !== "admin")
    return { boleh: false, alasan: "bukan_admin" };
  // Admin bawaan (password dari PRD) belum boleh mengelola data sebelum menggantinya.
  if (pengguna.wajibGantiPassword)
    return { boleh: false, alasan: "wajib_ganti_password" };
  return { boleh: true, userId: pengguna.userId };
}

// Dipanggil setiap halaman Panel Admin sebelum membaca data (bukan di layout). Membaca
// cookie, jadi pemanggilnya harus berada di dalam <Suspense>.
// Pengguna yang sudah masuk selalu diperiksa dari sesi aslinya. Hanya pengunjung yang belum
// masuk yang masih memakai alat uji peran (tampilan contoh) sampai halaman memakai API.
export async function aksesPanelAdmin(): Promise<AksesPanelAdmin> {
  const pengguna = (await penggunaSaatIni()) ?? (await penggunaContoh("admin"));
  return periksaAksesAdmin(pengguna);
}
