import { z } from "zod";
import { lokasiRumah, simpanLokasiRumah } from "@/lib/data/murid";
import { muridSaatIni } from "@/lib/sesi";
import { skemaLokasiRumah } from "@/lib/validasi/lokasi";

const tanpaCache = { "Cache-Control": "private, no-store" };

function galat(status: number, kode: string, pesan: string, rincian?: unknown) {
  return Response.json(
    { error: { kode, pesan, ...(rincian ? { rincian } : {}) } },
    { status, headers: tanpaCache },
  );
}

const profilHilang = () =>
  galat(
    404,
    "profil_tidak_ditemukan",
    "Profil murid tidak ditemukan. Hubungi admin.",
  );

// GET /api/murid/lokasi-rumah → 200 { data: { alamat, lokasi: {lat,lng}|null, diperbaruiPada } }
// milik murid yang login | 401 | 404
export async function GET() {
  const murid = await muridSaatIni();
  if (!murid) return galat(401, "belum_masuk", "Silakan masuk sebagai murid.");
  const data = await lokasiRumah(murid.muridId);
  if (!data) return profilHilang();
  return Response.json({ data }, { headers: tanpaCache });
}

// PUT /api/murid/lokasi-rumah  body: { alamat, lokasi: {lat,lng} | null }
// → 200 { data } | 400 tidak valid | 401 | 404
export async function PUT(request: Request) {
  const murid = await muridSaatIni();
  if (!murid) return galat(401, "belum_masuk", "Silakan masuk sebagai murid.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galat(
      400,
      "parameter_tidak_valid",
      "Data lokasi harus berupa JSON.",
    );
  }
  const hasil = skemaLokasiRumah.safeParse(body);
  if (!hasil.success) {
    return galat(
      400,
      "parameter_tidak_valid",
      "Data lokasi tidak valid.",
      z.flattenError(hasil.error).fieldErrors,
    );
  }

  const data = await simpanLokasiRumah(murid.muridId, hasil.data);
  if (!data) return profilHilang();
  return Response.json({ data }, { headers: tanpaCache });
}
