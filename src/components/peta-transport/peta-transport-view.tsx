"use client";

import Link from "next/link";
import { useState } from "react";
import { PenandaRumah } from "@/components/peta/penanda-rumah";
import { RincianTransport } from "@/components/peta/rincian-transport";
import { labelModeMengajar, type Mapel, type Ustad } from "@/lib/tipe-katalog";
import { hitungTransport, type Titik } from "@/lib/transport";
import { cn } from "@/lib/utils";

export function PetaTransportView({
  ustad,
  mapel,
  tarifPerKm,
}: {
  ustad: (Ustad & { lokasi: Titik })[];
  mapel: Mapel[];
  // Tarif per km dari pengaturan admin.
  tarifPerKm: number;
}) {
  const [ustadId, setUstadId] = useState(ustad[0]?.id ?? "");
  const [rumah, setRumah] = useState<Titik | null>(null);

  const terpilih = ustad.find((u) => u.id === ustadId) ?? ustad[0];
  if (!terpilih) {
    return (
      <p className="mt-8 rounded-xl border bg-card p-5">
        Belum ada ustad yang menerima kelas datang ke rumah.{" "}
        <Link
          href="/jadwal"
          className="font-medium text-primary underline underline-offset-4"
        >
          Lihat jadwal kelas online
        </Link>
      </p>
    );
  }

  const namaMapel = (id: string) => mapel.find((m) => m.id === id)?.nama ?? id;
  const rincian = rumah ? hitungTransport(terpilih.lokasi, rumah, tarifPerKm) : null;

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <fieldset className="min-w-0">
        <legend className="font-heading text-xl font-semibold">
          1. Pilih ustad
        </legend>
        <p className="mt-1 text-sm text-muted-foreground">
          Hanya ustad yang bersedia datang ke rumah.
        </p>
        <div className="mt-4 space-y-3">
          {ustad.map((u) => {
            const aktif = u.id === terpilih.id;
            const keRumah = u.mengampu.filter((a) => a.mode !== "online");
            return (
              <label
                key={u.id}
                className={cn(
                  "block cursor-pointer rounded-xl border bg-card p-4 has-focus-visible:ring-2 has-focus-visible:ring-ring",
                  aktif
                    ? "border-primary ring-1 ring-primary"
                    : "hover:border-primary/60",
                )}
              >
                <span className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="ustad"
                    value={u.id}
                    checked={aktif}
                    onChange={() => setUstadId(u.id)}
                    className="mt-1 size-5 accent-primary"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold">{u.nama}</span>
                    <span className="block text-sm text-muted-foreground">
                      Wilayah {u.wilayah}
                    </span>
                    <span className="mt-1 block text-sm">
                      {keRumah
                        .map(
                          (a) =>
                            `${namaMapel(a.mapelId)} (${labelModeMengajar[a.mode].toLowerCase()})`,
                        )
                        .join(", ")}
                    </span>
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <section aria-labelledby="judul-rumah" className="min-w-0">
        <h2 id="judul-rumah" className="text-xl font-semibold">
          2. Tandai rumah Anda
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ketuk peta di lokasi rumah, atau pakai lokasi Anda sekarang. Penanda
          rumah bisa digeser. Bisa juga: geser peta sampai tanda + di tengah
          tepat di atas rumah, lalu pilih “Tandai di tengah peta”.
        </p>
        <div className="mt-4">
          <PenandaRumah
            nilai={rumah}
            onUbah={setRumah}
            acuan={{
              titik: terpilih.lokasi,
              label: `Perkiraan wilayah ${terpilih.nama}`,
            }}
          />
        </div>

        <div aria-live="polite" className="mt-6 rounded-xl border bg-card p-5">
          <h2 className="text-xl font-semibold">
            3. Perkiraan biaya transport
          </h2>
          {rincian ? (
            <>
              <RincianTransport rincian={rincian} className="mt-4" />
              <p className="mt-2 text-sm text-muted-foreground">
                Tarif kelas per sesi dibayar terpisah dan tertera di setiap
                jadwal.
              </p>
              <Link
                href="/jadwal?cara=offline"
                className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Lihat jadwal kelas di rumah
              </Link>
            </>
          ) : (
            <p className="mt-2 text-muted-foreground">
              Tandai rumah Anda di peta untuk melihat jarak dan biaya transport
              dari {terpilih.nama}.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
