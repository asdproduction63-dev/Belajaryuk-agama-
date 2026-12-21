import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Gambar pratinjau saat link Belajar Yuk dibagikan (WhatsApp, Telegram, Facebook, X).
// Dibuat sekali saat build. Halaman lain mewarisi gambar ini dari root.
export const alt =
  "Belajar Yuk: belajar agama bersama ustad, online atau di rumah";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(
    join(process.cwd(), "public/brand/logo-gelap.png"),
  );
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#12234a",
        color: "#f4f1e8",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse butuh <img> biasa */}
      <img src={logoSrc} width={720} height={172} alt="" />
      <div
        style={{
          marginTop: 56,
          fontSize: 44,
          fontWeight: 600,
          textAlign: "center",
          maxWidth: 1100,
          lineHeight: 1.25,
        }}
      >
        Belajar agama bersama ustad, online atau di rumah
      </div>
      <div
        style={{
          marginTop: 24,
          fontSize: 30,
          color: "#ebc15a",
        }}
      >
        Tajwid · Tahsin · Tahfidz · Fiqh · Bahasa Arab
      </div>
    </div>,
    size,
  );
}
