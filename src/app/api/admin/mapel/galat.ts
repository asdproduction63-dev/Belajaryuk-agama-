import { galatAdmin } from "@/lib/api-admin";
import type { GagalMapel } from "@/lib/data/admin-mapel";

// Kode gagal data mapel → respons HTTP dengan pesan untuk admin (sama dengan Kelola Mapel).
export function responsGagalMapel(g: GagalMapel): Response {
  switch (g.kode) {
    case "tidak_ditemukan":
      return galatAdmin(404, g.kode, "Mapel tidak ditemukan.");
    case "nama_terpakai":
      return galatAdmin(409, g.kode, "Nama mapel ini sudah ada.", {
        rincian: { nama: ["Nama mapel ini sudah ada."] },
      });
    case "induk_tidak_valid":
      return galatAdmin(
        400,
        g.kode,
        "Induk harus mapel utama yang ada. Sub-mapel hanya satu tingkat.",
        { rincian: { indukId: ["Pilih mapel utama sebagai induk."] } },
      );
    case "punya_sub_mapel":
      return galatAdmin(
        409,
        g.kode,
        `Mapel ini masih punya ${g.jumlah} sub-mapel. Hapus atau pindahkan sub-mapelnya dulu.`,
        { jumlah: g.jumlah },
      );
    case "masih_dipakai":
      return galatAdmin(
        409,
        g.kode,
        `Tidak bisa dihapus: masih diampu ${g.jumlahUstad} ustad dan dipakai ${g.jumlahKelas} kelas. Ubah dulu data ustad dan kelasnya.`,
        { jumlahUstad: g.jumlahUstad, jumlahKelas: g.jumlahKelas },
      );
  }
}
