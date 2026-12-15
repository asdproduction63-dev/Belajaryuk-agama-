"use client";

import {
  useId,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
  type RefCallback,
} from "react";
import { cn } from "@/lib/utils";

// Kotak centang persetujuan yang mengunci tombol kirim. Tombol tidak memakai atribut
// disabled (yang membuatnya tak bisa difokus dan tanpa penjelasan), melainkan aria-disabled:
// tetap bisa dijangkau keyboard/pembaca layar, menjelaskan alasannya, dan bila ditekan saat
// terkunci, fokus dipindah ke kotak centang.
export function PersetujuanKirim({
  setuju,
  pernyataan,
  inputProps,
  galat,
  teksTombol,
  type = "submit",
  onKirim,
  sibuk = false,
  teksSibuk,
}: {
  setuju: boolean;
  pernyataan: ReactNode;
  // Dari react-hook-form register(), atau checked/onChange biasa.
  inputProps: InputHTMLAttributes<HTMLInputElement> & {
    ref?: RefCallback<HTMLInputElement>;
  };
  galat?: string;
  teksTombol: string;
  type?: "submit" | "button";
  onKirim?: () => void;
  sibuk?: boolean;
  teksSibuk?: string;
}) {
  const id = useId();
  const kotak = useRef<HTMLInputElement | null>(null);
  const { ref: refDariInput, ...sisaInput } = inputProps;
  const terkunci = !setuju || sibuk;

  function sambungRef(el: HTMLInputElement | null) {
    kotak.current = el;
    refDariInput?.(el);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="flex items-start gap-3 rounded-lg border bg-card p-4 has-checked:border-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
          <input
            type="checkbox"
            ref={sambungRef}
            className="mt-1 size-5 shrink-0 accent-primary focus-visible:outline-none"
            aria-invalid={galat ? true : undefined}
            aria-describedby={galat ? `${id}-galat` : undefined}
            {...sisaInput}
          />
          <span>{pernyataan}</span>
        </label>
        {galat && (
          <p id={`${id}-galat`} className="text-sm text-destructive">
            {galat}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <button
          type={type}
          aria-disabled={terkunci}
          aria-describedby={!setuju ? `${id}-kunci` : undefined}
          onClick={(e) => {
            if (terkunci) {
              e.preventDefault();
              if (!setuju) kotak.current?.focus();
              return;
            }
            onKirim?.();
          }}
          className={cn(
            "inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-lg px-6 text-lg font-semibold whitespace-nowrap focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:w-auto",
            terkunci
              ? "cursor-not-allowed bg-muted text-muted-foreground"
              : "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          {sibuk && teksSibuk ? teksSibuk : teksTombol}
        </button>
        {!setuju && (
          <p id={`${id}-kunci`} className="text-sm text-muted-foreground">
            Centang persetujuan di atas untuk mengaktifkan tombol ini.
          </p>
        )}
      </div>
    </div>
  );
}
