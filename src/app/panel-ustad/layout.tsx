import { NavPanel, type MenuPanel } from "@/components/panel/nav-panel";
import { AlatUjiPeran } from "@/components/panel/alat-uji-peran";

const menu: MenuPanel[] = [
  { href: "/panel-ustad", label: "Ringkasan" },
  { href: "/panel-ustad/murid", label: "Daftar murid", pendek: "Murid" },
  { href: "/panel-ustad/transport", label: "Transport" },
];

// Kerangka Panel Ustad: navigasi panel di atas, alat uji peran di bawah. Pemeriksaan akses
// dilakukan di tiap halaman (aksesPanelUstad), bukan di sini: layout tidak menghentikan
// halaman di bawahnya dirender.
export default function LayoutPanelUstad({
  children,
}: LayoutProps<"/panel-ustad">) {
  return (
    <>
      <NavPanel label="Panel Ustad" menu={menu} />
      <div className="flex flex-1 flex-col">{children}</div>
      <AlatUjiPeran bawaan="ustad" />
    </>
  );
}
