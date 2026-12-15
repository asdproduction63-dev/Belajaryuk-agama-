import { cn } from "@/lib/utils";

export function inisial(nama: string) {
  return nama
    .split(" ")
    .filter((k) => k !== "Ustad" && k !== "Ustadzah")
    .map((k) => k[0])
    .join("")
    .slice(0, 2);
}

// Pengganti foto ustad sampai unggah foto tersedia.
export function InisialUstad({
  nama,
  besar = false,
}: {
  nama: string;
  besar?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-heading font-semibold text-secondary-foreground",
        besar ? "size-20 text-2xl" : "size-12 text-lg",
      )}
    >
      {inisial(nama)}
    </div>
  );
}
