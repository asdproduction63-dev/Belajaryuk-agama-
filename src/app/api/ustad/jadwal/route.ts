import type { NextRequest } from "next/server";
import { z } from "zod";
import { tanpaCache, ustadDariSesi } from "@/lib/api-ustad";
import { jadwalMengajarPekan, skemaQueryJadwal } from "@/lib/data/jadwal-ustad";

// GET /api/ustad/jadwal?pekan=YYYY-MM-DD → 200 { data: JadwalPekanUstad }: kelas milik ustad
// yang sedang masuk pada pekan Senin–Minggu (WIB) yang memuat tanggal itu (kosong = pekan
// ini), beserta peserta, pendaftar menunggu, dan kelas berikutnya sesudah pekan itu.
// | 400 tanggal tidak valid | 401 belum masuk | 403 bukan ustad / profil ustad belum ada.
export async function GET(request: NextRequest) {
  const sesi = await ustadDariSesi();
  if (!sesi.ok) return sesi.respons;

  const query = skemaQueryJadwal.safeParse({
    pekan: request.nextUrl.searchParams.get("pekan") || undefined,
  });
  if (!query.success) {
    return Response.json(
      {
        error: {
          kode: "parameter_tidak_valid",
          pesan: "Tanggal pekan tidak valid. Gunakan format YYYY-MM-DD.",
          rincian: z.flattenError(query.error).fieldErrors,
        },
      },
      { status: 400, headers: tanpaCache },
    );
  }

  const data = await jadwalMengajarPekan(sesi.ustadId, query.data.pekan);
  return Response.json({ data }, { headers: tanpaCache });
}
