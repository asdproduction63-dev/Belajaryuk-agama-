import type { NextRequest } from "next/server";
import { z } from "zod";
import { galatUstad, tanpaCache, ustadDariSesi } from "@/lib/api-ustad";
import { muridPerKelasUstad } from "@/lib/data/murid-ustad";
import { skemaQueryMuridUstad } from "@/lib/validasi/keputusan";

// GET /api/ustad/murid?kelas=<id>&status=semua|menunggu|disetujui|ditolak|selesai&cari=<kata>
// → 200 { data: KelasDenganMuridUstad[] }: murid per kelas milik ustad yang sedang masuk.
// Tanpa kelas: hanya kelas yang punya murid cocok. cari mencocokkan nama atau wilayah.
// | 400 parameter tidak valid | 401 | 403 | 404 kelas bukan milik Anda.
export async function GET(request: NextRequest) {
  const sesi = await ustadDariSesi();
  if (!sesi.ok) return sesi.respons;

  const q = request.nextUrl.searchParams;
  const saring = skemaQueryMuridUstad.safeParse({
    kelas: q.get("kelas") || undefined,
    status: q.get("status") || undefined,
    cari: q.get("cari") || undefined,
  });
  if (!saring.success) {
    return galatUstad(400, "parameter_tidak_valid", "Parameter tidak valid.", {
      rincian: z.flattenError(saring.error).fieldErrors,
    });
  }
  const data = await muridPerKelasUstad(sesi.ustadId, saring.data);
  if (data === null) {
    return galatUstad(
      404,
      "kelas_tidak_ditemukan",
      "Kelas tidak ditemukan di daftar kelas Anda.",
    );
  }
  return Response.json({ data }, { headers: tanpaCache });
}
