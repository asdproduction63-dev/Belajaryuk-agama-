import type { NextRequest } from "next/server";
import { z } from "zod";
import { galatUstad, tanpaCache, ustadDariSesi } from "@/lib/api-ustad";
import { pendaftaranMasukUstad } from "@/lib/data/keputusan-pendaftaran";
import { skemaQueryPendaftaranMasuk } from "@/lib/validasi/keputusan";

// GET /api/ustad/pendaftaran?status=menunggu|disetujui|ditolak|semua&kelas=<id>
// → 200 { data: PendaftaranMasukUstad[] }: pendaftaran di kelas milik ustad yang sedang masuk
// (bawaan: yang menunggu, paling lama dulu; maksimal 200).
// | 400 parameter tidak valid | 401 belum masuk | 403 bukan ustad.
export async function GET(request: NextRequest) {
  const sesi = await ustadDariSesi();
  if (!sesi.ok) return sesi.respons;

  const q = request.nextUrl.searchParams;
  const saring = skemaQueryPendaftaranMasuk.safeParse({
    status: q.get("status") || undefined,
    kelas: q.get("kelas") || undefined,
  });
  if (!saring.success) {
    return galatUstad(400, "parameter_tidak_valid", "Parameter tidak valid.", {
      rincian: z.flattenError(saring.error).fieldErrors,
    });
  }
  const data = await pendaftaranMasukUstad(sesi.ustadId, saring.data);
  return Response.json({ data }, { headers: tanpaCache });
}
