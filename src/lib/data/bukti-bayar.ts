import "server-only";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { berkasBuktiBayar, pembayaran, pendaftaran } from "@/db/schema";
import type { PenggunaMasuk } from "@/lib/sesi";

export const alamatBukti = (pembayaranId: string) =>
  `/api/pembayaran/${pembayaranId}/bukti`;

export type HasilSimpanBukti =
  | { ok: true; data: { status: "menunggu_verifikasi"; tanggalBayar: string } }
  | { ok: false; kode: "tidak_ditemukan" | "belum_ditagih" | "sudah_dibayar" };

// Murid mengunggah bukti untuk tagihannya sendiri. Berkas dan status disimpan dalam satu
// transaksi; status hanya berubah bila tagihan masih belum_bayar, jadi dua unggahan
// bersamaan tidak bisa saling menimpa. Unggah ulang setelah bukti ditolak admin mengganti
// berkas lama dan menghapus alasan penolakannya.
export async function simpanBuktiBayar(isi: {
  muridId: string;
  userId: string;
  pembayaranId: string;
  namaBerkas: string;
  tipe: string;
  berkas: Buffer;
  catatan: string;
}): Promise<HasilSimpanBukti> {
  return db.transaction(async (tx) => {
    const [tagihan] = await tx
      .select({
        status: pembayaran.status,
        statusPendaftaran: pendaftaran.status,
      })
      .from(pembayaran)
      .innerJoin(pendaftaran, eq(pendaftaran.id, pembayaran.pendaftaranId))
      .where(
        and(
          eq(pembayaran.id, isi.pembayaranId),
          eq(pendaftaran.muridId, isi.muridId),
        ),
      )
      .for("update", { of: pembayaran });
    if (!tagihan) return { ok: false, kode: "tidak_ditemukan" };
    if (!["disetujui", "selesai"].includes(tagihan.statusPendaftaran)) {
      return { ok: false, kode: "belum_ditagih" };
    }
    if (tagihan.status !== "belum_bayar") {
      return { ok: false, kode: "sudah_dibayar" };
    }

    const nilaiBerkas = {
      namaBerkas: isi.namaBerkas,
      tipe: isi.tipe,
      ukuran: isi.berkas.byteLength,
      isi: isi.berkas,
      diunggahOleh: isi.userId,
      dibuatPada: new Date(),
    };
    await tx
      .insert(berkasBuktiBayar)
      .values({ pembayaranId: isi.pembayaranId, ...nilaiBerkas })
      .onConflictDoUpdate({
        target: berkasBuktiBayar.pembayaranId,
        set: nilaiBerkas,
      });

    const [baru] = await tx
      .update(pembayaran)
      .set({
        status: "menunggu_verifikasi",
        tanggalBayar: new Date(),
        buktiBayar: alamatBukti(isi.pembayaranId),
        catatanBukti: isi.catatan || null,
        alasanBuktiDitolak: null,
        diperbaruiPada: new Date(),
      })
      .where(
        and(
          eq(pembayaran.id, isi.pembayaranId),
          eq(pembayaran.status, "belum_bayar"),
        ),
      )
      .returning({ tanggalBayar: pembayaran.tanggalBayar });
    if (!baru?.tanggalBayar) {
      // Tidak terjadi karena baris dikunci di atas; tetap dijaga agar tidak setengah jadi.
      throw new Error("Status tagihan berubah saat bukti disimpan.");
    }
    return {
      ok: true,
      data: {
        status: "menunggu_verifikasi",
        tanggalBayar: baru.tanggalBayar.toISOString(),
      },
    };
  });
}

// Berkas bukti untuk admin atau murid pemilik tagihan; null bila tidak ada atau tidak berhak
// (dijawab sama agar keberadaan tagihan orang lain tidak bocor). Ustad tidak melihat bukti.
export async function bacaBuktiBayar(
  pengguna: PenggunaMasuk,
  pembayaranId: string,
) {
  const syarat =
    pengguna.peran === "admin"
      ? undefined
      : pengguna.peran === "murid" && pengguna.muridId
        ? eq(pendaftaran.muridId, pengguna.muridId)
        : null;
  if (syarat === null) return null;

  const [b] = await db
    .select({
      namaBerkas: berkasBuktiBayar.namaBerkas,
      tipe: berkasBuktiBayar.tipe,
      isi: berkasBuktiBayar.isi,
    })
    .from(berkasBuktiBayar)
    .innerJoin(pembayaran, eq(pembayaran.id, berkasBuktiBayar.pembayaranId))
    .innerJoin(pendaftaran, eq(pendaftaran.id, pembayaran.pendaftaranId))
    .where(and(eq(berkasBuktiBayar.pembayaranId, pembayaranId), syarat));
  return b ?? null;
}
