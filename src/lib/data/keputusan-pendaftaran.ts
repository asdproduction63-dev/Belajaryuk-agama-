import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { revalidateTag } from "next/cache";
import { db } from "@/db";
import {
  kelas,
  mapel,
  muridProfiles,
  pembayaran,
  pendaftaran,
  perhitunganTransport,
  users,
  ustadProfiles,
  type ModeKelas,
  type StatusPendaftaran,
} from "@/db/schema";
import { TAG_KELAS } from "@/lib/data/kelas";
import { kelasMasihBerjalan } from "@/lib/data/tautan";
import {
  MENIT_BOLEH_BATAL,
  type DataKeputusan,
} from "@/lib/validasi/keputusan";

export type PendaftaranMasukUstad = {
  id: string;
  status: StatusPendaftaran;
  catatan: string;
  alasanDitolak: string | null;
  dibuatPada: string;
  diputuskanPada: string | null;
  // Nama dan wilayah umum saja; alamat dan titik rumah tidak dikirim di daftar ini.
  murid: { nama: string; wilayah: string };
  kelas: {
    id: string;
    judul: string;
    mode: ModeKelas;
    mulaiPada: string;
    durasiMenit: number;
    kapasitas: number;
    // Kursi yang sudah disetujui; batas untuk aksi setujui.
    disetujui: number;
  };
  mapel: { id: string; nama: string };
  tarifKelas: number;
  // Hanya kelas di rumah: biaya transport yang dikunci saat murid mendaftar.
  transport: { jarakKm: number; tarifPerKm: number; biaya: number } | null;
};

const urutanStatus = sql`case ${pendaftaran.status} when 'menunggu' then 0 else 1 end`;

// Pendaftaran untuk kelas-kelas milik satu ustad. Yang menunggu di atas (paling lama
// menunggu dulu), lalu yang sudah diputuskan (keputusan terbaru dulu).
export async function pendaftaranMasukUstad(
  ustadId: string,
  saring: { status: StatusPendaftaran | "semua"; kelas?: string },
): Promise<PendaftaranMasukUstad[]> {
  return bacaPendaftaranMasuk({ ...saring, ustadId });
}

export type PendaftaranMasukAdmin = PendaftaranMasukUstad & {
  ustad: { id: string; nama: string };
};

export type CaraPendaftaran = "semua" | "rumah" | "online";

// Pendaftaran untuk semua kelas, untuk Panel Admin. cara "rumah" = kelas privat di rumah
// murid (perlu konfirmasi biaya transport), "online" = selain itu. cari = nama murid,
// nama ustad, atau judul kelas.
export async function pendaftaranMasukAdmin(saring: {
  status: StatusPendaftaran | "semua";
  cara: CaraPendaftaran;
  cari?: string;
}): Promise<PendaftaranMasukAdmin[]> {
  return bacaPendaftaranMasuk({ ...saring, ustadId: null });
}

async function bacaPendaftaranMasuk(saring: {
  ustadId: string | null;
  status: StatusPendaftaran | "semua";
  kelas?: string;
  cara?: CaraPendaftaran;
  cari?: string;
}): Promise<PendaftaranMasukAdmin[]> {
  const ustadUser = alias(users, "ustad_user");
  const pola = saring.cari
    ? `%${saring.cari.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
    : null;
  const baris = await db
    .select({
      id: pendaftaran.id,
      status: pendaftaran.status,
      catatan: pendaftaran.catatan,
      alasanDitolak: pendaftaran.alasanDitolak,
      dibuatPada: pendaftaran.dibuatPada,
      diputuskanPada: pendaftaran.diputuskanPada,
      tarifKelas: pendaftaran.tarifKelas,
      muridNama: users.nama,
      muridWilayah: muridProfiles.wilayah,
      kelasId: kelas.id,
      kelasJudul: kelas.judul,
      kelasMode: kelas.mode,
      kelasMulai: kelas.mulaiPada,
      kelasDurasi: kelas.durasiMenit,
      kelasKapasitas: kelas.kapasitas,
      kelasDisetujui: sql<number>`(
        select count(*)::int from ${pendaftaran} p2
        where p2.kelas_id = ${kelas.id} and p2.status = 'disetujui'
      )`,
      mapelId: mapel.id,
      mapelNama: mapel.nama,
      ustadId: kelas.ustadId,
      ustadNama: ustadUser.nama,
      jarakKm: perhitunganTransport.jarakKm,
      tarifPerKm: perhitunganTransport.tarifPerKm,
      biayaTransport: perhitunganTransport.biayaTransport,
    })
    .from(pendaftaran)
    .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .innerJoin(muridProfiles, eq(pendaftaran.muridId, muridProfiles.id))
    .innerJoin(users, eq(muridProfiles.userId, users.id))
    .innerJoin(ustadProfiles, eq(kelas.ustadId, ustadProfiles.id))
    .innerJoin(ustadUser, eq(ustadProfiles.userId, ustadUser.id))
    .leftJoin(
      perhitunganTransport,
      eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
    )
    .where(
      and(
        saring.ustadId === null ? undefined : eq(kelas.ustadId, saring.ustadId),
        saring.cara === "rumah"
          ? eq(kelas.mode, "privat_offline")
          : saring.cara === "online"
            ? ne(kelas.mode, "privat_offline")
            : undefined,
        pola
          ? or(
              ilike(users.nama, pola),
              ilike(ustadUser.nama, pola),
              ilike(kelas.judul, pola),
            )
          : undefined,
        saring.status === "semua"
          ? undefined
          : eq(pendaftaran.status, saring.status),
        saring.kelas ? eq(kelas.id, saring.kelas) : undefined,
      ),
    )
    .orderBy(
      urutanStatus,
      sql`case when ${pendaftaran.status} = 'menunggu' then ${pendaftaran.dibuatPada} end asc`,
      desc(pendaftaran.diputuskanPada),
      asc(pendaftaran.id),
    )
    .limit(200);

  return baris.map((b) => ({
    id: b.id,
    status: b.status,
    catatan: b.catatan,
    alasanDitolak: b.alasanDitolak,
    dibuatPada: b.dibuatPada.toISOString(),
    diputuskanPada: b.diputuskanPada?.toISOString() ?? null,
    murid: { nama: b.muridNama, wilayah: b.muridWilayah },
    kelas: {
      id: b.kelasId,
      judul: b.kelasJudul,
      mode: b.kelasMode,
      mulaiPada: b.kelasMulai.toISOString(),
      durasiMenit: b.kelasDurasi,
      kapasitas: b.kelasKapasitas,
      disetujui: b.kelasDisetujui,
    },
    mapel: { id: b.mapelId, nama: b.mapelNama },
    ustad: { id: b.ustadId, nama: b.ustadNama },
    tarifKelas: b.tarifKelas,
    transport:
      b.jarakKm === null || b.tarifPerKm === null || b.biayaTransport === null
        ? null
        : {
            jarakKm: b.jarakKm,
            tarifPerKm: b.tarifPerKm,
            biaya: b.biayaTransport,
          },
  }));
}

export type KodeGagalKeputusan =
  // Tidak ada, atau bukan kelas milik ustad ini: jawabannya sama agar tidak membocorkan.
  | "tidak_ditemukan"
  // Pendaftaran sudah diputuskan (atau sudah menunggu, untuk batalkan).
  | "sudah_diputuskan"
  | "kelas_berakhir"
  | "penuh"
  | "murid_nonaktif"
  | "batas_batal_lewat"
  // Murid sudah mendaftar lagi ke kelas ini setelah ditolak.
  | "duplikat"
  // Batalkan persetujuan padahal murid sudah mengirim bukti atau tagihannya lunas.
  | "sudah_ada_pembayaran";

export type HasilKeputusan =
  | {
      ok: true;
      data: {
        id: string;
        status: StatusPendaftaran;
        alasanDitolak: string | null;
        diputuskanPada: string | null;
      };
    }
  | { ok: false; kode: KodeGagalKeputusan; statusSekarang?: StatusPendaftaran };

function pelanggaranUnik(galat: unknown) {
  const e = galat as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

// Setujui, tolak, atau batalkan keputusan satu pendaftaran. ustadId diisi untuk ustad
// (hanya kelas miliknya); null untuk admin (semua kelas). Baris kelas lalu pendaftaran
// dikunci dalam transaksi, sehingga dua keputusan bersamaan tidak sama-sama lolos dan kursi
// tidak dihitung ganda dengan pendaftar baru.
export async function putuskanPendaftaran(
  pemutus: { userId: string; ustadId: string | null },
  pendaftaranId: string,
  keputusan: DataKeputusan,
  sekarang = Date.now(),
): Promise<HasilKeputusan> {
  let hasil: HasilKeputusan;
  try {
    hasil = await db.transaction(async (tx) => {
      const [awal] = await tx
        .select({ kelasId: pendaftaran.kelasId })
        .from(pendaftaran)
        .where(eq(pendaftaran.id, pendaftaranId));
      if (!awal) return { ok: false, kode: "tidak_ditemukan" } as const;

      const [k] = await tx
        .select({
          id: kelas.id,
          ustadId: kelas.ustadId,
          status: kelas.status,
          mulaiPada: kelas.mulaiPada,
          durasiMenit: kelas.durasiMenit,
          kapasitas: kelas.kapasitas,
        })
        .from(kelas)
        .where(eq(kelas.id, awal.kelasId))
        .for("update");
      if (!k || (pemutus.ustadId !== null && k.ustadId !== pemutus.ustadId)) {
        return { ok: false, kode: "tidak_ditemukan" } as const;
      }

      const [p] = await tx
        .select({
          id: pendaftaran.id,
          status: pendaftaran.status,
          muridId: pendaftaran.muridId,
          diputuskanPada: pendaftaran.diputuskanPada,
          tarifKelas: pendaftaran.tarifKelas,
          muridAktif: muridProfiles.statusAktif,
        })
        .from(pendaftaran)
        .innerJoin(muridProfiles, eq(pendaftaran.muridId, muridProfiles.id))
        .where(eq(pendaftaran.id, pendaftaranId))
        .for("update", { of: pendaftaran });
      if (!p) return { ok: false, kode: "tidak_ditemukan" } as const;

      const gagal = (kode: KodeGagalKeputusan) =>
        ({ ok: false, kode, statusSekarang: p.status }) as const;

      if (keputusan.aksi === "batalkan") {
        if (p.status !== "disetujui" && p.status !== "ditolak") {
          return gagal("sudah_diputuskan");
        }
        const batas =
          (p.diputuskanPada?.getTime() ?? 0) + MENIT_BOLEH_BATAL * 60_000;
        // Batas waktu hanya untuk ustad; admin boleh meluruskan keputusan kapan saja.
        if (pemutus.ustadId !== null && sekarang > batas) {
          return gagal("batas_batal_lewat");
        }
        if (p.status === "ditolak") {
          // Kembali ke menunggu berarti memakai kursi lagi.
          const [{ terisi }] = await tx
            .select({ terisi: count() })
            .from(pendaftaran)
            .where(
              and(
                eq(pendaftaran.kelasId, k.id),
                inArray(pendaftaran.status, ["menunggu", "disetujui"]),
              ),
            );
          if (terisi >= k.kapasitas) return gagal("penuh");
        }
        if (p.status === "disetujui") {
          // Tagihan ikut dibatalkan, kecuali murid sudah membayar (bukti dikirim atau lunas):
          // itu harus diluruskan admin di Pembayaran lebih dulu.
          const [dibayar] = await tx
            .select({ id: pembayaran.id })
            .from(pembayaran)
            .where(
              and(
                eq(pembayaran.pendaftaranId, p.id),
                ne(pembayaran.status, "belum_bayar"),
              ),
            )
            .limit(1);
          if (dibayar) return gagal("sudah_ada_pembayaran");
          await tx.delete(pembayaran).where(eq(pembayaran.pendaftaranId, p.id));
        }
      } else {
        if (p.status !== "menunggu") return gagal("sudah_diputuskan");
        if (keputusan.aksi === "setujui") {
          if (!kelasMasihBerjalan(k, sekarang)) return gagal("kelas_berakhir");
          if (!p.muridAktif) return gagal("murid_nonaktif");
          const [{ disetujui }] = await tx
            .select({ disetujui: count() })
            .from(pendaftaran)
            .where(
              and(
                eq(pendaftaran.kelasId, k.id),
                eq(pendaftaran.status, "disetujui"),
              ),
            );
          if (disetujui >= k.kapasitas) return gagal("penuh");
        }
      }

      const ubahan =
        keputusan.aksi === "setujui"
          ? {
              status: "disetujui" as const,
              alasanDitolak: null,
              disetujuiOleh: pemutus.userId,
              diputuskanPada: new Date(sekarang),
            }
          : keputusan.aksi === "tolak"
            ? {
                status: "ditolak" as const,
                alasanDitolak: keputusan.alasan,
                disetujuiOleh: pemutus.userId,
                diputuskanPada: new Date(sekarang),
              }
            : {
                status: "menunggu" as const,
                alasanDitolak: null,
                disetujuiOleh: null,
                diputuskanPada: null,
              };

      const [baru] = await tx
        .update(pendaftaran)
        .set({ ...ubahan, diperbaruiPada: new Date(sekarang) })
        .where(eq(pendaftaran.id, p.id))
        .returning({
          id: pendaftaran.id,
          status: pendaftaran.status,
          alasanDitolak: pendaftaran.alasanDitolak,
          diputuskanPada: pendaftaran.diputuskanPada,
        });

      if (keputusan.aksi === "setujui") {
        // Tagihan dibuat saat disetujui, dari biaya yang dikunci saat mendaftar: biaya kelas,
        // ditambah biaya transport bila kelas di rumah dan jaraknya sudah dihitung. Trigger
        // pembayaran_nominal_sesuai memastikan nominalnya sama dengan angka terkunci.
        const [transport] = await tx
          .select({ biaya: perhitunganTransport.biayaTransport })
          .from(perhitunganTransport)
          .where(eq(perhitunganTransport.pendaftaranId, p.id));
        await tx
          .insert(pembayaran)
          .values([
            {
              pendaftaranId: p.id,
              jenis: "biaya_kelas" as const,
              jumlah: p.tarifKelas,
            },
            ...(transport
              ? [
                  {
                    pendaftaranId: p.id,
                    jenis: "biaya_transport" as const,
                    jumlah: transport.biaya,
                  },
                ]
              : []),
          ])
          .onConflictDoNothing({
            target: [pembayaran.pendaftaranId, pembayaran.jenis],
          });
      }
      return {
        ok: true,
        data: {
          ...baru,
          diputuskanPada: baru.diputuskanPada?.toISOString() ?? null,
        },
      } as const;
    });
  } catch (galat) {
    // Batalkan penolakan saat murid sudah punya pendaftaran aktif baru di kelas yang sama.
    if (pelanggaranUnik(galat)) return { ok: false, kode: "duplikat" };
    throw galat;
  }

  // Penolakan atau pembatalan mengubah jumlah kursi terisi di katalog dan jadwal.
  if (hasil.ok) revalidateTag(TAG_KELAS, { expire: 0 });
  return hasil;
}
