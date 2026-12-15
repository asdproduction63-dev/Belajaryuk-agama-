import { jadwalDisetujui } from "@/lib/data/pendaftaran";
import { muridSaatIni } from "@/lib/sesi";

// GET /api/pendaftaran/jadwal → 200 { data: JadwalDisetujui[] } (kelas disetujui yang belum
// berakhir, terdekat dulu, beserta tautan meeting, tanggalWib, sedangBerlangsung, dan biaya
// per pertemuan) | 401 bila belum masuk.
export async function GET() {
  const murid = await muridSaatIni();
  if (!murid) {
    return Response.json(
      {
        error: {
          kode: "belum_masuk",
          pesan: "Silakan masuk sebagai murid untuk melihat jadwal Anda.",
        },
      },
      { status: 401 },
    );
  }
  const data = await jadwalDisetujui(murid.muridId);
  return Response.json(
    { data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
