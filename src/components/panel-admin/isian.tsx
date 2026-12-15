"use client";

import { useId } from "react";

export const kelasInput =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-invalid:border-destructive";

// Label + isian + keterangan + pesan galat yang terhubung lewat id (untuk pembaca layar).
export function Isian({
  label,
  wajib = false,
  keterangan,
  galat,
  children,
}: {
  label: string;
  wajib?: boolean;
  keterangan?: string;
  galat?: string;
  children: (p: {
    id: string;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
  }) => React.ReactNode;
}) {
  const id = useId();
  const idKet = `${id}-ket`;
  const idGalat = `${id}-galat`;
  const keDesc = [keterangan && idKet, galat && idGalat]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
        {wajib && <span className="text-muted-foreground"> (wajib)</span>}
      </label>
      {children({
        id,
        "aria-invalid": galat ? true : undefined,
        "aria-describedby": keDesc || undefined,
      })}
      {keterangan && (
        <p id={idKet} className="text-sm text-muted-foreground">
          {keterangan}
        </p>
      )}
      {galat && (
        <p id={idGalat} className="text-sm text-destructive">
          {galat}
        </p>
      )}
    </div>
  );
}
