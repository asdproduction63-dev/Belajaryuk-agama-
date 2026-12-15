"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { formatJadwal, formatRupiah } from "@/lib/format";
import { labelModeKelas } from "@/lib/tipe-katalog";
import type { PendaftaranPerluKeputusan } from "@/lib/panel-ustad";
import { cn } from "@/lib/utils";

type Keputusan =
  { status: "disetujui" } | { status: "ditolak"; alasan: string };

const waktuKirim = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

// Alasan yang paling sering dipakai; ustad tetap bisa menulis sendiri.
const alasanCepat = [
  "Kelas sudah penuh. Silakan pilih jadwal lain.",
  "Jadwal ini berhalangan. Silakan pilih jadwal lain.",
  "Kelas ini belum cocok untuk tingkat Anda. Silakan pilih kelas dasar.",
];

const tombol =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-semibold disabled:cursor-not-allowed disabled:opacity-50";

// Daftar pendaftaran yang menunggu keputusan ustad. Keputusan dikirim ke
// POST /api/ustad/pendaftaran/:id/keputusan; murid langsung melihatnya di Kelas Saya.
// Kartu yang sudah diputuskan tetap tampil di halaman ini agar keputusan bisa dibatalkan.
async function kirimKeputusan(
  id: string,
  k: Keputusan | null,
): Promise<string | null> {
  const body = !k
    ? { aksi: "batalkan" }
    : k.status === "disetujui"
      ? { aksi: "setujui" }
      : { aksi: "tolak", alasan: k.alasan };
  try {
    const r = await fetch(
      `/api/ustad/pendaftaran/${encodeURIComponent(id)}/keputusan`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    if (r.ok) return null;
    const isi = await r.json().catch(() => null);
    return isi?.error?.pesan ?? "Keputusan belum tersimpan. Coba lagi.";
  } catch {
    return "Tidak tersambung ke server. Periksa koneksi internet lalu coba lagi.";
  }
}

export function PersetujuanPendaftaran({
  daftar,
}: {
  daftar: PendaftaranPerluKeputusan[];
}) {
  const [keputusan, setKeputusan] = useState<Record<string, Keputusan>>({});

  const belum = daftar.filter((p) => !keputusan[p.id]).length;

  // Kursi terpakai per kelas = yang sudah terisi + yang baru disetujui di halaman ini.
  const disetujuiBaru = new Map<string, number>();
  for (const p of daftar) {
    if (keputusan[p.id]?.status === "disetujui") {
      disetujuiBaru.set(p.kelasId, (disetujuiBaru.get(p.kelasId) ?? 0) + 1);
    }
  }
  const sisaKursi = (p: PendaftaranPerluKeputusan) =>
    p.kelas.kapasitas - p.kelas.terisi - (disetujuiBaru.get(p.kelasId) ?? 0);

  const putuskan = async (id: string, k: Keputusan | null) => {
    const galat = await kirimKeputusan(id, k);
    if (galat) return galat;
    setKeputusan((lama) => {
      const baru = { ...lama };
      if (k) baru[id] = k;
      else delete baru[id];
      return baru;
    });
    return null;
  };

  return (
    <>
      <p className="mt-1 text-muted-foreground" aria-live="polite">
        {daftar.length === 0
          ? "Tidak ada pendaftaran baru."
          : belum > 0
            ? `${belum} belum diputuskan. Yang paling lama menunggu ada di atas.`
            : "Semua sudah diputuskan."}
      </p>
      {daftar.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed p-5 text-muted-foreground">
          Semua pendaftaran sudah diputuskan. Pendaftaran baru ke kelas Anda
          akan muncul di sini.
        </p>
      ) : (
        <>
          <ul className="mt-4 space-y-3">
            {daftar.map((p) => (
              <li key={p.id}>
                <KartuPersetujuan
                  pendaftaran={p}
                  keputusan={keputusan[p.id]}
                  sisaKursi={sisaKursi(p)}
                  pendaftarLain={
                    daftar.filter(
                      (q) =>
                        q.kelasId === p.kelasId &&
                        q.id !== p.id &&
                        !keputusan[q.id],
                    ).length
                  }
                  onPutuskan={(k) => putuskan(p.id, k)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function KartuPersetujuan({
  pendaftaran: p,
  keputusan,
  sisaKursi,
  pendaftarLain,
  onPutuskan,
}: {
  pendaftaran: PendaftaranPerluKeputusan;
  keputusan?: Keputusan;
  sisaKursi: number;
  pendaftarLain: number;
  onPutuskan: (k: Keputusan | null) => Promise<string | null>;
}) {
  const [menolak, setMenolak] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galatAksi, setGalatAksi] = useState<string | null>(null);

  const putuskan = async (k: Keputusan | null) => {
    setSibuk(true);
    setGalatAksi(null);
    const pesan = await onPutuskan(k);
    setSibuk(false);
    setGalatAksi(pesan);
    return pesan === null;
  };
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const kotakAlasan = useRef<HTMLTextAreaElement>(null);
  const tombolTolak = useRef<HTMLButtonElement>(null);
  const idAlasan = useId();
  const privat = p.kelas.mode !== "online_grup";
  const penuh = sisaKursi <= 0;

  const bukaTolak = () => {
    setMenolak(true);
    setGalat(null);
    // Fokus ke kotak alasan setelah form tampil.
    requestAnimationFrame(() => kotakAlasan.current?.focus());
  };

  const batalTolak = () => {
    setMenolak(false);
    setAlasan("");
    setGalat(null);
    requestAnimationFrame(() => tombolTolak.current?.focus());
  };

  const kirimTolak = (e: React.FormEvent) => {
    e.preventDefault();
    const isi = alasan.trim();
    if (isi.length < 5) {
      setGalat("Tulis alasan singkat agar murid tahu langkah berikutnya.");
      kotakAlasan.current?.focus();
      return;
    }
    if (isi.length > 300) {
      setGalat("Alasan paling banyak 300 huruf.");
      return;
    }
    void putuskan({ status: "ditolak", alasan: isi }).then((ok) => {
      if (ok) setMenolak(false);
    });
  };

  return (
    <article
      className={cn(
        "rounded-xl border bg-card p-5",
        keputusan?.status === "disetujui" && "border-primary/50",
        keputusan?.status === "ditolak" && "bg-muted/50",
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-sans text-lg font-semibold">{p.murid.nama}</h3>
        <span className="text-sm text-muted-foreground">
          Mendaftar {waktuKirim.format(new Date(p.dibuatPada))} WIB
        </span>
      </div>
      <p className="text-sm text-muted-foreground">{p.murid.wilayah}</p>

      <p className="mt-3">
        <span className="font-medium">{p.kelas.judul}</span>
        <span className="block text-sm text-muted-foreground">
          {p.mapel.nama} · {labelModeKelas[p.kelas.mode]} ·{" "}
          {formatJadwal(p.kelas.mulaiPada)}
        </span>
      </p>

      {p.catatan && (
        <p className="mt-3 text-sm text-muted-foreground">
          Catatan murid: <span className="text-foreground">{p.catatan}</span>
        </p>
      )}
      {p.transport && (
        <p className="mt-2 text-sm text-muted-foreground">
          Jarak ke rumah murid {p.transport.jarakKm.toLocaleString("id-ID")} km
          · transport {formatRupiah(p.transport.biaya)} ·{" "}
          <Link
            href={`/panel-ustad/transport#${p.id}`}
            className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
          >
            Rincian & peta
          </Link>
        </p>
      )}

      {galatAksi && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {galatAksi}
        </p>
      )}
      {keputusan ? (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3"
        >
          <p
            className={cn(
              "font-semibold",
              keputusan.status === "disetujui"
                ? "text-primary"
                : "text-destructive",
            )}
          >
            {keputusan.status === "disetujui" ? (
              "✓ Disetujui. Murid akan melihat jadwal dan tautan kelas."
            ) : (
              <>
                ✕ Ditolak.{" "}
                <span className="font-normal text-muted-foreground">
                  Alasan: {keputusan.alasan}
                </span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => void putuskan(null)}
            disabled={sibuk}
            className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 hover:text-primary disabled:opacity-50"
          >
            {sibuk ? "Membatalkan…" : "Batalkan keputusan"}
          </button>
        </div>
      ) : (
        <>
          {penuh ? (
            <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm">
              Kursi kelas ini sudah penuh, jadi pendaftaran ini hanya bisa
              ditolak.
            </p>
          ) : (
            privat &&
            pendaftarLain > 0 && (
              <p className="mt-3 rounded-lg bg-accent/40 px-3 py-2 text-sm text-accent-foreground">
                Kelas privat ini untuk satu murid, dan ada {pendaftarLain}{" "}
                pendaftar lain. Hanya satu yang bisa disetujui.
              </p>
            )
          )}

          {menolak ? (
            <form onSubmit={kirimTolak} noValidate className="mt-4 space-y-3">
              <label htmlFor={idAlasan} className="block font-medium">
                Alasan penolakan (dibaca murid)
              </label>
              <div className="flex flex-wrap gap-2">
                {alasanCepat.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setAlasan(a);
                      setGalat(null);
                      kotakAlasan.current?.focus();
                    }}
                    className="min-h-11 rounded-lg border bg-card px-3 py-1 text-left text-sm hover:border-primary hover:text-primary"
                  >
                    {a}
                  </button>
                ))}
              </div>
              <Textarea
                id={idAlasan}
                ref={kotakAlasan}
                value={alasan}
                onChange={(e) => {
                  setAlasan(e.target.value);
                  if (galat) setGalat(null);
                }}
                rows={3}
                maxLength={300}
                aria-invalid={galat ? true : undefined}
                aria-describedby={galat ? `${idAlasan}-galat` : undefined}
                className="text-base md:text-base"
              />
              {galat && (
                <p
                  id={`${idAlasan}-galat`}
                  className="text-sm text-destructive"
                >
                  {galat}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={sibuk}
                  className={cn(
                    tombol,
                    "bg-destructive text-white hover:bg-destructive/90",
                  )}
                >
                  {sibuk ? "Menyimpan…" : "Tolak pendaftaran"}
                </button>
                <button
                  type="button"
                  onClick={batalTolak}
                  className={cn(
                    tombol,
                    "border bg-card font-medium hover:border-primary",
                  )}
                >
                  Batal
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={penuh || sibuk}
                onClick={() => void putuskan({ status: "disetujui" })}
                className={cn(
                  tombol,
                  "bg-primary text-primary-foreground hover:bg-primary/90",
                )}
              >
                {sibuk ? "Menyimpan…" : "Setujui"}
              </button>
              <button
                ref={tombolTolak}
                type="button"
                onClick={bukaTolak}
                className={cn(
                  tombol,
                  "border border-destructive/40 bg-card text-destructive hover:bg-destructive/10",
                )}
              >
                Tolak…
              </button>
            </div>
          )}
        </>
      )}
    </article>
  );
}
