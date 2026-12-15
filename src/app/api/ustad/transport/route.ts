import { tanpaCache, ustadDariSesi } from "@/lib/api-ustad";
import { transportPrivatUstad } from "@/lib/data/transport-ustad";

// GET /api/ustad/transport → 200 { data: TransportPrivatUstad[] }: murid kelas privat di rumah
// milik ustad yang sedang masuk (menunggu dan disetujui), dengan jarak dan biaya transport.
// Biaya resmi diambil dari perhitungan yang dikunci saat murid mendaftar; tanpa itu dihitung
// ulang sebagai perkiraan. Alamat dan titik peta hanya untuk pendaftaran yang disetujui.
// | 401 belum masuk | 403 bukan ustad.
export async function GET() {
  const sesi = await ustadDariSesi();
  if (!sesi.ok) return sesi.respons;
  const data = await transportPrivatUstad(sesi.ustadId);
  return Response.json({ data }, { headers: tanpaCache });
}
