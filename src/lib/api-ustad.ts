import "server-only";
import { periksaAksesUstad, type AlasanDitolak } from "@/lib/akses-ustad";
import { penggunaSaatIni } from "@/lib/sesi";

export const tanpaCache = { "Cache-Control": "private, no-store" };

const pesanDitolak: Record<AlasanDitolak, string> = {
  belum_masuk: "Silakan masuk sebagai ustad terlebih dahulu.",
  bukan_ustad: "Halaman ini khusus ustad.",
  admin:
    "Akun admin tidak punya jadwal mengajar. Lihat data kelas di Panel Admin.",
  profil_belum_ada: "Profil ustad Anda belum dibuat. Hubungi admin.",
  wajib_ganti_password:
    "Ganti password awal Anda dulu lewat POST /api/akun/ganti-password.",
  nonaktif:
    "Akun ustad Anda sedang dinonaktifkan admin. Hubungi admin untuk mengaktifkannya kembali.",
};

// Gerbang semua endpoint Panel Ustad: ustadId selalu dari sesi, tidak pernah dari permintaan.
// Hasil: userId + ustadId, atau Response 401/403 yang siap dikembalikan.
export async function ustadDariSesi(): Promise<
  | { ok: true; userId: string; ustadId: string }
  | { ok: false; respons: Response }
> {
  const pengguna = await penggunaSaatIni();
  const akses = periksaAksesUstad(pengguna);
  if (akses.boleh && pengguna) {
    return { ok: true, userId: pengguna.userId, ustadId: akses.ustadId };
  }
  if (akses.boleh) throw new Error("Akses ustad tanpa pengguna.");
  return {
    ok: false,
    respons: Response.json(
      { error: { kode: akses.alasan, pesan: pesanDitolak[akses.alasan] } },
      {
        status: akses.alasan === "belum_masuk" ? 401 : 403,
        headers: tanpaCache,
      },
    ),
  };
}

export function galatUstad(
  status: number,
  kode: string,
  pesan: string,
  tambahan?: Record<string, unknown>,
) {
  return Response.json(
    { error: { kode, pesan, ...tambahan } },
    { status, headers: tanpaCache },
  );
}
