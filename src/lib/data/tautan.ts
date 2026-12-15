import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  kelas,
  mapel,
  muridProfiles,
  pendaftaran,
  users,
  ustadProfiles,
  type Platform,
  type StatusKelas,
} from "@/db/schema";
import type { PenggunaMasuk } from "@/lib/sesi";
import {
  jendelaKelas,
  statusMulaiKelas,
  type StatusMulaiKelas,
} from "@/lib/mulai-kelas";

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
            ruangKelasId: k.platform === "ruang_kelas" ? k.id : null,
          },
          sekarang,
        );
  return {
    ok: true,
    data: { kelasId: k.id, platform: k.platform, status, sekarang },
  };
}

export type PeranRuang = "ustad" | "murid" | "admin";

export type HasilAksesRuang =
  | {
      ok: true;
      data: {
        kelasId: string;
        judul: string;
        mapel: string;
        peran: PeranRuang;
        bukaPada: number;
        selesaiPada: number;
        // Semua yang berhak masuk, untuk menampilkan nama di ruang: ustad pengampu dan murid
        // yang disetujui. Admin tidak tercantum; ia masuk sebagai pemantau.
        peserta: { userId: string; nama: string; peran: "ustad" | "murid" }[];
      };
    }
  | { ok: false; kode: "tidak_ditemukan" | "bukan_ruang" | "selesai" }
  | { ok: false; kode: "belum_buka"; bukaPada: number };

// Aturan masuk ruang video Belajar Yuk (platform ruang_kelas):
// - admin: selalu boleh selama jendela waktu, sebagai pemantau;
// - ustad: hanya kelas yang ia ampu;
// - murid: hanya bila pendaftarannya disetujui.
// Ruang terbuka MENIT_BUKA_SEBELUM menit sebelum jadwal sampai kelas berakhir, dan tertutup
// bila kelas ditandai selesai. Tidak berhak dijawab sama dengan tidak ada.
export async function aksesRuangKelas(
  pengguna: PenggunaMasuk,
  kelasId: string,
  sekarang = Date.now(),
): Promise<HasilAksesRuang> {
  const [k] = await db
    .select({
      id: kelas.id,
      judul: kelas.judul,
      mapel: mapel.nama,
      ustadId: kelas.ustadId,
      ustadUserId: ustadProfiles.userId,
      ustadNama: users.nama,
      status: kelas.status,
      mode: kelas.mode,
      platform: kelas.platform,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
    })
    .from(kelas)
    .innerJoin(mapel, eq(mapel.id, kelas.mapelId))
    .innerJoin(ustadProfiles, eq(ustadProfiles.id, kelas.ustadId))
    .innerJoin(users, eq(users.id, ustadProfiles.userId))
    .where(eq(kelas.id, kelasId));
  if (!k) return { ok: false, kode: "tidak_ditemukan" };

  const murid = await db
    .select({ userId: users.id, nama: users.nama, muridId: muridProfiles.id })
    .from(pendaftaran)
    .innerJoin(muridProfiles, eq(muridProfiles.id, pendaftaran.muridId))
    .innerJoin(users, eq(users.id, muridProfiles.userId))
    .where(
      and(eq(pendaftaran.kelasId, k.id), eq(pendaftaran.status, "disetujui")),
    )
    .orderBy(asc(users.nama));

  let peran: PeranRuang | null = null;
  if (pengguna.peran === "admin") peran = "admin";
  else if (pengguna.peran === "ustad" && pengguna.ustadId === k.ustadId) {
    peran = "ustad";
  } else if (
    pengguna.peran === "murid" &&
    murid.some((m) => m.muridId === pengguna.muridId)
  ) {
    peran = "murid";
  }
  if (!peran) return { ok: false, kode: "tidak_ditemukan" };
  if (k.mode === "privat_offline" || k.platform !== "ruang_kelas") {
    return { ok: false, kode: "bukan_ruang" };
  }

  const { bukaPada, selesaiPada } = jendelaKelas(k.mulaiPada, k.durasiMenit);
  if (k.status === "selesai" || sekarang >= selesaiPada) {
    return { ok: false, kode: "selesai" };
  }
  if (sekarang < bukaPada) return { ok: false, kode: "belum_buka", bukaPada };

  return {
    ok: true,
    data: {
      kelasId: k.id,
      judul: k.judul,
      mapel: k.mapel,
      peran,
      bukaPada,
      selesaiPada,
      peserta: [
        { userId: k.ustadUserId, nama: k.ustadNama, peran: "ustad" },
        ...murid.map((m) => ({
          userId: m.userId,
          nama: m.nama,
          peran: "murid" as const,
        })),
      ],
    },
  };
}
