import "server-only";

import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  kelas,
  mapel,
  muridProfiles,
  pendaftaran,
  perhitunganTransport,
  ustadProfiles,
  users,
  type StatusPendaftaran,
} from "@/db/schema";
import { tarifPerKmBerlaku } from "@/lib/data/transport";
import { hitungTransport, type Titik } from "@/lib/transport";

export type BiayaTransportUstad =
  // Angka resmi: dikunci saat murid menyetujui rincian biaya (perhitungan_transport).
  | {
      sumber: "tersimpan";
      jarakKm: number;
      tarifPerKm: number;
      biaya: number;
      dihitungPada: string;
    }
  // Pendaftaran tanpa perhitungan tersimpan (mis. data lama): dihitung ulang dengan rumus dan
  // tarif yang berlaku sekarang. Tidak disimpan, karena biaya resmi harus disetujui murid.
  | { sumber: "perkiraan"; jarakKm: number; tarifPerKm: number; biaya: number }
  | {
      sumber: "tidak_bisa_dihitung";
      alasan: "lokasi_murid_kosong" | "lokasi_ustad_kosong";
    };

export type TransportPrivatUstad = {
  pendaftaranId: string;
  status: Extract<StatusPendaftaran, "menunggu" | "disetujui">;
  murid: {
    nama: string;
    wilayah: string;
    // Alamat dan titik rumah hanya setelah pendaftaran disetujui.
    alamat: string | null;
  };
  kelas: { id: string; judul: string; mulaiPada: string; durasiMenit: number };
  mapel: { id: string; nama: string };
  // Tarif sesi yang dikunci saat mendaftar.
  tarifKelas: number;
  transport: BiayaTransportUstad;
  // Biaya sesi + transport untuk satu pertemuan (null bila transport tidak bisa dihitung).
  totalPerPertemuan: number | null;
  // Untuk peta rute: hanya setelah disetujui.
  peta: { asal: Titik; tujuan: Titik } | null;
};

const titik = (lat: number | null, lng: number | null): Titik | null =>
  lat === null || lng === null ? null : { lat, lng };

// Murid kelas privat di rumah milik satu ustad (menunggu dan disetujui; yang ditolak tidak),
// beserta jarak dan biaya transport. Yang disetujui dulu, lalu urut jadwal kelas.
export async function transportPrivatUstad(
  ustadId: string,
): Promise<TransportPrivatUstad[]> {
  const ustadPengampu = alias(ustadProfiles, "ustad_pengampu");
  const baris = await db
    .select({
      pendaftaranId: pendaftaran.id,
      status: pendaftaran.status,
      tarifKelas: pendaftaran.tarifKelas,
      muridNama: users.nama,
      muridWilayah: muridProfiles.wilayah,
      muridAlamat: muridProfiles.alamat,
      muridLat: muridProfiles.latitude,
      muridLng: muridProfiles.longitude,
      ustadLat: ustadPengampu.latitude,
      ustadLng: ustadPengampu.longitude,
      kelasId: kelas.id,
      kelasJudul: kelas.judul,
      kelasMulai: kelas.mulaiPada,
      kelasDurasi: kelas.durasiMenit,
      mapelId: mapel.id,
      mapelNama: mapel.nama,
      simpanJarak: perhitunganTransport.jarakKm,
      simpanTarif: perhitunganTransport.tarifPerKm,
      simpanBiaya: perhitunganTransport.biayaTransport,
      simpanPada: perhitunganTransport.dihitungPada,
      asalLat: perhitunganTransport.asalLatitude,
      asalLng: perhitunganTransport.asalLongitude,
      tujuanLat: perhitunganTransport.tujuanLatitude,
      tujuanLng: perhitunganTransport.tujuanLongitude,
    })
    .from(pendaftaran)
    .innerJoin(kelas, eq(pendaftaran.kelasId, kelas.id))
    .innerJoin(mapel, eq(kelas.mapelId, mapel.id))
    .innerJoin(ustadPengampu, eq(kelas.ustadId, ustadPengampu.id))
    .innerJoin(muridProfiles, eq(pendaftaran.muridId, muridProfiles.id))
    .innerJoin(users, eq(muridProfiles.userId, users.id))
    .leftJoin(
      perhitunganTransport,
      eq(perhitunganTransport.pendaftaranId, pendaftaran.id),
    )
    .where(
      and(
        eq(kelas.ustadId, ustadId),
        eq(kelas.mode, "privat_offline"),
        inArray(pendaftaran.status, ["menunggu", "disetujui"]),
      ),
    )
    .orderBy(
      sql`case when ${pendaftaran.status} = 'disetujui' then 0 else 1 end`,
      asc(kelas.mulaiPada),
      asc(pendaftaran.dibuatPada),
    );

  // Tarif berlaku hanya dibaca bila ada baris tanpa perhitungan tersimpan.
  const perluTarif = baris.some((b) => b.simpanBiaya === null);
  const tarifSekarang = perluTarif ? await tarifPerKmBerlaku() : 0;

  return baris.map((b) => {
    const disetujui = b.status === "disetujui";
    const rumah = titik(b.muridLat, b.muridLng);
    const ustad = titik(b.ustadLat, b.ustadLng);
    const tersimpanAsal = titik(b.asalLat, b.asalLng);
    const tersimpanTujuan = titik(b.tujuanLat, b.tujuanLng);

    let transport: BiayaTransportUstad;
    if (
      b.simpanBiaya !== null &&
      b.simpanJarak !== null &&
      b.simpanTarif !== null
    ) {
      transport = {
        sumber: "tersimpan",
        jarakKm: b.simpanJarak,
        tarifPerKm: b.simpanTarif,
        biaya: b.simpanBiaya,
        dihitungPada: (b.simpanPada ?? new Date()).toISOString(),
      };
    } else if (!rumah) {
      transport = {
        sumber: "tidak_bisa_dihitung",
        alasan: "lokasi_murid_kosong",
      };
    } else if (!ustad) {
      transport = {
        sumber: "tidak_bisa_dihitung",
        alasan: "lokasi_ustad_kosong",
      };
    } else {
      transport = {
        sumber: "perkiraan",
        ...hitungTransport(ustad, rumah, tarifSekarang),
      };
    }

    // Peta memakai titik yang sama dengan perhitungan: salinan tersimpan bila ada.
    const asal = tersimpanAsal ?? ustad;
    const tujuan = tersimpanTujuan ?? rumah;

    return {
      pendaftaranId: b.pendaftaranId,
      status: disetujui ? "disetujui" : "menunggu",
      murid: {
        nama: b.muridNama,
        wilayah: b.muridWilayah,
        alamat: disetujui ? b.muridAlamat : null,
      },
      kelas: {
        id: b.kelasId,
        judul: b.kelasJudul,
        mulaiPada: b.kelasMulai.toISOString(),
        durasiMenit: b.kelasDurasi,
      },
      mapel: { id: b.mapelId, nama: b.mapelNama },
      tarifKelas: b.tarifKelas,
      transport,
      totalPerPertemuan:
        transport.sumber === "tidak_bisa_dihitung"
          ? null
          : b.tarifKelas + transport.biaya,
      peta: disetujui && asal && tujuan ? { asal, tujuan } : null,
    };
  });
}
