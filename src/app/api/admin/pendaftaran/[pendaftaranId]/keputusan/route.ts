import { z } from "zod";
import { adminDariSesi, galatAdmin, tanpaCache } from "@/lib/api-admin";
import {
  putuskanPendaftaran,
  type KodeGagalKeputusan,
} from "@/lib/data/keputusan-pendaftaran";
import { skemaKeputusan } from "@/lib/validasi/keputusan";

const pesanGagal: Record<
  KodeGagalKeputusan,
  { status: number; pesan: string }
> = {
  tidak_ditemukan: { status: 404, pesan: "Pendaftaran tidak ditemukan." },
  sudah_diputuskan: {
    status: 409,
    pesan:
      "Status pendaftaran ini sudah berubah, mungkin sudah diputuskan ustad. Muat ulang untuk melihat status terbaru.",
  },
  kelas_berakhir: {
    status: 409,
    pesan:
      "Kelas sudah berakhir, pendaftaran tidak bisa disetujui. Tolak dengan alasan bila perlu.",
  },
  penuh: { status: 409, pesan: "Kursi kelas sudah penuh." },
  murid_nonaktif: {
    status: 409,
    pesan:
      "Akun murid ini nonaktif. Aktifkan dulu di halaman Murid sebelum menyetujui.",
  },
  // Tidak terjadi untuk admin (tanpa batas waktu), tetap dipetakan agar lengkap.
  batas_batal_lewat: {
    status: 409,
    pesan: "Keputusan ini tidak bisa dibatalkan lagi.",
  },
  sudah_ada_pembayaran: {
    status: 409,
    pesan:
      "Murid sudah mengirim bukti bayar atau tagihannya lunas. Luruskan dulu di halaman Pembayaran admin.",
  },
  duplikat: {
    status: 409,
    pesan:
      "Murid sudah mendaftar lagi ke kelas ini, jadi penolakan lama tidak bisa dibatalkan.",
  },
};

// POST /api/admin/pendaftaran/:id/keputusan
// body { aksi: "setujui" } | { aksi: "tolak", alasan } | { aksi: "batalkan" }
// Sama dengan keputusan ustad, tetapi untuk semua kelas dan pembatalan tanpa batas waktu.
// → 200 { data } | 400 | 401 | 403 | 404 | 409 (error.statusSekarang bila ada).
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/admin/pendaftaran/[pendaftaranId]/keputusan">,
) {
  const sesi = await adminDariSesi();
  if (!sesi.ok) return sesi.respons;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galatAdmin(
      400,
      "parameter_tidak_valid",
      "Data keputusan harus JSON.",
    );
  }
  const keputusan = skemaKeputusan.safeParse(body);
  if (!keputusan.success) {
    return galatAdmin(
      400,
      "parameter_tidak_valid",
      "Data keputusan tidak valid.",
      {
        rincian: z.flattenError(keputusan.error).fieldErrors,
      },
    );
  }
  const { pendaftaranId } = await ctx.params;
  const hasil = await putuskanPendaftaran(
    { userId: sesi.userId, ustadId: null },
    pendaftaranId,
    keputusan.data,
  );
  if (!hasil.ok) {
    const { status, pesan } = pesanGagal[hasil.kode];
    return galatAdmin(
      status,
      hasil.kode,
      pesan,
      hasil.statusSekarang
        ? { statusSekarang: hasil.statusSekarang }
        : undefined,
    );
  }
  return Response.json({ data: hasil.data }, { headers: tanpaCache });
}
