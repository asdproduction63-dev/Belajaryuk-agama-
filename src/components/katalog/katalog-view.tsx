"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import {
  bacaFilterMode,
  cocokModeKelas,
  cocokModeMengajar,
  normalisasi,
  type FilterMode,
} from "@/lib/filter-katalog";
import type { KelasRingkas, Mapel, Ustad } from "@/lib/mock/katalog";
import { cn } from "@/lib/utils";
import { KartuMapel, type RingkasanMapel } from "./kartu-mapel";
import { KartuUstad } from "./kartu-ustad";
import { PilihanCaraBelajar } from "./pilihan-cara-belajar";

type Props = {
  mapel: Mapel[];
  ustad: Ustad[];
  kelas: KelasRingkas[];
};

export function KatalogView({ mapel, ustad, kelas }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Filter disimpan di URL (?mapel=&cara=&cari=) supaya bisa dibagikan dan tetap ada saat dimuat ulang.
  const [mapelAktif, setMapelAktif] = useState<string | null>(() => {
    const id = searchParams.get("mapel");
    return id && mapel.some((m) => m.id === id) ? id : null;
  });
  const [filterMode, setFilterMode] = useState<FilterMode>(() =>
    bacaFilterMode(searchParams.get("cara")),
  );
  const [cari, setCari] = useState(() => searchParams.get("cari") ?? "");

  const daftarChipRef = useRef<HTMLUListElement>(null);
  const hasilRef = useRef<HTMLElement>(null);

  // Di HP deretan chip mapel bisa digeser; pastikan chip yang aktif ikut terlihat.
  useEffect(() => {
    const ul = daftarChipRef.current;
    if (!ul || ul.scrollWidth <= ul.clientWidth) return;
    const chip = ul.querySelector<HTMLElement>('[aria-current="true"]');
    if (chip) ul.scrollTo({ left: chip.offsetLeft - 16, behavior: "smooth" });
  }, [mapelAktif]);

  // Kartu mapel ada di tengah halaman; setelah dipilih, bawa pengguna ke hasilnya.
  function pilihMapelDariKartu(id: string) {
    setMapelAktif(id);
    const tanpaAnimasi = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    requestAnimationFrame(() =>
      hasilRef.current?.scrollIntoView({
        behavior: tanpaAnimasi ? "auto" : "smooth",
        block: "start",
      }),
    );
  }

  useEffect(() => {
    const jeda = setTimeout(() => {
      const params = new URLSearchParams();
      if (mapelAktif) params.set("mapel", mapelAktif);
      if (filterMode !== "semua") params.set("cara", filterMode);
      if (cari.trim()) params.set("cari", cari.trim());
      const query = params.toString();
      if (query !== window.location.search.replace(/^\?/, "")) {
        router.replace(query ? `${pathname}?${query}` : pathname, {
          scroll: false,
        });
      }
    }, 300);
    return () => clearTimeout(jeda);
  }, [mapelAktif, filterMode, cari, pathname, router]);

  const mapelById = useMemo(
    () => new Map(mapel.map((m) => [m.id, m])),
    [mapel],
  );

  // Mapel induk (Bahasa Arab) mencakup sub-mapelnya (Nahwu, Shorof).
  const idMapelTercakup = useMemo(() => {
    if (!mapelAktif) return null;
    const ids = new Set([mapelAktif]);
    for (const m of mapel) if (m.indukId === mapelAktif) ids.add(m.id);
    return ids;
  }, [mapel, mapelAktif]);

  const urutanMapel = useMemo(() => {
    const induk = mapel.filter((m) => !m.indukId);
    return induk.flatMap((m) => [
      m,
      ...mapel.filter((s) => s.indukId === m.id),
    ]);
  }, [mapel]);

  const ringkasanMapel = useMemo(() => {
    const hasilRingkas = new Map<string, RingkasanMapel>();
    for (const m of mapel) {
      const subMapel = mapel.filter((s) => s.indukId === m.id);
      const ids = new Set([m.id, ...subMapel.map((s) => s.id)]);
      const ampuan = ustad.flatMap((u) =>
        u.mengampu
          .filter((a) => ids.has(a.mapelId))
          .map((a) => ({ ustadId: u.id, mode: a.mode })),
      );
      hasilRingkas.set(m.id, {
        mapel: m,
        subMapel,
        jumlahUstad: new Set(ampuan.map((a) => a.ustadId)).size,
        adaOnline: ampuan.some((a) => a.mode !== "offline"),
        adaDatangKeRumah: ampuan.some((a) => a.mode !== "online"),
      });
    }
    return hasilRingkas;
  }, [mapel, ustad]);

  const kartuMapel = useMemo(
    () =>
      mapel
        .filter((m) => !m.indukId)
        .map((m) => ringkasanMapel.get(m.id)!)
        .filter(
          (r) =>
            filterMode === "semua" ||
            (filterMode === "online" ? r.adaOnline : r.adaDatangKeRumah),
        ),
    [mapel, ringkasanMapel, filterMode],
  );

  const hasil = useMemo(() => {
    const kata = normalisasi(cari.trim());
    return ustad
      .map((u) => {
        const ampuan = u.mengampu.filter(
          (a) =>
            (!idMapelTercakup || idMapelTercakup.has(a.mapelId)) &&
            cocokModeMengajar(a.mode, filterMode),
        );
        const kelasUstad = kelas.filter(
          (k) =>
            k.ustadId === u.id &&
            ampuan.some((a) => a.mapelId === k.mapelId) &&
            cocokModeKelas(k.mode, filterMode),
        );
        return { ustad: u, ampuan, kelas: kelasUstad };
      })
      .filter(({ ustad: u, ampuan }) => {
        if (ampuan.length === 0) return false;
        if (!kata) return true;
        const teks = [
          u.nama,
          u.bio,
          u.wilayah,
          ...ampuan.map((a) => mapelById.get(a.mapelId)?.nama ?? ""),
          ...kelas.filter((k) => k.ustadId === u.id).map((k) => k.judul),
        ].join(" ");
        return normalisasi(teks).includes(kata);
      });
  }, [ustad, kelas, idMapelTercakup, filterMode, cari, mapelById]);

  const mapelTerpilih = mapelAktif ? mapelById.get(mapelAktif) : null;
  // Mapel induk yang sedang dibuka: dirinya sendiri, atau induk dari sub-mapel yang dipilih.
  const indukTerbuka = mapelTerpilih
    ? (mapelTerpilih.indukId ?? mapelTerpilih.id)
    : null;
  const subMapelTerpilih = mapelTerpilih
    ? mapel.filter((m) => m.indukId === mapelTerpilih.id)
    : [];
  const adaFilter =
    mapelAktif !== null || filterMode !== "semua" || cari !== "";

  function resetFilter() {
    setMapelAktif(null);
    setFilterMode("semua");
    setCari("");
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[17rem_1fr]">
      <nav
        aria-label="Daftar mapel"
        className="min-w-0 lg:sticky lg:top-6 lg:self-start"
      >
        <h2 className="mb-3 font-sans text-sm font-semibold text-muted-foreground">
          Mapel
        </h2>
        <ul
          ref={daftarChipRef}
          className="-mx-4 flex gap-2 overflow-x-auto scroll-smooth px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0"
        >
          <li className="shrink-0">
            <TombolMapel
              aktif={mapelAktif === null}
              onClick={() => setMapelAktif(null)}
            >
              Semua mapel
            </TombolMapel>
          </li>
          {urutanMapel.map((m) => (
            <li
              key={m.id}
              // Di HP, sub-mapel baru muncul setelah induknya dipilih agar deretan chip tidak terlalu panjang.
              className={cn(
                "shrink-0",
                m.indukId && indukTerbuka !== m.indukId && "hidden lg:block",
              )}
            >
              <TombolMapel
                aktif={mapelAktif === m.id}
                indukDariAktif={
                  !m.indukId && indukTerbuka === m.id && mapelAktif !== m.id
                }
                sub={Boolean(m.indukId)}
                onClick={() => setMapelAktif(m.id)}
                jumlah={ringkasanMapel.get(m.id)?.jumlahUstad ?? 0}
              >
                {m.nama}
              </TombolMapel>
            </li>
          ))}
        </ul>
      </nav>

      <section
        ref={hasilRef}
        aria-live="polite"
        className="min-w-0 scroll-mt-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex-1">
            <span className="sr-only">Cari ustad atau mapel</span>
            <Input
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama ustad, mapel, atau wilayah"
              className="h-11 bg-card text-base"
            />
          </label>
          <PilihanCaraBelajar nilai={filterMode} onUbah={setFilterMode} />
        </div>

        {mapelTerpilih && (
          <div className="mt-6 border-b pb-5">
            {mapelTerpilih.indukId && (
              <button
                type="button"
                onClick={() => setMapelAktif(mapelTerpilih.indukId)}
                className="mb-1 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                Bagian dari {mapelById.get(mapelTerpilih.indukId)?.nama}
              </button>
            )}
            <h2 className="text-2xl font-semibold">{mapelTerpilih.nama}</h2>
            <p className="mt-1 text-muted-foreground">
              {mapelTerpilih.deskripsi}
            </p>
            {subMapelTerpilih.length > 0 && (
              <p className="mt-2 text-sm">
                Termasuk:{" "}
                {subMapelTerpilih.map((s, i) => (
                  <span key={s.id}>
                    {i > 0 && ", "}
                    <button
                      type="button"
                      onClick={() => setMapelAktif(s.id)}
                      className="font-medium text-primary underline underline-offset-4"
                    >
                      {s.nama}
                    </button>
                  </span>
                ))}
              </p>
            )}
            <Link
              href={`/katalog/mapel/${mapelTerpilih.id}`}
              className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-4"
            >
              Buka halaman {mapelTerpilih.nama}
            </Link>
          </div>
        )}

        {!mapelAktif && !cari && kartuMapel.length > 0 && (
          <div className="mt-6">
            <h2 className="text-2xl font-semibold">Mapel yang diajarkan</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {kartuMapel.map((r) => (
                <li key={r.mapel.id}>
                  <KartuMapel ringkasan={r} onPilih={pilihMapelDariKartu} />
                </li>
              ))}
            </ul>
            <h2 className="mt-10 text-2xl font-semibold">Semua ustad</h2>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {hasil.length} ustad ditemukan
            {cari.trim() && <> untuk &ldquo;{cari.trim()}&rdquo;</>}
            {filterMode !== "semua" && (
              <>
                {" "}
                ·{" "}
                {filterMode === "online"
                  ? "belajar online"
                  : "ustad datang ke rumah"}
              </>
            )}
          </p>
          {adaFilter && hasil.length > 0 && (
            <button
              type="button"
              onClick={resetFilter}
              className="min-h-11 rounded-md px-2 text-sm font-medium text-primary underline underline-offset-4 hover:bg-muted"
            >
              Hapus semua filter
            </button>
          )}
        </div>

        {hasil.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed p-8 text-center">
            <p className="text-lg font-medium">Belum ada ustad yang cocok</p>
            <p className="mt-1 text-muted-foreground">
              Coba kata pencarian lain, atau pilih cara belajar yang berbeda.
            </p>
            {adaFilter && (
              <Button
                variant="outline"
                size="lg"
                className="mt-4 h-10 px-4"
                onClick={resetFilter}
              >
                Tampilkan semua ustad
              </Button>
            )}
          </div>
        ) : (
          <ul className="mt-4 space-y-4">
            {hasil.map(({ ustad: u, ampuan, kelas: kelasUstad }) => (
              <li key={u.id}>
                <KartuUstad
                  ustad={u}
                  ampuan={ampuan}
                  kelas={kelasUstad}
                  namaMapel={(id) => mapelById.get(id)?.nama ?? id}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function TombolMapel({
  aktif,
  indukDariAktif = false,
  sub = false,
  jumlah,
  onClick,
  children,
}: {
  aktif: boolean;
  indukDariAktif?: boolean;
  sub?: boolean;
  jumlah?: number;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={aktif ? "true" : undefined}
      className={cn(
        "flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border px-3.5 text-left text-base whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:border-transparent",
        sub && "text-[0.95rem] lg:pl-7",
        aktif
          ? "border-primary bg-secondary font-semibold text-secondary-foreground lg:border-l-accent lg:border-l-4"
          : indukDariAktif
            ? "border-primary/50 bg-card font-semibold text-secondary-foreground hover:bg-muted lg:bg-transparent"
            : "bg-card hover:bg-muted lg:bg-transparent",
      )}
    >
      <span>{children}</span>
      {jumlah !== undefined && (
        <span className="hidden text-sm font-normal text-muted-foreground lg:inline">
          {jumlah} ustad
        </span>
      )}
    </button>
  );
}
