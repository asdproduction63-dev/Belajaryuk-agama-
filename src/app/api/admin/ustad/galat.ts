import { galatAdmin } from "@/lib/api-admin";
import type { GagalUstad } from "@/lib/data/admin-ustad";

// Kode gagal data ustad → respons HTTP dengan pesan untuk admin.
export function responsGagalUstad(g: GagalUstad): Response {
  const daftar = "mapel" in g ? g.mapel.join(", ") : "";
  switch (g.kode) {
    case "tidak_ditemukan":
      return galatAdmin(404, g.kode, "Ustad tidak ditemukan.");
    case "email_terpakai":
      return galatAdmin(409, g.kode, "Email ini sudah dipakai akun lain.", {
        rincian: { email: ["Email ini sudah dipakai akun lain."] },
      });
    case "mapel_tidak_ada":
      return galatAdmin(400, g.kode, `Mapel tidak ditemukan: ${daftar}.`, {
        mapel: g.mapel,
      });
    case "mapel_masih_dipakai":
      return galatAdmin(
        409,
        g.kode,
        `Mapel ${daftar} masih dipakai kelas yang sedang berjalan. Selesaikan atau pindahkan kelasnya ke ustad lain dulu.`,
        { mapel: g.mapel },
      );
    case "mode_masih_dipakai":
      return galatAdmin(
        409,
        g.kode,
        `Mapel ${daftar} masih punya kelas di rumah murid yang berjalan, jadi belum bisa diubah menjadi online saja.`,
        { mapel: g.mapel },
      );
    case "pernah_punya_kelas":
      return galatAdmin(
        409,
        g.kode,
        "Ustad ini sudah pernah punya kelas, jadi datanya tidak dihapus. Nonaktifkan saja.",
      );
  }
}
