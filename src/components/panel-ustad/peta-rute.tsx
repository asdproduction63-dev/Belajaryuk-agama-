"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import type { Titik } from "@/lib/transport";

// Leaflet butuh window, jadi peta hanya dimuat di browser.
const PetaLeaflet = dynamic(() => import("@/components/peta/peta-leaflet"), {
  ssr: false,
  loading: () => (
    <div className="grid h-64 w-full place-items-center rounded-xl border bg-muted text-muted-foreground sm:h-80">
      Memuat peta…
    </div>
  ),
});

// Peta hanya-lihat: titik ustad (U) ke rumah murid (R) dengan garis jarak. Dimuat saat
// tombol ditekan agar halaman tetap ringan di HP.
export function PetaRute({
  asal,
  tujuan,
  namaMurid,
}: {
  asal: Titik;
  tujuan: Titik;
  namaMurid: string;
}) {
  const [buka, setBuka] = useState(false);
  const idPeta = useId();

  return (
    <div className="mt-4">
      <button
        type="button"
        aria-expanded={buka}
        aria-controls={idPeta}
        onClick={() => setBuka((b) => !b)}
        className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
      >
        {buka ? "Sembunyikan peta" : "Lihat peta jarak"}
      </button>
      <div id={idPeta} hidden={!buka} className="mt-3">
        {buka && (
          <>
            <PetaLeaflet
              acuan={{ titik: asal, label: "Titik Anda" }}
              rumah={tujuan}
              labelRumah={`Rumah ${namaMurid}`}
              tinggi="h-64 sm:h-80"
            />
            <p className="mt-2 text-sm text-muted-foreground">
              U = titik Anda, R = rumah murid. Garis putus-putus adalah jarak
              garis lurus yang dipakai untuk menghitung biaya, bukan rute jalan.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
