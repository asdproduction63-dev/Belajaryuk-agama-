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
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-semibold text-primary">Ganti password</h1>
      <Suspense fallback={<p className="mt-3 text-lg">Memeriksa akun…</p>}>
        <IsiGantiPassword />
      </Suspense>
    </main>
  );
}

async function IsiGantiPassword() {
  const akun = await akunSaatIni();
  if (!akun) {
    return (
      <div className="mt-3">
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
        <p className="mt-3 text-lg">
          Assalamu&apos;alaikum, <strong>{akun.nama}</strong>. Akun Anda masih
          memakai password awal dari admin. Buat password Anda sendiri dulu
          sebelum membuka halaman lain.
        </p>
      ) : (
        <p className="mt-3 text-lg">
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
