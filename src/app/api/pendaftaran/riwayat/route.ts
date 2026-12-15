import type { NextRequest } from "next/server";
import { z } from "zod";
import { riwayatKelasMurid, skemaFilterRiwayat } from "@/lib/data/pendaftaran";
import { muridSaatIni } from "@/lib/sesi";

const tanpaCache = { "Cache-Control": "private, no-store" };

// GET /api/pendaftaran/riwayat?batas=20&sebelum=<kursor>
// → 200 { data: RiwayatKelas[], berikutnya: kursor | null } (kelas selesai & pendaftaran
//   ditolak, terbaru dulu, tanpa tautan meeting) | 400 parameter | 401 belum masuk
export async function GET(request: NextRequest) {
  const murid = await muridSaatIni();
  if (!murid) {
    return Response.json(
      {
        error: {
          kode: "belum_masuk",
          pesan: "Silakan masuk sebagai murid untuk melihat riwayat Anda.",
        },
      },
      { status: 401, headers: tanpaCache },
    );
  }
  const q = request.nextUrl.searchParams;
  const filter = skemaFilterRiwayat.safeParse({
    batas: q.get("batas") ?? undefined,
    sebelum: q.get("sebelum") ?? undefined,
  });
  if (!filter.success) {
    return Response.json(
      {
        error: {
          kode: "parameter_tidak_valid",
          pesan: "Parameter riwayat tidak valid.",
          rincian: z.flattenError(filter.error).fieldErrors,
        },
      },
      { status: 400, headers: tanpaCache },
    );
  }
  const hasil = await riwayatKelasMurid(murid.muridId, filter.data);
  return Response.json(hasil, { headers: tanpaCache });
}
