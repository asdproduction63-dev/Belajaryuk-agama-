import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { pendaftaranMasukAdmin } from "@/lib/data/keputusan-pendaftaran";
import { skemaQueryPendaftaranAdmin } from "@/lib/validasi/keputusan";

// GET /api/admin/pendaftaran?status=menunggu|disetujui|ditolak|semua&cara=semua|rumah|online&cari=
// → 200 { data: PendaftaranMasukAdmin[] } (yang menunggu paling lama di atas). Nilai filter
// yang tidak dikenal memakai nilai bawaan.
export async function GET(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const sp = new URL(request.url).searchParams;
  const saring = skemaQueryPendaftaranAdmin.parse({
    status: sp.get("status") ?? undefined,
    cara: sp.get("cara") ?? undefined,
    cari: sp.get("cari") || undefined,
  });
  const data = await pendaftaranMasukAdmin(saring);
  return Response.json({ data }, { headers: tanpaCache });
}
