import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { formUstadDb, hapusUstadDb, ubahUstadDb } from "@/lib/data/admin-ustad";
import { skemaUbahUstad } from "@/lib/validasi/ustad";
import { responsGagalUstad } from "../galat";

type Ctx = RouteContext<"/api/admin/ustad/[ustadId]">;

// GET /api/admin/ustad/:id → 200 { data: isian form ubah + email + statusAktif } | 404.
export async function GET(_request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { ustadId } = await ctx.params;
  const data = await formUstadDb(ustadId);
  if (!data)
    return galatAdmin(404, "tidak_ditemukan", "Ustad tidak ditemukan.");
  return Response.json({ data }, { headers: tanpaCache });
}

// PATCH /api/admin/ustad/:id (body = skemaUbahUstad, tanpa email) → 200 { data: { id } }
// | 400 | 404 | 409 mapel_masih_dipakai / mode_masih_dipakai.
export async function PATCH(request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { ustadId } = await ctx.params;
  const body = await bacaBody(request, skemaUbahUstad);
  if (!body.ok) return body.respons;
  const hasil = await ubahUstadDb(ustadId, body.data);
  if (!hasil.ok) return responsGagalUstad(hasil);
  return Response.json({ data: { id: ustadId } }, { headers: tanpaCache });
}

// DELETE /api/admin/ustad/:id → 200 | 404 | 409 pernah_punya_kelas (pakai nonaktifkan).
export async function DELETE(_request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { ustadId } = await ctx.params;
  const hasil = await hapusUstadDb(ustadId);
  if (!hasil.ok) return responsGagalUstad(hasil);
  return Response.json({ data: { id: ustadId } }, { headers: tanpaCache });
}
