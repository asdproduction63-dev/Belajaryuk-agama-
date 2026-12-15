import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { ubahStatusUstadDb } from "@/lib/data/admin-ustad";
import { skemaStatusAktif } from "@/lib/validasi/umum";
import { responsGagalUstad } from "../../galat";

// PATCH /api/admin/ustad/:id/status { aktif } → 200 { data: { statusAktif } } | 400 | 404.
// Nonaktif: hilang dari katalog, tidak bisa dipilih untuk kelas baru, dan Panel Ustad
// tertutup untuknya; kelas yang sudah ada tetap berjalan.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/ustad/[ustadId]/status">,
) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { ustadId } = await ctx.params;
  const body = await bacaBody(request, skemaStatusAktif);
  if (!body.ok) return body.respons;
  const hasil = await ubahStatusUstadDb(ustadId, body.data.aktif);
  if (!hasil.ok) return responsGagalUstad(hasil);
  return Response.json(
    { data: { statusAktif: hasil.statusAktif } },
    { headers: tanpaCache },
  );
}
