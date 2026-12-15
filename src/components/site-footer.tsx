import Link from "next/link";

const kelasTautan =
  "inline-flex min-h-11 items-center rounded-md px-2 text-primary underline-offset-4 hover:underline";

// Footer kecil: hanya tautan yang memang ada. Nama lembaga ditulis sebagai teks biasa.
export function SiteFooter() {
  return (
    <footer className="mt-12 border-t bg-muted/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-6">
        <p className="font-heading text-base font-medium text-primary">
          Belajar Yuk
        </p>
        <nav aria-label="Tautan kebijakan">
          <ul className="-mx-2 flex flex-wrap">
            <li>
              <Link href="/syarat-ketentuan" className={kelasTautan}>
                Syarat & Ketentuan
              </Link>
            </li>
            <li>
              <Link href="/kebijakan-privasi" className={kelasTautan}>
                Kebijakan Privasi
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
