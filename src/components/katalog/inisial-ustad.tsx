import { cn } from "@/lib/utils";

export function inisial(nama: string) {
  return nama
    .split(" ")
    .filter((k) => k !== "Ustad" && k !== "Ustadzah")
    .map((k) => k[0])
    .join("")
    .slice(0, 2);
}

// Pengganti foto ustad sampai unggah foto tersedia. Di atas pita navy (gelap) memakai emas
// agar tidak tenggelam; di kartu memakai navy.
export function InisialUstad({
  nama,
  besar = false,
  gelap = false,
}: {
  nama: string;
  besar?: boolean;
  gelap?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-heading font-semibold",
        gelap
          ? "bg-accent text-accent-foreground"
          : "bg-primary text-primary-foreground ring-4 ring-secondary",
        besar ? "size-20 text-2xl sm:size-24 sm:text-3xl" : "size-14 text-xl",
      )}
    >
      {inisial(nama)}
    </div>
  );
}
