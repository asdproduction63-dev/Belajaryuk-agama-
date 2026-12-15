import type { ModeKelas, ModeMengajar } from "@/db/schema";

// Pilihan mapel dan ustad untuk form kelas di Panel Admin. Dibentuk di server dari
// daftarMapelAdminDb dan daftarUstadAdminDb, lalu dikirim ke form (komponen klien).

export type PilihanMapelKelas = {
  id: string;
  nama: string;
};

export type PilihanUstadKelas = {
  id: string;
  nama: string;
  aktif: boolean;
  // Titik berangkat sudah ditandai: syarat kelas datang ke rumah.
  punyaLokasi: boolean;
  mengampu: { mapelId: string; mode: ModeMengajar; tarifPerSesi: number }[];
};

type MapelSumber = {
  id: string;
  nama: string;
  indukId: string | null;
  jumlahSub: number;
};

// Mapel utama yang punya sub-mapel tidak dipilih langsung; nama sub-mapel diberi nama induknya.
export function pilihanMapelKelas(mapel: MapelSumber[]): PilihanMapelKelas[] {
  const nama = new Map(mapel.map((m) => [m.id, m.nama]));
  return mapel
    .filter((m) => m.jumlahSub === 0)
    .map((m) => ({
      id: m.id,
      nama: m.indukId ? `${nama.get(m.indukId) ?? ""} · ${m.nama}` : m.nama,
    }));
}

// Ustad aktif, ditambah ustad kelas yang sedang diubah walau sudah nonaktif (agar isian tidak
// kosong; server menolaknya saat disimpan bila ustad itu tetap nonaktif).
export function pilihanUstadKelas(
  ustad: {
    id: string;
    nama: string;
    statusAktif: boolean;
    punyaLokasi: boolean;
    mengampu: { mapelId: string; mode: ModeMengajar; tarifPerSesi: number }[];
  }[],
  ustadSekarang?: string,
): PilihanUstadKelas[] {
  return ustad
    .filter((u) => u.statusAktif || u.id === ustadSekarang)
    .map((u) => ({
      id: u.id,
      nama: u.nama,
      aktif: u.statusAktif,
      punyaLokasi: u.punyaLokasi,
      mengampu: u.mengampu.map((a) => ({
        mapelId: a.mapelId,
        mode: a.mode,
        tarifPerSesi: a.tarifPerSesi,
      })),
    }));
}

// Cara mengajar ustad yang cocok dengan jenis kelas (sama dengan pemeriksaan di server).
export function cocokCaraMengajar(ampu: ModeMengajar, mode: ModeKelas) {
  return mode === "privat_offline" ? ampu !== "online" : ampu !== "offline";
}
