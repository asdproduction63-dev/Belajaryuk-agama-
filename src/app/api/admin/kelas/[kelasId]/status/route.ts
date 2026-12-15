import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { ubahStatusKelasDb } from "@/lib/data/admin-kelas";
import { skemaStatusKelas } from "@/lib/validasi/kelas";
import { responsGagalKelas } from "../../galat";

// PATCH /api/admin/kelas/:id/status { selesai } → 200 { data: { status } } | 400 | 404
// | 409 sudah_lewat. Selesai: kelas tidak menerima pendaftaran dan tautannya tidak dibagikan.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/kelas/[kelasId]/status">,
) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { kelasId } = await ctx.params;
  const body = await bacaBody(request, skemaStatusKelas);
  if (!body.ok) return body.respons;
  const hasil = await ubahStatusKelasDb(kelasId, body.data.selesai);
  if (!hasil.ok) return responsGagalKelas(hasil);
  return Response.json(
    { data: { status: hasil.status } },
    { headers: tanpaCache },
  );
}
