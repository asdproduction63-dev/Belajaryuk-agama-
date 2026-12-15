import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { daftarUstadAdminDb, tambahUstadDb } from "@/lib/data/admin-ustad";
import { skemaQueryUstadAdmin, skemaTambahUstad } from "@/lib/validasi/ustad";
import { responsGagalUstad } from "./galat";

// GET /api/admin/ustad?status=semua|aktif|nonaktif&cari= → 200 { data: UstadAdminDb[] }
// (aktif dulu, lalu urut nama; cari di nama, wilayah, atau email).
export async function GET(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const url = new URL(request.url);
  const query = skemaQueryUstadAdmin.safeParse({
    status: url.searchParams.get("status") ?? undefined,
    cari: url.searchParams.get("cari") ?? undefined,
  });
  if (!query.success) {
    return galatAdmin(400, "parameter_tidak_valid", "Filter tidak dikenal.", {
      rincian: query.error.flatten().fieldErrors,
    });
  }
  const data = await daftarUstadAdminDb(query.data);
  return Response.json({ data }, { headers: tanpaCache });
}

// POST /api/admin/ustad (body = skemaTambahUstad) → 201 { data: { id, passwordSementara } }.
// Membuat akun masuk ustad; password sementara hanya ditampilkan sekali dan wajib diganti
// ustad saat pertama masuk. | 400 | 409 email_terpakai.
export async function POST(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const body = await bacaBody(request, skemaTambahUstad);
  if (!body.ok) return body.respons;
  const hasil = await tambahUstadDb(body.data);
  if (!hasil.ok) return responsGagalUstad(hasil);
  return Response.json(
    { data: { id: hasil.id, passwordSementara: hasil.passwordSementara } },
    { status: 201, headers: tanpaCache },
  );
}
