// Akses data Panel Ustad. Sekarang membaca data tiruan; di fase backend isinya diganti
// query ke kelas, pendaftaran, dan ustad_mapel milik ustad yang sedang masuk.
import {
  daftarKelas,
  daftarMapel,
  daftarUstad,
  type KelasRingkas,
  type Mapel,
  type Ustad,
  type UstadMapel,
} from "@/lib/mock/katalog";
import {
  pendaftaranMasukContoh,
  type PendaftaranMasuk,
} from "@/lib/mock/panel-ustad";

export type KelasAmpu = {
  kelas: KelasRingkas;
  mapel: Mapel;
  // Pendaftaran yang sudah disetujui (peserta) dan yang masih menunggu keputusan.
  peserta: PendaftaranMasuk[];
  menunggu: number;
};

export type PendaftaranPerluKeputusan = PendaftaranMasuk & {
  kelas: KelasRingkas;
  mapel: Mapel;
};

export type BerandaPanelUstad = {
  ustad: Ustad;
  // Kelas yang belum selesai, urut dari jadwal terdekat.
  kelasMendatang: KelasAmpu[];
  // Pendaftaran berstatus menunggu, yang paling lama menunggu di atas.
  perluKeputusan: PendaftaranPerluKeputusan[];
  mengampu: (UstadMapel & { mapel: Mapel })[];
};

// SEMENTARA: profil ustad contoh di database berid "contoh-u2", data tiruan memakai "u2".
// Dengan ini akun uji ustad contoh yang masuk melihat data tiruan miliknya sendiri. Hapus
// bersama data tiruan saat halaman memakai API.
const idDataTiruan = (ustadId: string) => ustadId.replace(/^contoh-/, "");

export async function berandaPanelUstad(
  idUstad: string,
): Promise<BerandaPanelUstad | null> {
  const ustadId = idDataTiruan(idUstad);
  const ustad = daftarUstad.find((u) => u.id === ustadId);
  if (!ustad) return null;
  const mapelById = new Map(daftarMapel.map((m) => [m.id, m]));

  const kelasSaya = daftarKelas.filter((k) => k.ustadId === ustadId);
  const kelasById = new Map(kelasSaya.map((k) => [k.id, k]));
  const masuk = pendaftaranMasukContoh.filter((p) => kelasById.has(p.kelasId));

  const kelasMendatang = kelasSaya
    .filter((k) => !k.selesai)
    .sort((a, b) => a.mulaiPada.localeCompare(b.mulaiPada))
    .flatMap((kelas) => {
      const mapel = mapelById.get(kelas.mapelId);
      if (!mapel) return [];
      const milikKelas = masuk.filter((p) => p.kelasId === kelas.id);
      return [
        {
          kelas,
          mapel,
          peserta: milikKelas.filter((p) => p.status === "disetujui"),
          menunggu: milikKelas.filter((p) => p.status === "menunggu").length,
        },
      ];
    });

  const perluKeputusan = masuk
    .filter((p) => p.status === "menunggu")
    .sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada))
    .flatMap((p) => {
      const kelas = kelasById.get(p.kelasId)!;
      const mapel = mapelById.get(kelas.mapelId);
      return mapel ? [{ ...p, kelas, mapel }] : [];
    });

  const mengampu = ustad.mengampu.flatMap((a) => {
    const mapel = mapelById.get(a.mapelId);
    return mapel ? [{ ...a, mapel }] : [];
  });

  return { ustad, kelasMendatang, perluKeputusan, mengampu };
}

export type KelasDenganMurid = {
  kelas: KelasRingkas;
  mapel: Mapel;
  // Semua pendaftaran ke kelas ini (disetujui, menunggu, ditolak), urut waktu daftar.
  pendaftaran: PendaftaranMasuk[];
};

// Daftar murid per kelas milik ustad, untuk halaman /panel-ustad/murid. Kelas yang
// akan datang di atas, kelas selesai paling bawah.
export async function muridPerKelas(
  idUstad: string,
): Promise<KelasDenganMurid[]> {
  const ustadId = idDataTiruan(idUstad);
  const mapelById = new Map(daftarMapel.map((m) => [m.id, m]));
  return daftarKelas
    .filter((k) => k.ustadId === ustadId)
    .sort(
      (a, b) =>
        Number(a.selesai ?? false) - Number(b.selesai ?? false) ||
        a.mulaiPada.localeCompare(b.mulaiPada),
    )
    .flatMap((kelas) => {
      const mapel = mapelById.get(kelas.mapelId);
      if (!mapel) return [];
      const pendaftaran = pendaftaranMasukContoh
        .filter((p) => p.kelasId === kelas.id)
        .sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada));
      return [{ kelas, mapel, pendaftaran }];
    });
}

export type TransportPrivat = PendaftaranMasuk & {
  transport: NonNullable<PendaftaranMasuk["transport"]>;
  kelas: KelasRingkas;
  mapel: Mapel;
  // Tarif ustad untuk mapel ini (ustad_mapel), ditampilkan di samping biaya transport.
  tarifPerSesi: number | null;
};

// Rincian jarak & biaya transport kelas privat di rumah murid, untuk halaman
// /panel-ustad/transport. Hanya pendaftaran disetujui dan menunggu; yang disetujui di atas.
export async function transportPrivat(
  idUstad: string,
): Promise<TransportPrivat[]> {
  const ustadId = idDataTiruan(idUstad);
  const ustad = daftarUstad.find((u) => u.id === ustadId);
  if (!ustad) return [];
  const mapelById = new Map(daftarMapel.map((m) => [m.id, m]));
  const kelasById = new Map(
    daftarKelas
      .filter((k) => k.ustadId === ustadId && k.mode === "privat_offline")
      .map((k) => [k.id, k]),
  );
  const urutStatus = { disetujui: 0, menunggu: 1, ditolak: 2 } as const;

  return pendaftaranMasukContoh
    .flatMap((p) => {
      const kelas = kelasById.get(p.kelasId);
      const mapel = kelas && mapelById.get(kelas.mapelId);
      if (!kelas || !mapel || !p.transport || p.status === "ditolak") return [];
      return [
        {
          ...p,
          transport: p.transport,
          kelas,
          mapel,
          tarifPerSesi:
            ustad.mengampu.find((a) => a.mapelId === kelas.mapelId)
              ?.tarifPerSesi ?? null,
        },
      ];
    })
    .sort(
      (a, b) =>
        urutStatus[a.status] - urutStatus[b.status] ||
        a.kelas.mulaiPada.localeCompare(b.kelas.mulaiPada),
    );
}
