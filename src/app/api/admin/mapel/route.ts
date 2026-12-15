import { adminDariSesi, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import { daftarMapelAdminDb, tambahMapelDb } from "@/lib/data/admin-mapel";
import { skemaMapel } from "@/lib/validasi/mapel";
import { responsGagalMapel } from "./galat";

// GET /api/admin/mapel → 200 { data: MapelAdminDb[] } (dengan jumlah ustad, kelas, sub-mapel).
export async function GET() {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const data = await daftarMapelAdminDb();
  return Response.json({ data }, { headers: tanpaCache });
}

// POST /api/admin/mapel { nama, indukId ("" = mapel utama), deskripsi, ikon }
// → 201 { data: { id } } (id dari nama, mis. "sirah-nabawiyah") | 400 | 409 nama_terpakai.
export async function POST(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const body = await bacaBody(request, skemaMapel);
  if (!body.ok) return body.respons;
  const hasil = await tambahMapelDb(body.data);
  if (!hasil.ok) return responsGagalMapel(hasil);
  return Response.json(
    { data: { id: hasil.id } },
    { status: 201, headers: tanpaCache },
  );
}
