import {
  MemuatPanel as MemuatPanelUmum,
  PesanAkses,
  type IsiPesanAkses,
} from "@/components/panel/pesan-akses";
import type { AlasanDitolak } from "@/lib/akses-ustad";

const pesan: Record<AlasanDitolak, IsiPesanAkses> = {
  belum_masuk: {
    judul: "Masuk sebagai ustad dulu",
    isi: "Panel Ustad hanya bisa dibuka oleh ustad yang sudah masuk dengan akun dari admin.",
    tautan: { href: "/masuk?ke=/panel-ustad", label: "Masuk" },
  },
  bukan_ustad: {
    judul: "Halaman ini khusus ustad",
    isi: "Akun Anda terdaftar sebagai murid. Jadwal dan status pendaftaran Anda ada di Kelas Saya.",
    tautan: { href: "/kelas-saya", label: "Buka Kelas Saya" },
  },
  admin: {
    judul: "Halaman ini khusus ustad",
    isi: "Akun admin tidak membuka Panel Ustad. Kelas dan pendaftaran semua ustad dikelola dari halaman admin.",
  },
  wajib_ganti_password: {
    judul: "Ganti password Anda dulu",
    isi: "Akun Anda masih memakai password awal dari admin. Ganti password sebelum membuka Panel Ustad.",
    tautan: { href: "/akun/ganti-password", label: "Ganti password" },
  },
  nonaktif: {
    judul: "Akun ustad Anda sedang nonaktif",
    isi: "Admin menonaktifkan akun ustad Anda, jadi jadwal dan pendaftaran tidak bisa dibuka untuk sementara. Hubungi admin untuk mengaktifkannya kembali.",
  },
  profil_belum_ada: {
    judul: "Profil ustad Anda belum dibuat",
    isi: "Akun Anda sudah berperan ustad, tetapi admin belum membuat profil dan mapel yang Anda ampu. Hubungi admin agar profil Anda dilengkapi.",
  },
};

export function AksesDitolak({ alasan }: { alasan: AlasanDitolak }) {
  return <PesanAkses {...pesan[alasan]} />;
}

export function MemuatPanel() {
  return <MemuatPanelUmum nama="Panel Ustad" />;
}
