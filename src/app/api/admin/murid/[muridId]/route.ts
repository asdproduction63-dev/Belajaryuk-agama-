import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { formMuridDb, hapusMuridDb, ubahMuridDb } from "@/lib/data/admin-murid";
import { skemaUbahMurid } from "@/lib/validasi/murid";
import { responsGagalMurid } from "../galat";

type Ctx = RouteContext<"/api/admin/murid/[muridId]">;

// GET /api/admin/murid/:id → 200 { data: isian form ubah + email + statusAktif } | 404.
export async function GET(_request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { muridId } = await ctx.params;
  const data = await formMuridDb(muridId);
  if (!data)
    return galatAdmin(404, "tidak_ditemukan", "Murid tidak ditemukan.");
  return Response.json({ data }, { headers: tanpaCache });
}

// PATCH /api/admin/murid/:id (body = skemaUbahMurid, tanpa email) → 200 | 400 | 404.
export async function PATCH(request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { muridId } = await ctx.params;
  const body = await bacaBody(request, skemaUbahMurid);
  if (!body.ok) return body.respons;
  const hasil = await ubahMuridDb(muridId, body.data);
  if (!hasil.ok) return responsGagalMurid(hasil);
  return Response.json({ data: { id: muridId } }, { headers: tanpaCache });
}

// DELETE /api/admin/murid/:id → 200 | 404 | 409 pernah_mendaftar (pakai nonaktifkan).
export async function DELETE(_request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { muridId } = await ctx.params;
  const hasil = await hapusMuridDb(muridId);
  if (!hasil.ok) return responsGagalMurid(hasil);
  return Response.json({ data: { id: muridId } }, { headers: tanpaCache });
}
