import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16 text-center">
      <h1 className="text-3xl font-semibold text-primary">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        Mapel atau ustad yang Anda cari mungkin sudah tidak tersedia.
      </p>
      <Link
        href="/katalog"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-medium text-primary-foreground hover:bg-primary/90"
      >
        Kembali ke katalog
      </Link>
    </main>
  );
}
