import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import { buatKelasDb, daftarKelasAdminDb } from "@/lib/data/admin-kelas";
import { skemaKelasAdmin, skemaQueryKelasAdmin } from "@/lib/validasi/kelas";
import { responsGagalKelas } from "./galat";

// GET /api/admin/kelas?status=semua|dibuka|penuh|selesai&mapel=&ustad=&cari=
// → 200 { data: KelasAdminDb[] } (yang berjalan dulu urut jadwal, lalu yang selesai).
// Filter mapel induk ikut menampilkan kelas sub-mapelnya.
export async function GET(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const url = new URL(request.url);
  const query = skemaQueryKelasAdmin.safeParse(
    Object.fromEntries(
      ["status", "mapel", "ustad", "cari"].flatMap((k) => {
        const v = url.searchParams.get(k);
        return v === null ? [] : [[k, v]];
      }),
    ),
  );
  if (!query.success) {
    return galatAdmin(400, "parameter_tidak_valid", "Filter tidak dikenal.", {
      rincian: query.error.flatten().fieldErrors,
    });
  }
  const data = await daftarKelasAdminDb(query.data);
  return Response.json({ data }, { headers: tanpaCache });
}

// POST /api/admin/kelas → 201 { data: { id } }. Body kelas online = isian form Buat kelas
// online (judul, mapelId, ustadId, mode, platform, linkMeeting, tanggal, jam WIB, durasiMenit,
// kapasitas); kelas di rumah: mode "privat_offline" tanpa platform/tautan/kapasitas.
// | 400 isian/ustad/mapel | 409 jadwal_bentrok.
export async function POST(request: Request) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galatAdmin(
      400,
      "parameter_tidak_valid",
      "Isi permintaan harus JSON.",
    );
  }
  const mode = (body as { mode?: unknown } | null)?.mode;
  const hasil = skemaKelasAdmin(mode, {
    minKapasitas: 0,
    sekarangMs: Date.now(),
  }).safeParse(body);
  if (!hasil.success) {
    return galatAdmin(
      400,
      "parameter_tidak_valid",
      "Periksa lagi isian yang ditandai.",
      {
        rincian: hasil.error.flatten().fieldErrors,
      },
    );
  }
  const dibuat = await buatKelasDb(hasil.data);
  if (!dibuat.ok) return responsGagalKelas(dibuat);
  return Response.json(
    { data: { id: dibuat.id } },
    { status: 201, headers: tanpaCache },
  );
}
