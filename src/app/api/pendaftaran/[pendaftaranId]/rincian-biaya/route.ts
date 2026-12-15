import { rincianBiayaPendaftaran } from "@/lib/data/pendaftaran";
import { penggunaDariSesi } from "@/lib/api-pengguna";

const tanpaCache = { "Cache-Control": "private, no-store" };

// GET /api/pendaftaran/:id/rincian-biaya
// → 200 { data: { tarifKelas, transport, titik, biayaPerPertemuan { tarifKelas,
//   biayaTransport, total, lengkap }, tagihan [{ id, jenis, jumlah, status, tanggalBayar,
//   adaBukti, alasanBuktiDitolak, diverifikasiPada, catatanBukti }], ringkasanTagihan } }
//   catatanBukti selalu null untuk ustad.
// | 401 belum login | 403 nonaktif atau wajib ganti password | 404 tidak ada ATAU bukan admin / ustad kelasnya / murid pemiliknya
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/pendaftaran/[pendaftaranId]/rincian-biaya">,
) {
  const akses = await penggunaDariSesi();
  if (!akses.ok) return akses.respons;
  const pengguna = akses.pengguna;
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
