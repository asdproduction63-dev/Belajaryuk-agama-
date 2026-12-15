import { galatAdmin } from "@/lib/api-admin";
import type { GagalKelas } from "@/lib/data/admin-kelas";

// Kode gagal data kelas → respons HTTP dengan pesan untuk admin.
export function responsGagalKelas(g: GagalKelas): Response {
  switch (g.kode) {
    case "tidak_ditemukan":
      return galatAdmin(404, g.kode, "Kelas tidak ditemukan.");
    case "mapel_tidak_ada":
      return galatAdmin(400, g.kode, "Mapel tidak ditemukan.", {
        rincian: { mapelId: ["Pilih mapel yang ada."] },
      });
    case "ustad_tidak_aktif":
      return galatAdmin(
        400,
        g.kode,
        "Ustad tidak ditemukan atau sedang nonaktif.",
        {
          rincian: { ustadId: ["Pilih ustad yang aktif."] },
        },
      );
    case "ustad_tidak_mengampu":
      return galatAdmin(
        400,
        g.kode,
        "Ustad ini tidak mengampu mapel tersebut dengan cara mengajar kelas ini.",
        {
          rincian: {
            ustadId: [
              "Pilih ustad yang mengampu mapel ini dengan cara mengajar yang cocok.",
            ],
          },
        },
      );
    case "lokasi_ustad_kosong":
      return galatAdmin(
        400,
        g.kode,
        "Titik berangkat ustad belum ditandai, jadi biaya transport kelas di rumah tidak bisa dihitung. Lengkapi data ustad dulu.",
      );
    case "jadwal_bentrok":
      return galatAdmin(
        409,
        g.kode,
        `Jadwal bentrok dengan kelas "${g.kelas.judul}" milik ustad yang sama. Pilih jam lain.`,
        {
          kelas: g.kelas,
          rincian: { jam: ["Bentrok dengan kelas lain ustad ini."] },
        },
      );
    case "kapasitas_kurang":
      return galatAdmin(
        409,
        g.kode,
        `Sudah ${g.terisi} kursi terisi, kapasitas tidak bisa di bawah itu.`,
        {
          terisi: g.terisi,
          rincian: { kapasitas: [`Minimal ${g.terisi} kursi.`] },
        },
      );
    case "kelas_berakhir":
      return galatAdmin(
        409,
        g.kode,
        "Kelas ini sudah selesai dan tidak bisa diubah.",
      );
    case "mode_terkunci":
      return galatAdmin(
        409,
        g.kode,
        "Kelas yang sudah didaftari tidak bisa dipindah antara online dan di rumah murid.",
      );
    case "ustad_terkunci":
      return galatAdmin(
        409,
        g.kode,
        "Biaya transport murid sudah dihitung dari titik ustad ini, jadi ustad kelas di rumah tidak bisa diganti.",
      );
    case "sudah_ada_pendaftaran":
      return galatAdmin(
        409,
        g.kode,
        `Kelas ini sudah punya ${g.jumlah} pendaftaran, jadi tidak dihapus. Tandai selesai saja.`,
        { jumlah: g.jumlah },
      );
    case "sudah_lewat":
      return galatAdmin(
        409,
        g.kode,
        "Waktu kelas sudah lewat, jadi tidak bisa dibuka lagi.",
      );
  }
}
