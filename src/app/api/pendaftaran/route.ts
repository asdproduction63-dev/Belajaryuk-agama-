import { z } from "zod";
import { kirimPendaftaran, pendaftaranMurid } from "@/lib/data/pendaftaran";
import { muridSaatIni } from "@/lib/sesi";
import { skemaKirimPendaftaran } from "@/lib/validasi/pendaftaran";

const pesanGagal = {
  kelas_tidak_ditemukan: { status: 404, pesan: "Kelas tidak ditemukan." },
  kelas_ditutup: { status: 409, pesan: "Pendaftaran kelas ini sudah ditutup." },
  penuh: {
    status: 409,
    pesan: "Kelas ini sudah penuh. Silakan pilih jadwal lain.",
  },
  duplikat: { status: 409, pesan: "Anda sudah terdaftar di kelas ini." },
  lokasi_rumah_kosong: {
    status: 409,
    pesan:
      "Tandai lokasi rumah Anda di peta dulu agar biaya transport bisa dihitung.",
  },
  tarif_kelas_tidak_ada: {
    status: 409,
    pesan: "Tarif kelas ini belum diatur. Hubungi admin.",
  },
  transport_tidak_bisa_dihitung: {
    status: 409,
    pesan: "Biaya transport ke ustad ini belum bisa dihitung. Hubungi admin.",
  },
} as const;

function galat(status: number, kode: string, pesan: string, rincian?: unknown) {
  return Response.json(
    { error: { kode, pesan, ...(rincian ? { rincian } : {}) } },
    { status },
  );
}

// POST /api/pendaftaran  body: { kelasId, catatan, setujuBiaya: true,
//   biayaDisetujui: { tarifKelas, transport: number | null } }
// → 201 { data } | 400 tidak valid | 401 belum masuk | 404 kelas
//   | 409 duplikat/penuh/ditutup/lokasi_rumah_kosong/transport_tidak_bisa_dihitung
//   | 409 biaya_berubah { rincian: { biayaTerkini } }
export async function POST(request: Request) {
  const murid = await muridSaatIni();
  if (!murid)
    return galat(
      401,
      "belum_masuk",
      "Silakan masuk sebagai murid untuk mendaftar.",
    );

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galat(
      400,
      "parameter_tidak_valid",
      "Data pendaftaran harus berupa JSON.",
    );
  }
  const data = skemaKirimPendaftaran.safeParse(body);
  if (!data.success) {
    return galat(
      400,
      "parameter_tidak_valid",
      "Data pendaftaran tidak valid.",
      z.flattenError(data.error).fieldErrors,
    );
  }

  const hasil = await kirimPendaftaran(murid.muridId, data.data);
  if (!hasil.ok && hasil.kode === "biaya_berubah") {
    return galat(
      409,
      "biaya_berubah",
      "Rincian biaya berubah sejak Anda melihatnya. Periksa biaya terbaru lalu setujui lagi.",
      { biayaTerkini: hasil.biayaTerkini },
    );
  }
  if (!hasil.ok) {
    const { status, pesan } = pesanGagal[hasil.kode];
    return galat(status, hasil.kode, pesan);
  }
  return Response.json({ data: hasil.data }, { status: 201 });
}

// GET /api/pendaftaran → 200 { data: PendaftaranMurid[] } milik murid yang login | 401
export async function GET() {
  const murid = await muridSaatIni();
  if (!murid)
    return galat(
      401,
      "belum_masuk",
      "Silakan masuk sebagai murid untuk melihat kelas Anda.",
    );
  const data = await pendaftaranMurid(murid.muridId);
  return Response.json(
    { data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
