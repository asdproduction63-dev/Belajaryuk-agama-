import type { NextRequest } from "next/server";
import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { rekapAdminDb } from "@/lib/data/rekap-admin";
import { skemaQueryRekap } from "@/lib/validasi/rekap";

// GET /api/admin/rekap?periode=YYYY-MM|semua&ustad=<id ustad>|semua&cara=semua|rumah|online
// → 200 { data: { baris: BarisRekap[], terpotong, periodeTersedia, ustad } } | 401 | 403.
// Periode = bulan jadwal kelas menurut WIB. Nilai saringan yang tidak dikenal kembali ke
// "semua", jadi tautan lama tetap terbuka.
export async function GET(request: NextRequest) {
  const admin = await adminDariSesi();
  if (!admin.ok) return admin.respons;
  const q = request.nextUrl.searchParams;
  const saring = skemaQueryRekap.parse({
    periode: q.get("periode") ?? undefined,
    ustad: q.get("ustad") ?? undefined,
    cara: q.get("cara") ?? undefined,
  });
  const data = await rekapAdminDb(saring);
  return Response.json({ data }, { headers: tanpaCache });
}
