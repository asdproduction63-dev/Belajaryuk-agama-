import "server-only";

import { and, asc, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  berkasBuktiBayar,
  kelas,
  muridProfiles,
  pembayaran,
  pendaftaran,
  ustadProfiles,
  users,
  type JenisTagihan,
  type StatusBayar,
} from "@/db/schema";
import type { DataVerifikasiPembayaran } from "@/lib/validasi/bukti-bayar";

const userUstad = alias(users, "ustad_user");

export type PembayaranAdmin = {
  id: string;
  pendaftaranId: string;
  jenis: JenisTagihan;
  jumlah: number;
  status: StatusBayar;
  tanggalBayar: string | null;
  // Alamat berkas bukti (GET /api/pembayaran/:id/bukti), null bila belum ada.
  buktiBayar: string | null;
  catatanBukti: string | null;
  alasanBuktiDitolak: string | null;
  diverifikasiPada: string | null;
  murid: { id: string; nama: string };
  ustad: { id: string; nama: string };
  kelas: { id: string; judul: string; mulaiPada: string };
};

const BATAS_DAFTAR = 200;

// Daftar tagihan untuk admin. Antrean menunggu_verifikasi diurutkan dari bukti yang paling
// lama dikirim, yang lain dari yang terakhir berubah. cari: nama murid, ustad, atau kelas.
export async function daftarPembayaranAdmin(saring: {
  status: StatusBayar | "semua";
  cari?: string;
}): Promise<PembayaranAdmin[]> {
  const syarat: (SQL | undefined)[] = [
    saring.status === "semua"
      ? undefined
      : eq(pembayaran.status, saring.status),
  ];
  if (saring.cari) {
    const pola = `%${saring.cari.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    syarat.push(
      or(
        ilike(users.nama, pola),
        ilike(userUstad.nama, pola),
        ilike(kelas.judul, pola),
      ),
    );
  }

  const baris = await db
    .select({
      id: pembayaran.id,
      pendaftaranId: pembayaran.pendaftaranId,
      jenis: pembayaran.jenis,
      jumlah: pembayaran.jumlah,
      status: pembayaran.status,
      tanggalBayar: pembayaran.tanggalBayar,
      buktiBayar: pembayaran.buktiBayar,
      catatanBukti: pembayaran.catatanBukti,
      alasanBuktiDitolak: pembayaran.alasanBuktiDitolak,
      diverifikasiPada: pembayaran.diverifikasiPada,
      muridId: muridProfiles.id,
      muridNama: users.nama,
      ustadId: ustadProfiles.id,
      ustadNama: userUstad.nama,
      kelasId: kelas.id,
      kelasJudul: kelas.judul,
      mulaiPada: kelas.mulaiPada,
    })
    .from(pembayaran)
    .innerJoin(pendaftaran, eq(pendaftaran.id, pembayaran.pendaftaranId))
    .innerJoin(kelas, eq(kelas.id, pendaftaran.kelasId))
    .innerJoin(muridProfiles, eq(muridProfiles.id, pendaftaran.muridId))
    .innerJoin(users, eq(users.id, muridProfiles.userId))
    .innerJoin(ustadProfiles, eq(ustadProfiles.id, kelas.ustadId))
    .innerJoin(userUstad, eq(userUstad.id, ustadProfiles.userId))
    .where(and(...syarat))
    .orderBy(
      saring.status === "menunggu_verifikasi"
        ? asc(pembayaran.tanggalBayar)
        : desc(pembayaran.diperbaruiPada),
      asc(pembayaran.jenis),
    )
    .limit(BATAS_DAFTAR);

  return baris.map((b) => ({
    id: b.id,
    pendaftaranId: b.pendaftaranId,
    jenis: b.jenis,
    jumlah: b.jumlah,
    status: b.status,
    tanggalBayar: b.tanggalBayar?.toISOString() ?? null,
    buktiBayar: b.buktiBayar,
    catatanBukti: b.catatanBukti,
    alasanBuktiDitolak: b.alasanBuktiDitolak,
    diverifikasiPada: b.diverifikasiPada?.toISOString() ?? null,
    murid: { id: b.muridId, nama: b.muridNama },
    ustad: { id: b.ustadId, nama: b.ustadNama },
    kelas: {
      id: b.kelasId,
      judul: b.kelasJudul,
      mulaiPada: b.mulaiPada.toISOString(),
    },
  }));
}

export type HasilVerifikasi =
  | {
      ok: true;
      data: {
        id: string;
        status: StatusBayar;
        tanggalBayar: string | null;
        diverifikasiPada: string | null;
        alasanBuktiDitolak: string | null;
      };
    }
  | {
      ok: false;
      kode: "tidak_ditemukan" | "status_tidak_sesuai";
      statusSekarang?: StatusBayar;
    };

// Keputusan admin atas satu tagihan. Baris dikunci dalam transaksi, jadi dua admin yang
// memutuskan bersamaan tidak sama-sama lolos:
// - terima: hanya dari menunggu_verifikasi → lunas.
// - tolak: hanya dari menunggu_verifikasi → belum_bayar dengan alasan; berkas lama dihapus
//   dan murid mengunggah ulang.
// - lunas_tunai: hanya dari belum_bayar → lunas (dibayar langsung tanpa bukti transfer).
export async function verifikasiPembayaran(
  adminUserId: string,
  pembayaranId: string,
  keputusan: DataVerifikasiPembayaran,
): Promise<HasilVerifikasi> {
  return db.transaction(async (tx) => {
    const [t] = await tx
      .select({ status: pembayaran.status })
      .from(pembayaran)
      .where(eq(pembayaran.id, pembayaranId))
      .for("update");
    if (!t) return { ok: false, kode: "tidak_ditemukan" };

    const statusAwal: StatusBayar =
      keputusan.aksi === "lunas_tunai" ? "belum_bayar" : "menunggu_verifikasi";
    if (t.status !== statusAwal) {
      return {
        ok: false,
        kode: "status_tidak_sesuai",
        statusSekarang: t.status,
      };
    }

    const sekarang = new Date();
    const ubahan =
      keputusan.aksi === "tolak"
        ? {
            status: "belum_bayar" as const,
            tanggalBayar: null,
            buktiBayar: null,
            alasanBuktiDitolak: keputusan.alasan,
            diverifikasiOleh: adminUserId,
            diverifikasiPada: null,
          }
        : {
            status: "lunas" as const,
            alasanBuktiDitolak: null,
            diverifikasiOleh: adminUserId,
            diverifikasiPada: sekarang,
            ...(keputusan.aksi === "lunas_tunai" && { tanggalBayar: sekarang }),
          };

    if (keputusan.aksi === "tolak") {
      await tx
        .delete(berkasBuktiBayar)
        .where(eq(berkasBuktiBayar.pembayaranId, pembayaranId));
    }
    const [baru] = await tx
      .update(pembayaran)
      .set({ ...ubahan, diperbaruiPada: sekarang })
      .where(eq(pembayaran.id, pembayaranId))
      .returning({
        id: pembayaran.id,
        status: pembayaran.status,
        tanggalBayar: pembayaran.tanggalBayar,
        diverifikasiPada: pembayaran.diverifikasiPada,
        alasanBuktiDitolak: pembayaran.alasanBuktiDitolak,
      });
    return {
      ok: true,
      data: {
        ...baru,
        tanggalBayar: baru.tanggalBayar?.toISOString() ?? null,
        diverifikasiPada: baru.diverifikasiPada?.toISOString() ?? null,
      },
    };
  });
}
