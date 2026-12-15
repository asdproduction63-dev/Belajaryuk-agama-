import { z } from "zod";
import { galatUstad, tanpaCache, ustadDariSesi } from "@/lib/api-ustad";
import {
  putuskanPendaftaran,
  type KodeGagalKeputusan,
} from "@/lib/data/keputusan-pendaftaran";
import { MENIT_BOLEH_BATAL, skemaKeputusan } from "@/lib/validasi/keputusan";

const pesanGagal: Record<
  KodeGagalKeputusan,
  { status: number; pesan: string }
> = {
  tidak_ditemukan: {
    status: 404,
    pesan: "Pendaftaran tidak ditemukan di kelas Anda.",
  },
  sudah_diputuskan: {
    status: 409,
    pesan:
      "Status pendaftaran ini sudah berubah. Muat ulang untuk melihat status terbaru.",
  },
  kelas_berakhir: {
    status: 409,
    pesan:
      "Kelas sudah berakhir, pendaftaran tidak bisa disetujui. Tolak dengan alasan bila perlu.",
  },
  penuh: {
    status: 409,
    pesan: "Kursi kelas sudah penuh.",
  },
  murid_nonaktif: {
    status: 409,
    pesan:
      "Akun murid ini dinonaktifkan admin, jadi pendaftarannya tidak bisa disetujui.",
  },
  batas_batal_lewat: {
    status: 409,
    pesan: `Keputusan hanya bisa dibatalkan dalam ${MENIT_BOLEH_BATAL} menit. Hubungi admin bila perlu diubah.`,
  },
  sudah_ada_pembayaran: {
    status: 409,
    pesan:
      "Murid sudah mengirim bukti bayar atau tagihannya lunas. Hubungi admin untuk meluruskannya.",
  },
  duplikat: {
    status: 409,
    pesan:
      "Murid sudah mendaftar lagi ke kelas ini, jadi penolakan lama tidak bisa dibatalkan.",
  },
};

// POST /api/ustad/pendaftaran/:id/keputusan
// body { aksi: "setujui" } | { aksi: "tolak", alasan } | { aksi: "batalkan" }
// → 200 { data: { id, status, alasanDitolak, diputuskanPada } }
// | 400 body tidak valid | 401 | 403 | 404 bukan kelas Anda | 409 status sudah berubah,
// kelas berakhir, penuh, murid nonaktif, batas batal lewat, atau duplikat
// (error.statusSekarang berisi status terkini bila ada).
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/ustad/pendaftaran/[pendaftaranId]/keputusan">,
) {
  const sesi = await ustadDariSesi();
  if (!sesi.ok) return sesi.respons;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galatUstad(
      400,
      "parameter_tidak_valid",
      "Data keputusan harus berupa JSON.",
    );
  }
  const keputusan = skemaKeputusan.safeParse(body);
  if (!keputusan.success) {
    return galatUstad(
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
    { userId: sesi.userId, ustadId: sesi.ustadId },
    pendaftaranId,
    keputusan.data,
  );
  if (!hasil.ok) {
    const { status, pesan } = pesanGagal[hasil.kode];
    return galatUstad(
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
