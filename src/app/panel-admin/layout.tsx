import { NavPanel, type MenuPanel } from "@/components/panel/nav-panel";
import { AlatUjiPeran } from "@/components/panel/alat-uji-peran";

// Menu bertambah seiring halaman admin dibuat; hanya halaman yang sudah ada yang dicantumkan.
const menu: MenuPanel[] = [
  { href: "/panel-admin", label: "Ringkasan" },
  { href: "/panel-admin/pendaftaran", label: "Pendaftaran" },
  { href: "/panel-admin/rekap", label: "Rekap" },
  { href: "/panel-admin/ustad", label: "Ustad & tarif", pendek: "Ustad" },
  { href: "/panel-admin/murid", label: "Murid" },
  { href: "/panel-admin/kelas", label: "Kelas" },
  { href: "/panel-admin/mapel", label: "Mapel" },
  {
    href: "/panel-admin/pengaturan",
    label: "Tarif transport",
    pendek: "Tarif",
  },
];

// Kerangka Panel Admin: navigasi panel di atas, alat uji peran di bawah. Pemeriksaan akses
// dilakukan di tiap halaman (aksesPanelAdmin), bukan di sini: layout tidak menghentikan
// halaman di bawahnya dirender.
export default function LayoutPanelAdmin({
  children,
}: LayoutProps<"/panel-admin">) {
  return (
    <>
      <NavPanel label="Panel Admin" menu={menu} />
      <div className="flex flex-1 flex-col">{children}</div>
      <AlatUjiPeran bawaan="admin" />
    </>
  );
}
