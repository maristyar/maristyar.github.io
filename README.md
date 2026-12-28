# Portfolio Maristya Rahmadiansyah

Situs statis berbahasa Indonesia dengan katalog bahasa Inggris. Beranda memuat eksperimen partikel dan profil. Halaman Karya menghubungkan publikasi, paten, proyek, rekam jejak, artikel, dan Lab.

**Rujukan cepat** | [Mulai lokal](#mulai-lokal) | [Peta file](#peta-file) | [Menambah konten](#menambah-konten) | [Perilaku antarmuka](#perilaku-antarmuka) | [Pengujian](#pengujian) | [Pemecahan masalah](#pemecahan-masalah)

**Aturan penulisan seluruh situs**

Jangan gunakan titik tengah (U+00B7) sebagai pemisah atau ornamen di mana pun, termasuk pada halaman, kartu, tombol, status permainan, metadata, templat, dan dokumentasi. Gunakan kalimat singkat, tanda baca yang sesuai, atau jarak antarelemen. Pengecualian hanya untuk rumus dan notasi yang memang memerlukan simbol tersebut.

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

| Yang ingin diubah | Sumber yang disunting |
| --- | --- |
| Beranda, profil, tautan, audio | [index.html](index.html), [game.js](assets/js/game.js), [music.js](assets/js/music.js), [profile.css](assets/css/profile.css) |
| Identitas visual dan navigasi | [game.css](assets/css/game.css) untuk warna, [typography.css](assets/css/typography.css) untuk font, [site-header.css](assets/css/site-header.css), [navigation.css](assets/css/navigation.css), [navigation.js](assets/js/navigation.js) |
| Daftar karya dan relasi | [karya.json](data/karya.json) dan [sitasi.json](data/sitasi.json) |
| Tampilan katalog dan filter | Kerangka [karya.html](karya.html), [portfolio.css](assets/css/portfolio.css), [portfolio.js](assets/js/portfolio.js) |
| Katalog Inggris | Templat di [build.mjs](tools/build.mjs), navigasi di [sections.js](assets/js/sections.js) |
| Isi artikel dan gambar | `artikel/<slug>/index.html` dan aset khusus di folder yang sama |
| Daftar isi, rumus, fitur baca, sitasi | [article.js](assets/js/article.js), [reading.js](assets/js/reading.js), [citations.js](assets/js/citations.js), [article.css](assets/css/article.css), [research.css](assets/css/research.css) |
| Eksperimen di artikel | [models.js](assets/js/models.js) |
| Lab | `lab/<slug>/index.html` dan `lab.js`. Komponen bersama ada di [lab.css](lab/lab.css), [eksperimen.js](lab/eksperimen.js), [levels.js](lab/levels.js), dan [konsep.js](lab/konsep.js) |
| Visual Lab | Lima eksperimen sains memakai [science.js](lab/science.js) dan [science.css](lab/science.css). The Laser Labyrinth menyimpan material SVG di [lab.js](lab/cermin/lab.js) serta papan di [coast.css](lab/cermin/coast.css) dan [coast.svg](lab/cermin/coast.svg). Pertahankan rasio 440:756 agar tombol dan sinar tetap sejajar. |
| Akses luring | [offline.js](assets/js/offline.js) dan [sw.js](sw.js). Pertahankan `sw.js` di akar situs agar cakupannya benar |
| Pratinjau tautan | `images/<id>.png` dibuat oleh [previews.cjs](tools/previews.cjs) |

**Bagian yang ditulis ulang oleh build**

- Daftar entri, tautan “Lihat semua”, penghitung awal, dan data sitasi di `karya.html`.
- Seluruh `en/index.html`, `sitemap.xml`, dan `robots.txt`.
- Judul tab, deskripsi, metadata sosial, JSON-LD, dan blok karya terkait pada halaman yang terdaftar. Pertahankan penanda komentar `metadata` dan `related`.
- Sebagian parameter versi `?v=` pada CSS dan JavaScript. Periksa aturan di akhir `tools/build.mjs` saat mengubah versi.

Logo Paraf menyatukan inisial MR dalam satu goresan. Sumber logo utama menggunakan `assets/icons/scientist.svg`. Jalankan `node tools/previews.cjs` setelah mengubah logo untuk menghasilkan ikon tab `assets/icons/paraf.png` berukuran 64 × 64 piksel berwarna putih dengan latar transparan dan memperbarui gambar pratinjau berbagi.

Simpan aset khusus di sebelah halaman pemakainya. Gunakan `assets/` untuk file bersama. Pertahankan [portfolio.html](portfolio.html) dan [tautan eksperimen lama](lab/from-noise-to-knowledge/index.html) agar URL yang pernah dibagikan tetap berfungsi.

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

Saat menjalankan `node tools/build.mjs`, ID baru dibandingkan dengan katalog di `karya.html` dan otomatis mendapat nomor urut `added` di `data/karya.json`. Biarkan build mengisi kolom ini. Untuk menyisipkan kartu di antara dua entri, tetapkan nilai di antaranya, seperti 5.5 untuk The Freight Line. Jika beberapa entri ditambahkan sekaligus, entri terakhir di JSON menjadi yang terbaru. Mengedit judul atau isi dengan ID yang sama mempertahankan urutannya. Gim baru otomatis masuk ke Semua.

Di Semua, urutan kartu tetap Publikasi, Paten dan Hak Cipta, Proyek, Rekam Jejak, Artikel, lalu Lab. Hanya isi setiap kartu yang mengikuti penambahan terbaru. Batas cuplikan tetap berlaku. Dalam tiap kategori, kedua bahasa mengutamakan nomor penambahan terbaru. Entri lama tanpa nomor mengikuti tahun terbaru, lalu urutan JSON.

| Kolom | Cara mengisi |
| --- | --- |
| `id`, `kind`, `year`, `type` | Identitas tetap, kategori, tahun, dan jenis yang tampil di dekat tahun |
| `title`, `url`, `detail` | Judul asli, alamat tujuan, dan keterangan. Gunakan `""` jika tidak ada tautan. Untuk halaman lokal gunakan `artikel/nama-singkat/` atau `lab/nama-singkat/` |
| `en`, `typeEn`, `detailEn` | Judul, jenis, dan rincian Inggris. Publikasi dan proyek mempertahankan judul asli. Untuk publikasi, periksa juga `detail` karena dipakai di kedua bahasa |
| `short`, `summary`, `preview` | Nama pendek untuk pencarian dan tautan terkait, ringkasan, serta pengantar kartu Artikel atau Lab |
| `abstract`, `originalAbstract`, `abstractSource` | Ringkasan Inggris, abstrak asli yang boleh ditampilkan, dan sumbernya. Pastikan teks asli sesuai sumber |
| `related` | Sejumlah ID terkait. Artikel tidak menyematkan rekomendasi. Lab hanya dapat menampilkan tautan ke Artikel atau Lab di dialog konsep. |

Di bawah publikasi, pertahankan tombol sitasi dan abstrak jika tersedia. Jangan tambahkan blok rekomendasi melalui fungsi `entry()` di `tools/build.mjs`.

Untuk publikasi gunakan URL DOI lengkap. Kunci di `data/sitasi.json` harus sama persis dengan `url`. Periksa urutan penulis, format IEEE, APA, dan kunci BibTeX. Jika format belum tersimpan, situs memintanya ke Crossref ketika dipilih.

**Statistik Google Scholar** diperbarui manual di `karya.html` dan templat Inggris dalam `tools/build.mjs`. Rujukan angka sebelumnya adalah arsip 21 Desember 2026. Verifikasi angka dan catat tanggal sumber saat memperbaruinya.

### 2. Buat halaman jika diperlukan

**Artikel** — Gunakan [artikel diplexer](artikel/diplexer-directional-coupler/index.html) sebagai contoh struktur.

1. Buat `artikel/<slug>/index.html`. Sesuaikan judul, penulis, tahun, tanggal tampilan, dan `<time datetime="YYYY-MM-DD">`. Tanggal ini dipakai untuk metadata revisi dan validasi posisi baca.
2. Cocokkan tautan daftar isi dengan ID judul bagian. Gunakan `figure` dengan `figcaption`, `table` dengan `caption`, dan `div.formula` untuk persamaan. Gunakan `data-caption` bila diperlukan. Penomoran dilakukan oleh `article.js`.
3. Untuk eksperimen, daftarkan slug dan ID bagian tujuan di `models.js`. Kontrol disisipkan sebelum bagian tersebut. Gunakan `details.repeat` untuk data dan kode. Periksa ulang semua tautan dan gambar jika menyalin templat.

**Tautan dalam artikel.** Pertahankan rujukan yang diperlukan untuk memahami isi dan tautan kembali ke daftar Artikel. Hindari blok “Baca juga” serta rekomendasi Artikel atau Lab di bawah eksperimen dan di akhir artikel. Skrip `models.js` hanya menampilkan eksperimen. Build menyaring `related` pada halaman artikel agar hanya publikasi ilmiah yang muncul.

**Lab** — Gunakan [Lab Cermin](lab/cermin/index.html) untuk contoh papan atau [Lab Gelombang](lab/gelombang/index.html) untuk penggeser.

1. Buat `lab/<slug>/index.html` dan `lab.js`. Simpan CSS khusus di folder itu hanya jika diperlukan.
2. Pertahankan deskripsi satu baris di bawah judul. Simpan instruksi lengkap di `data-task` pada paragraf pengantar. Jika instruksi berubah tiap level, perbarui juga `intro.dataset.task`.
3. Untuk Lab bertingkat, daftarkan konsep dan prediksi di `lab/konsep.js`. Gunakan kunci progres unik. Jumlah level bawaan adalah 10. The Laser Labyrinth memakai 42 level melalui atribut `data-levels` pada `.tuning`. Level berikutnya terbuka setelah berhasil. Mulai level 11, lintasan harus melewati semua kristal. Setiap delapan level ditambahkan satu kristal hingga empat pada level 35. Jalankan `node tools/test-laser.cjs` setelah mengubah papan untuk memeriksa semua orientasi cermin, batas putaran, dialog, dan petunjuk.
4. Tambahkan aturan penyelesaian Lab baru di `tools/test.cjs`. Tes tampilan mengikuti katalog otomatis, sedangkan tes solusi memiliki daftar Lab tersendiri.

Gunakan `labGroup` untuk kategori dan `labOrder` untuk urutan di dalamnya. Build memakai susunan yang sama pada halaman Indonesia dan Inggris. Di Semua, tampilkan satu entri `games` dengan nilai `added` tertinggi.

| Kategori | labGroup | Urutan |
|---|---|---|
| Games & Puzzles | `games` | Beneath the Reef, The Laser Labyrinth, Chasing the Light, The Freight Line, Three in a Row, Twist by Twist |
| Science Experiments | `science` | A Tale of Photons, Secrets of Bragg, The Phantom Frequency, Symphony of Waves, Echoes of the Deep |
| Signature | `signature` | From Noise to Knowledge |

Pilih label `type` dari Interaktif, Simulasi, Refleks, Logika, atau Strategi sesuai aktivitas utama. Simpan topik dan judul lama dalam `short` agar tetap bisa dicari.

**Tata letak Lab di ponsel**

Build memuat `lab/mobile.css` di akhir setiap halaman mandiri dalam `lab/`. Pada layar tegak hingga 820 px, ratakan judul dan keterangan singkat ke kiri atas. Letakkan informasi permainan atau area interaktif setelah keterangan, lalu kontrol di dekat objeknya. Atur jarak dan tipografi bersama di berkas ini.

**From Noise to Knowledge** adalah pengalaman khas (signature) beranda. Pertahankan rute `./?lab=1#play` dan tampilan minimalisnya. Pisahkan gaya dan logika Lab mandiri dari halaman ini.

Pada tahap penyaringan, sapuan cepat dapat menghilangkan sinyal. Target minimum 90% noise. Kualitas akhir adalah rata-rata persentase noise tersaring dan sinyal terjaga. Partikel yang tersisa mengikuti proses pengelompokan dan penyelarasan hingga membentuk MR. Setiap sesi mengacak sudut pengunci ketiga potongan.

Pastikan area bermain beserta kontrolnya muat satu layar ponsel tanpa menggulir. Gunakan `lab/panel.js` dan `lab/lab.css` untuk dialog dan pemilih bergaya kategori. Di ponsel, kelompokkan Petunjuk, Konsep, Prediksi, Ulangi, dan Kembali ke level 1 dalam Menu. Tampilkan kontrol permainan dan tombol lanjut langsung. Gunakan label reguler dan ruang antarbagian 12–24 px sesuai tinggi layar. Teks panjang hanya bergulir di dalam panel. Hindari alert, prompt, confirm, dan select bawaan peramban.

- Kelima Science Experiments dibuka dalam mode tantangan. Setiap eksperimen memiliki 10 level. Bandingkan dua tampilan data, capai target, lalu jawab satu pertanyaan tentang hasil pengukuran. Jawaban keliru memberi petunjuk. Jawaban benar menyimpan progres di perangkat dan menampilkan penjelasan.
- Secrets of Bragg, A Tale of Photons, dan Symphony of Waves juga menyediakan eksplorasi bebas melalui pilihan mode atau `?mode=bebas`. Eksplorasi tidak mengubah progres.
- Gunakan `lab/science.js` dan `lab/science.css` untuk tampilan data dan pertanyaan. Tiap eksperimen memasok fungsi `interpret()`. Jalankan `node tools/test.cjs` untuk memeriksa solusi, jawaban dan tata letak.
- Muat `lab/bebas.js` sebelum `lab/konsep.js` untuk halaman yang menyediakan kedua mode. Gunakan `?mode=bebas` atau `?mode=tantangan` untuk tautan langsung. Eksplorasi tidak mengubah progres sepuluh level.
- Twist by Twist di [lab/rubik](lab/rubik/) dibuka dengan Floppy Cube 1×3×3, diikuti Ivy Cube, 2×2, Pyraminx dan 3×3. Floppy Cube memiliki 10 level di `floppy.js` dengan solusi terpendek dari 192 susunan. Ivy Cube memakai empat sudut A sampai D dan dua tahap di `ivy.js` untuk mencocokkan sudut dan daun. Model 3D dan solusi Pyraminx di `pyramid.js` dibagi menjadi ujung kecil, pusat warna, dan rusuk. Ketuk panah atau gunakan tombol arah untuk membalik baris atau kolom. Seret untuk memeriksa sisi lain. ↺ mengembalikan pandangan tanpa mengulang level dan Aa menampilkan kode warna. Petunjuk mengikuti gerakan terakhir. Model dan solusi per lapisan ada di `cube.js`, proyeksi 3D di `view.js`, dan kontrol di `lab.js`. Semua ukuran membuka Tutorial saat halaman dimuat atau ukuran diganti. Pilih Tutorial untuk melihat solusi dari posisi terakhir. Semua ukuran berbagi Tutorial, Latihan, Acak, Target dan Rumus. Tombol Lihat solusi menghitung langkah dari posisi terakhir. Pilih level pada 1×3×3 untuk berlatih dengan putaran 180°. Tutorial 2×2 memiliki tiga tahap dan 3×3 memiliki tujuh tahap. Penggeser dan putar otomatis hanya berlaku pada tahap aktif. Di ponsel, ketuk ukuran di samping judul untuk memilih jenis kubus. Tutorial dan Latihan berbagi satu area agar posisi kubus tetap. Ketuk nama tahap untuk berpindah dan Target untuk melihat petunjuk beserta contoh 3D. Ketuk Rumus untuk membaca penjelasan dan memilih rangkaian. Mulai dengan kuning di atas dan hijau di depan. Seret untuk melihat sisi lain. Di Latihan, putar sisi lalu pilih Lihat solusi untuk menghitung ulang dari posisi saat ini.
- Di Echoes of the Deep, petunjuk mulai level 4 menampilkan satu lingkaran bantu putus-putus. Level terakhir memakai jeda perekam 12 ms.

- `lab/sensor-fbg/` memisahkan suhu dan regangan. Koefisien latihan adalah 10 pm/°C dan 1,2 pm/µε. Pastikan setiap pasangan di `cases` terjangkau oleh penggeser.
- The Freight Line mempertahankan alamat `lab/snake/` dan rekor lama. Area bermain 17 × 17 berada di bawah panorama pelabuhan. Usap papan atau tekan panah di papan ketik untuk berbelok. Ikon pengendali di samping Aturan menampilkan tombol arah opsional di ponsel. Pilihan disimpan di perangkat dan perubahan saat bermain menjeda kereta. Tombol tengah memulai, menjeda, atau melanjutkan permainan. Desktop juga menampilkan progres level dan tombol mulai ulang. Setiap peti menambah satu poin dan satu gerbong. Kecepatan naik setiap tiga peti hingga level 11 (30 peti). Kereta mulai dengan satu lokomotif tanpa gerbong dan memenuhi papan setelah 288 peti. Rekor tersimpan di perangkat.
- `lab/lintasan-foton/` memakai Canvas 2D dengan tiga jalur di selat saat senja. Terbangkan pesawat amfibi ke arah mercusuar. Panah atau usapan kiri dan kanan memindahkan jalur. Naik untuk melewati pembatas apung, turun untuk melintas di bawah jembatan. Petunjuk muncul 1,3 detik sebelum rintangan. Baterai hijau menambah 10%, 15%, atau 20% daya. Suar merah mengurangi 40%, 50%, atau 60% dan dapat dilewati dengan naik atau pindah jalur. Kapal nelayan mengurangi 65% dan hanya bisa dihindari dengan pindah jalur. Pelampung penyelamat menahan satu benturan. Manuver tepat memberi 5% daya. Tabrakan dengan pembatas atau jembatan mengurangi 35% sebelum 100 m dan 50% setelahnya. Slalom dimulai setelah 100 m dan pelampung makin jarang setelah 400 m. Laju bertambah 3 m/s tiap 100 m hingga 25 m/s. Ketuk lintasan atau tekan Spasi untuk mulai, jeda, lanjut, dan main ulang. Rekor disimpan lokal.
- `lab/navigasi-auv/` memakai lintasan tanpa akhir. Ketuk lintasan atau tekan Spasi untuk mulai, jeda, lanjut, dan main ulang. Gunakan usapan atau panah atas untuk naik dan bawah untuk menyelam. AUV kembali ke kedalaman jelajah secara otomatis. P menjeda atau melanjutkan. Rekor jarak disimpan dengan kunci `mr-auv-distance-v1`. Cuplikan di Semua memakai `preview.webp`, satu gambar statis dari permainan yang memperlihatkan AUV, karang, dan jaring.
- Three in a Row memakai `lab/triple-play/`, `lab/papan.js` dan `lab/papan.css`. Pertahankan pengalihan dari `tic-tac-toe`, `tiga-lapis` dan `tiga-bergilir` ke `#classic`, `#stack` dan `#shifting` secara berurutan. Semua mode mendukung dua pemain di satu perangkat atau tiga tingkat COM. Pada Shifting Three, setelah enam langkah pemain wajib memindahkan bidak tertuanya.
- `lab/aliasing/` membandingkan tiga kosinus yang menghasilkan sampel awal identik. Mulai level 6, pemain juga harus mencari laju terendah dalam rentang yang disediakan.

### 3. Bangun dan periksa

```powershell
node tools/build.mjs
node tools/previews.cjs lab-5
node tools/links.mjs
```

Ganti `lab-5` dengan ID halaman baru. Langkah pratinjau memerlukan server aktif dan Playwright. Tanpa ID, skrip membuat ulang semua gambar sosial. Untuk mengubah entri tanpa halaman baru, lewati langkah pratinjau jika gambarnya tidak berubah.

## Perilaku antarmuka

Pada `karya.html` dan `en/index.html`, kelas `#catalog.focused` mengatur tampilan per kategori. Publikasi dan Paten dan Hak Cipta dikelompokkan menurut tahun, Rekam Jejak memakai linimasa, Proyek memakai dua kolom, Artikel memakai ilustrasi di kiri, dan Lab memakai galeri tiga kolom. Penanda tahun mengikuti entri pertama yang lolos filter. Pada ponsel, kartu dan galeri menjadi satu kolom. Halaman Inggris tetap menggunakan navigasi antarseksi. Pertahankan tata letak Semua dan pencarian lintas kategori secara terpisah.

Untuk menambahkan ilustrasi desktop, sesuaikan [illustrations.mjs](tools/illustrations.mjs) atau gunakan gambar pratinjau Lab di fungsi `entry()` pada [build.mjs](tools/build.mjs). Jalankan ulang build dan uji pencarian, filter tahun, serta tautan pada gambar dan judul.

Di `#play` pada ponsel vertikal, tombol Petunjuk menampilkan bantuan dan jumlah titik. Skor dan progres berbagi satu baris. Sisakan dua baris untuk umpan balik saat menggeser magnet atau memutar pola agar papan tetap di tempatnya. Pada `#about`, tampilkan logo Google Scholar, Scopus, dan ORCID bersama nama masing-masing.

Pada layar hingga 640 px, pertahankan daftar Semua tanpa kartu dan letakkan tautan Lihat semua sejajar dengan nama kategori. Tautan akademik tersedia di Profil. Pada lebar hingga 820 px, tombol Aa mengganti isi baris alat artikel dengan kontrol ukuran teks. Tombol Lanjutkan membaca memiliki baris sendiri saat posisi tersimpan. Lab menampilkan nomor level tanpa deretan indikator tambahan. Aturan ini berada di bagian akhir `assets/css/research.css`.

| Area | Perilaku yang perlu dipertahankan |
| --- | --- |
| Profil | Dari Karya, `← Profil` membuka `#about` langsung. Font dan ikon diberi waktu maksimal 500 ms. Di beranda, perpindahan `#play` dan `#about` tetap bergulir halus |
| Transisi | Konten naik 16 px sambil memudar masuk selama 320 ms. Hormati `prefers-reduced-motion` dan pertahankan efek cadangan saat browser melewati transisi halaman |
| Katalog | HTML awal sudah ringkas. Tautan `#artikel` dan `#lab` langsung membuka kategori tujuan. Judul publikasi, paten, hak cipta, dan proyek di Semua maksimal dua baris dengan judul asli pada tooltip |
| Filter seluler | Pada lebar hingga 760 px, Kategori dan Tahun memakai panel dari bawah. Kategori menampilkan jumlah hasil sesuai pencarian dan tahun. Daftar tahun bergulir dari 2094 hingga 1994, dimulai di tahun terpilih atau tahun berjalan. Batasnya diatur melalui `firstYear` dan `lastYear` dalam `assets/js/portfolio.js`. Kolom pencarian melebar saat aktif. Uji pilihan, tombol tutup, ketuk di luar panel, dan Escape. |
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
- Akses luring memerlukan HTTPS atau localhost dan kunjungan daring terlebih dahulu. Uji halaman yang sudah dikunjungi beserta asetnya.

## Pengujian

Build dan pemeriksaan tautan lokal cukup menggunakan Node.js. Untuk tes browser, sediakan `playwright` dan Edge atau Chrome. Jika modul belum ada, jalankan `npm install --no-save --package-lock=false playwright`. Contoh berikut memakai Chrome dan alamat XAMPP.

```powershell
$env:SITE_URL = "http://localhost:8080/mr/"
$env:BROWSER = "chrome"
node tools/links.mjs
node tools/test.cjs
node tools/offline.cjs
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
| Tautan kategori sempat menampilkan Semua | Periksa `filter-pending`, pemuatan `portfolio.js`, dan kecocokan fragmen URL dengan `data-category` |
| Posisi baca tidak muncul | Periksa fragmen URL, tanggal revisi, izin penyimpanan, dan apakah pembaca sudah mencapai akhir artikel |
| Perubahan belum terlihat | Periksa URL aset dan status HTTP di panel Network. Coba muat ulang tanpa cache sebelum menghapus data situs |
| Tes gagal setelah menambah karya | Periksa asumsi di `tools/test.cjs`, termasuk jumlah hasil pencarian AUV, kontrol eksperimen, dan daftar solusi Lab |
