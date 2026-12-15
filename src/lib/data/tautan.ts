import "server-only";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  kelas,
  pendaftaran,
  type Platform,
  type StatusKelas,
} from "@/db/schema";
import type { PenggunaMasuk } from "@/lib/sesi";
import { statusMulaiKelas, type StatusMulaiKelas } from "@/lib/mulai-kelas";

// Aturan tunggal siapa yang boleh menerima tautan meeting sebuah kelas:
// - admin: selalu;
// - ustad: hanya untuk kelas yang ia ampu;
// - murid: hanya bila pendaftarannya DISETUJUI dan kelasnya belum berakhir/ditandai selesai.
// Semua tempat yang mengirim link_meeting ke klien wajib lewat fungsi ini.
export function kelasMasihBerjalan(
  k: { status: StatusKelas; mulaiPada: Date; durasiMenit: number },
  sekarang = Date.now(),
) {
  return (
    k.status !== "selesai" &&
    k.mulaiPada.getTime() + k.durasiMenit * 60_000 > sekarang
  );
}

export function tautanUntukMurid(
  statusPendaftaran: string,
  k: {
    status: StatusKelas;
    mulaiPada: Date;
    durasiMenit: number;
    linkMeeting: string | null;
  },
  sekarang = Date.now(),
): string | null {
  return statusPendaftaran === "disetujui" && kelasMasihBerjalan(k, sekarang)
    ? k.linkMeeting
    : null;
}

export type HasilTautan =
  | {
      ok: true;
      data: {
        kelasId: string;
        platform: Platform | null;
        linkMeeting: string | null;
      };
    }
  // Sama untuk "tidak ada" dan "tidak berhak", agar keberadaan kelas privat tidak bocor.
  | { ok: false; kode: "tidak_ditemukan" };

export async function tautanMeetingKelas(
  pengguna: PenggunaMasuk,
  kelasId: string,
): Promise<HasilTautan> {
  const [k] = await db
    .select({
      id: kelas.id,
      ustadId: kelas.ustadId,
      status: kelas.status,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      platform: kelas.platform,
      linkMeeting: kelas.linkMeeting,
    })
    .from(kelas)
    .where(eq(kelas.id, kelasId));
  if (!k) return { ok: false, kode: "tidak_ditemukan" };

  const hasil = (linkMeeting: string | null) =>
    ({
      ok: true,
      data: { kelasId: k.id, platform: k.platform, linkMeeting },
    }) as const;

  if (pengguna.peran === "admin") return hasil(k.linkMeeting);
  if (pengguna.peran === "ustad") {
    return pengguna.ustadId && pengguna.ustadId === k.ustadId
      ? hasil(k.linkMeeting)
      : { ok: false, kode: "tidak_ditemukan" };
  }
  if (pengguna.peran === "murid" && pengguna.muridId) {
    const [p] = await db
      .select({ status: pendaftaran.status })
      .from(pendaftaran)
      .where(
        and(
          eq(pendaftaran.kelasId, k.id),
          eq(pendaftaran.muridId, pengguna.muridId),
          eq(pendaftaran.status, "disetujui"),
        ),
      )
      .limit(1);
    const link = p ? tautanUntukMurid(p.status, k) : null;
    return link ? hasil(link) : { ok: false, kode: "tidak_ditemukan" };
  }
  return { ok: false, kode: "tidak_ditemukan" };
}

export type HasilMulaiKelas =
  | {
      ok: true;
      data: {
        kelasId: string;
        platform: Platform | null;
        // Sama dengan tombol "Mulai Kelas": url hanya ada saat kode "siap".
        status: StatusMulaiKelas;
        // Jam server (ms); dipakai browser untuk mengoreksi jam perangkat yang meleset.
        sekarang: number;
      };
    }
  | { ok: false; kode: "tidak_ditemukan" | "kelas_offline" };

// Aturan mulai kelas untuk ustad pengampu: tautan meeting baru diberikan mulai
// MENIT_BUKA_SEBELUM menit sebelum jadwal sampai kelas berakhir. Kelas milik ustad lain
// dijawab "tidak_ditemukan" agar keberadaannya tidak bocor.
export async function mulaiKelasUstad(
  ustadId: string,
  kelasId: string,
  sekarang = Date.now(),
): Promise<HasilMulaiKelas> {
  const [k] = await db
    .select({
      id: kelas.id,
      mode: kelas.mode,
      status: kelas.status,
      platform: kelas.platform,
      linkMeeting: kelas.linkMeeting,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
    })
    .from(kelas)
    .where(and(eq(kelas.id, kelasId), eq(kelas.ustadId, ustadId)));
  if (!k) return { ok: false, kode: "tidak_ditemukan" };
  if (k.mode === "privat_offline") return { ok: false, kode: "kelas_offline" };

  const status: StatusMulaiKelas =
    k.status === "selesai"
      ? { kode: "selesai" }
      : statusMulaiKelas(
          {
            mulaiPada: k.mulaiPada.toISOString(),
            durasiMenit: k.durasiMenit,
            linkMeeting: k.linkMeeting,
          },
          sekarang,
        );
  return {
    ok: true,
    data: { kelasId: k.id, platform: k.platform, status, sekarang },
  };
}
