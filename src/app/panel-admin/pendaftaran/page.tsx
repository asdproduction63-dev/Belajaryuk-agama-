import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { KartuPendaftaranAdmin } from "@/components/panel-admin/kartu-pendaftaran-admin";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { pendaftaranMasukAdmin } from "@/lib/data/keputusan-pendaftaran";
import { cn } from "@/lib/utils";
import { skemaQueryPendaftaranAdmin } from "@/lib/validasi/keputusan";

export const metadata: Metadata = {
  title: "Pendaftaran · Panel Admin",
};

type Saring = ReturnType<typeof skemaQueryPendaftaranAdmin.parse>;

const pilihanStatus: { nilai: Saring["status"]; label: string }[] = [
  { nilai: "menunggu", label: "Menunggu" },
  { nilai: "disetujui", label: "Disetujui" },
  { nilai: "ditolak", label: "Ditolak" },
  { nilai: "semua", label: "Semua" },
];

const pilihanCara: { nilai: Saring["cara"]; label: string }[] = [
  { nilai: "semua", label: "Semua cara" },
  { nilai: "rumah", label: "Datang ke rumah" },
  { nilai: "online", label: "Online" },
];

export default function HalamanPendaftaranAdmin({
  searchParams,
}: PageProps<"/panel-admin/pendaftaran">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiPendaftaranAdmin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function tautanSaring(saring: Saring, ubah: Partial<Saring>) {
  const s = { ...saring, ...ubah };
  const q = new URLSearchParams();
  if (s.status !== "menunggu") q.set("status", s.status);
  if (s.cara !== "semua") q.set("cara", s.cara);
  if (s.cari) q.set("cari", s.cari);
  const teks = q.toString();
  return `/panel-admin/pendaftaran${teks ? `?${teks}` : ""}`;
}

async function IsiPendaftaranAdmin({
  searchParams,
}: {
  searchParams: PageProps<"/panel-admin/pendaftaran">["searchParams"];
}) {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const sp = await searchParams;
  const satu = (v: string | string[] | undefined) =>
    typeof v === "string" ? v : undefined;
  const saring = skemaQueryPendaftaranAdmin.parse({
    status: satu(sp.status),
    cara: satu(sp.cara),
    cari: satu(sp.cari) || undefined,
  });
  const data = await pendaftaranMasukAdmin(saring);

  return (
    <>
      <p className="font-medium text-muted-foreground">Panel Admin</p>
      <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
        Pendaftaran
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
        Setujui murid agar mendapat akses ke kelas, atau tolak dengan alasan.
        Untuk kelas yang didatangi ustad ke rumah, periksa biaya transportnya
        sebelum menyetujui.
      </p>

      <div className="mt-6 space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <nav aria-label="Saring status" className="flex flex-wrap gap-2">
          {pilihanStatus.map((p) => (
            <Link
              key={p.nilai}
              href={tautanSaring(saring, { status: p.nilai })}
              aria-current={saring.status === p.nilai ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg border px-4 font-medium hover:bg-muted",
                saring.status === p.nilai &&
                  "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Saring cara belajar" className="flex flex-wrap gap-2">
          {pilihanCara.map((p) => (
            <Link
              key={p.nilai}
              href={tautanSaring(saring, { cara: p.nilai })}
              aria-current={saring.cara === p.nilai ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted",
                saring.cara === p.nilai &&
                  "border-primary text-primary underline decoration-2 underline-offset-4",
              )}
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <form action="/panel-admin/pendaftaran" className="flex gap-2">
          {saring.status !== "menunggu" && (
            <input type="hidden" name="status" value={saring.status} />
          )}
          {saring.cara !== "semua" && (
            <input type="hidden" name="cara" value={saring.cara} />
          )}
          <label htmlFor="cari-pendaftaran" className="sr-only">
            Cari nama murid, ustad, atau judul kelas
          </label>
          <input
            id="cari-pendaftaran"
            name="cari"
            defaultValue={saring.cari ?? ""}
            placeholder="Cari nama murid, ustad, atau kelas"
            className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-lg border border-primary px-4 font-semibold text-primary hover:bg-primary/5"
          >
            Cari
          </button>
        </form>
      </div>

      <p className="mt-6 text-muted-foreground" aria-live="polite">
        {data.length} pendaftaran ditampilkan
        {data.length === 200 ? " (200 teratas)" : ""}.
      </p>
      {data.length === 0 ? (
        <div className="mt-3 rounded-xl border bg-card p-5">
          <p className="font-medium">
            {saring.status === "menunggu" && !saring.cari
              ? "Tidak ada pendaftaran yang menunggu keputusan."
              : "Tidak ada pendaftaran yang cocok dengan saringan ini."}
          </p>
          <p className="mt-1 text-muted-foreground">
            Pendaftaran baru dari murid akan muncul di sini.
          </p>
        </div>
      ) : (
        <ul className="mt-3 space-y-4">
          {data.map((p) => (
            <li key={p.id}>
              <KartuPendaftaranAdmin data={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
