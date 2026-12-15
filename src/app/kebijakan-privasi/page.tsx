import type { Metadata } from "next";
import Link from "next/link";
import { HalamanLegal, Isian } from "@/components/legal/halaman-legal";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Data apa yang disimpan Belajar Yuk, untuk apa, siapa yang bisa melihatnya, dan hak Anda atas data tersebut.",
};

// Isi mengikuti data yang benar-benar disimpan aplikasi (src/db/schema.ts) dan aturan akses
// di API. Bila ada kolom atau layanan pihak ketiga baru, perbarui halaman ini.
export default function HalamanKebijakanPrivasi() {
  return (
    <HalamanLegal
      judul="Kebijakan Privasi"
      pengantar={
        <p>
          Halaman ini menjelaskan data pribadi apa yang disimpan Belajar Yuk,
          untuk apa data itu dipakai, siapa yang bisa melihatnya, dan bagaimana
          Anda meminta data diubah atau dihapus. Kebijakan ini disusun dengan
          mengacu pada Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan
          Data Pribadi.
        </p>
      }
      bagian={[
        {
          id: "pengelola",
          judul: "Pengelola data",
          isi: (
            <p>
              Belajar Yuk dikelola oleh <Isian>NAMA LEMBAGA</Isian>, beralamat
              di <Isian>ALAMAT LEMBAGA</Isian>. Pertanyaan tentang data pribadi
              dapat dikirim ke <Isian>EMAIL ATAU NOMOR WHATSAPP ADMIN</Isian>.
            </p>
          ),
        },
        {
          id: "data-disimpan",
          judul: "Data yang kami simpan",
          isi: (
            <>
              <p>
                Akun dibuat oleh admin lembaga, jadi sebagian besar data diisi
                admin saat mendaftarkan Anda.
              </p>
              <ul>
                <li>
                  <strong>Akun:</strong> nama, email, nomor HP, dan peran
                  (murid, ustad, atau admin). Password tidak disimpan dalam
                  bentuk aslinya, melainkan sebagai hash yang tidak bisa dibaca
                  kembali.
                </li>
                <li>
                  <strong>Profil murid:</strong> alamat, wilayah, nama wali, dan
                  titik rumah di peta bila Anda menandainya untuk kelas di
                  rumah.
                </li>
                <li>
                  <strong>Profil ustad:</strong> bio singkat, alamat, wilayah,
                  titik lokasi berangkat, mapel yang diampu, dan tarif per sesi.
                </li>
                <li>
                  <strong>Pendaftaran kelas:</strong> kelas yang dipilih,
                  catatan untuk ustad, status pendaftaran, alasan bila ditolak,
                  tarif yang dikunci saat mendaftar, serta jarak dan biaya
                  transport untuk kelas di rumah.
                </li>
                <li>
                  <strong>Pembayaran:</strong> tagihan, status bayar, berkas
                  bukti transfer yang Anda unggah (JPG, PNG, WEBP, atau PDF,
                  paling besar 2 MB) beserta catatannya, serta alasan bila bukti
                  ditolak admin.
                </li>
                <li>
                  <strong>Sesi masuk:</strong> alamat IP dan jenis browser saat
                  Anda masuk. Sesi berlaku 7 hari, lalu Anda perlu masuk lagi.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "kegunaan",
          judul: "Untuk apa data dipakai",
          isi: (
            <ul>
              <li>Menampilkan kelas, jadwal, dan pendaftaran Anda.</li>
              <li>
                Membantu ustad dan admin memutuskan pendaftaran serta
                menghubungi Anda bila perlu.
              </li>
              <li>
                Menghitung biaya transport kelas di rumah dari jarak titik ustad
                ke titik rumah murid.
              </li>
              <li>Mencatat tagihan dan memeriksa bukti pembayaran.</li>
              <li>Menjaga keamanan akun dan sesi masuk.</li>
            </ul>
          ),
        },
        {
          id: "akses",
          judul: "Siapa yang bisa melihat data Anda",
          isi: (
            <ul>
              <li>
                <strong>Admin lembaga</strong> dapat melihat dan mengelola
                seluruh data untuk keperluan administrasi.
              </li>
              <li>
                <strong>Ustad</strong> hanya melihat murid yang mendaftar ke
                kelasnya. Titik rumah murid hanya terlihat oleh admin, ustad
                kelas tersebut, dan murid itu sendiri.
              </li>
              <li>
                <strong>Berkas bukti bayar</strong> hanya dapat dibuka oleh
                admin dan murid pemilik tagihan. Ustad tidak melihat berkas ini.
              </li>
              <li>
                <strong>Pengunjung umum</strong> hanya melihat katalog: nama
                ustad, bio, mapel, wilayah, tarif, dan jadwal kelas. Email,
                nomor HP, dan alamat lengkap tidak ditampilkan di katalog.
              </li>
            </ul>
          ),
        },
        {
          id: "pihak-ketiga",
          judul: "Layanan pihak ketiga",
          isi: (
            <>
              <p>
                Kami tidak menjual data Anda dan tidak memasang iklan atau alat
                pelacak analitik. Beberapa layanan luar tetap terlibat:
              </p>
              <ul>
                <li>
                  <strong>Penyimpanan data:</strong> database disimpan di
                  layanan cloud Neon. Aplikasi dijalankan di{" "}
                  <Isian>PENYEDIA HOSTING</Isian>.
                </li>
                <li>
                  <strong>Peta:</strong> gambar peta dimuat dari server
                  OpenStreetMap, sehingga server tersebut menerima alamat IP
                  browser Anda saat peta ditampilkan.
                </li>
                <li>
                  <strong>Ruang kelas Belajar Yuk:</strong> video dan suara
                  dikirim lewat layanan Agora (agora.io), yang menerima alamat
                  IP dan nomor pengenal, bukan nama Anda. Kelas di ruang ini
                  tidak direkam. Kamera dan mikrofon hanya menyala bila Anda
                  mengizinkannya di browser.
                </li>
                <li>
                  <strong>Kelas online di luar web:</strong> sebagian kelas
                  berlangsung di Zoom atau Google Meet. Saat bergabung, Anda
                  tunduk pada kebijakan privasi platform tersebut.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "penyimpanan-browser",
          judul: "Cookie dan penyimpanan di browser",
          isi: (
            <p>
              Kami memakai satu cookie sesi agar Anda tetap masuk saat berpindah
              halaman. Cookie ini wajib agar akun bisa dipakai dan tidak dipakai
              untuk melacak Anda di situs lain. Selama tahap uji coba, beberapa
              halaman juga menyimpan data contoh di penyimpanan lokal browser
              Anda. Data itu tidak dikirim ke server dan hilang bila Anda
              menghapus data situs di browser.
            </p>
          ),
        },
        {
          id: "lama-penyimpanan",
          judul: "Berapa lama data disimpan",
          isi: (
            <p>
              Data akun, pendaftaran, dan pembayaran disimpan selama akun Anda
              aktif. Akun yang belum pernah mendaftar kelas dapat dihapus
              seluruhnya oleh admin. Akun yang sudah punya riwayat pendaftaran
              dinonaktifkan, dan riwayat pendaftaran serta pembayarannya
              disimpan untuk pembukuan lembaga selama{" "}
              <Isian>JANGKA WAKTU PENYIMPANAN RIWAYAT</Isian>, lalu dihapus.
            </p>
          ),
        },
        {
          id: "hak-anda",
          judul: "Hak Anda",
          isi: (
            <>
              <p>Sesuai UU Pelindungan Data Pribadi, Anda berhak untuk:</p>
              <ul>
                <li>meminta salinan data pribadi Anda;</li>
                <li>memperbaiki data yang keliru atau sudah berubah;</li>
                <li>meminta akun dan data Anda dihapus;</li>
                <li>
                  menarik persetujuan pemakaian data, dengan konsekuensi akun
                  tidak bisa dipakai lagi.
                </li>
              </ul>
              <p>
                Ajukan permintaan ke{" "}
                <Isian>EMAIL ATAU NOMOR WHATSAPP ADMIN</Isian>. Kami menanggapi
                paling lambat <Isian>JANGKA WAKTU TANGGAPAN</Isian>. Password
                dapat Anda ganti sendiri di halaman{" "}
                <Link
                  href="/akun/ganti-password"
                  className="text-primary underline underline-offset-4"
                >
                  Ganti password
                </Link>
                .
              </p>
            </>
          ),
        },
        {
          id: "anak",
          judul: "Murid di bawah umur",
          isi: (
            <p>
              Murid berusia di bawah 18 tahun didaftarkan oleh admin dengan
              sepengetahuan orang tua atau wali. Nama wali dicatat di profil
              murid, dan wali dapat mengajukan hak-hak di atas atas nama murid.
            </p>
          ),
        },
        {
          id: "perubahan",
          judul: "Perubahan kebijakan",
          isi: (
            <p>
              Bila kebijakan ini berubah, tanggal berlaku di bagian atas halaman
              akan diperbarui. Perubahan penting akan diberitahukan lewat admin
              lembaga.
            </p>
          ),
        },
      ]}
    />
  );
}
