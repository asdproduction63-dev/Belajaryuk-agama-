import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormMasuk } from "@/components/masuk/form-masuk";
import { akunSaatIni } from "@/lib/akun";
import { tujuanSetelahMasuk } from "@/lib/tujuan-masuk";

export const metadata: Metadata = {
  title: "Masuk",
};

export default function HalamanMasuk({ searchParams }: PageProps<"/masuk">) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-10">
      <KepalaHalaman
        judul="Masuk"
        deskripsi="Pakai email dan password yang diberikan admin."
      />
      <div className="anim-naik rounded-2xl border bg-card p-5 sm:p-7">
        <Suspense fallback={<IsiMasuk ke={null} />}>
          <IsiMasukSesuaiSesi searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function IsiMasukSesuaiSesi({
  searchParams,
}: {
  searchParams: PageProps<"/masuk">["searchParams"];
}) {
  const [akun, sp] = await Promise.all([akunSaatIni(), searchParams]);
  const ke = typeof sp.ke === "string" ? sp.ke : null;
  if (!akun) return <IsiMasuk ke={ke} />;

  // Sudah masuk: tidak perlu form lagi, arahkan ke tempat yang dituju.
  const tujuan = akun.wajibGantiPassword
    ? "/akun/ganti-password"
    : tujuanSetelahMasuk(akun.peran, ke);
  return (
    <div>
      <p className="text-lg">
        Anda sudah masuk sebagai <strong>{akun.nama}</strong>.
      </p>
      <Link
        href={tujuan}
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
      >
        {akun.wajibGantiPassword ? "Ganti password dulu" : "Lanjutkan"}
      </Link>
    </div>
  );
}

function IsiMasuk({ ke }: { ke: string | null }) {
  return (
    <>
      <p className="text-muted-foreground">
        Akun dibuat oleh admin, jadi belum ada pendaftaran akun mandiri.
      </p>
      <FormMasuk ke={ke} />
      <p className="mt-8 border-t pt-5 text-sm text-muted-foreground">
        Dengan masuk, Anda menyetujui{" "}
        <Link
          href="/syarat-ketentuan"
          className="text-primary underline underline-offset-4"
        >
          Syarat & Ketentuan
        </Link>{" "}
        dan{" "}
        <Link
          href="/kebijakan-privasi"
          className="text-primary underline underline-offset-4"
        >
          Kebijakan Privasi
        </Link>
        .
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        Lupa password? Hubungi admin lembaga. Admin akan membuatkan password
        sementara yang harus Anda ganti saat masuk.
      </p>
    </>
  );
}
