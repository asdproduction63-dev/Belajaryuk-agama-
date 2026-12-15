import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { ubahStatusMuridDb } from "@/lib/data/admin-murid";
import { skemaStatusAktif } from "@/lib/validasi/umum";
import { responsGagalMurid } from "../../galat";

// PATCH /api/admin/murid/:id/status { aktif } → 200 { data: { statusAktif, sesiDicabut } }
// | 400 | 404. Nonaktif: murid langsung keluar dari semua perangkat dan tidak bisa masuk atau
// mendaftar kelas; pendaftaran yang sudah ada tidak dibatalkan otomatis.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/murid/[muridId]/status">,
) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { muridId } = await ctx.params;
  const body = await bacaBody(request, skemaStatusAktif);
  if (!body.ok) return body.respons;
  const hasil = await ubahStatusMuridDb(muridId, body.data.aktif);
  if (!hasil.ok) return responsGagalMurid(hasil);
  return Response.json(
    {
      data: { statusAktif: hasil.statusAktif, sesiDicabut: hasil.sesiDicabut },
    },
    { headers: tanpaCache },
  );
}
