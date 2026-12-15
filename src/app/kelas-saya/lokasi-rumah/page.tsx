import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormLokasiRumah } from "@/components/kelas-saya/form-lokasi-rumah";
import { lokasiRumah } from "@/lib/data/murid";
import { penggunaSaatIni } from "@/lib/sesi";

export const metadata: Metadata = {
  title: "Lokasi Rumah",
};

export default function HalamanLokasiRumah() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Lokasi rumah
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Dipakai untuk menghitung biaya transport kelas privat di rumah. Alamat
          dan titik rumah hanya terlihat oleh Anda, admin, dan ustad yang
          pendaftaran Anda sudah disetujui.
        </p>
      </div>

      <Suspense
        fallback={
          <p role="status" className="mt-8 text-muted-foreground">
            Memuat lokasi rumah Anda…
          </p>
        }
      >
        <IsiLokasiRumah />
      </Suspense>
    </main>
  );
}

// Data pribadi murid yang masuk, tidak di-cache. /kelas-saya dijaga proxy untuk murid;
// pemeriksaan di sini lapis kedua.
async function IsiLokasiRumah() {
  const pengguna = await penggunaSaatIni();
  const data =
    pengguna?.peran === "murid" && pengguna.muridId
      ? await lokasiRumah(pengguna.muridId)
      : null;
  if (!data) {
    return (
      <div className="mt-8 rounded-xl border bg-card p-6">
        <h2 className="text-2xl font-semibold">Halaman ini untuk akun murid</h2>
        <p className="mt-2 text-muted-foreground">
          Masuk dengan akun murid untuk mengatur lokasi rumah Anda.
        </p>
        <Link
          href="/masuk?ke=%2Fkelas-saya%2Flokasi-rumah"
          className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Masuk
        </Link>
      </div>
    );
  }
  return <FormLokasiRumah awal={data} />;
}
