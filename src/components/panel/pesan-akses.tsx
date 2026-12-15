import Link from "next/link";

export type IsiPesanAkses = {
  judul: string;
  isi: string;
  tautan?: { href: string; label: string };
};

// Tampilan bila pengguna tidak boleh membuka sebuah panel. Data panel tidak dibaca sama sekali.
export function PesanAkses({ judul, isi, tautan }: IsiPesanAkses) {
  return (
    <div className="max-w-2xl rounded-xl border bg-card p-6">
      <h1 className="text-2xl font-semibold text-primary sm:text-3xl">
        {judul}
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">{isi}</p>
      {tautan && (
        <Link
          href={tautan.href}
          className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
        >
          {tautan.label}
        </Link>
      )}
    </div>
  );
}

export function MemuatPanel({ nama }: { nama: string }) {
  return (
    <p role="status" className="text-muted-foreground">
      Memeriksa akses {nama}…
    </p>
  );
}
