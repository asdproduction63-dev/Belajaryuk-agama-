# Arah desain Belajar Yuk

Dial: ENERGY 3 / RHYTHM 2 / MOTION 2

Dibaca sebagai: aplikasi belajar agama untuk murid (termasuk lansia), ustad, dan admin, dengan
nuansa hidup dan berani tapi tidak ribet. Arah dipilih pemilik produk: "hidup & berani".

## Identitas

- **Palet** dari logo: navy `#12234a` / `#1b2f57` (warna utama dan pita header), emas `#ebc15a`
  (satu aksen: penanda aktif, tombol utama di atas navy, angka yang menuntut tindakan),
  biru langit `#e4f2fb` (permukaan sekunder), latar gading `#faf8f3`.
- **Huruf**: Fredoka untuk judul (membulat seperti huruf logo), Plus Jakarta Sans untuk teks
  (lebar dan jelas di HP), Amiri untuk nama Arab mapel.
- **Motif**: pita navy kepala halaman yang berakhir dengan lengkung, plus garis lengkung
  emas ke biru di bawah judul. Keduanya diambil dari garis di bawah kata "Yuk" pada logo.

## Aturan

- Setiap halaman dibuka dengan `KepalaHalaman` (`src/components/kepala-halaman.tsx`): satu
  gerakan berani per halaman. Isi di bawahnya tenang: kartu putih, garis tipis, latar gading.
- Satu titik fokus per layar: pencarian di Katalog, kartu "Pendaftaran menunggu" di Ringkasan
  admin, tombol emas di kepala halaman panel.
- Kartu mapel diwarnai per kelompok (`kelompokMapel` di `kartu-mapel.tsx`): Al-Qur'an emas
  muda, Bahasa biru langit, Ilmu agama navy muda, mapel baru yang belum dikelompokkan abu
  netral. Nama kelompok selalu ditulis, jadi warna bukan satu-satunya penanda.
- Bayangan hanya saat kartu yang bisa diklik disentuh (`.kartu-angkat`), bukan bawaan.
- Gerak: isi kepala halaman naik sekali saat dibuka, daftar kartu menyusul berurutan, hover
  mengangkat kartu. Tanpa loop. Semua mati di `prefers-reduced-motion`.
- Tema terang saja: pengguna banyak lansia, dan identitas logo bertumpu pada navy di atas
  gading. Blok `.dark` di `globals.css` adalah sisa shadcn dan tidak dipakai.
- Target sentuh minimal 44px, teks dasar 17px.
