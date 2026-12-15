// Kapan ustad boleh menekan "Mulai Kelas" pada kelas online. Fungsi murni agar sama di
// browser (tombol) dan nanti di server (bila tautan diberikan lewat API).

// Ruang meeting boleh dibuka sedikit lebih awal untuk menyiapkan layar dan menerima murid.
export const MENIT_BUKA_SEBELUM = 15;

export type StatusMulaiKelas =
  | { kode: "tanpa_tautan" }
  | { kode: "belum"; bukaPada: number }
  | { kode: "siap"; url: string }
  | { kode: "selesai" };

// Hanya tautan http(s) yang boleh dibuka; selain itu (mis. "javascript:") dianggap kosong.
export function tautanAman(url: string | null | undefined): URL | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}

// Alamat halaman ruang video Belajar Yuk untuk kelas berplatform ruang_kelas.
export const alamatRuangKelas = (kelasId: string) => `/kelas/${kelasId}/ruang`;

// Jendela waktu ruang terbuka: MENIT_BUKA_SEBELUM menit sebelum jadwal sampai kelas berakhir.
export function jendelaKelas(mulaiPada: string | Date, durasiMenit: number) {
  const mulai = new Date(mulaiPada).getTime();
  return {
    bukaPada: mulai - MENIT_BUKA_SEBELUM * 60_000,
    selesaiPada: mulai + durasiMenit * 60_000,
  };
}

// ruangKelasId diisi untuk kelas berplatform ruang_kelas: tombol lalu mengarah ke halaman
// ruang kelas di web ini, bukan ke tautan luar.
export function statusMulaiKelas(
  kelas: {
    mulaiPada: string;
    durasiMenit: number;
    linkMeeting?: string | null;
    ruangKelasId?: string | null;
  },
  sekarang: number,
): StatusMulaiKelas {
  const { bukaPada, selesaiPada } = jendelaKelas(
    kelas.mulaiPada,
    kelas.durasiMenit,
  );
  if (sekarang >= selesaiPada) return { kode: "selesai" };
  const url = kelas.ruangKelasId
    ? alamatRuangKelas(kelas.ruangKelasId)
    : tautanAman(kelas.linkMeeting)?.href;
  if (!url) return { kode: "tanpa_tautan" };
  if (sekarang < bukaPada) return { kode: "belum", bukaPada };
  return { kode: "siap", url };
}
