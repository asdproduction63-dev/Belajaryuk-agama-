import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { berandaPeran, tujuanSetelahMasuk } from "@/lib/tujuan-masuk";

// Redirect rute sesuai peran. Pengunjung tanpa sesi diarahkan ke halaman masuk dari halaman
// khusus peran. Proxy hanya memudahkan navigasi; setiap halaman dan API tetap memeriksa
// akses sendiri.

// Halaman yang hanya untuk satu peran.
const pemilikRute: { awalan: string; peran: string }[] = [
  { awalan: "/panel-admin", peran: "admin" },
  { awalan: "/panel-ustad", peran: "ustad" },
  { awalan: "/kelas-saya", peran: "murid" },
];

// Halaman untuk murid/calon murid (melihat dan membeli kelas). Admin tidak membukanya.
const halamanPembeli = ["/katalog", "/jadwal", "/peta-transport", "/kelas"];

function cocok(pathname: string, awalan: string) {
  return pathname === awalan || pathname.startsWith(`${awalan}/`);
}

function ke(request: NextRequest, tujuan: string) {
  return NextResponse.redirect(new URL(tujuan, request.url));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Tanpa cookie sesi tidak perlu bertanya ke database.
  if (!getSessionCookie(request)) {
    if (
      pathname === "/akun/ganti-password" ||
      pemilikRute.some((r) => cocok(pathname, r.awalan))
    ) {
      return ke(request, `/masuk?ke=${encodeURIComponent(pathname)}`);
    }
    return NextResponse.next();
  }

  const sesi = await auth.api.getSession({ headers: request.headers });
  if (!sesi) return NextResponse.next(); // cookie kedaluwarsa: diperlakukan sebagai tamu
  const user = sesi.user as { role?: string; wajibGantiPassword?: boolean };
  const peran = user.role ?? "murid";

  if (pathname === "/masuk") {
    return ke(
      request,
      user.wajibGantiPassword
        ? "/akun/ganti-password"
        : tujuanSetelahMasuk(peran, request.nextUrl.searchParams.get("ke")),
    );
  }

  // Admin hanya mengelola: halaman untuk membeli kelas diarahkan ke Panel Admin.
  if (
    peran === "admin" &&
    halamanPembeli.some((awalan) => cocok(pathname, awalan))
  ) {
    return ke(
      request,
      user.wajibGantiPassword ? "/akun/ganti-password" : "/panel-admin",
    );
  }

  const rute = pemilikRute.find((r) => cocok(pathname, r.awalan));
  if (!rute) return NextResponse.next();

  // Password awal dari admin harus diganti sebelum membuka halaman peran mana pun.
  if (user.wajibGantiPassword) return ke(request, "/akun/ganti-password");

  if (rute.peran !== peran) {
    return ke(request, berandaPeran[peran] ?? "/katalog");
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/masuk",
    "/akun/ganti-password",
    "/panel-admin/:path*",
    "/panel-ustad/:path*",
    "/kelas-saya/:path*",
    "/katalog/:path*",
    "/jadwal/:path*",
    "/peta-transport/:path*",
    "/kelas/:path*",
  ],
};
