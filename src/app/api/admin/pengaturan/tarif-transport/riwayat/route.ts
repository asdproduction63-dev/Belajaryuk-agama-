import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import {
  riwayatTarifAdminDb,
  tarifBerlakuPadaDb,
} from "@/lib/data/admin-pengaturan";
import { skemaQueryRiwayatTarif } from "@/lib/validasi/pengaturan";

// GET /api/admin/pengaturan/tarif-transport/riwayat → 200 { data: RiwayatTarifAdmin[] }
// (terbaru dulu, dengan periode berlaku dan jumlah perhitungan di periode itu).
// ?pada=2026-12-01T10:00:00+07:00 → 200 { data: { pada, tarifPerKm } }: tarif yang berlaku
// saat itu, untuk mencocokkan perhitungan lama. | 400 waktu tidak valid.
export async function GET(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const url = new URL(request.url);
  const query = skemaQueryRiwayatTarif.safeParse({
    pada: url.searchParams.get("pada") ?? undefined,
  });
  if (!query.success) {
    return galatAdmin(
      400,
      "parameter_tidak_valid",
      "Waktu harus berformat ISO, mis. 2026-12-01T10:00:00+07:00.",
    );
  }
  if (query.data.pada) {
    const pada = new Date(query.data.pada);
    const tarifPerKm = await tarifBerlakuPadaDb(pada);
    return Response.json(
      { data: { pada: pada.toISOString(), tarifPerKm } },
      { headers: tanpaCache },
    );
  }
  const data = await riwayatTarifAdminDb();
  return Response.json({ data }, { headers: tanpaCache });
}
