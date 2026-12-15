import type { DataPendaftaran } from "@/lib/validasi/pendaftaran";

export type StatusPendaftaran =
  "menunggu" | "disetujui" | "ditolak" | "selesai";

export type JenisTagihan = "biaya_kelas" | "biaya_transport";
export type StatusBayar = "belum_bayar" | "menunggu_verifikasi" | "lunas";

// Satu baris tabel pembayaran: dibuat admin setelah pendaftaran disetujui.
export type Tagihan = {
  jenis: JenisTagihan;
  jumlah: number;
  status: StatusBayar;
  tanggalBayar?: string;
};

export const labelJenisTagihan: Record<JenisTagihan, string> = {
  biaya_kelas: "Biaya kelas",
  biaya_transport: "Biaya transport",
};

export const labelStatusBayar: Record<StatusBayar, string> = {
  belum_bayar: "Belum dibayar",
  menunggu_verifikasi: "Menunggu verifikasi",
  lunas: "Lunas",
};

export type HasilPendaftaran = {
  id: string;
  kelasId: string;
  status: StatusPendaftaran;
  catatan: string;
  dibuatPada: string;
  // Diisi admin/ustad saat menolak.
  alasanDitolak?: string;
  // true untuk data contoh bawaan (bukan dibuat murid di browser ini).
  contoh?: boolean;
  // Kelas di rumah: hasil hitung transport yang disimpan saat pendaftaran (tabel
  // perhitungan_transport). Tarifnya tetap tarif saat itu walau admin mengubah tarif.
  transport?: {
    jarakKm: number;
    tarifPerKm: number;
    biaya: number;
    dihitungPada: string;
  };
  tagihan?: Tagihan[];
};

// Data contoh agar setiap status bisa dilihat di "Kelas Saya" sebelum backend ada.
export const pendaftaranContoh: HasilPendaftaran[] = [
  {
    id: "contoh-5",
    kelasId: "k2",
    status: "disetujui",
    catatan: "Mohon kabari lewat WhatsApp.",
    dibuatPada: "2026-12-08T10:15:00+07:00",
    transport: {
      jarakKm: 6.4,
      tarifPerKm: 15000,
      biaya: 96000,
      dihitungPada: "2026-12-08T10:15:00+07:00",
    },
    tagihan: [
      {
        jenis: "biaya_kelas",
        jumlah: 100000,
        status: "lunas",
        tanggalBayar: "2026-12-09T08:30:00+07:00",
      },
      {
        jenis: "biaya_transport",
        jumlah: 96000,
        status: "menunggu_verifikasi",
        tanggalBayar: "2026-12-11T19:20:00+07:00",
      },
    ],
    contoh: true,
  },
  {
    id: "contoh-1",
    kelasId: "k7",
    status: "disetujui",
    catatan: "",
    dibuatPada: "2026-12-01T09:15:00+07:00",
    tagihan: [{ jenis: "biaya_kelas", jumlah: 50000, status: "belum_bayar" }],
    contoh: true,
  },
  {
    id: "contoh-2",
    kelasId: "k3",
    status: "menunggu",
    catatan: "Saya baru mulai belajar.",
    dibuatPada: "2026-12-10T20:05:00+07:00",
    contoh: true,
  },
  {
    id: "contoh-3",
    kelasId: "k4",
    status: "ditolak",
    catatan: "",
    dibuatPada: "2026-11-28T07:40:00+07:00",
    alasanDitolak: "Kelas sudah penuh. Silakan pilih jadwal lain.",
    contoh: true,
  },
  {
    id: "contoh-4",
    kelasId: "k12",
    status: "selesai",
    catatan: "",
    dibuatPada: "2026-11-10T19:00:00+07:00",
    tagihan: [
      {
        jenis: "biaya_kelas",
        jumlah: 50000,
        status: "lunas",
        tanggalBayar: "2026-11-12T10:00:00+07:00",
      },
    ],
    contoh: true,
  },
];

export const labelStatusPendaftaran: Record<StatusPendaftaran, string> = {
  menunggu: "Menunggu persetujuan",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
  selesai: "Selesai",
};

// Pendaftaran yang masih berjalan; murid tidak boleh mendaftar kelas yang sama lagi.
export function masihAktif(p: HasilPendaftaran) {
  return p.status === "menunggu" || p.status === "disetujui";
}

export class GalatPendaftaran extends Error {
  constructor(
    public kode: "duplikat" | "gagal",
    message: string,
    public pendaftaran?: HasilPendaftaran,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------------------
// Penyimpanan tiruan di localStorage, hanya sampai backend tersedia.
// Kontrak API yang ditiru:
//   POST /api/pendaftaran { kelasId, catatan }
//     201 → { id, kelasId, status: "menunggu", catatan, dibuatPada }
//     409 → sudah ada pendaftaran aktif (menunggu/disetujui) untuk kelas itu
// ---------------------------------------------------------------------------
const KUNCI = "akademi-islam:pendaftaran-tiruan";
// Bukti bayar tiruan: hanya metadata (nama berkas, waktu kirim), isi berkas tidak disimpan.
// Kunci objek: "<pendaftaranId>:<jenis tagihan>".
const KUNCI_BUKTI = "akademi-islam:bukti-bayar-tiruan";
const EVENT = "akademi-islam:pendaftaran-berubah";

function baca(): HasilPendaftaran[] {
  try {
    return JSON.parse(localStorage.getItem(KUNCI) ?? "[]");
  } catch {
    return [];
  }
}

function simpan(daftar: HasilPendaftaran[]) {
  localStorage.setItem(KUNCI, JSON.stringify(daftar));
  window.dispatchEvent(new Event(EVENT));
}

// Untuk useSyncExternalStore: berlangganan perubahan (tab lain lewat "storage", tab ini lewat EVENT).
export function langgananPendaftaran(ubah: () => void) {
  window.addEventListener("storage", ubah);
  window.addEventListener(EVENT, ubah);
  return () => {
    window.removeEventListener("storage", ubah);
    window.removeEventListener(EVENT, ubah);
  };
}

type BuktiTiruan = Record<
  string,
  { tanggalBayar: string; namaBerkas: string; catatan: string }
>;

function bacaBukti(): BuktiTiruan {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_BUKTI) ?? "{}");
  } catch {
    return {};
  }
}

// Snapshot berupa string mentah agar stabil antar-render (tidak membuat objek baru).
// Berisi pendaftaran dan bukti bayar tiruan, dipisah baris baru (JSON tidak memuat baris
// baru mentah, jadi pemisahnya aman).
export function snapshotPendaftaran() {
  return `${localStorage.getItem(KUNCI) ?? "[]"}\n${localStorage.getItem(KUNCI_BUKTI) ?? "{}"}`;
}

function uraiBagian<T>(teks: string | undefined, kosong: T): T {
  if (!teks) return kosong;
  try {
    return JSON.parse(teks);
  } catch {
    return kosong;
  }
}

export function uraiSnapshot(snapshot: string | null): HasilPendaftaran[] {
  if (!snapshot) return [];
  return uraiBagian<HasilPendaftaran[]>(snapshot.split("\n")[0], []);
}

// Semua pendaftaran murid: data contoh + yang dibuat di browser ini, dengan status tagihan
// yang buktinya sudah dikirim di browser ini. Kosong saat render server.
export function semuaPendaftaran(snapshot: string | null): HasilPendaftaran[] {
  if (snapshot === null) return [];
  const bukti = uraiBagian<BuktiTiruan>(snapshot.split("\n")[1], {});
  return [...pendaftaranContoh, ...uraiSnapshot(snapshot)].map((p) =>
    p.tagihan
      ? {
          ...p,
          tagihan: p.tagihan.map((t) => {
            const b = bukti[`${p.id}:${t.jenis}`];
            return b && t.status === "belum_bayar"
              ? {
                  ...t,
                  status: "menunggu_verifikasi" as const,
                  tanggalBayar: b.tanggalBayar,
                }
              : t;
          }),
        }
      : p,
  );
}

export function hapusPendaftaranTiruan() {
  localStorage.removeItem(KUNCI);
  localStorage.removeItem(KUNCI_BUKTI);
  window.dispatchEvent(new Event(EVENT));
}

// Kontrak API yang ditiru:
//   POST /api/pembayaran/:pembayaranId/bukti  (multipart: berkas, catatan?)
//     200 → { status: "menunggu_verifikasi", tanggalBayar }
//     400 → berkas tidak valid (aturan: src/lib/validasi/bukti-bayar.ts)
//     409 → tagihan sudah lunas atau buktinya sedang diperiksa
export async function kirimBuktiBayar(isi: {
  pendaftaranId: string;
  jenis: JenisTagihan;
  namaBerkas: string;
  catatan: string;
}) {
  await new Promise((selesai) => setTimeout(selesai, 800));
  const bukti = bacaBukti();
  const kunci = `${isi.pendaftaranId}:${isi.jenis}`;
  if (bukti[kunci]) {
    throw new Error(
      "Bukti untuk tagihan ini sudah dikirim dan sedang diperiksa.",
    );
  }
  bukti[kunci] = {
    tanggalBayar: new Date().toISOString(),
    namaBerkas: isi.namaBerkas,
    catatan: isi.catatan,
  };
  localStorage.setItem(KUNCI_BUKTI, JSON.stringify(bukti));
  window.dispatchEvent(new Event(EVENT));
}

export async function kirimPendaftaran(
  data: DataPendaftaran,
): Promise<HasilPendaftaran> {
  await new Promise((selesai) => setTimeout(selesai, 600));

  const semua = baca();
  const ada = [...pendaftaranContoh, ...semua].find(
    (p) => p.kelasId === data.kelasId && masihAktif(p),
  );
  if (ada) {
    throw new GalatPendaftaran(
      "duplikat",
      "Anda sudah terdaftar di kelas ini.",
      ada,
    );
  }

  const baru: HasilPendaftaran = {
    id: `tiruan-${crypto.randomUUID()}`,
    kelasId: data.kelasId,
    status: "menunggu",
    catatan: data.catatan.trim(),
    dibuatPada: new Date().toISOString(),
  };
  simpan([...semua, baru]);
  return baru;
}
