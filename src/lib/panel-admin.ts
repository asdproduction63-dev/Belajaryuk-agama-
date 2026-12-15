// Akses data Panel Admin. Sekarang menghitung dari data tiruan (katalog + pendaftaran contoh);
// di fase backend diganti query hitung ke users, ustad_profiles, murid_profiles, kelas, dan
// pendaftaran.
import {
  daftarKelas,
  daftarMapel,
  daftarUstad,
  type KelasRingkas,
  type Mapel,
  tarifTransportPerKm,
  type Ustad,
} from "@/lib/mock/katalog";
import {
  pendaftaranMasukContoh,
  type PendaftaranMasuk,
} from "@/lib/mock/panel-ustad";
import {
  muridNonaktifContoh,
  ustadNonaktifContoh,
} from "@/lib/mock/panel-admin";
import { tautanAman } from "@/lib/mulai-kelas";

export type PendaftaranAdmin = PendaftaranMasuk & {
  kelas: KelasRingkas;
  mapel: Mapel;
  ustad: Ustad;
};

export type KelasAdmin = { kelas: KelasRingkas; mapel: Mapel; ustad: Ustad };

export type RingkasanAdmin = {
  // Empat metrik utama, masing-masing dengan satu angka pendukung yang dihitung dari data.
  metrik: {
    ustad: { total: number; keRumah: number };
    murid: { total: number; disetujui: number };
    kelasAktif: { total: number; penuh: number };
    menunggu: { total: number; terlamaPada: string | null };
  };
  // Pendaftaran menunggu dari semua ustad, yang paling lama menunggu di atas.
  menunggu: PendaftaranAdmin[];
  // Kelas online yang belum selesai tetapi tautan meeting-nya kosong atau tidak valid.
  tanpaTautan: KelasAdmin[];
};

export async function ringkasanAdmin(): Promise<RingkasanAdmin> {
  const mapelById = new Map(daftarMapel.map((m) => [m.id, m]));
  const ustadById = new Map(daftarUstad.map((u) => [u.id, u]));
  const lengkapi = (kelas: KelasRingkas) => {
    const mapel = mapelById.get(kelas.mapelId);
    const ustad = ustadById.get(kelas.ustadId);
    return mapel && ustad ? { kelas, mapel, ustad } : null;
  };
  const kelasById = new Map(daftarKelas.map((k) => [k.id, k]));
  const aktif = daftarKelas.filter((k) => !k.selesai);

  const menunggu = pendaftaranMasukContoh
    .filter((p) => p.status === "menunggu")
    .sort((a, b) => a.dibuatPada.localeCompare(b.dibuatPada))
    .flatMap((p) => {
      const kelas = kelasById.get(p.kelasId);
      const lengkap = kelas && lengkapi(kelas);
      return lengkap ? [{ ...p, ...lengkap }] : [];
    });

  const tanpaTautan = aktif
    .filter((k) => k.mode !== "privat_offline" && !tautanAman(k.linkMeeting))
    .sort((a, b) => a.mulaiPada.localeCompare(b.mulaiPada))
    .flatMap((k) => {
      const lengkap = lengkapi(k);
      return lengkap ? [lengkap] : [];
    });

  return {
    metrik: {
      ustad: {
        total: daftarUstad.length,
        keRumah: daftarUstad.filter((u) =>
          u.mengampu.some((a) => a.mode !== "online"),
        ).length,
      },
      // Data contoh belum punya tabel murid; dihitung dari nama murid yang mendaftar.
      murid: {
        total: new Set(pendaftaranMasukContoh.map((p) => p.murid.nama)).size,
        disetujui: new Set(
          pendaftaranMasukContoh
            .filter((p) => p.status === "disetujui")
            .map((p) => p.murid.nama),
        ).size,
      },
      kelasAktif: {
        total: aktif.length,
        penuh: aktif.filter((k) => k.terisi >= k.kapasitas).length,
      },
      menunggu: {
        total: menunggu.length,
        terlamaPada: menunggu[0]?.dibuatPada ?? null,
      },
    },
    menunggu,
    tanpaTautan,
  };
}

export type UstadAdmin = {
  ustad: Ustad;
  mengampu: {
    mapel: Mapel;
    mode: Ustad["mengampu"][number]["mode"];
    tarifPerSesi: number;
  }[];
  kelasAktif: number;
  menunggu: number;
  // Kolom ustad_profiles.status_aktif. Ustad nonaktif tidak tampil di katalog.
  aktif: boolean;
};

// Daftar ustad untuk /panel-admin/ustad: yang aktif dulu, lalu urut nama.
export async function daftarUstadAdmin(): Promise<UstadAdmin[]> {
  const mapelById = new Map(daftarMapel.map((m) => [m.id, m]));
  const kelasById = new Map(daftarKelas.map((k) => [k.id, k]));
  const nonaktif = new Set(ustadNonaktifContoh.map((u) => u.id));
  return [...daftarUstad, ...ustadNonaktifContoh]
    .sort(
      (a, b) =>
        Number(nonaktif.has(a.id)) - Number(nonaktif.has(b.id)) ||
        a.nama.localeCompare(b.nama, "id"),
    )
    .map((ustad) => ({
      ustad,
      aktif: !nonaktif.has(ustad.id),
      mengampu: ustad.mengampu.flatMap((a) => {
        const mapel = mapelById.get(a.mapelId);
        return mapel
          ? [{ mapel, mode: a.mode, tarifPerSesi: a.tarifPerSesi }]
          : [];
      }),
      kelasAktif: daftarKelas.filter(
        (k) => k.ustadId === ustad.id && !k.selesai,
      ).length,
      menunggu: pendaftaranMasukContoh.filter(
        (p) =>
          p.status === "menunggu" &&
          kelasById.get(p.kelasId)?.ustadId === ustad.id,
      ).length,
    }));
}

export type MuridAdmin = {
  // Data contoh belum punya id murid; id dibuat dari nama (mis. "murid-contoh-a").
  id: string;
  nama: string;
  wilayah: string;
  // Murid nonaktif tidak bisa masuk dan mendaftar kelas. Skema murid_profiles belum punya
  // kolom ini (PRD R3: admin menonaktifkan murid); ditambahkan di fase backend.
  aktif: boolean;
  // true bila murid sudah menandai titik rumah (dipakai untuk kelas privat di rumah).
  titikRumah: boolean;
  pertamaDaftar: string;
  jumlah: { disetujui: number; menunggu: number; ditolak: number };
  kelas: string[];
};

// Daftar murid untuk /panel-admin/murid, urut nama. Di backend dibaca dari murid_profiles;
// di data contoh dikumpulkan dari pendaftaran.
const idDariNama = (nama: string) =>
  nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export async function daftarMuridAdmin(): Promise<MuridAdmin[]> {
  const kelasById = new Map(daftarKelas.map((k) => [k.id, k]));
  const perMurid = new Map<string, MuridAdmin>();
  for (const p of [...pendaftaranMasukContoh].sort((a, b) =>
    a.dibuatPada.localeCompare(b.dibuatPada),
  )) {
    const m = perMurid.get(p.murid.nama) ?? {
      id: idDariNama(p.murid.nama),
      nama: p.murid.nama,
      wilayah: p.murid.wilayah,
      aktif: !muridNonaktifContoh.has(p.murid.nama),
      titikRumah: false,
      pertamaDaftar: p.dibuatPada,
      jumlah: { disetujui: 0, menunggu: 0, ditolak: 0 },
      kelas: [],
    };
    m.jumlah[p.status] += 1;
    if (p.transport) m.titikRumah = true;
    const judul = kelasById.get(p.kelasId)?.judul;
    if (judul && !m.kelas.includes(judul)) m.kelas.push(judul);
    perMurid.set(p.murid.nama, m);
  }
  return [...perMurid.values()].sort(
    (a, b) =>
      Number(!a.aktif) - Number(!b.aktif) || a.nama.localeCompare(b.nama, "id"),
  );
}

// Isian awal form ubah ustad. Data contoh belum punya nomor WhatsApp, jadi dikosongkan.
export async function dataFormUstad(ustadId: string) {
  const u = [...daftarUstad, ...ustadNonaktifContoh].find(
    (x) => x.id === ustadId,
  );
  if (!u) return null;
  return {
    nama: u.nama,
    telepon: "",
    wilayah: u.wilayah,
    bio: u.bio,
    lokasi: u.lokasi,
    mengampu: u.mengampu.map((a) => ({ ...a })),
  };
}

export async function semuaMapelAdmin(): Promise<Mapel[]> {
  return daftarMapel;
}

// Isian awal form ubah murid. Titik rumah diambil dari pendaftaran kelas di rumah terakhir;
// data contoh belum menyimpan alamat dan nomor WhatsApp, jadi keduanya kosong.
export async function dataFormMurid(muridId: string) {
  const milik = pendaftaranMasukContoh
    .filter((p) => idDariNama(p.murid.nama) === muridId)
    .sort((a, b) => b.dibuatPada.localeCompare(a.dibuatPada));
  const p = milik[0];
  if (!p) return null;
  return {
    nama: p.murid.nama,
    telepon: "",
    wilayah: p.murid.wilayah,
    alamat: "",
    lokasi: milik.find((x) => x.transport)?.transport?.tujuan ?? null,
  };
}

export type MapelKelola = Mapel & {
  // Dipakai untuk menolak hapus: mapel yang masih diampu atau punya kelas tidak boleh dihapus.
  jumlahUstad: number;
  jumlahKelas: number;
};

export async function daftarMapelKelola(): Promise<MapelKelola[]> {
  return daftarMapel.map((m) => ({
    ...m,
    jumlahUstad: daftarUstad.filter((u) =>
      u.mengampu.some((a) => a.mapelId === m.id),
    ).length,
    jumlahKelas: daftarKelas.filter((k) => k.mapelId === m.id).length,
  }));
}

export type StatusKelasAdmin = "dibuka" | "penuh" | "selesai";

export type KelasDaftarAdmin = KelasAdmin & {
  // Sama dengan kolom kelas.status: selesai, penuh (kursi habis), atau dibuka.
  status: StatusKelasAdmin;
  menunggu: number;
  // Kelas online yang belum selesai tetapi tautan meeting-nya kosong atau tidak valid.
  tanpaTautan: boolean;
};

const urutanStatus: Record<StatusKelasAdmin, number> = {
  dibuka: 0,
  penuh: 0,
  selesai: 1,
};

// Semua kelas untuk halaman Kelas di Panel Admin: yang belum selesai dulu, urut jadwal;
// kelas selesai di akhir, yang terbaru di atas.
export async function daftarKelasAdmin(): Promise<KelasDaftarAdmin[]> {
  const mapelById = new Map(daftarMapel.map((m) => [m.id, m]));
  const ustadById = new Map(daftarUstad.map((u) => [u.id, u]));
  return daftarKelas
    .flatMap((kelas) => {
      const mapel = mapelById.get(kelas.mapelId);
      const ustad = ustadById.get(kelas.ustadId);
      if (!mapel || !ustad) return [];
      const status: StatusKelasAdmin = kelas.selesai
        ? "selesai"
        : kelas.terisi >= kelas.kapasitas
          ? "penuh"
          : "dibuka";
      return [
        {
          kelas,
          mapel,
          ustad,
          status,
          menunggu: pendaftaranMasukContoh.filter(
            (p) => p.kelasId === kelas.id && p.status === "menunggu",
          ).length,
          tanpaTautan:
            status !== "selesai" &&
            kelas.mode !== "privat_offline" &&
            !tautanAman(kelas.linkMeeting),
        },
      ];
    })
    .sort(
      (a, b) =>
        urutanStatus[a.status] - urutanStatus[b.status] ||
        (a.status === "selesai"
          ? b.kelas.mulaiPada.localeCompare(a.kelas.mulaiPada)
          : a.kelas.mulaiPada.localeCompare(b.kelas.mulaiPada)),
    );
}

export type PilihanUstadKelas = {
  id: string;
  nama: string;
  // Mapel yang bisa diajarkan ustad ini secara online, beserta tarif per sesinya.
  mapel: { mapelId: string; tarifPerSesi: number }[];
};

// Bahan form kelas online: mapel yang bisa dipilih dan ustad yang mengampunya secara online.
export async function bahanFormKelasOnline() {
  const ustad: PilihanUstadKelas[] = daftarUstad.map((u) => ({
    id: u.id,
    nama: u.nama,
    mapel: u.mengampu
      .filter((a) => a.mode !== "offline")
      .map((a) => ({ mapelId: a.mapelId, tarifPerSesi: a.tarifPerSesi })),
  }));
  return { mapel: daftarMapel, ustad };
}

export async function kelasUntukDiubah(kelasId: string) {
  return daftarKelas.find((k) => k.id === kelasId) ?? null;
}

// Bahan halaman pengaturan tarif transport. Di fase backend tarif dibaca dari
// tarifPerKmBerlaku() dan jumlah dari tabel perhitungan_transport.
export async function pengaturanTransport() {
  return {
    tarifPerKm: tarifTransportPerKm,
    // Perhitungan yang sudah tersimpan tetap memakai tarif saat dihitung.
    jumlahTersimpan: pendaftaranMasukContoh.filter((p) => p.transport).length,
  };
}
