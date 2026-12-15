import { ringkasanPembayaran } from "@/lib/data/pendaftaran";
import { muridDariSesi } from "@/lib/api-pengguna";

const tanpaCache = { "Cache-Control": "private, no-store" };

// GET /api/pembayaran → 200 { data: { total: { belumBayar, menungguVerifikasi, lunas },
//   tagihan: [...] } } milik murid yang login | 401 belum masuk | 403 bukan murid, nonaktif, atau wajib ganti password
// Rincian per pendaftaran (termasuk transport): GET /api/pendaftaran/:id/rincian-biaya.
export async function GET() {
  const murid = await muridDariSesi();
  if (!murid.ok) return murid.respons;
  const data = await ringkasanPembayaran(murid.muridId);
  return Response.json({ data }, { headers: tanpaCache });
}
