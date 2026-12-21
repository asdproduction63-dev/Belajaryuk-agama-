import Link from "next/link";
import { KepalaHalaman, kelasTombolKepala } from "@/components/kepala-halaman";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <KepalaHalaman
        judul="Halaman tidak ditemukan"
        deskripsi="Mapel atau ustad yang Anda cari mungkin sudah tidak tersedia."
      >
        <Link href="/katalog" className={kelasTombolKepala}>
          Kembali ke katalog
        </Link>
      </KepalaHalaman>
    </main>
  );
}
