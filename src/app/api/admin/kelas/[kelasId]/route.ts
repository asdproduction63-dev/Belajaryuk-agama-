import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import {
  formKelasDb,
  hapusKelasDb,
  infoUbahKelas,
  ubahKelasDb,
} from "@/lib/data/admin-kelas";
import { dariIsoWib, skemaKelasAdmin } from "@/lib/validasi/kelas";
import { responsGagalKelas } from "../galat";

type Ctx = RouteContext<"/api/admin/kelas/[kelasId]">;

// GET /api/admin/kelas/:id → 200 { data: isian form ubah + terisi, jumlahPendaftaran, status }.
export async function GET(_request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { kelasId } = await ctx.params;
  const data = await formKelasDb(kelasId);
  if (!data)
    return galatAdmin(404, "tidak_ditemukan", "Kelas tidak ditemukan.");
  return Response.json({ data }, { headers: tanpaCache });
}

// PATCH /api/admin/kelas/:id (body sama dengan POST) → 200 | 400 | 404 | 409 kelas_berakhir /
// kapasitas_kurang / jadwal_bentrok / mode_terkunci / ustad_terkunci. Jadwal yang diubah harus
// di masa depan; jadwal yang tidak diubah boleh tetap.
export async function PATCH(request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { kelasId } = await ctx.params;
  const info = await infoUbahKelas(kelasId);
  if (!info)
    return galatAdmin(404, "tidak_ditemukan", "Kelas tidak ditemukan.");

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
  const isian = (body ?? {}) as {
    mode?: unknown;
    tanggal?: unknown;
    jam?: unknown;
  };
  const lama = dariIsoWib(info.mulaiPada.toISOString());
  const jadwalBerubah =
    isian.tanggal !== lama.tanggal || isian.jam !== lama.jam;
  const hasil = skemaKelasAdmin(isian.mode, {
    minKapasitas: info.terisi,
    sekarangMs: jadwalBerubah ? Date.now() : undefined,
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
  const diubah = await ubahKelasDb(kelasId, hasil.data);
  if (!diubah.ok) return responsGagalKelas(diubah);
  return Response.json({ data: { id: kelasId } }, { headers: tanpaCache });
}

// DELETE /api/admin/kelas/:id → 200 | 404 | 409 sudah_ada_pendaftaran (tandai selesai saja).
export async function DELETE(_request: Request, ctx: Ctx) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  const { kelasId } = await ctx.params;
  const hasil = await hapusKelasDb(kelasId);
  if (!hasil.ok) return responsGagalKelas(hasil);
  return Response.json({ data: { id: kelasId } }, { headers: tanpaCache });
}
