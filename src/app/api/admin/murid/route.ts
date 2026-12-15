import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { daftarMuridAdminDb, tambahMuridDb } from "@/lib/data/admin-murid";
import { skemaQueryMuridAdmin, skemaTambahMurid } from "@/lib/validasi/murid";
import { responsGagalMurid } from "./galat";

// GET /api/admin/murid?status=semua|aktif|nonaktif&cari= → 200 { data: MuridAdminDb[] }
// (urut nama; cari di nama, wilayah, atau email).
export async function GET(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const url = new URL(request.url);
  const query = skemaQueryMuridAdmin.safeParse({
    status: url.searchParams.get("status") ?? undefined,
    cari: url.searchParams.get("cari") ?? undefined,
  });
  if (!query.success) {
    return galatAdmin(400, "parameter_tidak_valid", "Filter tidak dikenal.", {
      rincian: query.error.flatten().fieldErrors,
    });
  }
  const data = await daftarMuridAdminDb(query.data);
  return Response.json({ data }, { headers: tanpaCache });
}

// POST /api/admin/murid (body = skemaTambahMurid) → 201 { data: { id, passwordSementara } }.
// Membuat akun masuk murid; password sementara hanya ditampilkan sekali dan wajib diganti
// murid saat pertama masuk. | 400 | 409 email_terpakai.
export async function POST(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const body = await bacaBody(request, skemaTambahMurid);
  if (!body.ok) return body.respons;
  const hasil = await tambahMuridDb(body.data);
  if (!hasil.ok) return responsGagalMurid(hasil);
  return Response.json(
    { data: { id: hasil.id, passwordSementara: hasil.passwordSementara } },
    { status: 201, headers: tanpaCache },
  );
}
