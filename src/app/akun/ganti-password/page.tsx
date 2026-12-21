import { KepalaHalaman } from "@/components/kepala-halaman";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormGantiPassword } from "@/components/akun/form-ganti-password";
import { akunSaatIni } from "@/lib/akun";
import { berandaPeran } from "@/lib/tujuan-masuk";

export const metadata: Metadata = {
  title: "Ganti password",
};

export default function HalamanGantiPassword() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 sm:py-10">
      <KepalaHalaman judul="Ganti password" />
      <div className="anim-naik rounded-2xl border bg-card p-5 sm:p-7">
        <Suspense fallback={<p className="text-lg">Memeriksa akun…</p>}>
          <IsiGantiPassword />
        </Suspense>
      </div>
    </main>
  );
}

async function IsiGantiPassword() {
  const akun = await akunSaatIni();
  if (!akun) {
    return (
      <div>
        <p className="text-lg">
          Masuk dulu dengan email dan password Anda, lalu ganti password di
          halaman ini.
        </p>
        <Link
          href="/masuk?ke=/akun/ganti-password"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Masuk
        </Link>
      </div>
    );
  }

  return (
    <>
      {akun.wajibGantiPassword ? (
        <p className="text-lg">
          Assalamu&apos;alaikum, <strong>{akun.nama}</strong>. Akun Anda masih
          memakai password awal dari admin. Buat password Anda sendiri dulu
          sebelum membuka halaman lain.
        </p>
      ) : (
        <p className="text-lg">
          Masuk sebagai <strong>{akun.nama}</strong>.
        </p>
      )}
      <p className="mt-3 text-muted-foreground">
        Setelah disimpan, perangkat lain yang sedang masuk dengan akun ini akan
        dikeluarkan.
      </p>
      <FormGantiPassword
        batalKe={
          akun.wajibGantiPassword
            ? undefined
            : (berandaPeran[akun.peran] ?? "/katalog")
        }
      />
    </>
  );
}
