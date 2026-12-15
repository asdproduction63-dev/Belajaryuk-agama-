import type { NextRequest } from "next/server";
import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { daftarPembayaranAdmin } from "@/lib/data/verifikasi-pembayaran";
import { skemaQueryPembayaranAdmin } from "@/lib/validasi/bukti-bayar";

// GET /api/admin/pembayaran?status=menunggu_verifikasi|belum_bayar|lunas|semua&cari=<teks>
// → 200 { data: PembayaranAdmin[] } (paling banyak 200) | 401 | 403.
// Bawaan: antrean bukti yang menunggu verifikasi, dari yang paling lama dikirim.
export async function GET(request: NextRequest) {
  const admin = await adminDariSesi();
  if (!admin.ok) return admin.respons;
  const q = request.nextUrl.searchParams;
  const saring = skemaQueryPembayaranAdmin.parse({
    status: q.get("status") ?? undefined,
    cari: q.get("cari") || undefined,
  });
  const data = await daftarPembayaranAdmin(saring);
  return Response.json({ data }, { headers: tanpaCache });
}
