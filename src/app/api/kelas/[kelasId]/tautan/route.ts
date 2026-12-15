import { tautanMeetingKelas } from "@/lib/data/tautan";
import { penggunaDariSesi } from "@/lib/api-pengguna";

const tanpaCache = { "Cache-Control": "private, no-store" };

// GET /api/kelas/:kelasId/tautan → 200 { data: { kelasId, platform, linkMeeting } }
// | 401 belum login | 403 nonaktif atau wajib ganti password | 404 kelas tidak ada ATAU pengguna tidak berhak (murid belum disetujui,
// kelas sudah berakhir, ustad lain). Aturan lengkap: src/lib/data/tautan.ts.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/kelas/[kelasId]/tautan">,
) {
  const akses = await penggunaDariSesi();
  if (!akses.ok) return akses.respons;
  const pengguna = akses.pengguna;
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
