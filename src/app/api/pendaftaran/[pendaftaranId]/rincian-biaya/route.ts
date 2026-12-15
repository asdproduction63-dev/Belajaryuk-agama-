import { rincianBiayaPendaftaran } from "@/lib/data/pendaftaran";
import { penggunaSaatIni } from "@/lib/sesi";

const tanpaCache = { "Cache-Control": "private, no-store" };

// GET /api/pendaftaran/:id/rincian-biaya
// → 200 { data: { tarifKelas, transport, titik, tagihan, ... } }
// | 401 belum login | 404 tidak ada ATAU bukan admin / ustad kelasnya / murid pemiliknya
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/pendaftaran/[pendaftaranId]/rincian-biaya">,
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
  const { pendaftaranId } = await ctx.params;
  const data = await rincianBiayaPendaftaran(pengguna, pendaftaranId);
  if (!data) {
    return Response.json(
      {
        error: {
          kode: "tidak_ditemukan",
          pesan: "Pendaftaran tidak ditemukan.",
        },
      },
      { status: 404, headers: tanpaCache },
    );
  }
  return Response.json({ data }, { headers: tanpaCache });
}
