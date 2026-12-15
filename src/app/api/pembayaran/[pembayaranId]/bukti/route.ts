import { muridDariSesi, penggunaDariSesi } from "@/lib/api-pengguna";
import { bacaBuktiBayar, simpanBuktiBayar } from "@/lib/data/bukti-bayar";
import {
  isiCocokDenganTipe,
  MAKS_BUKTI_BYTE,
  periksaBuktiBayar,
  skemaCatatanBukti,
} from "@/lib/validasi/bukti-bayar";

const tanpaCache = { "Cache-Control": "private, no-store" };
const galat = (
  status: number,
  kode: string,
  pesan: string,
  rincian?: Record<string, string[]>,
) =>
  Response.json(
    { error: { kode, pesan, ...(rincian && { rincian }) } },
    { status, headers: tanpaCache },
  );

const pesanGagal = {
  tidak_ditemukan: [404, "Tagihan tidak ditemukan."],
  belum_ditagih: [
    409,
    "Pendaftaran ini belum disetujui, jadi belum ada yang perlu dibayar.",
  ],
  sudah_dibayar: [
    409,
    "Bukti untuk tagihan ini sudah dikirim atau tagihannya sudah lunas.",
  ],
} as const;

// POST /api/pembayaran/:pembayaranId/bukti  (multipart/form-data: berkas, catatan?)
// Khusus murid pemilik tagihan. Aturan berkas: src/lib/validasi/bukti-bayar.ts, ditambah
// pemeriksaan isi berkas. → 200 { data: { status: "menunggu_verifikasi", tanggalBayar } }
// | 400 berkas/catatan tidak valid | 401 | 403 bukan murid | 404 tagihan bukan miliknya
// | 409 belum disetujui, sudah dikirim, atau lunas | 413 terlalu besar.
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/pembayaran/[pembayaranId]/bukti">,
) {
  const murid = await muridDariSesi();
  if (!murid.ok) return murid.respons;

  // Tolak lebih awal sebelum membaca isi permintaan yang jelas terlalu besar.
  const panjang = Number(request.headers.get("content-length") ?? 0);
  if (panjang > MAKS_BUKTI_BYTE + 64 * 1024) {
    return galat(413, "terlalu_besar", "Ukuran berkas maksimal 2 MB.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return galat(
      400,
      "parameter_tidak_valid",
      "Kirim berkas lewat formulir (multipart/form-data) dengan isian berkas.",
    );
  }
  const berkas = form.get("berkas");
  const catatanMentah = form.get("catatan") ?? "";
  const berkasFile = berkas instanceof File ? berkas : null;

  const pesanBerkas = periksaBuktiBayar(berkasFile);
  const catatan = skemaCatatanBukti.safeParse(
    typeof catatanMentah === "string" ? catatanMentah : "",
  );
  if (pesanBerkas || !catatan.success || !berkasFile) {
    return galat(400, "parameter_tidak_valid", "Periksa lagi berkas bukti.", {
      ...(pesanBerkas && { berkas: [pesanBerkas] }),
      ...(!catatan.success && {
        catatan: [catatan.error.issues[0].message],
      }),
    });
  }

  const isi = Buffer.from(await berkasFile.arrayBuffer());
  if (!isiCocokDenganTipe(isi, berkasFile.type)) {
    const pesan =
      "Isi berkas tidak cocok dengan formatnya. Simpan ulang sebagai JPG, PNG, WEBP, atau PDF.";
    return galat(400, "parameter_tidak_valid", pesan, { berkas: [pesan] });
  }

  const { pembayaranId } = await ctx.params;
  const hasil = await simpanBuktiBayar({
    muridId: murid.muridId,
    userId: murid.userId,
    pembayaranId,
    namaBerkas: berkasFile.name.trim().slice(0, 200) || "bukti",
    tipe: berkasFile.type,
    berkas: isi,
    catatan: catatan.data,
  });
  if (!hasil.ok) {
    const [status, pesan] = pesanGagal[hasil.kode];
    return galat(status, hasil.kode, pesan);
  }
  return Response.json({ data: hasil.data }, { headers: tanpaCache });
}

// GET /api/pembayaran/:pembayaranId/bukti → isi berkas bukti untuk admin atau murid
// pemiliknya | 401 | 403 | 404 tidak ada atau tidak berhak.
// Gambar ditampilkan langsung, PDF diunduh. Header mencegah berkas ditafsirkan sebagai
// halaman web.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/pembayaran/[pembayaranId]/bukti">,
) {
  const akses = await penggunaDariSesi();
  if (!akses.ok) return akses.respons;
  const { pembayaranId } = await ctx.params;
  const bukti = await bacaBuktiBayar(akses.pengguna, pembayaranId);
  if (!bukti) {
    return galat(404, "tidak_ditemukan", "Bukti bayar tidak ditemukan.");
  }

  const pdf = bukti.tipe === "application/pdf";
  const namaAman = bukti.namaBerkas.replace(/[^\w.\- ]+/g, "_");
  return new Response(new Uint8Array(bukti.isi), {
    headers: {
      "Content-Type": bukti.tipe,
      "Content-Length": String(bukti.isi.byteLength),
      "Content-Disposition": `${pdf ? "attachment" : "inline"}; filename="${namaAman}"; filename*=UTF-8''${encodeURIComponent(bukti.namaBerkas)}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
      ...tanpaCache,
    },
  });
}
