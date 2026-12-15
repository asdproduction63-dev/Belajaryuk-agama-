import { galatUstad, tanpaCache, ustadDariSesi } from "@/lib/api-ustad";
import { mulaiKelasUstad } from "@/lib/data/tautan";
import { MENIT_BUKA_SEBELUM } from "@/lib/mulai-kelas";

// GET /api/ustad/kelas/:kelasId/mulai → 200 { data: { kelasId, platform, status, sekarang } }
// status.kode: "siap" (berisi url) | "belum" (bukaPada, ms) | "tanpa_tautan" | "selesai".
// Tautan meeting hanya dikirim saat "siap": mulai 15 menit sebelum jadwal sampai kelas
// berakhir. | 401 | 403 | 404 bukan kelas Anda | 409 kelas di rumah (tanpa ruang online).
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/ustad/kelas/[kelasId]/mulai">,
) {
  const sesi = await ustadDariSesi();
  if (!sesi.ok) return sesi.respons;

  const { kelasId } = await ctx.params;
  const hasil = await mulaiKelasUstad(sesi.ustadId, kelasId);
  if (!hasil.ok) {
    return hasil.kode === "kelas_offline"
      ? galatUstad(
          409,
          "kelas_offline",
          "Kelas ini diadakan di rumah murid, tanpa ruang online.",
        )
      : galatUstad(
          404,
          "tidak_ditemukan",
          "Kelas tidak ditemukan di daftar kelas Anda.",
        );
  }
  return Response.json(
    { data: hasil.data, aturan: { menitBukaSebelum: MENIT_BUKA_SEBELUM } },
    { headers: tanpaCache },
  );
}
