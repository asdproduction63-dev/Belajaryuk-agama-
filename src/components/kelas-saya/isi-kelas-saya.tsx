import Link from "next/link";
import { KelasSayaView } from "@/components/kelas-saya/kelas-saya-view";
import { pendaftaranMurid } from "@/lib/data/pendaftaran";
import { penggunaSaatIni } from "@/lib/sesi";

// Memuat pendaftaran milik murid yang masuk (data pribadi, tidak di-cache). Halaman
// /kelas-saya sudah dijaga proxy untuk murid; pemeriksaan di sini lapis kedua.
export async function IsiKelasSaya({
  tampilan,
}: {
  tampilan: "aktif" | "riwayat";
}) {
  const pengguna = await penggunaSaatIni();
  if (!pengguna?.muridId || pengguna.peran !== "murid") {
    return (
      <div className="mt-8 rounded-xl border bg-card p-6">
        <h2 className="text-2xl font-semibold">Halaman ini untuk akun murid</h2>
        <p className="mt-2 text-muted-foreground">
          Masuk dengan akun murid untuk melihat kelas dan tagihan Anda.
        </p>
        <Link
          href={`/masuk?ke=${encodeURIComponent(tampilan === "riwayat" ? "/kelas-saya/riwayat" : "/kelas-saya")}`}
          className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Masuk
        </Link>
      </div>
    );
  }
  const daftar = await pendaftaranMurid(pengguna.muridId);
  return <KelasSayaView daftar={daftar} tampilan={tampilan} />;
}
