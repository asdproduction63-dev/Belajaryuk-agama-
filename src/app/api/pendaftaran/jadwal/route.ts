import { jadwalDisetujui } from "@/lib/data/pendaftaran";
import { muridDariSesi } from "@/lib/api-pengguna";

// GET /api/pendaftaran/jadwal → 200 { data: JadwalDisetujui[] } (kelas disetujui yang belum
// berakhir, terdekat dulu, beserta tautan meeting, tanggalWib, sedangBerlangsung, dan biaya
// per pertemuan) | 401 belum masuk | 403 bukan murid, nonaktif, atau wajib ganti password
export async function GET() {
  const murid = await muridDariSesi();
  if (!murid.ok) return murid.respons;
  const data = await jadwalDisetujui(murid.muridId);
  return Response.json(
    { data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
