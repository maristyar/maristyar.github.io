# Merawat situs

Sunting data/karya.json untuk memperbarui katalog. Setiap entri memakai id tetap, kategori kind, tahun year, jenis type, judul title, tautan url, rincian detail dan ringkasan en. Kolom summary digunakan untuk lingkup proyek atau topik publikasi. Kolom abstract berisi penjelasan dalam bahasa Inggris. Jaga nomor id tetap unik karena pilihan tema di js/portfolio.js dan grafik ringkas mengacu pada id.

Jalankan dari direktori utama proyek.

- node tools/build.mjs membangun ulang isi katalog, halaman Inggris, metadata dan sitemap. Periksa domain publik di variabel base bila berpindah hosting. Tanggal revisi artikel diambil dari time pada byline.
- node tools/links.mjs memeriksa tautan internal dan metadata. Tambahkan --external untuk memeriksa URL luar menggunakan HEAD. Beberapa situs menolak metode ini.
- node tools/optimize.cjs memerlukan sharp. Gambar sumber tetap disimpan untuk pembesaran. Versi WebP hanya digunakan jika piksel hasil dekode identik dan ukuran turun setidaknya 4%.
- node tools/previews.cjs menghasilkan pratinjau sosial dari tampilan partikel situs. Jalankan sebelum pemeriksaan tautan jika menambah halaman.
- node tools/test.cjs memeriksa halaman dan solusi Lab menggunakan sesi browser sementara. node tools/offline.cjs memeriksa akses luring. Kedua tes dan pembuat pratinjau menggunakan Playwright dengan Edge dan server lokal. Jika diperlukan, atur variabel SITE_URL dengan garis miring penutup dan BROWSER untuk kanal Chromium.
- python data/ulang.py mengulang contoh numerik artikel tanpa dependensi tambahan.

Untuk artikel baru, salin struktur artikel yang sudah ada dan buat judul bagian ber-id unik. Gunakan figure dan figcaption untuk gambar, table dan caption untuk tabel serta div.formula dengan elemen matematika di dalamnya. js/article.js memberi nomor otomatis. Atur data-caption jika tidak tersedia caption eksplisit. Persamaan hanya diberi nomor di kanan. Untuk eksperimen, daftarkan direktori dan id bagian tujuan di js/models.js.

Statistik di karya.html bersumber dari arsip situs 21 Desember 2026. Perbarui hanya dengan angka dan tanggal yang terverifikasi. Layanan luring memerlukan HTTPS atau localhost. Situs tidak mengunggah hasil eksperimen pengunjung.

Untuk publikasi yang memiliki teks abstrak asli yang boleh ditayangkan, isi properti originalAbstract pada entri publikasi dalam data/karya.json. Jangan mengganti abstrak asli dengan ringkasan en. Bagian abstrak hanya tampil pada daftar lengkap.
