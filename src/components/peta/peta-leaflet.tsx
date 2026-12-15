"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { formatKm, hitungTransport, type Titik } from "@/lib/transport";

// Titik awal peta bila belum ada titik acuan maupun rumah (Monas, Jakarta).
const PUSAT_BAWAAN: Titik = { lat: -6.1754, lng: 106.8272 };

export type TitikAcuan = { titik: Titik; label: string };

// Penanda dibuat dari HTML biasa (bukan gambar bawaan Leaflet yang sering rusak saat dibundel).
function ikonPenanda(teks: string, kelas: string) {
  return L.divIcon({
    className: "",
    html: `<span class="grid size-9 place-items-center rounded-full border-2 border-white text-sm font-bold shadow-md ${kelas}">${teks}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

function KlikPeta({ onPilih }: { onPilih: (t: Titik) => void }) {
  useMapEvents({
    click: (e) => onPilih({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
}

// Geser & perbesar peta agar titik acuan dan rumah sama-sama terlihat, hanya saat acuan
// berganti atau rumah baru ditandai/dihapus; mengetuk ulang/menggeser tidak membuat peta melompat.
function PasDiLayar({
  acuan,
  rumah,
}: {
  acuan: Titik | null;
  rumah: Titik | null;
}) {
  const map = useMap();
  const acuanTerakhir = useRef<Titik | null | undefined>(undefined);
  const adaRumah = useRef(false);
  useEffect(() => {
    const gantiAcuan = acuanTerakhir.current !== acuan;
    const gantiAdaRumah = (rumah !== null) !== adaRumah.current;
    acuanTerakhir.current = acuan;
    adaRumah.current = rumah !== null;
    if (!gantiAcuan && !gantiAdaRumah) return;
    if (acuan && rumah) {
      map.fitBounds(L.latLngBounds([acuan, rumah]), {
        padding: [48, 48],
        maxZoom: 15,
      });
    } else if (rumah) {
      map.setView(rumah, Math.max(map.getZoom(), 15));
    } else {
      map.setView(acuan ?? PUSAT_BAWAAN, 12);
    }
  }, [map, acuan, rumah]);
  return null;
}

// Menyerahkan objek peta ke komponen induk (dipakai tombol "Tandai di tengah peta").
function LaporPeta({ onSiap }: { onSiap?: (peta: L.Map) => void }) {
  const map = useMap();
  useEffect(() => {
    onSiap?.(map);
  }, [map, onSiap]);
  return null;
}

export default function PetaLeaflet({
  acuan,
  rumah,
  onPilihRumah,
  onSiap,
  labelRumah = "Rumah Anda (bisa digeser)",
  hurufRumah = "R",
  tinggi = "h-80 sm:h-[28rem]",
}: {
  acuan: TitikAcuan | null;
  rumah: Titik | null;
  // Tanpa onPilihRumah peta hanya untuk dilihat: rumah tidak bisa ditandai atau digeser.
  onPilihRumah?: (t: Titik) => void;
  onSiap?: (peta: L.Map) => void;
  labelRumah?: string;
  // Huruf di penanda titik yang ditandai (R = rumah; U untuk titik ustad).
  hurufRumah?: string;
  tinggi?: string;
}) {
  const ikonAcuan = useMemo(
    () => ikonPenanda("U", "bg-primary text-primary-foreground"),
    [],
  );
  const ikonRumah = useMemo(
    () => ikonPenanda(hurufRumah, "bg-accent text-accent-foreground"),
    [hurufRumah],
  );
  const titikAcuan = acuan?.titik ?? null;

  return (
    <MapContainer
      center={titikAcuan ?? rumah ?? PUSAT_BAWAAN}
      zoom={12}
      scrollWheelZoom={false}
      aria-label="Peta. Gunakan tombol panah untuk menggeser, plus dan minus untuk memperbesar."
      className={`relative w-full rounded-xl border ${tinggi}`}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {onPilihRumah && <KlikPeta onPilih={onPilihRumah} />}
      <PasDiLayar acuan={titikAcuan} rumah={rumah} />
      <LaporPeta onSiap={onSiap} />
      {/* Tanda + menunjukkan titik tengah peta untuk tombol "Tandai di tengah peta"; disembunyikan
          setelah rumah ditandai agar tidak menutupi angka jarak. */}
      {!rumah && onPilihRumah && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 z-[400] -translate-1/2 text-2xl leading-none font-light text-foreground/70"
        >
          +
        </span>
      )}
      {acuan && (
        <Marker position={acuan.titik} icon={ikonAcuan} keyboard={false}>
          <Tooltip direction="top" offset={[0, -16]}>
            {acuan.label}
          </Tooltip>
        </Marker>
      )}
      {rumah && (
        <Marker
          position={rumah}
          icon={ikonRumah}
          draggable={Boolean(onPilihRumah)}
          keyboard={false}
          eventHandlers={{
            dragend: (e) => {
              const p = (e.target as L.Marker).getLatLng();
              onPilihRumah?.({ lat: p.lat, lng: p.lng });
            },
          }}
        >
          <Tooltip direction="top" offset={[0, -16]}>
            {labelRumah}
          </Tooltip>
        </Marker>
      )}
      {acuan && rumah && (
        <Polyline
          positions={[acuan.titik, rumah]}
          // Warna diambil dari token tema lewat kelas CSS (mengalahkan atribut stroke bawaan).
          pathOptions={{
            className: "stroke-primary",
            weight: 3,
            dashArray: "6 8",
          }}
        >
          {/* Angka jarak di tengah garis; sama persis dengan rincian biaya (dibulatkan 0,1 km). */}
          <Tooltip
            permanent
            direction="center"
            className="!rounded-md !border-primary !px-2 !py-0.5 !text-sm !font-semibold"
          >
            {formatKm(hitungTransport(acuan.titik, rumah).jarakKm)}
          </Tooltip>
        </Polyline>
      )}
    </MapContainer>
  );
}
