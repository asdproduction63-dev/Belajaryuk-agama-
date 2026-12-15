import "server-only";
import { periksaAksesAdmin, type AlasanAdminDitolak } from "@/lib/akses-admin";
import { penggunaSaatIni } from "@/lib/sesi";

export const tanpaCache = { "Cache-Control": "private, no-store" };

const pesanDitolak: Record<AlasanAdminDitolak, string> = {
  belum_masuk: "Silakan masuk sebagai admin terlebih dahulu.",
  bukan_admin: "Hanya admin lembaga yang boleh memakai fitur ini.",
  wajib_ganti_password:
    "Ganti password awal Anda dulu lewat POST /api/akun/ganti-password.",
};

export function galatAdmin(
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

// Gerbang semua endpoint admin: id admin selalu dari sesi, tidak pernah dari permintaan.
// Hasil: userId admin, atau Response 401/403 yang siap dikembalikan.
export async function adminDariSesi(): Promise<
  { ok: true; userId: string } | { ok: false; respons: Response }
> {
  const akses = periksaAksesAdmin(await penggunaSaatIni());
  if (akses.boleh) return { ok: true, userId: akses.userId };
  return {
    ok: false,
    respons: galatAdmin(
      akses.alasan === "belum_masuk" ? 401 : 403,
      akses.alasan,
      pesanDitolak[akses.alasan],
    ),
  };
}
