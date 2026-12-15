import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import { bacaBody } from "@/lib/api-admin-galat";
import {
  simpanTarifTransportDb,
  tarifTransportAdminDb,
} from "@/lib/data/admin-pengaturan";
import { formatRupiah } from "@/lib/format";
import { skemaSimpanTarifTransport } from "@/lib/validasi/pengaturan";

// GET /api/admin/pengaturan/tarif-transport
// → 200 { data: { tarifPerKm, diperbaruiPada, diubahOleh, jumlahTersimpan } }.
export async function GET() {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const data = await tarifTransportAdminDb();
  return Response.json({ data }, { headers: tanpaCache });
}

// PUT /api/admin/pengaturan/tarif-transport { tarifPerKm, tarifSebelumnya? }
// → 200 { data: { tarifPerKm } } | 400 | 409 tarif_sama / tarif_berubah (diubah admin lain
// sejak halaman dibuka). Berlaku untuk perhitungan berikutnya saja.
export async function PUT(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const body = await bacaBody(request, skemaSimpanTarifTransport);
  if (!body.ok) return body.respons;
  const hasil = await simpanTarifTransportDb(
    sesi.userId,
    body.data.tarifPerKm,
    body.data.tarifSebelumnya,
  );
  if (!hasil.ok) {
    return hasil.kode === "tarif_sama"
      ? galatAdmin(409, hasil.kode, "Tarif baru sama dengan tarif sekarang.", {
          rincian: { tarifPerKm: ["Tarif baru sama dengan tarif sekarang."] },
        })
      : galatAdmin(
          409,
          hasil.kode,
          `Tarif sudah diubah admin lain menjadi ${formatRupiah(hasil.tarifSekarang)}/km. Muat ulang halaman lalu periksa lagi.`,
          { tarifSekarang: hasil.tarifSekarang },
        );
  }
  return Response.json(
    { data: { tarifPerKm: hasil.tarifPerKm } },
    { headers: tanpaCache },
  );
}
