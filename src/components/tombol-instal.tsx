"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// Event Chrome/Edge/Android sebelum menawarkan instal PWA; belum ada di tipe DOM bawaan.
type EventTawaranInstal = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const kueriMandiri = "(display-mode: standalone)";

function pantauMandiri(ubah: () => void) {
  const mq = window.matchMedia(kueriMandiri);
  mq.addEventListener("change", ubah);
  return () => mq.removeEventListener("change", ubah);
}

// Sudah dibuka sebagai aplikasi terpasang (termasuk "Tambah ke Layar Utama" di iPhone).
function sedangMandiri() {
  return (
    window.matchMedia(kueriMandiri).matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function petunjukManual() {
  const ua = navigator.userAgent;
  const iPhone =
    /iPhone|iPad|iPod/.test(ua) ||
    (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  if (iPhone) {
    return "Di iPhone/iPad: buka situs ini di Safari, ketuk tombol Bagikan, lalu pilih “Tambah ke Layar Utama”.";
  }
  return "Buka menu browser (⋮), lalu pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.";
}

// Tombol "Instal aplikasi" di footer. Di Chrome/Edge/Android membuka dialog instal bawaan
// browser; di browser yang tidak punya dialog itu (Safari iPhone, Firefox) menampilkan
// petunjuk singkat. Tidak tampil bila halaman sudah dibuka sebagai aplikasi terpasang.
export function TombolInstal({ className }: { className?: string }) {
  const mandiri = useSyncExternalStore(
    pantauMandiri,
    sedangMandiri,
    () => false,
  );
  const [tawaran, setTawaran] = useState<EventTawaranInstal | null>(null);
  const [petunjuk, setPetunjuk] = useState("");
  const [terpasang, setTerpasang] = useState(false);

  useEffect(() => {
    function saatTawaran(e: Event) {
      e.preventDefault();
      setTawaran(e as EventTawaranInstal);
    }
    function saatTerpasang() {
      setTerpasang(true);
      setTawaran(null);
    }
    window.addEventListener("beforeinstallprompt", saatTawaran);
    window.addEventListener("appinstalled", saatTerpasang);
    return () => {
      window.removeEventListener("beforeinstallprompt", saatTawaran);
      window.removeEventListener("appinstalled", saatTerpasang);
    };
  }, []);

  if (mandiri) return null;
  if (terpasang) {
    return (
      <p role="status" className="text-header-foreground/85">
        Aplikasi Belajar Yuk sudah terpasang. Buka dari layar utama.
      </p>
    );
  }

  async function instal() {
    if (!tawaran) {
      setPetunjuk(petunjukManual());
      return;
    }
    await tawaran.prompt();
    await tawaran.userChoice;
    // Tawaran hanya bisa dipakai sekali; browser mengirim yang baru bila masih relevan.
    setTawaran(null);
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={instal} className={className}>
        Instal aplikasi
      </button>
      <p
        role="status"
        aria-live="polite"
        className="max-w-sm text-header-foreground/85 empty:hidden"
      >
        {petunjuk}
      </p>
    </div>
  );
}
