import { z } from "zod";
import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import { verifikasiPembayaran } from "@/lib/data/verifikasi-pembayaran";
import { skemaVerifikasiPembayaran } from "@/lib/validasi/bukti-bayar";

const pesanStatus = {
  terima: "Hanya bukti yang sedang menunggu verifikasi yang bisa diterima.",
  tolak: "Hanya bukti yang sedang menunggu verifikasi yang bisa ditolak.",
  lunas_tunai:
    "Hanya tagihan yang belum dibayar yang bisa dicatat lunas tunai.",
} as const;

// POST /api/admin/pembayaran/:pembayaranId/verifikasi
// body: { aksi: "terima" } | { aksi: "tolak", alasan } | { aksi: "lunas_tunai" }
// → 200 { data: { id, status, tanggalBayar, diverifikasiPada, alasanBuktiDitolak } }
// | 400 body tidak valid | 401 | 403 | 404 | 409 status sudah berubah (statusSekarang).
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/admin/pembayaran/[pembayaranId]/verifikasi">,
) {
  const admin = await adminDariSesi();
  if (!admin.ok) return admin.respons;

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
  const keputusan = skemaVerifikasiPembayaran.safeParse(body);
  if (!keputusan.success) {
    return galatAdmin(
      400,
      "parameter_tidak_valid",
      "Periksa lagi keputusan pembayaran.",
      { rincian: z.flattenError(keputusan.error).fieldErrors },
    );
  }

  const { pembayaranId } = await ctx.params;
  const hasil = await verifikasiPembayaran(
    admin.userId,
    pembayaranId,
    keputusan.data,
  );
  if (!hasil.ok) {
    return hasil.kode === "tidak_ditemukan"
      ? galatAdmin(404, "tidak_ditemukan", "Tagihan tidak ditemukan.")
      : galatAdmin(
          409,
          "status_tidak_sesuai",
          pesanStatus[keputusan.data.aksi],
          {
            statusSekarang: hasil.statusSekarang,
          },
        );
  }
  return Response.json({ data: hasil.data }, { headers: tanpaCache });
}
