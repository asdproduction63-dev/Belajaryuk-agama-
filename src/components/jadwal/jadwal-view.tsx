"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TautanDaftar } from "@/components/katalog/daftar-kelas";
import { PilihanCaraBelajar } from "@/components/katalog/pilihan-cara-belajar";
import {
  bacaFilterMode,
  cocokModeKelas,
  type FilterMode,
} from "@/lib/filter-katalog";
import { formatJam, formatTanggal, kunciHari } from "@/lib/format";
import {
  labelModeKelas,
  labelPlatform,
  type KelasRingkas,
  type Mapel,
  type Ustad,
} from "@/lib/tipe-katalog";
import { cn } from "@/lib/utils";

type Props = {
  kelas: KelasRingkas[]; // sudah urut dari jadwal terdekat
  mapel: Mapel[];
  ustad: Ustad[];
};

const kelasSelect =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export function JadwalView({ kelas, mapel, ustad }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Filter disimpan di URL (?mapel=&ustad=&cara=&penuh=sembunyi) agar halaman mapel/ustad
  // bisa menautkan langsung ke jadwal yang sudah tersaring.
  const [mapelId, setMapelId] = useState(() => {
    const id = searchParams.get("mapel");
    return id && mapel.some((m) => m.id === id) ? id : "";
  });
  const [ustadId, setUstadId] = useState(() => {
    const id = searchParams.get("ustad");
    return id && ustad.some((u) => u.id === id) ? id : "";
  });
  const [filterMode, setFilterMode] = useState<FilterMode>(() =>
    bacaFilterMode(searchParams.get("cara")),
  );
  const [sembunyikanPenuh, setSembunyikanPenuh] = useState(
    () => searchParams.get("penuh") === "sembunyi",
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (mapelId) params.set("mapel", mapelId);
    if (ustadId) params.set("ustad", ustadId);
    if (filterMode !== "semua") params.set("cara", filterMode);
    if (sembunyikanPenuh) params.set("penuh", "sembunyi");
    const query = params.toString();
    if (query !== window.location.search.replace(/^\?/, "")) {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    }
  }, [mapelId, ustadId, filterMode, sembunyikanPenuh, pathname, router]);

  const mapelById = useMemo(
    () => new Map(mapel.map((m) => [m.id, m])),
    [mapel],
  );
  const ustadById = useMemo(
    () => new Map(ustad.map((u) => [u.id, u])),
    [ustad],
  );

  const urutanMapel = useMemo(() => {
    const induk = mapel.filter((m) => !m.indukId);
    return induk.flatMap((m) => [
      m,
      ...mapel.filter((s) => s.indukId === m.id),
    ]);
  }, [mapel]);

  // Memilih mapel induk ikut menampilkan kelas sub-mapelnya.
  const mapelTercakup = useMemo(
    () =>
      mapelId
        ? new Set([
            mapelId,
            ...mapel.filter((m) => m.indukId === mapelId).map((m) => m.id),
          ])
        : null,
    [mapel, mapelId],
  );

  // Pilihan ustad hanya yang punya kelas di mapel terpilih, lengkap dengan jumlah kelasnya.
  const pilihanUstad = useMemo(() => {
    const hitung = new Map<string, number>();
    for (const k of kelas) {
      if (mapelTercakup && !mapelTercakup.has(k.mapelId)) continue;
      hitung.set(k.ustadId, (hitung.get(k.ustadId) ?? 0) + 1);
    }
    return ustad
      .filter((u) => hitung.has(u.id))
      .map((u) => ({ ustad: u, jumlah: hitung.get(u.id)! }));
  }, [kelas, ustad, mapelTercakup]);

  function ubahMapel(id: string) {
    setMapelId(id);
    const tercakup = id
      ? new Set([id, ...mapel.filter((m) => m.indukId === id).map((m) => m.id)])
      : null;
    // Ustad terpilih yang tidak mengajar mapel baru ini dilepas, agar hasil tidak kosong tanpa sebab.
    if (
      ustadId &&
      tercakup &&
      !kelas.some((k) => k.ustadId === ustadId && tercakup.has(k.mapelId))
    ) {
      setUstadId("");
    }
  }

  const perHari = useMemo(() => {
    const tersaring = kelas.filter(
      (k) =>
        (!mapelTercakup || mapelTercakup.has(k.mapelId)) &&
        (!ustadId || k.ustadId === ustadId) &&
        cocokModeKelas(k.mode, filterMode) &&
        (!sembunyikanPenuh || k.terisi < k.kapasitas),
    );

    const grup = new Map<string, KelasRingkas[]>();
    for (const k of tersaring) {
      const hari = kunciHari(k.mulaiPada);
      grup.set(hari, [...(grup.get(hari) ?? []), k]);
    }
    return [...grup.entries()];
  }, [kelas, mapelTercakup, ustadId, filterMode, sembunyikanPenuh]);

  const jumlah = perHari.reduce((n, [, daftar]) => n + daftar.length, 0);
  const adaFilter =
    mapelId !== "" ||
    ustadId !== "" ||
    filterMode !== "semua" ||
    sembunyikanPenuh;

  function resetFilter() {
    setMapelId("");
    setUstadId("");
    setFilterMode("semua");
    setSembunyikanPenuh(false);
  }

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex flex-col gap-1.5 sm:w-56">
          <span className="text-sm font-semibold text-muted-foreground">
            Mapel
          </span>
          <select
            value={mapelId}
            onChange={(e) => ubahMapel(e.target.value)}
            className={kelasSelect}
          >
            <option value="">Semua mapel</option>
            {urutanMapel.map((m) => (
              <option key={m.id} value={m.id}>
                {m.indukId ? `— ${m.nama}` : m.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 sm:w-56">
          <span className="text-sm font-semibold text-muted-foreground">
            Ustad
          </span>
          <select
            value={ustadId}
            onChange={(e) => setUstadId(e.target.value)}
            className={kelasSelect}
          >
            <option value="">Semua ustad</option>
            {pilihanUstad.map(({ ustad: u, jumlah }) => (
              <option key={u.id} value={u.id}>
                {u.nama} ({jumlah} kelas)
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-muted-foreground">
            Cara belajar
          </span>
          <PilihanCaraBelajar nilai={filterMode} onUbah={setFilterMode} />
        </div>
        <label className="flex min-h-11 items-center gap-2.5 sm:ml-auto">
          <input
            type="checkbox"
            checked={sembunyikanPenuh}
            onChange={(e) => setSembunyikanPenuh(e.target.checked)}
            className="size-5 accent-primary"
          />
          <span>Sembunyikan kelas yang penuh</span>
        </label>
      </div>

      <div
        className="mt-6 flex flex-wrap items-center justify-between gap-2"
        aria-live="polite"
      >
        <p className="text-sm text-muted-foreground">{jumlah} kelas</p>
        {adaFilter && jumlah > 0 && (
          <button
            type="button"
            onClick={resetFilter}
            className="min-h-9 rounded-md px-2 text-sm font-medium text-primary underline underline-offset-4 hover:bg-muted"
          >
            Hapus semua filter
          </button>
        )}
      </div>

      {jumlah === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed p-8 text-center">
          <p className="text-lg font-medium">Belum ada kelas yang cocok</p>
          <p className="mt-1 text-muted-foreground">
            Coba pilih mapel lain atau cara belajar yang berbeda. Kelas privat
            juga bisa diatur bersama ustad lewat halaman profilnya.
          </p>
          {adaFilter && (
            <button
              type="button"
              onClick={resetFilter}
              className="mt-4 inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
            >
              Tampilkan semua kelas
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2 space-y-8">
          {perHari.map(([hari, daftar]) => (
            <section key={hari} aria-labelledby={`hari-${hari}`}>
              <h2
                id={`hari-${hari}`}
                className="sticky top-0 z-10 border-b bg-background py-2 text-xl font-semibold"
              >
                {formatTanggal(daftar[0].mulaiPada)}
              </h2>
              <ul className="divide-y">
                {daftar.map((k) => (
                  <BarisKelas
                    key={k.id}
                    kelas={k}
                    mapel={mapelById.get(k.mapelId)}
                    ustad={ustadById.get(k.ustadId)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function BarisKelas({
  kelas: k,
  mapel,
  ustad,
}: {
  kelas: KelasRingkas;
  mapel?: Mapel;
  ustad?: Ustad;
}) {
  const sisa = k.kapasitas - k.terisi;
  const penuh = sisa <= 0;

  return (
    <li
      className={cn(
        "grid grid-cols-[4.5rem_1fr] gap-x-4 py-4 sm:grid-cols-[5.5rem_1fr_auto]",
        penuh && "opacity-70",
      )}
    >
      <p className="font-heading text-xl font-semibold text-primary tabular-nums">
        {formatJam(k.mulaiPada)}
        <span className="block font-sans text-xs font-normal text-muted-foreground">
          WIB · {k.durasiMenit} mnt
        </span>
      </p>
      <div className="min-w-0">
        <p className="text-lg font-semibold">{k.judul}</p>
        <p className="text-sm">
          {mapel && (
            <Link
              href={`/katalog/mapel/${mapel.id}`}
              className="text-primary underline underline-offset-4"
            >
              {mapel.nama}
            </Link>
          )}
          {ustad && (
            <>
              {" · "}
              <Link
                href={`/katalog/ustad/${ustad.id}`}
                className="underline underline-offset-4 hover:text-primary"
              >
                {ustad.nama}
              </Link>
            </>
          )}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {labelModeKelas[k.mode]}
          {k.platform && ` via ${labelPlatform[k.platform]}`}
        </p>
      </div>
      <p className="col-start-2 mt-1 text-sm sm:col-start-3 sm:mt-0 sm:text-right">
        {penuh ? (
          <span className="font-semibold text-destructive">Penuh</span>
        ) : k.kapasitas === 1 ? (
          <span className="text-muted-foreground">Privat, 1 murid</span>
        ) : (
          <span className="text-muted-foreground">
            Sisa <span className="font-semibold text-foreground">{sisa}</span>{" "}
            dari {k.kapasitas} kursi
          </span>
        )}
        {!penuh && (
          <>
            <br />
            <TautanDaftar kelasId={k.id} judul={k.judul} />
          </>
        )}
      </p>
    </li>
  );
}
