import type { Metadata } from "next";
import Link from "next/link";
import { HalamanLegal, Isian } from "@/components/legal/halaman-legal";
import { formatRupiah } from "@/lib/format";
import { TARIF_PER_KM_BAWAAN } from "@/lib/transport";
import { MENIT_BUKA_SEBELUM } from "@/lib/mulai-kelas";
import { MENIT_BOLEH_BATAL } from "@/lib/validasi/keputusan";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Aturan memakai Belajar Yuk: akun, pendaftaran kelas, biaya, pembayaran, dan pembatalan.",
};

// Angka di halaman ini diambil dari konstanta yang sama dengan aturan aplikasi, agar tidak
// berbeda dengan perilaku sebenarnya.
export default function HalamanSyaratKetentuan() {
  return (
    <HalamanLegal
      judul="Syarat & Ketentuan"
      pengantar={
        <p>
          Syarat ini mengatur pemakaian Belajar Yuk oleh murid, wali, ustad, dan
          admin lembaga. Dengan masuk dan memakai layanan ini, Anda menyetujui
          syarat di bawah serta{" "}
          <Link
            href="/kebijakan-privasi"
            className="text-primary underline underline-offset-4"
          >
            Kebijakan Privasi
          </Link>
          .
        </p>
      }
      bagian={[
        {
          id: "layanan",
          judul: "Tentang layanan",
          isi: (
            <p>
              Belajar Yuk adalah platform milik <Isian>NAMA LEMBAGA</Isian>{" "}
              untuk melihat mapel dan ustad, mendaftar kelas online atau kelas
              privat di rumah, serta mencatat tagihan dan pembayaran. Ustad
              mengajar di bawah koordinasi lembaga.
            </p>
          ),
        },
        {
          id: "akun",
          judul: "Akun",
          isi: (
            <ul>
              <li>
                Akun dibuat oleh admin lembaga. Belum ada pendaftaran akun
                mandiri.
              </li>
              <li>
                Password sementara dari admin wajib diganti saat pertama kali
                masuk. Jaga kerahasiaan password dan jangan meminjamkan akun.
              </li>
              <li>
                Data akun harus benar dan terbaru. Kabari admin bila nomor HP
                atau alamat berubah.
              </li>
              <li>
                Admin dapat menonaktifkan akun yang melanggar syarat ini atau
                sudah tidak dipakai. Akun nonaktif tidak bisa mendaftar kelas.
              </li>
            </ul>
          ),
        },
        {
          id: "pendaftaran",
          judul: "Pendaftaran kelas",
          isi: (
            <ul>
              <li>
                Setiap pendaftaran berstatus <strong>menunggu</strong> sampai
                ustad atau admin menyetujui atau menolaknya. Penolakan selalu
                disertai alasan.
              </li>
              <li>
                Kursi kelas terbatas. Pendaftaran bisa ditolak bila kelas sudah
                penuh atau sudah berakhir.
              </li>
              <li>
                Ustad dapat membatalkan keputusannya paling lama{" "}
                {MENIT_BOLEH_BATAL} menit setelah memutuskan. Setelah itu,
                perubahan hanya bisa dilakukan admin.
              </li>
              <li>
                Persetujuan tidak bisa dibatalkan bila murid sudah mengirim
                bukti bayar atau tagihannya lunas, kecuali diluruskan admin.
              </li>
            </ul>
          ),
        },
        {
          id: "biaya",
          judul: "Biaya",
          isi: (
            <>
              <ul>
                <li>
                  Tarif kelas per sesi ditetapkan untuk setiap ustad dan mapel,
                  dan tampil di katalog sebelum Anda mendaftar.
                </li>
                <li>
                  Kelas privat di rumah dikenai biaya transport: jarak garis
                  lurus di peta dari titik ustad ke titik rumah murid,
                  dibulatkan ke 0,1 km, dikali tarif per km yang ditetapkan
                  admin (saat ini bawaannya {formatRupiah(TARIF_PER_KM_BAWAAN)}{" "}
                  per km). Jarak jalan sebenarnya bisa lebih panjang.
                </li>
                <li>
                  Tarif kelas dan biaya transport dikunci saat Anda mendaftar.
                  Perubahan tarif sesudahnya tidak mengubah tagihan pendaftaran
                  yang sudah dikirim.
                </li>
              </ul>
              <p>
                Pastikan titik rumah di peta sudah benar sebelum mendaftar,
                karena biaya transport dihitung dari titik tersebut.
              </p>
            </>
          ),
        },
        {
          id: "pembayaran",
          judul: "Pembayaran",
          isi: (
            <ul>
              <li>
                Tagihan muncul di halaman Kelas Saya setelah pendaftaran
                disetujui: biaya kelas, ditambah biaya transport untuk kelas di
                rumah.
              </li>
              <li>
                Pembayaran ditransfer ke{" "}
                <Isian>
                  NAMA BANK, NOMOR REKENING, DAN NAMA PEMILIK REKENING LEMBAGA
                </Isian>
                , paling lambat <Isian>BATAS WAKTU PEMBAYARAN</Isian>.
              </li>
              <li>
                Setelah transfer, unggah foto atau PDF bukti transfer. Admin
                memeriksa bukti lalu menandai tagihan lunas, atau menolaknya
                dengan alasan sehingga Anda bisa mengunggah ulang.
              </li>
              <li>
                Pembayaran tunai langsung ke lembaga dicatat lunas oleh admin.
              </li>
            </ul>
          ),
        },
        {
          id: "pembatalan",
          judul: "Pembatalan dan pengembalian dana",
          isi: (
            <>
              <p>
                <Isian>
                  ATURAN PEMBATALAN OLEH MURID, BATAS WAKTUNYA, DAN BESAR DANA
                  YANG DIKEMBALIKAN
                </Isian>
              </p>
              <p>
                <Isian>
                  ATURAN BILA USTAD BERHALANGAN ATAU KELAS DIBATALKAN LEMBAGA,
                  MISALNYA DIJADWAL ULANG ATAU DANA DIKEMBALIKAN PENUH
                </Isian>
              </p>
            </>
          ),
        },
        {
          id: "kelas-online",
          judul: "Kelas online",
          isi: (
            <p>
              Kelas online berlangsung di ruang kelas Belajar Yuk atau di Zoom
              dan Google Meet, sesuai pilihan lembaga untuk setiap kelas. Ruang
              kelas Belajar Yuk terbuka {MENIT_BUKA_SEBELUM} menit sebelum
              jadwal sampai kelas berakhir, hanya untuk ustad pengampu dan murid
              yang pendaftarannya disetujui. Tautan Zoom atau Google Meet hanya
              ditampilkan kepada murid yang disetujui selama kelas belum
              berakhir. Tautan dan ruang kelas khusus untuk Anda dan tidak boleh
              dibagikan ke orang lain.
            </p>
          ),
        },
        {
          id: "kelas-rumah",
          judul: "Kelas privat di rumah",
          isi: (
            <p>
              Murid atau wali memastikan ada orang dewasa di rumah selama kelas
              berlangsung, dan memberi kabar kepada admin bila jadwal perlu
              diubah. <Isian>ATURAN TAMBAHAN KELAS DI RUMAH BILA ADA</Isian>
            </p>
          ),
        },
        {
          id: "perilaku",
          judul: "Adab dan larangan",
          isi: (
            <ul>
              <li>
                Saling menghormati antara murid, wali, ustad, dan pengelola.
              </li>
              <li>
                Tidak memakai akun orang lain, mencoba membuka data yang bukan
                hak Anda, atau mengganggu jalannya layanan.
              </li>
              <li>
                Tidak merekam atau menyebarkan isi kelas tanpa izin ustad.
              </li>
            </ul>
          ),
        },
        {
          id: "tanggung-jawab",
          judul: "Batas tanggung jawab",
          isi: (
            <p>
              Kami berusaha agar layanan selalu bisa dipakai, tetapi gangguan
              teknis, gangguan jaringan, atau gangguan pada platform pihak
              ketiga seperti Zoom dan Google Meet bisa terjadi. Kelas yang
              terganggu karena hal tersebut diatur menurut bagian Pembatalan dan
              pengembalian dana.
            </p>
          ),
        },
        {
          id: "hukum",
          judul: "Hukum yang berlaku",
          isi: (
            <p>
              Syarat ini tunduk pada hukum Republik Indonesia. Perselisihan
              diselesaikan lebih dulu secara musyawarah bersama pengelola
              lembaga.
            </p>
          ),
        },
        {
          id: "kontak",
          judul: "Kontak dan perubahan syarat",
          isi: (
            <p>
              Pertanyaan tentang syarat ini dapat dikirim ke{" "}
              <Isian>EMAIL ATAU NOMOR WHATSAPP ADMIN</Isian>. Bila syarat
              berubah, tanggal berlaku di bagian atas halaman akan diperbarui.
            </p>
          ),
        },
      ]}
    />
  );
}
