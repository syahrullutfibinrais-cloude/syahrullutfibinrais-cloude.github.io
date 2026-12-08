# Kasir Warung: panduan pasang

Aplikasi kasir offline untuk warung dan UMKM. Isinya satu halaman web (PWA): sekali dibuka, aplikasi tersimpan di HP dan tetap jalan tanpa internet. Data disimpan di HP, lalu dikirim ke Google Spreadsheet saat ada internet. Kode dan cadangan data disimpan di GitHub.

## Isi folder

| File | Gunanya |
|---|---|
| `index.html` | Seluruh aplikasi (tampilan + logika) |
| `manifest.webmanifest`, `icon-*.png`, `icon.svg` | Supaya bisa dipasang di HP seperti aplikasi |
| `sw.js` | Menyimpan aplikasi di HP agar bisa dibuka offline |
| `apps-script/Code.gs` | Kode server untuk Google Spreadsheet |
| `PANDUAN.md` | Panduan ini |

## 1. Alamat aplikasi

Aplikasi sudah terpasang di GitHub Pages:

**https://syahrullutfibinrais-cloude.github.io/kasir-warung/**

File-nya ada di folder `kasir-warung/` pada repository `syahrullutfibinrais-cloude.github.io`. Untuk memperbarui aplikasi, ganti file di folder itu.

> Jangan menaruh kunci rahasia atau token apa pun di repository publik ini. Kunci dan token hanya diisi di aplikasi (menu Akun) dan di Apps Script.

## 2. Pasang di HP

1. Buka link GitHub Pages tadi di Chrome Android.
2. Ketuk menu ⋮ lalu **Tambahkan ke layar utama** / **Instal aplikasi**, atau tombol *Pasang aplikasi di HP* di menu Akun.
3. Masuk dengan akun awal: pengguna `admin`, sandi `admin123`. **Langsung ganti sandi** di menu Akun.

## 3. Hubungkan ke Google Spreadsheet

1. Buat Google Spreadsheet baru.
2. Buka **Ekstensi → Apps Script**, hapus isinya, lalu tempel isi `apps-script/Code.gs`.
3. Ganti `KUNCI_RAHASIA` dengan kata unik Anda, misalnya `warungberkah-7319`.
4. Klik **Terapkan → Deployment baru → Aplikasi web**. Isi *Jalankan sebagai*: Saya, dan *Yang memiliki akses*: Siapa saja. Klik Terapkan dan izinkan akses.
5. Salin URL yang berakhiran `/exec`.
6. Di aplikasi, buka **Akun → Google Spreadsheet**. Tempel URL tadi, isi kunci rahasia yang sama, lalu ketuk **Sinkron sekarang**.

Sheet yang dibuat otomatis: **Produk, Transaksi, DetailTransaksi, Pelanggan, StokMasuk, StokOpname, TutupKasir**. Foto produk masuk ke folder Google Drive *Foto Produk Kasir Warung*; linknya tersimpan di kolom `foto_url`.

**Isi produk dari laptop:** isi sheet *Produk* (kolom `nama`, `kategori`, `barcode`, `harga_modal`, `harga_jual`, `stok`, `stok_min`; kolom `id` boleh kosong), lalu di aplikasi ketuk **Ambil produk**.

Sinkron berjalan otomatis setiap 3 menit dan setiap kali HP kembali online.

## 4. Backup otomatis ke GitHub (opsional)

1. Buat repository **private** baru untuk data, misalnya `kasir-warung-data`.
2. Buka **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - *Repository access*: Only select repositories → pilih `kasir-warung-data`.
   - *Permissions → Contents*: Read and write.
3. Di aplikasi, buka **Akun → Backup ke GitHub**. Isi `nama-anda/kasir-warung-data`, branch `main`, dan tokennya. Ketuk **Backup sekarang**, lalu nyalakan tombol backup harian.

Backup berisi data teks (produk, transaksi, kasbon, stok masuk) di file `backup/kasir-warung-backup.json`, tanpa foto supaya repo tetap kecil. Foto sudah tersimpan di Google Drive.

## 5. Jadikan APK Android

Cara termudah (tanpa coding):
1. Buka **pwabuilder.com**, lalu tempel link `https://syahrullutfibinrais-cloude.github.io/kasir-warung/`.
2. Klik **Package for stores → Android → Generate**.
3. Unduh file zip, ambil file `.apk`, lalu pasang di HP (izinkan *install dari sumber tidak dikenal*).

Kalau nanti `index.html` diubah, cukup upload ulang ke GitHub. APK otomatis memakai versi terbaru. Ubah juga `CACHE = 'kasir-warung-v1'` di `sw.js` menjadi `v2`, `v3`, dan seterusnya agar HP mengambil versi baru.

## Fitur

- Login pemilik (nama pengguna + sandi) dan login cepat kasir dengan PIN 4 angka
- Lupa sandi: pulihkan dengan kunci rahasia Spreadsheet, kode pemulihan (dibuat saat ganti sandi), atau PIN pemilik, tanpa kehilangan data
- Daftar barang awal warung (harga diisi sendiri), barang bisa disembunyikan
- Kasir: cari barang, filter kategori, scan barcode dengan kamera, tambah cepat barang baru
- Pembayaran tunai, QRIS, transfer, atau kasbon. Kembalian dihitung otomatis, bisa diberi diskon
- Struk bisa dicetak atau dikirim lewat WhatsApp
- Produk dengan foto (otomatis dikecilkan ±25 KB), harga modal, untung per item, pengingat stok menipis
- Stok masuk dari grosir, dengan pilihan memperbarui harga modal
- Kasbon pelanggan: catat utang/bayar dan kirim pengingat WA
- Laporan harian, 7 hari, dan bulanan: omzet, laba kotor, grafik, produk terlaris, ekspor CSV
- Riwayat transaksi dan pembatalan (stok dikembalikan)
- Satuan jual: satu barang bisa dijual per satuan dasar (batang, sachet, ¼ kg) dan satuan lain (bungkus, renteng, dus, kg) dengan harga sendiri; stok dihitung otomatis dalam satuan dasar
- Kas & tutup kasir: buka kasir dengan modal awal, catat uang keluar/masuk laci, saat tutup aplikasi menghitung uang yang seharusnya ada dan menampilkan selisihnya
- Ada tambahan setelah bayar? Tombol "Ubah transaksi" di struk (transaksi terakhir, maks. 10 menit) membuka lagi barangnya, tambah barang lalu bayar ulang jadi satu struk
- Cek stok (stok opname): hitung barang di rak, selisih dihitung otomatis, stok disesuaikan, pengingat tiap 30 hari
- Rahasia modal: kasir (login PIN) tidak bisa melihat harga modal dan laba
- Stok masuk bisa sekaligus memperbarui harga modal dan harga jual
- Cetak struk ke printer thermal Bluetooth (Chrome Android) atau lewat aplikasi RawBT, kertas 58/80 mm
- Laporan bisa dicetak atau disimpan sebagai PDF
- Scan AI gratis di HP: satu layar scan mengenali barcode, dan kalau tidak ada barcode menebak barang dari warna, bentuk, dan tulisan kemasan (3 pilihan untuk diketuk). AI belajar dari pilihan Anda. AI pintar (MobileNet + baca tulisan) diunduh sekali ±20 MB saat online, lalu jalan offline
- Daftarkan barang baru langsung dari layar scan: gambar kamera jadi foto produk, nama diisi dari tulisan kemasan (saat AI pintar aktif), barang langsung dikenali AI
- Cadangan dan pemulihan data lewat file JSON

## Catatan keamanan

- Data tersimpan di browser HP. Menghapus data browser atau aplikasi berarti data di HP ikut hilang, jadi aktifkan sinkron Spreadsheet atau backup GitHub.
- Kunci rahasia Apps Script mencegah orang lain mengirim data ke Spreadsheet Anda. Jangan bagikan kunci itu.
- Scan barcode otomatis membutuhkan Chrome Android versi baru. Kalau tidak didukung, nomor barcode bisa diketik.
