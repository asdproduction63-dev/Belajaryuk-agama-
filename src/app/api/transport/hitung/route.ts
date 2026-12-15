import { z } from "zod";
import { lokasiRumah } from "@/lib/data/murid";
import { hitungTransportKeUstad } from "@/lib/data/transport";
import { muridSaatIni } from "@/lib/sesi";
import { skemaHitungTransport } from "@/lib/validasi/lokasi";

const tanpaCache = { "Cache-Control": "private, no-store" };

function galat(status: number, kode: string, pesan: string, rincian?: unknown) {
  return Response.json(
    { error: { kode, pesan, ...(rincian ? { rincian } : {}) } },
    { status, headers: tanpaCache },
  );
}

const pesanGagal = {
  ustad_tidak_ditemukan: { status: 404, pesan: "Ustad tidak ditemukan." },
  ustad_tidak_ke_rumah: {
    status: 409,
    pesan: "Ustad ini tidak mengajar di rumah untuk mapel tersebut.",
  },
  lokasi_ustad_kosong: {
    status: 409,
    pesan: "Lokasi ustad belum diisi admin, jadi biaya belum bisa dihitung.",
  },
} as const;

// POST /api/transport/hitung  body: { ustadId, mapelId?, rumah?: {lat,lng} }
// Perkiraan biaya transport; tidak menyimpan apa pun. Tanpa rumah, dipakai titik rumah
// yang tersimpan di profil murid yang login.
// → 200 { data: { jarakKm, tarifPerKm, biaya } } | 400 | 401 | 404 | 409
// Titik ustad sengaja tidak dikirim balik.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galat(400, "parameter_tidak_valid", "Data harus berupa JSON.");
  }
  const masukan = skemaHitungTransport.safeParse(body);
  if (!masukan.success) {
    return galat(
      400,
      "parameter_tidak_valid",
      "Data perhitungan tidak valid.",
      z.flattenError(masukan.error).fieldErrors,
    );
  }

  let rumah = masukan.data.rumah;
  if (!rumah) {
    const murid = await muridSaatIni();
    if (!murid) {
      return galat(
        401,
        "belum_masuk",
        "Tandai rumah di peta, atau masuk untuk memakai alamat tersimpan.",
      );
    }
    const tersimpan = await lokasiRumah(murid.muridId);
    if (!tersimpan?.lokasi) {
      return galat(
        409,
        "lokasi_rumah_kosong",
        "Lokasi rumah Anda belum ditandai di peta.",
      );
    }
    rumah = tersimpan.lokasi;
  }

  const hasil = await hitungTransportKeUstad(masukan.data.ustadId, rumah, {
    mapelId: masukan.data.mapelId,
  });
  if (!hasil.ok) {
    const { status, pesan } = pesanGagal[hasil.kode];
    return galat(status, hasil.kode, pesan);
  }
  const { jarakKm, tarifPerKm, biaya } = hasil.data;
  return Response.json(
    { data: { jarakKm, tarifPerKm, biaya } },
    { headers: tanpaCache },
  );
}
