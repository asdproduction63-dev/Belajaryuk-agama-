import Link from "next/link";
import { KepalaHalaman, kelasTombolKepala } from "@/components/kepala-halaman";

export type IsiPesanAkses = {
  judul: string;
  isi: string;
  tautan?: { href: string; label: string };
};

// Tampilan bila pengguna tidak boleh membuka sebuah panel. Data panel tidak dibaca sama sekali.
export function PesanAkses({ judul, isi, tautan }: IsiPesanAkses) {
  return (
    <KepalaHalaman judul={judul} deskripsi={isi}>
      {tautan && (
        <Link href={tautan.href} className={kelasTombolKepala}>
          {tautan.label}
        </Link>
      )}
    </KepalaHalaman>
  );
}

export function MemuatPanel({ nama }: { nama: string }) {
  return (
    <p role="status" className="text-muted-foreground">
      Memeriksa akses {nama}…
    </p>
  );
}
