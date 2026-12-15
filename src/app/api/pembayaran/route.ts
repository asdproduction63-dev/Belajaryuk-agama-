import { ringkasanPembayaran } from "@/lib/data/pendaftaran";
import { muridSaatIni } from "@/lib/sesi";

const tanpaCache = { "Cache-Control": "private, no-store" };

// GET /api/pembayaran → 200 { data: { total: { belumBayar, menungguVerifikasi, lunas },
//   tagihan: [...] } } milik murid yang login | 401
// Rincian per pendaftaran (termasuk transport): GET /api/pendaftaran/:id/rincian-biaya.
export async function GET() {
  const murid = await muridSaatIni();
  if (!murid) {
    return Response.json(
      {
        error: {
          kode: "belum_masuk",
          pesan: "Silakan masuk sebagai murid untuk melihat pembayaran Anda.",
        },
      },
      { status: 401, headers: tanpaCache },
    );
  }
  const data = await ringkasanPembayaran(murid.muridId);
  return Response.json({ data }, { headers: tanpaCache });
}
