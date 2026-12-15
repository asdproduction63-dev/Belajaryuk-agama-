import "server-only";
import { penggunaSaatIni, type PenggunaMasuk } from "@/lib/sesi";

// Gerbang endpoint di luar Panel Admin dan Panel Ustad (lihat juga api-admin.ts dan
// api-ustad.ts). Aturannya sama untuk semua peran: harus masuk, akun tidak dinonaktifkan,
// dan password awal sudah diganti. Id pengguna dan profil selalu dari sesi, tidak pernah dari
// permintaan.

const tanpaCache = { "Cache-Control": "private, no-store" };

type Ditolak = { ok: false; respons: Response };

const tolak = (status: 401 | 403, kode: string, pesan: string): Ditolak => ({
  ok: false,
  respons: Response.json(
    { error: { kode, pesan } },
    { status, headers: tanpaCache },
  ),
});

const BELUM_MASUK = () =>
  tolak(401, "belum_masuk", "Silakan masuk terlebih dahulu.");

function periksaUmum(pengguna: PenggunaMasuk | null): Ditolak | null {
  if (!pengguna) return BELUM_MASUK();
  if (pengguna.nonaktif) {
    return tolak(
      403,
      "nonaktif",
      "Akun Anda sedang dinonaktifkan admin. Hubungi admin untuk mengaktifkannya kembali.",
    );
  }
  if (pengguna.wajibGantiPassword) {
    return tolak(
      403,
      "wajib_ganti_password",
      "Ganti password awal Anda dulu lewat POST /api/akun/ganti-password.",
    );
  }
  return null;
}

// Peran apa pun yang sudah masuk dan siap memakai aplikasi. Pemeriksaan hak atas datanya
// (mis. murid pemilik pendaftaran, ustad pengajar kelas) tetap di lapisan data.
export async function penggunaDariSesi(): Promise<
  { ok: true; pengguna: PenggunaMasuk } | Ditolak
> {
  const pengguna = await penggunaSaatIni();
  const ditolak = periksaUmum(pengguna);
  if (ditolak) return ditolak;
  return { ok: true, pengguna: pengguna! };
}

// Khusus murid: dipakai endpoint pendaftaran, jadwal, riwayat, pembayaran, dan lokasi rumah.
export async function muridDariSesi(): Promise<
  { ok: true; userId: string; muridId: string } | Ditolak
> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) return BELUM_MASUK();
  if (pengguna.peran !== "murid") {
    return tolak(
      403,
      "bukan_murid",
      pengguna.peran === "admin"
        ? "Akun admin tidak mendaftar kelas. Kelola pendaftaran lewat Panel Admin."
        : "Fitur ini khusus akun murid.",
    );
  }
  const ditolak = periksaUmum(pengguna);
  if (ditolak) return ditolak;
  if (!pengguna.muridId) {
    return tolak(
      403,
      "profil_belum_ada",
      "Profil murid Anda belum dibuat. Hubungi admin.",
    );
  }
  return { ok: true, userId: pengguna.userId, muridId: pengguna.muridId };
}
