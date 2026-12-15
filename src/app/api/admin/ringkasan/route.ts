import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { ringkasanAdminDb } from "@/lib/data/ringkasan-admin";

// GET /api/admin/ringkasan → 200 { data: RingkasanAdminDb }: jumlah ustad, murid, kelas aktif,
// mapel, dan pendaftaran menunggu, beserta daftar pendaftaran menunggu (terlama di atas) dan
// kelas online yang belum punya tautan meeting. | 401 belum masuk | 403 bukan admin atau
// password awal belum diganti.
export async function GET() {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const data = await ringkasanAdminDb();
  return Response.json({ data }, { headers: tanpaCache });
}
