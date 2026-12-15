"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { kirimAdmin } from "./ustad-murid-kirim";

export type SaringAktif = "semua" | "aktif" | "nonaktif";

// Status aktif per baris, disimpan lewat PATCH /api/admin/{ustad|murid}/:id/status. Setelah
// berhasil, nilai baru langsung dipakai di daftar sambil data halaman dimuat ulang dari server.
export function useStatusAktif<T extends { id: string; statusAktif: boolean }>(
  jenis: "ustad" | "murid",
) {
  const router = useRouter();
  const [ubahan, setUbahan] = useState<Record<string, boolean>>({});
  const aktif = (d: T) => ubahan[d.id] ?? d.statusAktif;
  // Mengembalikan pesan galat, atau null bila tersimpan.
  const simpan = async (d: T, nilai: boolean): Promise<string | null> => {
    const hasil = await kirimAdmin(
      `/api/admin/${jenis}/${encodeURIComponent(d.id)}/status`,
      "PATCH",
      { aktif: nilai },
    );
    if (!hasil.ok) return hasil.pesan;
    setUbahan((u) => ({ ...u, [d.id]: nilai }));
    router.refresh();
    return null;
  };
  return { aktif, simpan };
}

export function PilihStatusAktif({
  nilai,
  onUbah,
  jumlah,
}: {
  nilai: SaringAktif;
  onUbah: (v: SaringAktif) => void;
  jumlah: Record<SaringAktif, number>;
}) {
  const pilihan: { nilai: SaringAktif; label: string }[] = [
    { nilai: "semua", label: "Semua" },
    { nilai: "aktif", label: "Aktif" },
    { nilai: "nonaktif", label: "Nonaktif" },
  ];
  return (
    <fieldset>
      <legend className="font-medium">Status</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {pilihan.map((p) => (
          <button
            key={p.nilai}
            type="button"
            aria-pressed={nilai === p.nilai}
            onClick={() => onUbah(p.nilai)}
            className={cn(
              "inline-flex min-h-11 items-center rounded-lg border px-3 font-medium",
              nilai === p.nilai
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:border-primary hover:text-primary",
            )}
          >
            {p.label} ({jumlah[p.nilai]})
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function LabelNonaktif() {
  return (
    <span className="inline-flex items-center rounded-md border border-border bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">
      Nonaktif
    </span>
  );
}

// Tombol nonaktifkan/aktifkan kembali dengan konfirmasi di tempat yang menjelaskan akibatnya.
// onUbah menyimpan ke server dan mengembalikan pesan galat, atau null bila berhasil.
export function TombolStatusAktif({
  nama,
  aktif,
  akibatNonaktif,
  akibatAktif,
  onUbah,
}: {
  nama: string;
  aktif: boolean;
  akibatNonaktif: string;
  akibatAktif: string;
  onUbah: (aktif: boolean) => Promise<string | null>;
}) {
  const [tanya, setTanya] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [galat, setGalat] = useState("");
  const tombolUtama = useRef<HTMLButtonElement>(null);
  const tombolYa = useRef<HTMLButtonElement>(null);
  const pernahTanya = useRef(false);

  // Fokus ke "Ya" saat konfirmasi muncul, kembali ke tombol utama sesudahnya.
  useEffect(() => {
    if (tanya) {
      pernahTanya.current = true;
      tombolYa.current?.focus();
    } else if (pernahTanya.current) {
      pernahTanya.current = false;
      tombolUtama.current?.focus();
    }
  }, [tanya]);

  if (!tanya) {
    return (
      <button
        ref={tombolUtama}
        type="button"
        onClick={() => setTanya(true)}
        aria-label={`${aktif ? "Nonaktifkan" : "Aktifkan kembali"} ${nama}`}
        className={cn(
          "inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4",
          aktif ? "text-destructive" : "text-primary",
        )}
      >
        {aktif ? "Nonaktifkan" : "Aktifkan kembali"}
      </button>
    );
  }

  const konfirmasi = async () => {
    setMenyimpan(true);
    setGalat("");
    const pesan = await onUbah(!aktif);
    setMenyimpan(false);
    if (pesan) setGalat(pesan);
    else setTanya(false);
  };

  return (
    <div
      role="alert"
      className={cn(
        "mt-2 basis-full rounded-lg border p-4 text-foreground",
        aktif
          ? "border-destructive/40 bg-destructive/5"
          : "border-primary/40 bg-secondary",
      )}
    >
      <p>
        {aktif ? "Nonaktifkan" : "Aktifkan kembali"} <strong>{nama}</strong>?{" "}
        {aktif ? akibatNonaktif : akibatAktif}
      </p>
      {galat && <p className="mt-2 font-medium text-destructive">{galat}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          ref={tombolYa}
          type="button"
          onClick={konfirmasi}
          disabled={menyimpan}
          className={cn(
            "inline-flex min-h-11 items-center rounded-lg px-4 font-semibold disabled:opacity-70",
            aktif
              ? "bg-destructive text-white"
              : "bg-primary text-primary-foreground",
          )}
        >
          {menyimpan
            ? "Menyimpan…"
            : aktif
              ? "Ya, nonaktifkan"
              : "Ya, aktifkan"}
        </button>
        <button
          type="button"
          onClick={() => {
            setGalat("");
            setTanya(false);
          }}
          disabled={menyimpan}
          className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium"
        >
          Batal
        </button>
      </div>
    </div>
  );
}
