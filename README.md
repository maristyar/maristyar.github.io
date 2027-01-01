# Portfolio Maristya Rahmadiansyah

Situs statis berbahasa Indonesia dengan katalog bahasa Inggris. Beranda memuat eksperimen partikel dan profil. Halaman Karya menghubungkan publikasi, paten, proyek, rekam jejak, artikel, dan Lab.

**Rujukan cepat** | [Mulai lokal](#mulai-lokal) | [Peta file](#peta-file) | [Menambah konten](#menambah-konten) | [Perilaku antarmuka](#perilaku-antarmuka) | [Pengujian](#pengujian) | [Pemecahan masalah](#pemecahan-masalah)

**Aturan penulisan seluruh situs**

Jangan gunakan titik tengah (U+00B7) sebagai pemisah atau ornamen di mana pun, termasuk pada halaman, kartu, tombol, status permainan, metadata, templat, dan dokumentasi. Gunakan kalimat singkat, tanda baca yang sesuai, atau jarak antarelemen. Pengecualian hanya untuk rumus dan notasi yang memang memerlukan simbol tersebut.

Sejajarkan pengantar Proyek dengan tepi dalam kartu pertama dan ikon paling kanan melalui --project-inset. Pertahankan nama aksesibel ikon sosial tanpa label hover. Gunakan tombol bergaris untuk kontak LinkedIn dan tautan visual dengan ikon unduh untuk pemasangan aplikasi. Cantumkan nama lengkap konferensi dan singkatannya di katalog Indonesia dan Inggris. Pada Publikasi, letakkan nama jurnal atau konferensi dalam huruf miring di bawah judul, lalu ringkasan dengan teks utama. Samakan isi profil kedua bahasa. Targetkan tiga baris deskripsi profil Indonesia pada desktop dan biarkan teks mengalir di ponsel. Gunakan --profile-gap untuk jarak antarkelompok tautan, pemasangan aplikasi, dan navigasi kembali.

Profil dan Karya mengarahkan kontak profesional ke LinkedIn. Sesuaikan ajakan diskusi dengan kategori. Di akhir artikel dan simulasi, gunakan satu tautan teks tanpa banner. Hanya cantumkan kontribusi personal yang telah dikonfirmasi.

## Rilis

[VERSION](VERSION) menjadi acuan nomor versi di metadata dan di bawah Kembali ke awal pada Profil. Footer Karya tidak mengulang versi. Pertahankan jarak 24 px di atas dan di bawah kedua CTA utama pada desktop dan ponsel. Lima kelompok dari Publikasi & riset hingga versi memakai `--profile-gap` sebesar 16 px atau 6 px pada layar hingga 480 px. Saat Pasang aplikasi tampil, sisakan 4 px di atas dan bawah area sentuh 44 px pada desktop dan 0 px di ponsel. Pertahankan jarak internal label dan tautan.

Gunakan Git Bash di `/c/xampp/htdocs/mr`, branch `master`, dengan akses push ke `origin`. Siapkan Git, Node.js 24, Chrome atau Edge, Python dan NumPy. Pasang Playwright sekali per komputer dengan `npm install --no-save --package-lock=false playwright`.

### Rilis pertama

Periksa daftar perubahan terlebih dahulu. Perintah kedua menyertakan semua perubahan lokal, termasuk penghapusan dan berkas baru yang tidak diabaikan Git.

```bash
node tools/release.mjs initial --dry-run
node tools/release.mjs initial
```

### Pembaruan tanpa ganti versi

```bash
node tools/build.mjs && git add -A && git commit -m "Tambah artikel" && git push
```

Cache offline mengikuti isi berkas. Commit ini tetap tercatat saat rilis berikutnya.

### Rilis berikutnya

```bash
git add -A && git commit -m "fix: Rapikan jarak profil" && node tools/release.mjs patch
```

Pilih `patch` untuk perbaikan, `minor` untuk fitur baru yang kompatibel, atau `major` untuk perubahan yang memutus kompatibilitas. Dari 1.0.0 hasilnya masing-masing 1.0.1, 1.1.0 atau 2.0.0. Jika perubahan sudah di-commit, cukup jalankan perintah rilis. Tambahkan `--dry-run` untuk pratinjau lokal tanpa build atau push.

Awalan pesan commit opsional. Gunakan `feat`, `fix`, `perf`, `style`, `content`, `docs`, `refactor`, `test`, `build`, `ci`, `chore` atau `revert` diikuti titik dua untuk mengelompokkan catatan. Contoh `fix(lab): Rapikan tabel` dan `feat!: Ubah format data`. Pesan biasa masuk ke Perubahan lain. Skrip memakai judul commit sejak tag terakhir, kecuali merge. Anda menentukan kenaikan versi lewat perintah rilis.

Skrip mengelola VERSION dan [CHANGELOG.md](CHANGELOG.md), menjalankan build dan pengujian pada salinan sementara, membuat commit dan annotated tag, lalu mengirim master dan tag bersama lewat `git push --atomic`. Tidak perlu push terpisah. Jika push gagal setelah tag lokal dibuat, perbaiki akses atau koneksi dan jalankan `node tools/release.mjs retry` tanpa menambah commit. Periksa deployment GitHub Pages setelah push. Skrip tidak membuat halaman GitHub Releases.

Jalankan `node tools/verify.mjs` untuk pengujian situs lokal dan `node tools/check-release.mjs` untuk simulasi alur Git dengan repositori sementara.

## Mulai lokal

Gunakan PowerShell dari direktori utama proyek. Dengan Apache XAMPP pada port 8080, buka [Beranda](http://localhost:8080/mr/), [Profil](http://localhost:8080/mr/#about), [Karya](http://localhost:8080/mr/karya.html#semua), atau [English](http://localhost:8080/mr/en/).

```powershell
Set-Location C:\xampp\htdocs\mr
git status --short
node tools/build.mjs
node tools/links.mjs
git diff --stat
```

Untuk melihat situs yang sudah ada, cukup jalankan server. Jika Apache tidak aktif, jalankan `python -m http.server 8080 --bind 127.0.0.1` dari direktori proyek. Alamatnya menjadi [http://localhost:8080/](http://localhost:8080/) tanpa `/mr/`. Sesuaikan `SITE_URL` sebelum menjalankan tes browser.

**Kapan perlu build?** Jalankan setelah mengubah data katalog, sitasi, metadata, atau templat Inggris. Untuk perubahan CSS dan JavaScript biasa, muat ulang halaman dan periksa versi aset. Build menulis langsung ke file proyek. Tinjau perubahan lokal sebelum menjalankannya. Jika proses terhenti, sebagian file mungkin sudah berubah.

## Peta file

Simpan aset khusus eksperimen di folder halamannya. Di `lab/shared/`, `science-base.css` mengatur tata letak dasar simulasi, `ml.js` dan `ml.css` dipakai bersama oleh lab regresi dan klasifikasi. ANN dan CNN memakai `network.js`, `flow.js`, serta `image-classifier.js`. Keduanya berbagi `neural.css` dengan Signal Forecasting. Model dan data latih masing-masing tetap terpisah.

| Yang ingin diubah | Sumber yang disunting |
| --- | --- |
| Beranda, profil, tautan, audio | [index.html](index.html), [game.js](assets/js/game.js), [music.js](assets/js/music.js), [profile.css](assets/css/profile.css) |
| Identitas visual dan navigasi | [game.css](assets/css/game.css) untuk warna, [typography.css](assets/css/typography.css) untuk font, [site-header.css](assets/css/site-header.css), [navigation.css](assets/css/navigation.css), [navigation.js](assets/js/navigation.js) |
| Daftar karya dan relasi | [karya.json](data/karya.json) dan [sitasi.json](data/sitasi.json) |
| Tampilan katalog dan filter | Kerangka [karya.html](karya.html), [karya.css](assets/css/karya.css), [karya.js](assets/js/karya.js) |
| Katalog Inggris | Templat di [build.mjs](tools/build.mjs), navigasi di [sections.js](assets/js/sections.js) |
| Isi artikel dan gambar | `artikel/<slug>/index.html` dan aset khusus di folder yang sama |
| Daftar isi, rumus, fitur baca, sitasi | [article.js](assets/js/article.js), [reading.js](assets/js/reading.js), [citations.js](assets/js/citations.js), [article.css](assets/css/article.css), [research.css](assets/css/research.css) |
| Eksperimen di artikel | [models.js](assets/js/models.js) |
| Lab | `lab/<slug>/index.html` dan `lab.js`. Gaya bersama ada di [lab.css](lab/lab.css). The Laser Labyrinth memakai [eksperimen.js](lab/the-laser-labyrinth/eksperimen.js), [levels.js](lab/the-laser-labyrinth/levels.js), dan [konsep.js](lab/the-laser-labyrinth/konsep.js) |
| Visual Lab | The Laser Labyrinth menyimpan material SVG di [lab.js](lab/the-laser-labyrinth/lab.js) serta papan di [coast.css](lab/the-laser-labyrinth/coast.css) dan [coast.svg](lab/the-laser-labyrinth/coast.svg). Pertahankan rasio 440:756 agar tombol dan sinar tetap sejajar. |
| Akses luring | [offline.js](assets/js/offline.js) dan [sw.js](sw.js). Pertahankan `sw.js` di akar situs agar cakupannya benar |
| Pratinjau tautan | `images/<slug>.png` dibuat oleh [previews.cjs](tools/previews.cjs) |

**Bagian yang ditulis ulang oleh build**

- Daftar entri, tautan “Lihat semua”, penghitung awal, dan data sitasi di `karya.html`.
- Seluruh `en/index.html`, `sitemap.xml`, dan `robots.txt`.
- Judul tab, deskripsi, metadata sosial, JSON-LD, dan blok karya terkait pada halaman yang terdaftar. Pertahankan penanda komentar `metadata` dan `related`.
- Sebagian parameter versi `?v=` pada CSS dan JavaScript. Periksa aturan di akhir `tools/build.mjs` saat mengubah versi.

Logo Paraf menyatukan inisial MR dalam satu goresan. Sumber logo utama menggunakan `assets/icons/scientist.svg`. Jalankan `node tools/previews.cjs` setelah mengubah logo untuk menghasilkan ikon tab `assets/icons/paraf.png` berukuran 64 × 64 piksel berwarna putih dengan latar transparan dan memperbarui gambar pratinjau berbagi.

Simpan aset khusus di sebelah halaman pemakainya. Gunakan `assets/` untuk file bersama. Pertahankan [pengalihan alamat lama](404.html), termasuk `portfolio.html`, agar URL yang pernah dibagikan tetap berfungsi. GitHub Pages menggunakan `404.html`. Apache lokal menggunakan `.htaccess` pada jalur `/mr/`. Sesuaikan jalur itu bila folder berubah. Pengalihan ini memerlukan JavaScript. Server bawaan Python hanya melayani alamat baru.

## Menambah konten

### 1. Pilih kategori dan contoh

Salin satu objek sejenis di `data/karya.json`. Ganti ID, isi, dan relasinya. Gunakan ID unik yang tetap meski judul berubah. Simpan tahun sebagai teks empat digit.

| Menu | Nilai `kind` dan fragmen URL | Contoh ID | Batas di Semua |
| --- | --- | --- | ---: |
| Publikasi | `publication` | `publication-1` | 3 |
| Paten dan Hak Cipta | `copyright` | `copyright-1` | 3 |
| Proyek | `projects` | `projects-1` | 3 |
| Rekam Jejak | `record` | `record-lpdp` | 1 |
| Artikel | `artikel` | `artikel-1` | 1 |
| Lab | `lab` | `lab-1` | 1 |

Saat menjalankan `node tools/build.mjs`, ID baru dibandingkan dengan katalog di `karya.html` dan otomatis mendapat nomor urut `added` di `data/karya.json`. Biarkan build mengisi kolom ini. Untuk menyisipkan kartu di antara dua entri, tetapkan nilai di antaranya, khusus untuk kategori selain Lab. Jika beberapa entri ditambahkan sekaligus, entri terakhir di JSON menjadi yang terbaru. Mengedit judul atau isi dengan ID yang sama mempertahankan urutannya. Di Semua, tampilkan satu pratinjau Lab terbaru dari gabungan Games & Puzzles dan Science Experiments. Pencarian dan filter tahun mencakup seluruh kelompok. Dahulukan Games & Puzzles, lalu Science Experiments dan Signature. Saran Cari karya mencakup semua kategori, termasuk Science Experiments dan Signature. Gunakan panah dan Enter untuk membuka pilihan, atau Escape untuk menutup saran.

Di Semua, urutan visual kartu adalah Publikasi, Lab, Artikel, Paten dan Hak Cipta, Proyek, lalu Rekam Jejak. Untuk kategori selain Lab, kedua bahasa mengutamakan nomor penambahan terbaru. Entri lama tanpa nomor mengikuti tahun terbaru, lalu urutan JSON.

| Kolom | Cara mengisi |
| --- | --- |
| `id`, `kind`, `year`, `type` | Identitas tetap, kategori, tahun, dan jenis yang tampil di dekat tahun |
| `title`, `url`, `detail` | Judul asli, alamat tujuan, dan keterangan. Gunakan `""` jika tidak ada tautan. Untuk halaman lokal gunakan `artikel/nama-singkat/` atau `lab/nama-singkat/` |
| `endUser`, `role`, `location`, `locationEn`, `summary`, `summaryEn` | Pengguna akhir, peran, lokasi dan deskripsi proyek dalam kedua bahasa. Gunakan tahun mulai untuk `year` dan periode lengkap untuk `detail` serta `detailEn` |
| `en`, `typeEn`, `detailEn` | Judul, jenis, dan rincian Inggris. Publikasi dan proyek mempertahankan judul asli. Untuk publikasi, periksa juga `detail` karena dipakai di kedua bahasa |
| `short`, `summary`, `preview` | Nama pendek untuk pencarian dan tautan terkait, ringkasan, serta pengantar kartu Artikel atau Lab |
| `abstract`, `originalAbstract`, `abstractSource` | Ringkasan Inggris, abstrak asli yang boleh ditampilkan, dan sumbernya. Pastikan teks asli sesuai sumber |
| `related` | Sejumlah ID terkait. Artikel tidak menyematkan rekomendasi. Lab hanya dapat menampilkan tautan ke Artikel atau Lab di dialog konsep. |

Di bawah publikasi, pertahankan tombol sitasi dan abstrak jika tersedia. Jangan tambahkan blok rekomendasi melalui fungsi `entry()` di `tools/build.mjs`.

Untuk publikasi gunakan URL DOI lengkap. Kunci di `data/sitasi.json` harus sama persis dengan `url`. Periksa urutan penulis, format IEEE, APA, dan kunci BibTeX. Jika format belum tersimpan, situs memintanya ke Crossref ketika dipilih.

**Statistik Google Scholar** diperbarui manual di `karya.html` dan templat Inggris dalam `tools/build.mjs`. Rujukan angka sebelumnya adalah arsip 21 Desember 2026. Verifikasi angka dan catat tanggal sumber saat memperbaruinya.

### 2. Buat halaman jika diperlukan

**Artikel** — Gunakan [artikel diplexer](artikel/diplexer-3d/index.html) sebagai contoh struktur.

1. Buat `artikel/<slug>/index.html`. Sesuaikan judul, penulis, tahun, tanggal tampilan, dan `<time datetime="YYYY-MM-DD">`. Tanggal ini dipakai untuk metadata revisi dan validasi posisi baca.
2. Cocokkan tautan daftar isi dengan ID judul bagian. Gunakan `figure` dengan `figcaption`, `table` dengan `caption`, dan `div.formula` untuk persamaan. Gunakan `data-caption` bila diperlukan. Penomoran dilakukan oleh `article.js`.
3. Untuk eksperimen, daftarkan slug dan ID bagian tujuan di `models.js`. Kontrol disisipkan sebelum bagian tersebut. Gunakan `details.repeat` untuk data dan kode. Periksa ulang semua tautan dan gambar jika menyalin templat.

**Tautan dalam artikel.** Pertahankan rujukan yang diperlukan untuk memahami isi dan tautan kembali ke daftar Artikel. Hindari blok “Baca juga” serta rekomendasi Artikel atau Lab di bawah eksperimen dan di akhir artikel. Skrip `models.js` hanya menampilkan eksperimen. Build menyaring `related` pada halaman artikel agar hanya publikasi ilmiah yang muncul.

**Lab** — Gunakan [The Laser Labyrinth](lab/the-laser-labyrinth/index.html) untuk contoh papan atau [Pendulum Terbalik](lab/pendulum-terbalik/index.html) untuk simulasi kendali.

1. Buat `lab/<slug>/index.html` dan `lab.js`. Simpan CSS khusus di folder itu hanya jika diperlukan.
2. Pertahankan deskripsi satu baris di bawah judul. Simpan instruksi lengkap di `data-task` pada paragraf pengantar. Jika instruksi berubah tiap level, perbarui juga `intro.dataset.task`.
3. Untuk Lab bertingkat, daftarkan konsep dan prediksi di `lab/the-laser-labyrinth/konsep.js`. Gunakan kunci progres unik. Jumlah level bawaan adalah 10. The Laser Labyrinth memakai 42 level melalui atribut `data-levels` pada `.tuning`. Level berikutnya terbuka setelah berhasil. [Mesin optik](lab/the-laser-labyrinth/optics.js) membangun jalur valid sebelum mengacak rakit. Tujuh bab mengenalkan pantulan, kaca transparan, diagonal dan cermin tetap, pembagi sinar, prisma, filter, lalu gabungan komponen. Target putaran tidak membatasi permainan. Petunjuk mencari solusi terpendek dari posisi terkini. Ketuk nomor level untuk bermain Endless. Papan dan kesulitan Endless berlaku selama sesi halaman. Jalankan `node tools/test-laser.cjs` untuk menguji 42 level, 500 seed Endless, petunjuk, Urungkan, dan perpindahan mode.
4. Tambahkan aturan penyelesaian Lab baru di `tools/test.cjs`. Tes tampilan mengikuti katalog otomatis, sedangkan tes solusi memiliki daftar Lab tersendiri.

Gunakan `labGroup` untuk kategori. Urutan Games & Puzzles mengikuti `labOrder` dari besar ke kecil pada kedua bahasa. Science Experiments mengikuti `added` terbesar terlebih dahulu. Pratinjau di Semua memilih `added` terbesar dari gabungan kedua kelompok, terlepas dari urutan manual.

| Kategori | labGroup | Urutan |
|---|---|---|
| Games & Puzzles | `games` | The Power of Two, The Logic Factory, The Sixty-Four Squares, Twist by Twist, The Freight Line, Chasing the Light, Beneath the Reef, The Laser Labyrinth, Three in a Row |
| Science Experiments | `science` | Machine Fault Classification, Sensor Calibration, Signal Forecasting, Fashion Classification, Handwritten Digit Recognition, Mini PLC & SCADA, Acoustic Beamforming, Signal Processing, Fiber Bragg Grating, Diplexer DC, Pendulum Terbalik |
| Signature | `signature` | From Noise to Knowledge |

Pilih label `type` dari Interaktif, Simulasi, Refleks, Logika, atau Strategi sesuai aktivitas utama. Simpan topik dan judul lama dalam `short` agar tetap bisa dicari.

**Tata letak Lab di ponsel**

Build memuat `lab/mobile.css` di akhir setiap halaman mandiri dalam `lab/`. Pada layar tegak hingga 820 px, ratakan judul dan keterangan singkat ke kiri atas. Letakkan informasi permainan atau area interaktif setelah keterangan, lalu kontrol di dekat objeknya. Atur jarak dan tipografi bersama di berkas ini.

**From Noise to Knowledge** adalah pengalaman khas (signature) beranda. Pertahankan rute `./?lab=1#play` dan tampilan minimalisnya. Pisahkan gaya dan logika Lab mandiri dari halaman ini.

Pada tahap penyaringan, sapuan cepat dapat menghilangkan sinyal. Target minimum 90% noise. Kualitas akhir adalah rata-rata persentase noise tersaring dan sinyal terjaga. Partikel yang tersisa mengikuti proses pengelompokan dan penyelarasan hingga membentuk MR. Setiap sesi mengacak sudut pengunci ketiga potongan.

Pastikan area bermain beserta kontrolnya muat satu layar ponsel tanpa menggulir. Gunakan `lab/panel.js` dan `lab/lab.css` untuk dialog dan pemilih bergaya kategori. Di ponsel, kelompokkan Petunjuk, Konsep, Prediksi, Ulangi, dan Kembali ke level 1 dalam Menu. Tampilkan kontrol permainan dan tombol lanjut langsung. Gunakan label reguler dan ruang antarbagian 12–24 px sesuai tinggi layar. Teks panjang hanya bergulir di dalam panel. Hindari alert, prompt, confirm, dan select bawaan peramban.

**Science Experiments**

[Signal Forecasting](lab/signal-forecast/index.html) membandingkan Long Short-Term Memory dan Gated Recurrent Unit, masing-masing satu lapisan dengan 10 unit. Jaringan awal dilatih pada deret sintetis. Browser menerima 32 sampel dan memprediksi 1–24 langkah secara autoregresif. Latihan opsional hanya memakai 31 pasangan pengamatan untuk mengubah bobot keluaran. Untuk gambar bebas, tampilkan prediksi tanpa galat karena tidak ada acuan.

[Machine Fault Classification](lab/machine-fault-classification/index.html) memakai empat kelas getaran sintetis. Pilih dua fitur untuk membandingkan Logistic Regression, Linear SVM, RBF SVM, Decision Tree dan Random Forest. Sampel manual hanya masuk ke data latih. Sebanyak 120 data uji dihasilkan dengan seed terpisah. Margin adalah kontur skor ±1 kelas pilihan. Importance berasal dari penurunan Gini tertimbang.

[Sensor Calibration](lab/sensor-calibration/index.html) menyimulasikan kalibrasi FBG dengan Ordinary Least Squares, Ridge, Lasso dan Elastic Net. Statistik standardisasi hanya dihitung dari sampel latih. Semua model dibandingkan pada 100 sampel uji yang sama. Keduanya memakai `lab/shared/ml.js` untuk interaksi dan grafik. Data sintetis hanya untuk pembelajaran. Jalankan `node tools/test-ml.cjs` untuk memeriksa model dengan kasus terkontrol.

[Fashion Classification](lab/digit-cnn/index.html) mempertahankan URL lama. CNN dilatih pada [Fashion-MNIST dari Zalando Research](https://github.com/zalandoresearch/fashion-mnist) yang disimpan di `tools/datasets/fashion-mnist/`. Skrip `tools/fashion.py` mengunduh data jika belum tersedia dan memverifikasi checksum. Latihan browser memakai 1.000 gambar latih dan 200 gambar uji dari sepuluh kelas. Gunakan Tambah dan Hapus pada kisi 28 × 28 untuk mengedit contoh atau gambar sendiri. CNN memakai enam kernel 5 × 5, stride 2, ReLU, max pooling 2 × 2, dan softmax. Latihan di browser hanya mengubah lapisan keluaran. ANN dan CNN berbagi kanvas 28 × 28, animasi forward pass, dan kontrol latihan 1–300 epoch. Kisi berada di CSS agar tidak masuk ke data piksel. Hormati preferensi pengurangan gerak.

Jalankan `python tools/train-labs.py` untuk melatih CNN, LSTM, dan GRU dengan NumPy. Argumen `cnn` atau `sequence` memilih satu eksperimen. Jalankan `node tools/test-ann.cjs` untuk membandingkan jumlah prediksi benar ANN dan CNN dengan NumPy, sekaligus menguji ramalan dan rentang gate. Lanjutkan dengan `node tools/build.mjs` agar cache offline diperbarui.

[Handwritten Digit Recognition](lab/handwritten-digit-recognition/index.html) menggunakan satu hidden layer dengan arsitektur 784 → 10 (ReLU) → 10 (softmax). Jalankan `python tools/train-ann.py` dengan NumPy untuk melatih ulang pada 60.000 contoh dan menguji 10.000 contoh dari `tools/datasets/mnist/mnist.npz`. Skrip mengunduh MNIST jika belum tersedia dan memeriksa SHA-256. Verifikasi dengan `node tools/test-ann.cjs`, lalu jalankan `node tools/build.mjs`. Browser menjalankan operasi matriks langsung dalam JavaScript tanpa ONNX. Untuk latihan offline, `weights.js` menyertakan bobot, 1.000 contoh latih dan 200 contoh uji. Dataset lengkap tetap di folder tools.

[Mini PLC & SCADA](lab/mini-plc-scada/index.html) menyimulasikan aliran massa keluar tangki air 1.000 kg. Tangki mulai kosong. LSL aktif pada ≤10% dan pulih pada 13%. LSH aktif pada ≥90% dan pulih pada 87%. Faceplate FIC-101 menampilkan SP, PV, MV dan parameter PID. PLC membaca LSL, LSH, dan Coriolis setiap 50 ms. LT-101, PT-101, dan TT-101 menampilkan level, tekanan sebelum katup, dan suhu campuran pada tren 60 detik. Controller PID memakai turunan PV terfilter dan anti-windup. Uji neraca massa, trip, interlock, dan pemulihan dengan `node tools/test-plc.cjs`. Model berjalan lokal tanpa koneksi ke perangkat industri.

[Fiber Bragg Grating](lab/fiber-bragg-grating/index.html) menghitung refleksi dan transmisi 1–5 kisi seragam dengan Coupled Mode Theory. WDM menggunakan pendekatan perkalian transmisi tanpa pantulan berulang. Setiap sensor memiliki periode, indeks efektif, panjang, modulasi, suhu dan regangan tersendiri. [Signal Processing](lab/signal-processing/index.html) menggabungkan hingga lima sinus, gelombang persegi, chirp atau impuls dalam satu detik pada 512, 1.024 atau 2.048 Hz. Bandingkan FFT, spectrogram STFT dan scalogram CWT Morlet. Window berlaku untuk FFT tampilan dan STFT. Low-Pass Filter dan Notch Filter memakai FFT blok asli. [Acoustic Beamforming](lab/acoustic-beamforming/index.html) membandingkan estimasi arah Delay-and-Sum, MVDR dan MUSIC pada data satu sumber sintetis dengan 96 snapshot. Fokus manual hanya memengaruhi pola penerimaan.

Ketiga simulasi menggunakan `lab/experiment.js` dan `lab/experiment.css` bersama gaya dasar Diplexer DC. Sediakan pengaturan angka dan slider untuk setiap aksi ketuk grafik. Pertahankan interval grid ketika ukuran layar berubah. Pada lebar hingga 820 px, grafik respons menerima ketukan dan geseran horizontal. Geseran vertikal tetap menggulir halaman. Grafik beserta nilai utama mengikuti pengguna selama pengaturan parameter bila tinggi layar minimal 650 px. Jalankan `node tools/test-experiments.cjs` untuk memeriksa model dan `node tools/test.cjs` untuk menguji interaksinya.

[Diplexer DC](lab/diplexer-dc/index.html) memakai model moda terkopel 2D dengan kalibrasi dari 13 sampel celah di artikel diplexer. Uji konsistensi data dengan `node tools/test-diplexer.cjs` setelah memperbarui artikel atau model.

[Pendulum Terbalik](lab/pendulum-terbalik/index.html) membandingkan dua pengendali pada kereta yang sama. Model fisika dan identifikasi tersedia di [model.js](lab/pendulum-terbalik/model.js). Mode Swing-up memakai gerak kereta untuk mengangkat batang dari posisi bawah sebelum beralih ke pengendali pilihan. Grafik sudut menampilkan besar simpangan dari tegak pada mode ini. Antarmuka memakai SVG lokal. Pengaturan ulang tidak membutuhkan server.

**Games & Puzzles**

- The Logic Factory memakai [circuit.js](lab/the-logic-factory/circuit.js). Pilih gerbang melalui dialog, lihat keluaran lokal, lalu tekan Uji untuk menilai seluruh tabel kebenaran. Setiap penggantian dihitung satu langkah. Progres terbuka lama dipertahankan. Rekor baru memakai `mr-logic-2`. Jalankan `node tools/test-puzzles.cjs` untuk memeriksa solusi 42 level dan permainan angka.
- The Power of Two memakai [engine.js](lab/the-power-of-two/engine.js). Setiap empat langkah sah, keping baru terkunci dua giliran. Buka otomatis bila semua gerakan terhalang. Papan, satu langkah sebelumnya dan rekor disimpan di `mr-power-1`.
- Twist by Twist di [lab/twist-by-twist](lab/twist-by-twist/) dibuka dengan Floppy Cube 1×3×3, diikuti Ivy Cube, 2×2, Pyraminx dan 3×3. Floppy Cube memiliki 10 level di `floppy.js` dengan solusi terpendek dari 192 susunan. Ivy Cube memakai empat sudut A sampai D dan dua tahap di `ivy.js` untuk mencocokkan sudut dan daun. Model 3D dan solusi Pyraminx di `pyramid.js` dibagi menjadi ujung kecil, pusat warna, dan rusuk. Ketuk panah atau gunakan tombol arah untuk membalik baris atau kolom. Seret untuk memeriksa sisi lain. ↺ mengembalikan pandangan tanpa mengulang level dan Aa menampilkan kode warna. Petunjuk mengikuti gerakan terakhir. Model dan solusi per lapisan ada di `cube.js`, proyeksi 3D di `view.js`, dan kontrol di `lab.js`. Semua ukuran membuka Tutorial saat halaman dimuat atau ukuran diganti. Pilih Tutorial untuk melihat solusi dari posisi terakhir. Semua ukuran berbagi Tutorial, Latihan, Acak, Target dan Rumus. Tombol Lihat solusi menghitung langkah dari posisi terakhir. Pilih level pada 1×3×3 untuk berlatih dengan putaran 180°. Tutorial 2×2 memiliki tiga tahap dan 3×3 memiliki tujuh tahap. Penggeser dan putar otomatis hanya berlaku pada tahap aktif. Di ponsel, ketuk ukuran di samping judul untuk memilih jenis kubus. Tutorial dan Latihan berbagi satu area agar posisi kubus tetap. Ketuk nama tahap untuk berpindah dan Target untuk melihat petunjuk beserta contoh 3D. Ketuk Rumus untuk membaca penjelasan dan memilih rangkaian. Mulai dengan kuning di atas dan hijau di depan. Seret untuk melihat sisi lain. Di Latihan, putar sisi lalu pilih Lihat solusi untuk menghitung ulang dari posisi saat ini.
- The Freight Line mempertahankan alamat `lab/the-freight-line/` dan rekor lama. Area bermain 17 × 17 berada di bawah panorama pelabuhan. Usap papan atau tekan panah di papan ketik untuk berbelok. Ikon pengendali di samping Aturan menampilkan tombol arah opsional di ponsel. Pilihan disimpan di perangkat dan perubahan saat bermain menjeda kereta. Tombol tengah memulai, menjeda, atau melanjutkan permainan. Desktop juga menampilkan progres level dan tombol mulai ulang. Setiap peti menambah satu poin dan satu gerbong. Kecepatan naik setiap tiga peti hingga level 11 (30 peti). Kereta mulai dengan satu lokomotif tanpa gerbong dan memenuhi papan setelah 288 peti. Rekor tersimpan di perangkat.
- `lab/chasing-the-light/` memakai Canvas 2D dengan tiga jalur di selat saat senja. Terbangkan pesawat amfibi ke arah mercusuar. Panah atau usapan kiri dan kanan memindahkan jalur. Naik untuk melewati pembatas apung, turun untuk melintas di bawah jembatan. Petunjuk muncul 1,3 detik sebelum rintangan. Baterai hijau menambah 10%, 15%, atau 20% daya. Suar merah mengurangi 40%, 50%, atau 60% dan dapat dilewati dengan naik atau pindah jalur. Kapal nelayan mengurangi 65% dan hanya bisa dihindari dengan pindah jalur. Pelampung penyelamat menahan satu benturan. Manuver tepat memberi 5% daya. Tabrakan dengan pembatas atau jembatan mengurangi 35% sebelum 100 m dan 50% setelahnya. Slalom dimulai setelah 100 m dan pelampung makin jarang setelah 400 m. Laju bertambah 3 m/s tiap 100 m hingga 25 m/s. Ketuk lintasan atau tekan Spasi untuk mulai, jeda, lanjut, dan main ulang. Rekor disimpan lokal.
- `lab/beneath-the-reef/` memakai lintasan tanpa akhir. Ketuk lintasan atau tekan Spasi untuk mulai, jeda, lanjut, dan main ulang. Gunakan usapan atau panah atas untuk naik dan bawah untuk menyelam. AUV kembali ke kedalaman jelajah secara otomatis. P menjeda atau melanjutkan. Rekor jarak disimpan dengan kunci `mr-auv-distance-v1`. Cuplikan di Semua memakai `preview.webp`, satu gambar statis dari permainan yang memperlihatkan AUV, karang, dan jaring.
- [The Sixty-Four Squares](lab/the-sixty-four-squares/index.html) memakai chess.js 1.4.0 untuk aturan dan Stockfish.js 18 Lite Single dalam Web Worker untuk lima tingkat komputer serta tinjauan langkah. Mesin diunduh saat pertama diperlukan. Pertahankan lisensi dan tautan sumber di [vendor](lab/the-sixty-four-squares/vendor/README.md). Dua pemain berbagi perangkat. PGN memuat jalur utama. Partai, progres belajar, dan rekor Puzzle Rush disimpan lokal dengan kunci `mr-chess-1`.
- [Materi catur](lab/the-sixty-four-squares/lessons.js) berisi 56 latihan dalam tujuh modul. [Puzzle](lab/the-sixty-four-squares/puzzles.js) berisi 100 posisi sintetis beserta satu variasi Stockfish kedalaman 7. Urutan langkah dimulai dan berakhir pada giliran pemain. Latihan notasi dan teknik menilai target khusus. [Tutor](lab/the-sixty-four-squares/coach.js) mempertimbangkan alternatif pada puzzle biasa dan pelajaran posisi terbuka, dengan toleransi 30 centipawn terhadap pilihan terbaik atau contoh. Mat harus tetap sesuai batas langkah. Analisis Stockfish dibatasi kedalaman 12 atau 390 ms per posisi. Kategori kurang tepat, kesalahan, dan blunder memakai perkiraan penurunan 45, 100, dan 250 centipawn. [Jalur belajar](lab/the-sixty-four-squares/training.js) mencakup 12 latihan gerak buah dan pohon pembukaan. Data lokal mr-chess-1 menyimpan penyelesaian, latihan mandiri dan antrean pengulangan. Pertahankan indeks pelajaran lama saat menambah konten. Jalankan `node tools/test-chess.cjs` dengan Node 24 dan Playwright setelah perubahan.
- Three in a Row memakai `lab/three-in-a-row/`, `lab/three-in-a-row/papan.js` dan `lab/three-in-a-row/papan.css`. Pertahankan pengalihan dari `tic-tac-toe`, `tiga-lapis` dan `tiga-bergilir` ke `#classic`, `#stack` dan `#shifting` secara berurutan. Semua mode mendukung dua pemain di satu perangkat atau tiga tingkat COM. Pada Shifting Three, setelah enam langkah pemain wajib memindahkan bidak tertuanya.

### 3. Bangun dan periksa

```powershell
node tools/build.mjs
node tools/previews.cjs pendulum-terbalik
node tools/build.mjs
node tools/links.mjs
```

Ganti `pendulum-terbalik` dengan nama folder atau ID halaman baru. Langkah pratinjau memerlukan server aktif dan Playwright. Tanpa argumen, skrip membuat ulang semua gambar sosial. Untuk mengubah entri tanpa halaman baru, lewati langkah pratinjau jika gambarnya tidak berubah.

## Perilaku antarmuka

### Navigasi grafik

Pada grafik Sensor Calibration dan Machine Fault Classification, gunakan Tab untuk fokus dan tombol panah untuk memindahkan penanda. Shift memperbesar langkah. Tekan Enter untuk menambah titik. Pada klasifikasi, pilih Tambah data terlebih dahulu. Pada kalibrasi, Page Up dan Page Down memilih titik, lalu Escape melepas pilihan.

### Konsistensi antarmuka Lab

Gunakan [science-layout.css](lab/science-layout.css) untuk komponen bersama Pendulum Terbalik, Diplexer DC, dan simulasi berikutnya. Muat setelah CSS simulasi. Saat menambah simulasi, sertakan kelas halaman dalam cakupan aturan bersama. Periksa pula [mobile.css](lab/mobile.css) yang dimuat paling akhir oleh build. Simpan aturan khusus permainan satu layar terpisah dari halaman simulasi yang dapat digulir.

| Komponen | Standar |
| --- | --- |
| Istilah teknis | Pertahankan istilah asli yang lazim di bidangnya bila terjemahan Indonesia terasa janggal atau mengaburkan makna. Gunakan nama yang konsisten pada tombol, label, grafik, rumus dan catatan. Jelaskan fungsi dalam bahasa Indonesia saat pertama diperkenalkan. Contoh yang dipakai di Signal Processing adalah Low-Pass Filter, Notch Filter, cutoff frequency dan center frequency. |
| Identitas | Gunakan IBM Plex Serif untuk judul halaman dan IBM Plex Sans untuk kontrol dan isi. Pakai warna situs melalui `--ink`, `--electric`, `--accent`, `--muted` dan `--line`. Pertahankan tampilan minimalis tanpa ornamen tambahan. |
| Navigasi | Samakan tautan kembali ke Lab dengan Games & Puzzles. Gunakan `.site-header`, `.nav-link` dan ikon `.mr-arrow-left` dari pustaka situs. Periksa posisi, ukuran, bobot dan jarak ikon pada desktop dan ponsel. |
| Tombol | Gunakan `--button-padding` sebesar 12 px atas dan bawah serta 14 px kiri dan kanan. Tinggi minimum 44 px, tinggi baris 20 px, radius 8 px. Ukuran teks 14 px dan 13 px hingga lebar 980 px. Ikon dan tanda pilihan mendapat ruang tersendiri di dalam tombol. Pertahankan padding pada semua ukuran layar. |
| Kelompok pilihan | Pakai `.lab-choice` dengan jarak 6 px dan `aria-pressed`. Terapkan pola yang sama untuk Sistem, Kendali A/B, Masukan, grafik, preset, dan analisis. Pilihan biasa berwarna redup dengan bobot 500. Hover memakai latar `#eaf3f1`, pilihan aktif `#deefeb` dengan bobot 600. Keduanya memakai teks hijau situs. Pilihan aktif tetap jelas ketika disorot. |
| Interaksi | Tombol utama memakai latar hijau dan teks putih. Saat disorot, latar menjadi warna tinta. Jangan beri garis bawah pada tombol. Aktifkan hover hanya pada perangkat yang mendukungnya. Sediakan fokus keyboard yang terlihat dan hormati preferensi pengurangan gerak. |
| Pemilih | Tampilkan singkatan dan nama lengkap pengendali. Ikuti pola Kategori di Karya dengan menu dekat tombol pada desktop dan panel dari bawah hingga 820 px. Tandai pilihan aktif. Uji Escape, tombol tutup, ketukan di luar, dan pengembalian fokus. |
| Ponsel | Jaga ruang kiri dan kanan konten minimal 20 px. Jika ruang sempit, singkat label dengan nama aksesibel lengkap atau pindahkan kontrol ke baris berikutnya. Jangan mengecilkan padding. Tumpuk visual pendulum dengan skala sama. Gunakan skala piksel per meter yang sama untuk X dan Y di kedua panel. Tetapkan skala dari panjang batang. Acuan tinggi nol berada di engsel. Geser tampilan horizontal saat kereta mendekati tepi tanpa mengubah skala. Panjang lengan di layar harus tetap saat bergerak dan saat waktu digeser. Jika kereta mencapai ujung rel, tampilkan sisi dan waktu berhenti pada panel terkait. Pertahankan proporsi gambar, label port, dan keterbacaan nilai. |
| Garis pemisah | Gunakan garis 1 px berwarna `--line`. Jarak bagian utama di kedua sisi garis mengikuti `--divider-gap`, 24 px pada desktop dan 22 px hingga 820 px. Periksa juga ruang optik di sekitar slider dan tombol. Hindari margin bawaan judul atau aturan potret yang menghapus jarak atas. |
| Catatan | Gunakan `section.lab-note` dengan garis pemisah, judul h2, paragraf dan persamaan untuk Cara membaca hasil serta Cara kerja dan batas model. Judul 17 px pada desktop dan 16 px pada ponsel. Isi 14 px, tinggi baris 1,6 dan lebar maksimum 85ch. Parameter dan catatan selalu terbuka tanpa tombol buka-tutup. |
| Batas input | Tampilkan rentang dan satuan lewat ikon informasi di setiap parameter saat diarahkan, difokuskan dengan keyboard atau diketuk. Gunakan `lab/input-range.js`. Ambil batas dari atribut input. Lebar tombol kecepatan tetap untuk semua kecepatan. Massa batang mengikuti panjang dengan massa linear 0,1–1 kg/m sebagai asumsi simulasi. Nilai awal 0,2 kg/m, panjang 1 m, massa kereta 0,5 kg dan dorongan 3 N dari detik 1 hingga 2. Perbarui batas waktu dorongan saat durasi atau waktu mulai berubah. Nyatakan nilai tetap untuk sudut awal Swing-up. Batas rel dapat diatur antara 0,5 dan 10 m per sisi, dengan nilai awal 2 m. Batasi target posisi hingga 5 cm sebelum ujung rel. Pada desktop, tinggi tab Sistem menentukan tinggi panel Kendali A dan Kendali B. Pada ponsel, sesuaikan tinggi dengan isi tab. |
| Grafik respons | Di ponsel, beri setiap mode keterangan satu baris beserta satuan sumbu. Periksa Sudut, Posisi, Gaya, Lintasan dan Spektrum pada lebar 320 px. Pada desktop, gunakan sisa tinggi panel pengaturan untuk grafik Pendulum. Sisakan 24 px dari tepi bawah tombol dorongan ke garis Perbandingan, termasuk setelah berpindah antara Sistem, Kendali A, dan Kendali B. Untuk mode Stabilisasi dan Swing-up, batas minimum, maksimum, interval, dan jumlah garis grid kedua sumbu wajib sama di desktop dan ponsel untuk data yang sama. Ukuran fisik grafik boleh menyesuaikan layar. Skala Pendulum harus mencakup kedua kurva selama seluruh simulasi dan tetap saat dijeda atau diputar. |
| Tabel dan rumus | Semua tabel Science Experiments memakai kelas `compare` di `lab/science-layout.css` mengikuti Sensitivitas sensor FBG. Rata tengah, satuan di bawah nama metrik, pemisah horizontal tipis, sorotan hijau hanya untuk baris aktif. Gunakan lebar kolom tetap dan angka tabular. Pada ponsel, tampilkan metrik per baris agar A dan B sejajar. Gunakan lebar yang sama untuk kolom A dan B, ratakan nilainya di tengah, dan letakkan satuan identifikasi pada label metrik. Jaga angka dan pangkat tetap utuh. Render persamaan dan simbol matematis diagram dengan KaTeX lokal. Jelaskan besaran, satuan, asumsi dan batas model. Hindari panah gulir di sisi persamaan. |

Artikel dan Science Experiments menggunakan `assets/css/formula.css` dan `assets/js/formula.js` untuk persamaan blok. Tampilkan satu persamaan per baris di tengah. Hanya artikel yang menampilkan nomor di kanan. Di atas 820 px, susun judul di kiri dan narasi di kanan. Untuk lebar 1120 px gunakan 320 px, sela 48 px, dan 752 px. Tabel, grafik dan diagram memakai kedua kolom. Pada lebar 820 px ke bawah gunakan satu kolom. Di Lab, tampilkan persamaan tanpa nomor dan gunakan lebar kolom yang sama dengan paragraf (`--reading-width`). Periksa titik tengah rumus terhadap paragraf di sekitarnya. Sesuaikan rumus panjang dengan lebar kolom. Simbol dalam teks dan diagram tidak diberi nomor.

**Pemeriksaan sebelum menyelesaikan perubahan**

1. Jalankan `node tools/build.mjs`, `node tools/links.mjs`, `node tools/test-pendulum.cjs` dan `node tools/test-diplexer.cjs`.
2. Dengan server lokal aktif, jalankan `node tools/test.cjs`. Pengujian Lab memeriksa padding, tinggi dan radius tombol, warna hover dan aktif, jarak garis, serta keberadaan catatan. Perbarui pengujian bersama saat standar berubah.
3. Periksa hasil render pada lebar 320, 390, 430, 820 dan 1280 px, termasuk di kedua sisi batas tata letak. Bandingkan komponen sejenis di kedua Lab. Pastikan teks tidak terpotong, tombol tidak saling berhimpitan, dan halaman tidak bergulir horizontal.

Di beranda, satu ketukan memberi petunjuk untuk menggeser. Jaga posisi papan ketika umpan balik muncul. Di Karya, tekan `/` untuk mencari. Saat hasil kosong, pengunjung dapat beralih kategori atau melepas filter tahun tanpa mengetik ulang. Di artikel versi ponsel, daftar isi menampilkan nama bagian aktif saat tertutup. Tekan Escape atau ketuk di luar daftar untuk menutupnya.

Tampilan bento asimetris hanya aktif di Semua tanpa filter. Gunakan kartu putih bersudut membulat tanpa garis pemisah. Ilustrasi FBG di `assets/icons/fbg.svg` menunjukkan serat, kisi periodik, arah cahaya dan pergeseran panjang gelombang Bragg dengan dua puncak dan penanda Δλ. Kartu Proyek menampilkan periode, judul dan ikon tiap proyek. Rekam Jejak menampilkan satu entri. Ilustrasi kampus hanya menyertai beasiswa LPDP di Semua. Grafik artikel mengikuti pertanyaan dengan jarak tetap. Untuk mengembalikan susunan kartu lama tanpa mengubah katalog, lepas tautan `assets/css/journal.css` di `karya.html`.

Pada `karya.html` dan `en/index.html`, kelas `#catalog.focused` mengatur tampilan per kategori. Publikasi dan Paten dan Hak Cipta dikelompokkan menurut tahun, Rekam Jejak memakai linimasa, Proyek memakai dua kolom, Artikel memakai ilustrasi di kiri, dan Lab memakai galeri tiga kolom. Penanda tahun mengikuti entri pertama yang lolos filter. Pada ponsel, kartu dan galeri menjadi satu kolom. Halaman Inggris tetap menggunakan navigasi antarseksi. Pertahankan tata letak Semua dan pencarian lintas kategori secara terpisah.

Untuk menambahkan ilustrasi desktop, sesuaikan [illustrations.mjs](tools/illustrations.mjs) atau gunakan gambar pratinjau Lab di fungsi `entry()` pada [build.mjs](tools/build.mjs). Jalankan ulang build dan uji pencarian, filter tahun, serta tautan pada gambar dan judul.

Di `#play` pada ponsel vertikal, tombol Petunjuk menampilkan bantuan dan jumlah titik. Skor dan progres berbagi satu baris. Sisakan dua baris untuk umpan balik saat menggeser magnet atau memutar pola agar papan tetap di tempatnya. Pada `#about`, tampilkan logo Google Scholar, Scopus, dan ORCID bersama nama masing-masing.

Pada layar hingga 640 px, pertahankan daftar Semua tanpa kartu dan letakkan tautan Lihat semua sejajar dengan nama kategori. Tautan akademik tersedia di Profil. Pada lebar hingga 820 px, tombol Aa mengganti isi baris alat artikel dengan kontrol ukuran teks. Tombol Lanjutkan membaca memiliki baris sendiri saat posisi tersimpan. Lab menampilkan nomor level tanpa deretan indikator tambahan. Aturan ini berada di bagian akhir `assets/css/research.css`.

| Area | Perilaku yang perlu dipertahankan |
| --- | --- |
| Profil | Dari Karya, `← Profil` membuka `#about` langsung. Font dan ikon diberi waktu maksimal 500 ms. Di beranda, perpindahan `#play` dan `#about` tetap bergulir halus |
| Transisi | Konten naik 16 px sambil memudar masuk selama 320 ms. Hormati `prefers-reduced-motion` dan pertahankan efek cadangan saat browser melewati transisi halaman |
| Katalog | HTML awal sudah ringkas. Tautan `#artikel` dan `#lab` langsung membuka kategori tujuan. Judul publikasi, paten, hak cipta, dan proyek di Semua maksimal dua baris dengan judul asli pada tooltip |
| Filter seluler | Pada lebar hingga 760 px, Kategori dan Tahun memakai panel dari bawah. Kategori menampilkan jumlah hasil sesuai pencarian dan tahun. Daftar tahun bergulir dari 2094 hingga 1994, dimulai di tahun terpilih atau tahun berjalan. Batasnya diatur melalui `firstYear` dan `lastYear` dalam `assets/js/karya.js`. Kolom pencarian melebar saat aktif. Uji pilihan, tombol tutup, ketuk di luar panel, dan Escape. |
| Posisi Karya | Saat masuk dari kategori Artikel atau Lab lalu kembali lewat tautan kategori di tab yang sama, pulihkan posisi gulir serta filter `q` dan `tahun`. Dari Semua, tautan kembali tetap menuju kategori terkait |
| Artikel | Kelompokkan penulis, tanggal revisi, dan waktu baca. Jaga jarak visual sekitar 16 px di atas dan bawah metadata. Tempatkan kontrol baca di baris terpisah |
| Lanjutkan membaca | Tawarkan tombol setelah pembaca menggulir cukup jauh dan kembali ke artikel tanpa fragmen. Tautan langsung ke bagian tetap diutamakan. Posisi lama diabaikan setelah revisi dan dihapus saat bacaan selesai |
| Pramuat | Setelah 140 ms sorotan atau fokus keyboard, browser dapat memuat lebih awal halaman internal. Hindari unduhan, tautan luar, koneksi 2G/3G, dan mode hemat data |
| Kanvas | Hentikan penggambaran ketika kanvas di luar layar atau tab tersembunyi. Dalam mode kurangi gerakan, gambar ulang hanya saat ada perubahan |

Warna utama mengikuti `--electric` (#006B68), `--ink` (#102C39), dan `--accent` (#AC432A). Gunakan IBM Plex Sans untuk antarmuka dan IBM Plex Serif untuk judul. Ikon antarmuka mengikuti [panduan ikon](assets/icons/ui/README.md).

### Penyimpanan di browser

- `sessionStorage` menyimpan posisi dan filter katalog sementara melalui `mr:catalog:<path>`.
- `localStorage` menyimpan posisi baca per artikel (`mr:reading:<path>`), ukuran teks (`mr-font`), progres Lab (`mr-sequence-v2-<slug>`), dan riwayat percobaan (`mr-log-1-<slug>`).
- Data ini berlaku pada browser dan asal situs yang sama. Menghapus data situs akan menghapus progres lokal. Hasil eksperimen pengunjung tidak diunggah.

### Aplikasi MR dan akses offline

Buka situs lewat HTTPS atau localhost. Pada kunjungan pertama, biarkan situs terhubung sampai Profil menampilkan **Siap offline**. Beranda, Karya, artikel, Lab, ikon, font, audio dan mesin catur tersimpan di perangkat. Tautan eksternal tetap memerlukan internet. Browser bisa mengosongkan penyimpanan bila ruang perangkat menipis.

- Pilih **Pasang aplikasi** di Profil jika browser menawarkan pemasangan. Di iPhone atau iPad gunakan menu Bagikan di Safari lalu Tambahkan ke Layar Utama. Buka aplikasi terpasang sekali saat online dan periksa statusnya.
- Setelah setiap perubahan konten, aset atau gaya, jalankan `node tools/build.mjs` dan sertakan hasil build dalam publikasi. [Manifest](manifest.webmanifest) memakai jalur relatif agar berfungsi di akar situs maupun di subfolder. Simpan [sw.js](sw.js) di akar proyek. File ini dihasilkan dari [service-worker.js](tools/service-worker.js) dan [offline-build.mjs](tools/offline-build.mjs).
- Build menghasilkan versi berdasarkan SHA-256 isi file. Service worker memakai ulang aset yang sama, mengunduh perubahan dan memeriksa integritas setiap unduhan. Jika pembaruan gagal, versi aktif tetap tersedia. Versi baru langsung aktif setelah verifikasi selesai. Muat ulang halaman untuk melihat perubahan. Tab lain tidak dimuat ulang otomatis agar simulasi tetap berjalan. Saat pengembangan di localhost, dokumen, CSS, dan JavaScript diambil langsung dari server dengan cadangan cache saat server tidak tersedia.
- Untuk pengembangan lokal, gunakan **Bypass for network** di DevTools saat perlu melihat perubahan sebelum build. Matikan opsi itu sebelum menguji akses offline.

## SEO

[seo.mjs](tools/seo.mjs) menyimpan domain utama, profil penulis, topik Lab, dan deskripsi khusus. Untuk entri baru, build memakai judul dan detail dari katalog jika belum ada teks khusus. Gunakan topik yang menjelaskan kegiatan pengunjung. Tanggal revisi artikel mengikuti elemen `time` yang tampil di halaman.

Katalog Indonesia dan Inggris saling merujuk melalui `hreflang`. Artikel dan Lab memakai bahasa Indonesia. Setelah membuat PNG pratinjau, jalankan build kembali untuk menyertakan dimensi gambar. Jalankan `node tools/links.mjs` untuk memeriksa tautan, URL kanonis, keunikan judul dan deskripsi, serta data terstruktur.

## Pengujian

Build dan pemeriksaan tautan lokal cukup menggunakan Node.js. Untuk tes browser, sediakan `playwright` dan Edge atau Chrome. Jika modul belum ada, jalankan `npm install --no-save --package-lock=false playwright`. Contoh berikut memakai Chrome dan alamat XAMPP.

```powershell
$env:SITE_URL = "http://localhost:8080/mr/"
$env:BROWSER = "chrome"
node tools/links.mjs
node tools/test-pendulum.cjs
node tools/test.cjs
node tools/test-puzzles.cjs
node tools/offline.cjs
node tools/test-update.cjs
```

Akhiri `SITE_URL` dengan garis miring. Kanal browser bawaan adalah `msedge`. Tes utama menggunakan mode kurangi gerakan dan menonaktifkan service worker. Periksa transisi normal dan akses luring secara terpisah.

| Perintah tambahan | Kegunaan |
| --- | --- |
| `node tools/links.mjs --external` | Memeriksa tautan HTTPS dengan HEAD. Tinjau hasil yang ditolak penerbit secara manual |
| `python data/contoh.py` | Membuat ulang CSV PV, FFT, spektrum, dan optimasi dengan Python 3.9+ |
| `python data/ulang.py` | Mengulang contoh numerik. Biarkan `daya.csv` berada di samping skrip |
| `node tools/optimize.cjs` | Memerlukan `sharp`. Mengganti referensi PNG pada elemen gambar jika WebP identik dan minimal 4% lebih kecil. Pertahankan PNG yang dipakai untuk rekonstruksi grafik atau tautan gambar asli |
| `node tools/figures.cjs` | Membuat ulang grafik dan mengubah HTML artikel. Memerlukan `sharp`, Python, NumPy, openpyxl, dan data sumber lengkap |

**Grafik penelitian.** Skrip `tools/measurements.py` membaca antara lain `Ringkasan_Hasil_S1_S5.xlsx` dan `Analisis_Uvalue_PLTS_Terapung.ipynb`. Kedua sumber tersebut belum tersedia dalam folder proyek saat panduan ini diperbarui. Pertahankan grafik yang ada sampai sumber lengkap tersedia. Build situs biasa tidak memerlukan kedua file ini.

### Sebelum publikasi

- [ ] Periksa `git status --short`, `git diff --check`, dan file baru yang belum dilacak. Pastikan aset dan data yang diperlukan ikut disertakan.
- [ ] Jalankan build dan pemeriksaan tautan. Targetnya `0 local problems`. Periksa katalog Indonesia, versi Inggris, dan pratinjau halaman baru.
- [ ] Uji desktop dan ponsel, termasuk 320 × 568 px. Periksa mode normal dan kurangi gerakan.
- [ ] Coba Profil → Karya → Artikel atau Lab → kembali. Periksa posisi gulir, pencarian, tahun, dan Hapus filter.
- [ ] Coba Sitasi, Mode fokus, ukuran teks, Data dan kode, dan Lanjutkan membaca. Uji satu tautan langsung ke bagian artikel.
- [ ] Periksa level, petunjuk, prediksi, dan reset Lab. Uji luring setelah kunjungan daring.
- [ ] Jika domain berubah, sesuaikan `base` di `tools/build.mjs` dan `tools/links.mjs`. Periksa URL kanonis, gambar sosial, sitemap, dan `robots.txt`. Domain yang dikonfigurasi saat ini adalah [maristyar.github.io](https://maristyar.github.io/).

## Pemecahan masalah

| Gejala | Periksa dahulu |
| --- | --- |
| Perubahan hilang setelah build | Pastikan data diubah di JSON atau templat sumber. Periksa aturan versi aset pada akhir `build.mjs` |
| Karya hilang atau build berhenti | Cari ID kosong atau ganda, nilai `kind` yang tidak cocok, ID `related` yang tidak ada, dan folder lokal tanpa `index.html` |
| Tautan kategori sempat menampilkan Semua | Periksa `filter-pending`, pemuatan `karya.js`, dan kecocokan fragmen URL dengan `data-category` |
| Posisi baca tidak muncul | Periksa fragmen URL, tanggal revisi, izin penyimpanan, dan apakah pembaca sudah mencapai akhir artikel |
| Perubahan belum terlihat | Periksa URL aset dan status HTTP di panel Network. Coba muat ulang tanpa cache sebelum menghapus data situs |
| Tes gagal setelah menambah karya | Periksa asumsi di `tools/test.cjs`, termasuk jumlah hasil pencarian AUV, kontrol eksperimen, dan daftar solusi Lab |
