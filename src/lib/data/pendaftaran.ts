import "server-only";

import { and, asc, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  kelas,
  mapel,
  muridProfiles,
  ustadMapel,
  pembayaran,
  pendaftaran,
  perhitunganTransport,
  users,
  ustadProfiles,
  type ModeKelas,
  type Platform,
  type JenisTagihan,
  type StatusBayar,
  type StatusPendaftaran,
} from "@/db/schema";
import { tautanUntukMurid } from "@/lib/data/tautan";
import { hitungTransportKeUstad } from "@/lib/data/transport";
import { TAG_KELAS } from "@/lib/data/kelas";
import type { PenggunaMasuk } from "@/lib/sesi";
import type { DataKirimPendaftaran } from "@/lib/validasi/pendaftaran";

// Rincian transport yang boleh dilihat murid: tanpa koordinat ustad.
export type TransportTersimpan = {
  jarakKm: number;
  tarifPerKm: number;
  biaya: number;
  dihitungPada: string;
};

export type PendaftaranBaru = {
  id: string;
  kelasId: string;
  status: StatusPendaftaran;
  catatan: string;
  dibuatPada: string;
  tarifKelas: number;
  biayaDisetujuiPada: string;
  // Hanya untuk kelas di rumah (privat_offline).
  transport: TransportTersimpan | null;
};

// Biaya terkini menurut server, dikirim balik saat biaya yang disetujui murid sudah usang.
export type BiayaTerkini = {
  tarifKelas: number;
  transport: { jarakKm: number; tarifPerKm: number; biaya: number } | null;
};

export type HasilKirim =
  | { ok: true; data: PendaftaranBaru }
  | {
      ok: false;
      kode:
        | "kelas_tidak_ditemukan"
        | "kelas_ditutup"
        | "penuh"
        | "duplikat"
        | "lokasi_rumah_kosong"
        | "transport_tidak_bisa_dihitung"
        | "tarif_kelas_tidak_ada";
    }
  | { ok: false; kode: "biaya_berubah"; biayaTerkini: BiayaTerkini };

const STATUS_AKTIF: StatusPendaftaran[] = ["menunggu", "disetujui"];

function pelanggaranUnik(galat: unknown) {
  const e = galat as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

// Simpan pendaftaran berstatus "menunggu". Baris kelas dikunci selama transaksi agar dua
// pendaftar bersamaan tidak sama-sama mendapat kursi terakhir. Duplikat dicegah dua lapis:
// pengecekan di sini (pesan yang jelas) dan unique index pendaftaran_aktif_unik (balapan).
// Kelas di rumah: biaya transport dihitung di server dari titik rumah yang tersimpan di
// profil murid, lalu disimpan (snapshot) bersama pendaftaran dalam transaksi yang sama.
export async function kirimPendaftaran(
  muridId: string,
  data: Pick<DataKirimPendaftaran, "kelasId" | "catatan" | "biayaDisetujui">,
): Promise<HasilKirim> {
  let hasil: HasilKirim;
  try {
    hasil = await db.transaction(async (tx) => {
      const [k] = await tx
        .select({
          id: kelas.id,
          status: kelas.status,
          mulaiPada: kelas.mulaiPada,
          kapasitas: kelas.kapasitas,
          mode: kelas.mode,
          ustadId: kelas.ustadId,
          mapelId: kelas.mapelId,
        })
        .from(kelas)
        .where(eq(kelas.id, data.kelasId))
        .for("update");
      if (!k) return { ok: false, kode: "kelas_tidak_ditemukan" } as const;
      if (k.status === "selesai" || k.mulaiPada.getTime() <= Date.now()) {
        return { ok: false, kode: "kelas_ditutup" } as const;
      }

      const [sudahAda] = await tx
        .select({ id: pendaftaran.id })
        .from(pendaftaran)
        .where(
          and(
            eq(pendaftaran.kelasId, k.id),
            eq(pendaftaran.muridId, muridId),
            inArray(pendaftaran.status, STATUS_AKTIF),
          ),
        )
        .limit(1);
      if (sudahAda) return { ok: false, kode: "duplikat" } as const;

      const [{ terisi }] = await tx
        .select({ terisi: count() })
        .from(pendaftaran)
        .where(
          and(
            eq(pendaftaran.kelasId, k.id),
            inArray(pendaftaran.status, STATUS_AKTIF),
          ),
        );
      if (k.status === "penuh" || terisi >= k.kapasitas) {
        return { ok: false, kode: "penuh" } as const;
      }

      // Tarif kelas = tarif per sesi ustad untuk mapel ini, saat ini.
      const [ampuan] = await tx
        .select({ tarif: ustadMapel.tarifPerSesi })
        .from(ustadMapel)
        .where(
          and(
            eq(ustadMapel.ustadId, k.ustadId),
            eq(ustadMapel.mapelId, k.mapelId),
          ),
        );
      if (!ampuan) return { ok: false, kode: "tarif_kelas_tidak_ada" } as const;

      // Hitung transport sebelum menyimpan apa pun, agar kegagalan tidak meninggalkan baris.
      let transport: Awaited<ReturnType<typeof hitungTransportKeUstad>> | null =
        null;
      if (k.mode === "privat_offline") {
        const [murid] = await tx
          .select({
            latitude: muridProfiles.latitude,
            longitude: muridProfiles.longitude,
          })
          .from(muridProfiles)
          .where(eq(muridProfiles.id, muridId));
        if (!murid || murid.latitude === null || murid.longitude === null) {
          return { ok: false, kode: "lokasi_rumah_kosong" } as const;
        }
        transport = await hitungTransportKeUstad(
          k.ustadId,
          { lat: murid.latitude, lng: murid.longitude },
          { mapelId: k.mapelId, pembaca: tx },
        );
        if (!transport.ok)
          return { ok: false, kode: "transport_tidak_bisa_dihitung" } as const;
      }

      // Persetujuan biaya: angka yang disetujui murid harus sama persis dengan hitungan server.
      const biayaTransport = transport?.ok ? transport.data.biaya : null;
      if (
        data.biayaDisetujui.tarifKelas !== ampuan.tarif ||
        data.biayaDisetujui.transport !== biayaTransport
      ) {
        const t = transport?.ok ? transport.data : null;
        return {
          ok: false,
          kode: "biaya_berubah",
          biayaTerkini: {
            tarifKelas: ampuan.tarif,
            transport: t
              ? { jarakKm: t.jarakKm, tarifPerKm: t.tarifPerKm, biaya: t.biaya }
              : null,
          },
        } as const;
      }

      const [baru] = await tx
        .insert(pendaftaran)
        .values({
          kelasId: k.id,
          muridId,
          catatan: data.catatan,
          tarifKelas: ampuan.tarif,
        })
        .returning({
          id: pendaftaran.id,
          kelasId: pendaftaran.kelasId,
          status: pendaftaran.status,
          catatan: pendaftaran.catatan,
          dibuatPada: pendaftaran.dibuatPada,
          tarifKelas: pendaftaran.tarifKelas,
          biayaDisetujuiPada: pendaftaran.biayaDisetujuiPada,
        });

      let simpanan: TransportTersimpan | null = null;
      if (transport?.ok) {
        const t = transport.data;
        const [snap] = await tx
          .insert(perhitunganTransport)
          .values({
            pendaftaranId: baru.id,
            ustadId: t.ustadId,
            muridId,
            asalLatitude: t.asal.lat,
            asalLongitude: t.asal.lng,
            tujuanLatitude: t.tujuan.lat,
            tujuanLongitude: t.tujuan.lng,
            jarakKm: t.jarakKm,
            tarifPerKm: t.tarifPerKm,
            biayaTransport: t.biaya,
          })
          .returning({ dihitungPada: perhitunganTransport.dihitungPada });
        simpanan = {
          jarakKm: t.jarakKm,
          tarifPerKm: t.tarifPerKm,
          biaya: t.biaya,
          dihitungPada: snap.dihitungPada.toISOString(),
        };
      }

      return {
        ok: true,
        data: {
          ...baru,
          dibuatPada: baru.dibuatPada.toISOString(),
          biayaDisetujuiPada: baru.biayaDisetujuiPada.toISOString(),
          transport: simpanan,
        },
      } as const;
    });
  } catch (galat) {
    if (pelanggaranUnik(galat)) return { ok: false, kode: "duplikat" };
    throw galat;
  }

  // Jumlah kursi di jadwal harus langsung berubah, jadi cache kelas dibuang tanpa jeda.
  if (hasil.ok) revalidateTag(TAG_KELAS, { expire: 0 });
  return hasil;
}

export type PendaftaranMurid = {
  id: string;
  status: StatusPendaftaran;
  catatan: string;
  alasanDitolak: string | null;
  dibuatPada: string;
  kelas: {
    id: string;
    judul: string;
    mapelId: string;
    mapelNama: string;
    ustadId: string;
    ustadNama: string;
    mode: ModeKelas;
    platform: Platform | null;
    mulaiPada: string;
    durasiMenit: number;
    // Hanya terisi bila pendaftaran sudah disetujui.
    linkMeeting: string | null;
  };
  tarifKelas: number;
  transport: TransportTersimpan | null;
  // Kosong sampai admin membuat tagihan (setelah pendaftaran disetujui).
  tagihan: Tagihan[];
};

export type Tagihan = {
  // Id baris pembayaran, untuk mengunggah bukti bayar (POST /api/pembayaran/:id/bukti).
  id: string;
  jenis: JenisTagihan;
  jumlah: number;
  status: StatusBayar;
  tanggalBayar: string | null;
};

// Tagihan beberapa pendaftaran sekaligus (satu query), dikelompokkan per pendaftaran.
async function tagihanPendaftaran(
  ids: string[],
): Promise<Map<string, Tagihan[]>> {
  const peta = new Map<string, Tagihan[]>();
  if (ids.length === 0) return peta;
  const baris = await db
    .select({
      id: pembayaran.id,
      pendaftaranId: pembayaran.pendaftaranId,
      jenis: pembayaran.jenis,
      jumlah: pembayaran.jumlah,
      status: pembayaran.status,
      tanggalBayar: pembayaran.tanggalBayar,
    })
    .from(pembayaran)
    .where(inArray(pembayaran.pendaftaranId, ids))
    .orderBy(asc(pembayaran.jenis));
  for (const { pendaftaranId, tanggalBayar, ...t } of baris) {
    const daftar = peta.get(pendaftaranId) ?? [];
    daftar.push({ ...t, tanggalBayar: tanggalBayar?.toISOString() ?? null });
    peta.set(pendaftaranId, daftar);
  }
  return peta;
}

// Semua pendaftaran milik satu murid, terbaru dulu. Data pribadi: tidak di-cache.
export async function pendaftaranMurid(
  muridId: string,
): Promise<PendaftaranMurid[]> {
  const baris = await db
    .select({
      id: pendaftaran.id,
      status: pendaftaran.status,
      catatan: pendaftaran.catatan,
      alasanDitolak: pendaftaran.alasanDitolak,
      dibuatPada: pendaftaran.dibuatPada,
      tarifKelas: pendaftaran.tarifKelas,
      kelasId: kelas.id,
      judul: kelas.judul,
      mapelId: kelas.mapelId,
      mapelNama: mapel.nama,
      ustadId: kelas.ustadId,
      ustadNama: users.nama,
      mode: kelas.mode,
      platform: kelas.platform,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      statusKelas: kelas.status,
      linkMeeting: kelas.linkMeeting,
      jarakKm: perhitunganTransport.jarakKm,
      tarifPerKm: perhitunganTransport.tarifPerKm,
      biayaTransport: perhitunganTransport.biayaTransport,
      dihitungPada: perhitunganTransport.dihitungPada,
    })
    .from(pendaftaran)
    .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .innerJoin(ustadProfiles, eq(kelas.ustadId, ustadProfiles.id))
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .leftJoin(
      perhitunganTransport,
      eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
    )
    .where(eq(pendaftaran.muridId, muridId))
    .orderBy(desc(pendaftaran.dibuatPada));

  const tagihan = await tagihanPendaftaran(baris.map((b) => b.id));
  return baris.map((b) => ({
    id: b.id,
    status: b.status,
    catatan: b.catatan,
    alasanDitolak: b.status === "ditolak" ? b.alasanDitolak : null,
    dibuatPada: b.dibuatPada.toISOString(),
    kelas: {
      id: b.kelasId,
      judul: b.judul,
      mapelId: b.mapelId,
      mapelNama: b.mapelNama,
      ustadId: b.ustadId,
      ustadNama: b.ustadNama,
      mode: b.mode,
      platform: b.platform,
      mulaiPada: b.mulaiPada.toISOString(),
      durasiMenit: b.durasiMenit,
      // Aturan akses tautan: lihat src/lib/data/tautan.ts.
      linkMeeting: tautanUntukMurid(b.status, {
        status: b.statusKelas,
        mulaiPada: b.mulaiPada,
        durasiMenit: b.durasiMenit,
        linkMeeting: b.linkMeeting,
      }),
    },
    tarifKelas: b.tarifKelas,
    transport: bentukTransport(b),
    tagihan: tagihan.get(b.id) ?? [],
  }));
}

function bentukTransport(b: {
  jarakKm: number | null;
  tarifPerKm: number | null;
  biayaTransport: number | null;
  dihitungPada: Date | null;
}): TransportTersimpan | null {
  if (
    b.jarakKm === null ||
    b.tarifPerKm === null ||
    b.biayaTransport === null ||
    !b.dihitungPada
  ) {
    return null;
  }
  return {
    jarakKm: b.jarakKm,
    tarifPerKm: b.tarifPerKm,
    biaya: b.biayaTransport,
    dihitungPada: b.dihitungPada.toISOString(),
  };
}

export type RincianBiaya = {
  pendaftaranId: string;
  status: StatusPendaftaran;
  mode: ModeKelas;
  tarifKelas: number;
  biayaDisetujuiPada: string;
  transport: TransportTersimpan | null;
  // Titik asal (ustad) & tujuan (rumah murid) yang dipakai saat menghitung. Data sensitif:
  // hanya sampai ke admin, ustad kelas ini, dan murid pemilik pendaftaran.
  titik: {
    asal: { lat: number; lng: number };
    tujuan: { lat: number; lng: number };
  } | null;
  // Biaya per pertemuan dari angka yang dikunci saat mendaftar. Untuk kelas di rumah tanpa
  // perhitungan transport (titik rumah belum ada) total tidak ditebak: lengkap = false dan
  // total = null.
  biayaPerPertemuan: {
    tarifKelas: number;
    biayaTransport: number | null;
    total: number | null;
    lengkap: boolean;
  };
  // Tagihan dibuat admin setelah pendaftaran disetujui; kosong sebelum itu.
  tagihan: TagihanRincian[];
  ringkasanTagihan: {
    total: number;
    lunas: number;
    diperiksa: number;
    belumDibayar: number;
  };
};

export type TagihanRincian = {
  // Dipakai endpoint unggah bukti dan verifikasi pembayaran.
  id: string;
  jenis: JenisTagihan;
  jumlah: number;
  status: StatusBayar;
  tanggalBayar: string | null;
  adaBukti: boolean;
  // Diisi bila admin menolak bukti; murid perlu mengunggah ulang.
  alasanBuktiDitolak: string | null;
  diverifikasiPada: string | null;
  // Catatan murid untuk admin. Tidak dikirim ke ustad (null).
  catatanBukti: string | null;
};

// Siapa yang boleh melihat rincian biaya (termasuk koordinat) sebuah pendaftaran:
// admin, ustad pengampu kelasnya, dan murid pemiliknya. Peran lain tidak punya syarat.
function syaratAkses(pengguna: PenggunaMasuk) {
  if (pengguna.peran === "admin") return undefined;
  if (pengguna.peran === "ustad" && pengguna.ustadId)
    return eq(kelas.ustadId, pengguna.ustadId);
  if (pengguna.peran === "murid" && pengguna.muridId) {
    return eq(pendaftaran.muridId, pengguna.muridId);
  }
  return null;
}

// Rincian biaya satu pendaftaran. null bila tidak ada ATAU pengguna tidak berhak: keduanya
// dijawab sama agar keberadaan pendaftaran orang lain tidak bocor.
export async function rincianBiayaPendaftaran(
  pengguna: PenggunaMasuk,
  pendaftaranId: string,
): Promise<RincianBiaya | null> {
  const syarat = syaratAkses(pengguna);
  if (syarat === null) return null;

  const [b] = await db
    .select({
      id: pendaftaran.id,
      status: pendaftaran.status,
      mode: kelas.mode,
      tarifKelas: pendaftaran.tarifKelas,
      biayaDisetujuiPada: pendaftaran.biayaDisetujuiPada,
      jarakKm: perhitunganTransport.jarakKm,
      tarifPerKm: perhitunganTransport.tarifPerKm,
      biayaTransport: perhitunganTransport.biayaTransport,
      dihitungPada: perhitunganTransport.dihitungPada,
      asalLat: perhitunganTransport.asalLatitude,
      asalLng: perhitunganTransport.asalLongitude,
      tujuanLat: perhitunganTransport.tujuanLatitude,
      tujuanLng: perhitunganTransport.tujuanLongitude,
    })
    .from(pendaftaran)
    .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
    .leftJoin(
      perhitunganTransport,
      eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
    )
    .where(and(eq(pendaftaran.id, pendaftaranId), syarat));
  if (!b) return null;

  const barisTagihan = await db
    .select({
      id: pembayaran.id,
      jenis: pembayaran.jenis,
      jumlah: pembayaran.jumlah,
      status: pembayaran.status,
      tanggalBayar: pembayaran.tanggalBayar,
      buktiBayar: pembayaran.buktiBayar,
      alasanBuktiDitolak: pembayaran.alasanBuktiDitolak,
      diverifikasiPada: pembayaran.diverifikasiPada,
      catatanBukti: pembayaran.catatanBukti,
    })
    .from(pembayaran)
    .where(eq(pembayaran.pendaftaranId, b.id))
    .orderBy(asc(pembayaran.jenis));

  const bolehLihatCatatan = pengguna.peran !== "ustad";
  const tagihan: TagihanRincian[] = barisTagihan.map((t) => ({
    id: t.id,
    jenis: t.jenis,
    jumlah: t.jumlah,
    status: t.status,
    tanggalBayar: t.tanggalBayar?.toISOString() ?? null,
    adaBukti: t.buktiBayar !== null,
    alasanBuktiDitolak: t.alasanBuktiDitolak,
    diverifikasiPada: t.diverifikasiPada?.toISOString() ?? null,
    catatanBukti: bolehLihatCatatan ? t.catatanBukti : null,
  }));
  const jumlahDengan = (status: StatusBayar) =>
    tagihan
      .filter((t) => t.status === status)
      .reduce((n, t) => n + t.jumlah, 0);

  const keRumah = b.mode === "privat_offline";
  const biayaTransport = keRumah ? (b.biayaTransport ?? null) : null;
  const lengkap = !keRumah || biayaTransport !== null;

  return {
    pendaftaranId: b.id,
    status: b.status,
    mode: b.mode,
    tarifKelas: b.tarifKelas,
    biayaDisetujuiPada: b.biayaDisetujuiPada.toISOString(),
    transport: bentukTransport(b),
    titik:
      b.asalLat !== null &&
      b.asalLng !== null &&
      b.tujuanLat !== null &&
      b.tujuanLng !== null
        ? {
            asal: { lat: b.asalLat, lng: b.asalLng },
            tujuan: { lat: b.tujuanLat, lng: b.tujuanLng },
          }
        : null,
    biayaPerPertemuan: {
      tarifKelas: b.tarifKelas,
      biayaTransport,
      total: lengkap ? b.tarifKelas + (biayaTransport ?? 0) : null,
      lengkap,
    },
    tagihan,
    ringkasanTagihan: {
      total: tagihan.reduce((n, t) => n + t.jumlah, 0),
      lunas: jumlahDengan("lunas"),
      diperiksa: jumlahDengan("menunggu_verifikasi"),
      belumDibayar: jumlahDengan("belum_bayar"),
    },
  };
}

export type JadwalDisetujui = {
  pendaftaranId: string;
  kelasId: string;
  judul: string;
  mapelId: string;
  mapelNama: string;
  ustadId: string;
  ustadNama: string;
  mode: ModeKelas;
  platform: Platform | null;
  mulaiPada: string;
  selesaiPada: string;
  durasiMenit: number;
  // Tanggal mulai menurut WIB (YYYY-MM-DD), untuk mengelompokkan jadwal per hari.
  tanggalWib: string;
  // Menurut jam server: kelas sudah mulai tapi belum selesai.
  sedangBerlangsung: boolean;
  // Null untuk kelas di rumah atau bila ustad belum mengisi tautan.
  linkMeeting: string | null;
  // Biaya per pertemuan yang dikunci saat mendaftar; transport hanya untuk kelas di rumah.
  tarifKelas: number;
  transport: TransportTersimpan | null;
};

const tanggalWib = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
});

// Jadwal murid dari pendaftaran yang sudah disetujui dan kelasnya belum berakhir,
// urut dari yang paling dekat. Hanya di sini (dan di daftar pendaftaran yang disetujui)
// tautan meeting diberikan ke murid.
export async function jadwalDisetujui(
  muridId: string,
): Promise<JadwalDisetujui[]> {
  const baris = await db
    .select({
      pendaftaranId: pendaftaran.id,
      kelasId: kelas.id,
      judul: kelas.judul,
      mapelId: kelas.mapelId,
      mapelNama: mapel.nama,
      ustadId: kelas.ustadId,
      ustadNama: users.nama,
      mode: kelas.mode,
      platform: kelas.platform,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      statusKelas: kelas.status,
      linkMeeting: kelas.linkMeeting,
      tarifKelas: pendaftaran.tarifKelas,
      jarakKm: perhitunganTransport.jarakKm,
      tarifPerKm: perhitunganTransport.tarifPerKm,
      biayaTransport: perhitunganTransport.biayaTransport,
      dihitungPada: perhitunganTransport.dihitungPada,
    })
    .from(pendaftaran)
    .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .innerJoin(ustadProfiles, eq(kelas.ustadId, ustadProfiles.id))
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .leftJoin(
      perhitunganTransport,
      eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
    )
    .where(
      and(
        eq(pendaftaran.muridId, muridId),
        eq(pendaftaran.status, "disetujui"),
        ne(kelas.status, "selesai"),
        sql`${kelas.mulaiPada} + make_interval(mins => ${kelas.durasiMenit}) > now()`,
      ),
    )
    .orderBy(asc(kelas.mulaiPada));

  const sekarang = Date.now();
  return baris.map((b) => ({
    pendaftaranId: b.pendaftaranId,
    kelasId: b.kelasId,
    judul: b.judul,
    mapelId: b.mapelId,
    mapelNama: b.mapelNama,
    ustadId: b.ustadId,
    ustadNama: b.ustadNama,
    mode: b.mode,
    platform: b.platform,
    mulaiPada: b.mulaiPada.toISOString(),
    selesaiPada: new Date(
      b.mulaiPada.getTime() + b.durasiMenit * 60_000,
    ).toISOString(),
    durasiMenit: b.durasiMenit,
    tanggalWib: tanggalWib.format(b.mulaiPada),
    // Daftar ini hanya berisi kelas yang belum selesai, jadi cukup cek sudah mulai.
    sedangBerlangsung: b.mulaiPada.getTime() <= sekarang,
    // Query sudah membatasi ke disetujui & belum berakhir; aturan tetap lewat satu fungsi.
    linkMeeting: tautanUntukMurid(
      "disetujui",
      {
        status: b.statusKelas,
        mulaiPada: b.mulaiPada,
        durasiMenit: b.durasiMenit,
        linkMeeting: b.linkMeeting,
      },
      sekarang,
    ),
    tarifKelas: b.tarifKelas,
    transport: bentukTransport(b),
  }));
}

export const skemaFilterRiwayat = z.object({
  batas: z.coerce.number().int().min(1).max(50).default(20),
  // Kursor dari respons sebelumnya ("berikutnya"); kosong = halaman pertama.
  sebelum: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z\|.+$/, "Kursor tidak valid.")
    .refine(
      (v) => !Number.isNaN(Date.parse(v.slice(0, v.indexOf("|")))),
      "Kursor tidak valid.",
    )
    .optional(),
});
export type FilterRiwayat = z.infer<typeof skemaFilterRiwayat>;

export type RiwayatKelas = {
  pendaftaranId: string;
  // "selesai" juga untuk pendaftaran disetujui yang kelasnya sudah lewat/ditandai selesai.
  status: "selesai" | "ditolak";
  alasanDitolak: string | null;
  kelasId: string;
  judul: string;
  mapelId: string;
  mapelNama: string;
  ustadId: string;
  ustadNama: string;
  mode: ModeKelas;
  mulaiPada: string;
  durasiMenit: number;
  tarifKelas: number;
  transport: TransportTersimpan | null;
};

// Kelas yang sudah selesai dan pendaftaran yang ditolak milik satu murid, terbaru dulu
// (menurut jadwal kelas). Halaman per halaman dengan kursor "mulaiPada|id".
export async function riwayatKelasMurid(
  muridId: string,
  filter: FilterRiwayat,
): Promise<{ data: RiwayatKelas[]; berikutnya: string | null }> {
  const kelasBerakhir = sql`(${kelas.status} = 'selesai' or ${kelas.mulaiPada} + make_interval(mins => ${kelas.durasiMenit}) <= now())`;
  const selesai = sql`(${pendaftaran.status} = 'selesai' or (${pendaftaran.status} = 'disetujui' and ${kelasBerakhir}))`;

  let kursor;
  if (filter.sebelum) {
    const pisah = filter.sebelum.indexOf("|");
    const waktu = new Date(filter.sebelum.slice(0, pisah));
    const id = filter.sebelum.slice(pisah + 1);
    kursor = sql`(${kelas.mulaiPada}, ${pendaftaran.id}) < (${waktu.toISOString()}::timestamptz, ${id})`;
  }

  const baris = await db
    .select({
      pendaftaranId: pendaftaran.id,
      ditolak: sql<boolean>`${pendaftaran.status} = 'ditolak'`,
      alasanDitolak: pendaftaran.alasanDitolak,
      kelasId: kelas.id,
      judul: kelas.judul,
      mapelId: kelas.mapelId,
      mapelNama: mapel.nama,
      ustadId: kelas.ustadId,
      ustadNama: users.nama,
      mode: kelas.mode,
      mulaiPada: kelas.mulaiPada,
      durasiMenit: kelas.durasiMenit,
      tarifKelas: pendaftaran.tarifKelas,
      jarakKm: perhitunganTransport.jarakKm,
      tarifPerKm: perhitunganTransport.tarifPerKm,
      biayaTransport: perhitunganTransport.biayaTransport,
      dihitungPada: perhitunganTransport.dihitungPada,
    })
    .from(pendaftaran)
    .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .innerJoin(ustadProfiles, eq(kelas.ustadId, ustadProfiles.id))
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .leftJoin(
      perhitunganTransport,
      eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
    )
    .where(
      and(
        eq(pendaftaran.muridId, muridId),
        sql`(${pendaftaran.status} = 'ditolak' or ${selesai})`,
        kursor,
      ),
    )
    .orderBy(desc(kelas.mulaiPada), desc(pendaftaran.id))
    // Ambil satu lebih untuk tahu apakah masih ada halaman berikutnya.
    .limit(filter.batas + 1);

  const ada = baris.length > filter.batas;
  const halaman = baris.slice(0, filter.batas);
  const akhir = halaman.at(-1);
  return {
    data: halaman.map((b) => ({
      pendaftaranId: b.pendaftaranId,
      status: b.ditolak ? "ditolak" : "selesai",
      alasanDitolak: b.ditolak ? b.alasanDitolak : null,
      kelasId: b.kelasId,
      judul: b.judul,
      mapelId: b.mapelId,
      mapelNama: b.mapelNama,
      ustadId: b.ustadId,
      ustadNama: b.ustadNama,
      mode: b.mode,
      mulaiPada: b.mulaiPada.toISOString(),
      durasiMenit: b.durasiMenit,
      tarifKelas: b.tarifKelas,
      transport: bentukTransport(b),
    })),
    berikutnya:
      ada && akhir
        ? `${akhir.mulaiPada.toISOString()}|${akhir.pendaftaranId}`
        : null,
  };
}

export type RingkasanPembayaran = {
  total: { belumBayar: number; menungguVerifikasi: number; lunas: number };
  // Urut: belum dibayar dulu, lalu menunggu verifikasi, lalu lunas (terbaru dulu).
  tagihan: (Tagihan & {
    pendaftaranId: string;
    kelasId: string;
    judulKelas: string;
  })[];
};

// Semua tagihan milik satu murid beserta totalnya per status. Data pribadi: tidak di-cache.
export async function ringkasanPembayaran(
  muridId: string,
): Promise<RingkasanPembayaran> {
  const baris = await db
    .select({
      id: pembayaran.id,
      pendaftaranId: pembayaran.pendaftaranId,
      kelasId: kelas.id,
      judulKelas: kelas.judul,
      jenis: pembayaran.jenis,
      jumlah: pembayaran.jumlah,
      status: pembayaran.status,
      tanggalBayar: pembayaran.tanggalBayar,
    })
    .from(pembayaran)
    .innerJoin(pendaftaran, eq(pembayaran.pendaftaranId, pendaftaran.id))
    .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
    .where(eq(pendaftaran.muridId, muridId))
    .orderBy(
      sql`case ${pembayaran.status} when 'belum_bayar' then 0 when 'menunggu_verifikasi' then 1 else 2 end`,
      desc(kelas.mulaiPada),
      asc(pembayaran.jenis),
    );

  const total = { belumBayar: 0, menungguVerifikasi: 0, lunas: 0 };
  for (const t of baris) {
    if (t.status === "belum_bayar") total.belumBayar += t.jumlah;
    else if (t.status === "menunggu_verifikasi")
      total.menungguVerifikasi += t.jumlah;
    else total.lunas += t.jumlah;
  }
  return {
    total,
    tagihan: baris.map(({ tanggalBayar, ...t }) => ({
      ...t,
      tanggalBayar: tanggalBayar?.toISOString() ?? null,
    })),
  };
}
