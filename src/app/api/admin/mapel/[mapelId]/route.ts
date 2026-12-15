import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { hapusMapelDb, ubahMapelDb } from "@/lib/data/admin-mapel";
import { skemaMapel } from "@/lib/validasi/mapel";
import { responsGagalMapel } from "../galat";

type Ctx = RouteContext<"/api/admin/mapel/[mapelId]">;

// PATCH /api/admin/mapel/:id { nama, indukId, deskripsi, ikon } → 200 | 400 | 404
// | 409 nama_terpakai / punya_sub_mapel (mapel yang punya sub tidak bisa dijadikan sub).
export async function PATCH(request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { mapelId } = await ctx.params;
  const body = await bacaBody(request, skemaMapel);
  if (!body.ok) return body.respons;
  const hasil = await ubahMapelDb(mapelId, body.data);
  if (!hasil.ok) return responsGagalMapel(hasil);
  return Response.json({ data: { id: mapelId } }, { headers: tanpaCache });
}

// DELETE /api/admin/mapel/:id → 200 | 404 | 409 masih_dipakai / punya_sub_mapel.
export async function DELETE(_request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { mapelId } = await ctx.params;
  const hasil = await hapusMapelDb(mapelId);
  if (!hasil.ok) return responsGagalMapel(hasil);
  return Response.json({ data: { id: mapelId } }, { headers: tanpaCache });
}
