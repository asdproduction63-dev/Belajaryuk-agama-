import type { ReactNode } from "react";
import { KepalaHalaman } from "@/components/kepala-halaman";

export type BagianLegal = { id: string; judul: string; isi: ReactNode };

// Isian yang wajib dilengkapi pengelola sebelum halaman dipakai resmi. Ditandai terlihat agar
// tidak terbaca sebagai teks final.
export function Isian({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded bg-accent/40 px-1 font-medium text-foreground">
      [{children}]
    </mark>
  );
}

// Kerangka halaman Syarat & Ketentuan dan Kebijakan Privasi: judul, tanggal berlaku, catatan
// draf, daftar isi bertaut, lalu bagian bernomor.
export function HalamanLegal({
  judul,
  pengantar,
  bagian,
}: {
  judul: string;
  pengantar: ReactNode;
  bagian: BagianLegal[];
}) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <KepalaHalaman
        judul={judul}
        deskripsi={
          <>
            Berlaku sejak{" "}
            <mark className="rounded bg-accent px-1 font-medium text-accent-foreground">
              [TANGGAL BERLAKU]
            </mark>
          </>
        }
      />
      <p className="rounded-lg bg-muted px-4 py-3 text-sm">
        Draf dari tim pengembang. Bagian bertanda kurung siku berwarna emas
        wajib dilengkapi pengelola lembaga, dan sebaiknya seluruh isi ditinjau
        orang yang paham hukum sebelum halaman ini dipakai resmi.
      </p>
      <div className="mt-6 text-lg leading-relaxed">{pengantar}</div>

      <nav aria-labelledby="judul-daftar-isi" className="mt-8 border-y py-5">
        <h2 id="judul-daftar-isi" className="text-lg font-semibold">
          Daftar isi
        </h2>
        <ol className="mt-2 grid gap-x-6 sm:grid-cols-2">
          {bagian.map((b, i) => (
            <li key={b.id}>
              <a
                href={`#${b.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-md text-primary underline-offset-4 hover:underline"
              >
                <span className="w-5 text-right tabular-nums text-muted-foreground">
                  {i + 1}.
                </span>
                {b.judul}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-10 space-y-10">
        {bagian.map((b, i) => (
          <section key={b.id} id={b.id} className="scroll-mt-6">
            <h2 className="text-2xl font-semibold text-primary">
              {i + 1}. {b.judul}
            </h2>
            <div className="mt-3 space-y-3 leading-relaxed [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
              {b.isi}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
