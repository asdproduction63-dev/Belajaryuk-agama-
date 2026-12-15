"use client";

import { useState } from "react";

export type PlatformMeeting = "zoom" | "google_meet";

const infoPlatform: Record<
  PlatformMeeting,
  { nama: string; petunjuk: string }
> = {
  zoom: {
    nama: "Zoom",
    petunjuk: "Terbuka di aplikasi Zoom bila terpasang, atau lewat browser.",
  },
  google_meet: {
    nama: "Google Meet",
    petunjuk:
      "Terbuka di browser atau aplikasi Google Meet. Masuk dengan akun Google Anda.",
  },
};

// Hanya tautan http(s) yang boleh dijadikan link; selain itu (mis. "javascript:") ditolak.
function tautanAman(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}

export function TautanMeeting({
  url,
  platform,
}: {
  url: string;
  platform: PlatformMeeting | null;
}) {
  const [tersalin, setTersalin] = useState(false);
  const info = platform ? infoPlatform[platform] : null;
  const nama = info?.nama ?? "meeting";
  const aman = tautanAman(url);

  async function salin() {
    try {
      await navigator.clipboard.writeText(url);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2500);
    } catch {
      // Clipboard bisa ditolak browser; tautan tetap terlihat untuk disalin manual.
    }
  }

  return (
    <div className="w-full rounded-lg bg-secondary p-4">
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-secondary-foreground">
        Tautan meeting
        {info && (
          <span className="rounded border border-primary/30 bg-card px-1.5 py-0.5 text-xs font-medium text-primary">
            {info.nama}
          </span>
        )}
      </p>
      <p className="mt-1 text-sm break-all text-muted-foreground">{url}</p>
      {info && (
        <p className="mt-1 text-sm text-muted-foreground">{info.petunjuk}</p>
      )}

      {aman ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={aman.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Buka {nama}
            <span className="sr-only"> (membuka tab baru)</span>
          </a>
          <button
            type="button"
            onClick={salin}
            className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
          >
            {tersalin ? "Tersalin" : "Salin tautan"}
          </button>
          <span aria-live="polite" className="sr-only">
            {tersalin ? "Tautan meeting sudah disalin" : ""}
          </span>
        </div>
      ) : (
        <p className="mt-3 text-sm text-destructive">
          Tautan ini tidak bisa dibuka. Hubungi admin untuk meminta tautan yang
          benar.
        </p>
      )}
    </div>
  );
}
