import Image from "next/image";
import Link from "next/link";

const kelasTautan =
  "inline-flex min-h-11 items-center rounded-md px-2 text-header-foreground/85 underline-offset-4 hover:text-header-foreground hover:underline hover:decoration-accent";

// Footer navy menutup halaman, sepasang dengan header. Hanya tautan yang memang ada.
export function SiteFooter() {
  return (
    <footer className="mt-20 bg-header text-header-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-6">
        <Image
          src="/brand/logo-gelap.png"
          alt="Belajar Yuk"
          width={720}
          height={172}
          className="h-8 w-auto self-start sm:self-auto"
        />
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
