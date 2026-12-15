import { tautanMeetingKelas } from "@/lib/data/tautan";
import { penggunaSaatIni } from "@/lib/sesi";

const tanpaCache = { "Cache-Control": "private, no-store" };

// GET /api/kelas/:kelasId/tautan → 200 { data: { kelasId, platform, linkMeeting } }
// | 401 belum login | 404 kelas tidak ada ATAU pengguna tidak berhak (murid belum disetujui,
// kelas sudah berakhir, ustad lain). Aturan lengkap: src/lib/data/tautan.ts.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/kelas/[kelasId]/tautan">,
) {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) {
    return Response.json(
      {
        error: { kode: "belum_masuk", pesan: "Silakan masuk terlebih dahulu." },
      },
      { status: 401, headers: tanpaCache },
    );
  }
  const { kelasId } = await ctx.params;
  const hasil = await tautanMeetingKelas(pengguna, kelasId);
  if (!hasil.ok) {
    return Response.json(
      {
        error: {
          kode: "tidak_ditemukan",
          pesan: "Tautan meeting tidak tersedia untuk Anda di kelas ini.",
        },
      },
      { status: 404, headers: tanpaCache },
    );
  }
  return Response.json({ data: hasil.data }, { headers: tanpaCache });
}
