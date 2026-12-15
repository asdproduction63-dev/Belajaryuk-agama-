"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Aksi = "status" | "hapus";

// Aksi di halaman ubah kelas: tandai selesai / buka lagi (PATCH /api/admin/kelas/:id/status)
// dan hapus kelas yang belum pernah didaftari (DELETE /api/admin/kelas/:id), dengan konfirmasi
// di halaman.
export function AksiKelas({
  kelasId,
  judul,
  selesai,
  bisaDibukaLagi,
  jumlahPendaftaran,
}: {
  kelasId: string;
  judul: string;
  selesai: boolean;
  // Kelas yang ditandai selesai dan waktunya belum lewat.
  bisaDibukaLagi: boolean;
  jumlahPendaftaran: number;
}) {
  const router = useRouter();
  const [mengirim, setMengirim] = useState<Aksi | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

  async function kirim(aksi: Aksi) {
    setGalat(null);
    setMengirim(aksi);
    try {
      const res = await fetch(
        aksi === "status"
          ? `/api/admin/kelas/${kelasId}/status`
          : `/api/admin/kelas/${kelasId}`,
        aksi === "status"
          ? {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ selesai: !selesai }),
            }
          : { method: "DELETE" },
      );
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as {
          error?: { pesan?: string };
        } | null;
        setGalat(
          res.status === 401 || res.status === 403
            ? "Masuk dengan akun admin untuk menyimpan."
            : (json?.error?.pesan ?? "Perubahan belum tersimpan. Coba lagi."),
        );
        setKonfirmasiHapus(false);
        return;
      }
      if (aksi === "hapus") {
        router.push("/panel-admin/kelas");
      }
      router.refresh();
    } catch {
      setGalat("Tidak terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setMengirim(null);
    }
  }

  const tombolSekunder =
    "inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary disabled:opacity-60";

  return (
    <section
      aria-labelledby="judul-aksi-kelas"
      className="mt-10 rounded-xl border bg-card p-4 sm:p-6"
    >
      <h2
        id="judul-aksi-kelas"
        className="font-sans text-xl font-semibold text-foreground"
      >
        Status kelas
      </h2>
      <div role="alert" className="empty:hidden">
        {galat && (
          <p className="mt-3 rounded-lg bg-destructive/10 px-4 py-3 text-destructive">
            {galat}
          </p>
        )}
      </div>

      {selesai ? (
        <p className="mt-2 text-muted-foreground">
          {bisaDibukaLagi
            ? "Kelas ini ditandai selesai: tidak menerima pendaftaran dan tautannya tidak dibagikan. Buka lagi bila masih akan berlangsung."
            : "Waktu kelas ini sudah lewat, jadi tidak bisa dibuka lagi."}
        </p>
      ) : (
        <p className="mt-2 text-muted-foreground">
          Tandai selesai bila kelas batal atau sudah berakhir lebih awal. Kelas
          yang selesai tidak menerima pendaftaran dan tidak bisa diubah.
        </p>
      )}
      {(!selesai || bisaDibukaLagi) && (
        <button
          type="button"
          onClick={() => kirim("status")}
          disabled={mengirim !== null}
          className={`mt-3 ${tombolSekunder}`}
        >
          {mengirim === "status"
            ? "Menyimpan…"
            : selesai
              ? "Buka lagi"
              : "Tandai selesai"}
        </button>
      )}

      <div className="mt-6 border-t pt-5">
        <h3 className="font-sans text-lg font-semibold text-foreground">
          Hapus kelas
        </h3>
        <p className="mt-1 text-muted-foreground">
          {jumlahPendaftaran > 0
            ? `Kelas ini sudah punya ${jumlahPendaftaran} pendaftaran, jadi tidak bisa dihapus. Tandai selesai saja.`
            : "Hanya untuk kelas yang salah buat dan belum pernah didaftari. Kelas yang dihapus tidak bisa dikembalikan."}
        </p>
        {jumlahPendaftaran === 0 &&
          (konfirmasiHapus ? (
            <div className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
              <p className="font-medium">
                Hapus kelas &ldquo;{judul}&rdquo;? Ini tidak bisa dibatalkan.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => kirim("hapus")}
                  disabled={mengirim !== null}
                  className="inline-flex min-h-11 items-center rounded-lg bg-destructive px-4 font-semibold text-white hover:bg-destructive/90 disabled:opacity-60"
                >
                  {mengirim === "hapus" ? "Menghapus…" : "Ya, hapus kelas"}
                </button>
                <button
                  type="button"
                  onClick={() => setKonfirmasiHapus(false)}
                  disabled={mengirim !== null}
                  className={tombolSekunder}
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setGalat(null);
                setKonfirmasiHapus(true);
              }}
              className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-destructive/60 bg-card px-4 font-medium text-destructive hover:bg-destructive/10"
            >
              Hapus kelas
            </button>
          ))}
      </div>
    </section>
  );
}
