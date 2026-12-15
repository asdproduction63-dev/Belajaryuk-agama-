"use client";

import dynamic from "next/dynamic";
import type { Map as PetaL } from "leaflet";
import { useCallback, useRef, useState } from "react";
import type { Titik } from "@/lib/transport";
import type { TitikAcuan } from "./peta-leaflet";

// Leaflet butuh window, jadi peta hanya dimuat di browser.
const PetaLeaflet = dynamic(() => import("./peta-leaflet"), {
  ssr: false,
  loading: () => (
    <div className="grid h-80 w-full place-items-center rounded-xl border bg-muted text-muted-foreground sm:h-[28rem]">
      Memuat peta…
    </div>
  ),
});

type StatusLokasi =
  { jenis: "diam" } | { jenis: "mencari" } | { jenis: "gagal"; pesan: string };

// Kata-kata yang bergantung pada titik apa yang ditandai. Bawaannya rumah murid.
export type IstilahTitik = {
  // Untuk kalimat "Tandai ... dengan mengetuk peta".
  objek: string;
  legenda: string;
  huruf: string;
  tooltip: string;
  hapus: string;
  awalanKoordinat: string;
  belum: string;
};

const istilahRumah: IstilahTitik = {
  objek: "rumah Anda",
  legenda: "Rumah Anda",
  huruf: "R",
  tooltip: "Rumah Anda (bisa digeser)",
  hapus: "Hapus tanda rumah",
  awalanKoordinat: "Titik rumah",
  belum: "Rumah belum ditandai",
};

function pesanGagalLokasi(kode: number, objek: string) {
  if (kode === 1)
    return `Izin lokasi ditolak. Tandai ${objek} dengan mengetuk peta.`;
  if (kode === 3)
    return "Lokasi terlalu lama ditemukan. Coba lagi, atau ketuk peta.";
  return `Lokasi tidak bisa ditemukan. Tandai ${objek} dengan mengetuk peta.`;
}

function formatKoordinat(t: Titik) {
  return `${t.lat.toFixed(5)}, ${t.lng.toFixed(5)}`;
}

// Komponen untuk menandai titik rumah murid: ketuk peta, geser penanda, pakai lokasi
// perangkat, atau geser peta (bisa dengan tombol panah) lalu "Tandai di tengah peta". Dipakai halaman peta
// transport, pendaftaran kelas di rumah, dan profil murid. Nilainya dikendalikan induk.
export function PenandaRumah({
  nilai,
  onUbah,
  acuan = null,
  istilah = istilahRumah,
}: {
  nilai: Titik | null;
  onUbah: (titik: Titik | null) => void;
  acuan?: TitikAcuan | null;
  istilah?: IstilahTitik;
}) {
  const [lokasi, setLokasi] = useState<StatusLokasi>({ jenis: "diam" });
  const peta = useRef<PetaL | null>(null);
  const simpanPeta = useCallback((p: PetaL) => {
    peta.current = p;
  }, []);

  function pilih(t: Titik | null) {
    onUbah(t);
    setLokasi({ jenis: "diam" });
  }

  function pakaiLokasiSaya() {
    if (!("geolocation" in navigator)) {
      setLokasi({
        jenis: "gagal",
        pesan: "Browser ini tidak bisa membaca lokasi. Ketuk peta saja.",
      });
      return;
    }
    setLokasi({ jenis: "mencari" });
    navigator.geolocation.getCurrentPosition(
      (pos) => pilih({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (galat) =>
        setLokasi({
          jenis: "gagal",
          pesan: pesanGagalLokasi(galat.code, istilah.objek),
        }),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={pakaiLokasiSaya}
          disabled={lokasi.jenis === "mencari"}
          className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary disabled:opacity-60"
        >
          {lokasi.jenis === "mencari"
            ? "Mencari lokasi…"
            : "Pakai lokasi saya sekarang"}
        </button>
        <button
          type="button"
          onClick={() => {
            const c = peta.current?.getCenter();
            if (c) pilih({ lat: c.lat, lng: c.lng });
          }}
          className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
        >
          Tandai di tengah peta
        </button>
        {nilai && (
          <button
            type="button"
            onClick={() => pilih(null)}
            className="inline-flex min-h-11 items-center px-2 font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {istilah.hapus}
          </button>
        )}
      </div>
      <p role="status" className="mt-2 text-sm empty:hidden">
        {lokasi.jenis === "gagal" ? (
          <span className="text-destructive">{lokasi.pesan}</span>
        ) : null}
      </p>

      <div className="mt-3">
        <PetaLeaflet
          acuan={acuan}
          rumah={nilai}
          onPilihRumah={pilih}
          onSiap={simpanPeta}
          labelRumah={istilah.tooltip}
          hurufRumah={istilah.huruf}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          {acuan && (
            <span>
              <span className="mr-1 inline-grid size-5 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                U
              </span>
              {acuan.label}
            </span>
          )}
          <span>
            <span className="mr-1 inline-grid size-5 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
              {istilah.huruf}
            </span>
            {istilah.legenda}
          </span>
        </p>
        <p>
          {nilai
            ? `${istilah.awalanKoordinat}: ${formatKoordinat(nilai)}`
            : istilah.belum}
        </p>
      </div>
    </div>
  );
}
