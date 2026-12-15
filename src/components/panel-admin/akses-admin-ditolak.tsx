import {
  MemuatPanel as MemuatPanelUmum,
  PesanAkses,
  type IsiPesanAkses,
} from "@/components/panel/pesan-akses";
import type { AlasanAdminDitolak } from "@/lib/akses-admin";

const pesan: Record<AlasanAdminDitolak, IsiPesanAkses> = {
  belum_masuk: {
    judul: "Masuk sebagai admin dulu",
    isi: "Panel Admin hanya bisa dibuka oleh admin yang sudah masuk.",
    tautan: { href: "/masuk?ke=/panel-admin", label: "Masuk" },
  },
  wajib_ganti_password: {
    judul: "Ganti password Anda dulu",
    isi: "Akun ini masih memakai password awal. Demi keamanan data lembaga, ganti password sebelum membuka Panel Admin.",
    tautan: { href: "/akun/ganti-password", label: "Ganti password" },
  },
  bukan_admin: {
    judul: "Halaman ini khusus admin",
    isi: "Akun Anda tidak berperan admin. Ustad membuka Panel Ustad, murid membuka Kelas Saya.",
    tautan: { href: "/katalog", label: "Kembali ke katalog" },
  },
};

export function AksesAdminDitolak({ alasan }: { alasan: AlasanAdminDitolak }) {
  return <PesanAkses {...pesan[alasan]} />;
}

export function MemuatPanelAdmin() {
  return <MemuatPanelUmum nama="Panel Admin" />;
}
