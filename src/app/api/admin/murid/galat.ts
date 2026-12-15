import { galatAdmin } from "@/lib/api-admin";
import type { GagalMurid } from "@/lib/data/admin-murid";

// Kode gagal data murid → respons HTTP dengan pesan untuk admin.
export function responsGagalMurid(g: GagalMurid): Response {
  switch (g.kode) {
    case "tidak_ditemukan":
      return galatAdmin(404, g.kode, "Murid tidak ditemukan.");
    case "email_terpakai":
      return galatAdmin(409, g.kode, "Email ini sudah dipakai akun lain.", {
        rincian: { email: ["Email ini sudah dipakai akun lain."] },
      });
    case "pernah_mendaftar":
      return galatAdmin(
        409,
        g.kode,
        "Murid ini sudah pernah mendaftar kelas, jadi datanya tidak dihapus. Nonaktifkan saja.",
      );
  }
}
