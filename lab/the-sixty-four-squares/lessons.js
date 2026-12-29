// Original exercises. Each row supplies a title, setup, model line and teaching point.
// Setups accept an opening sequence or a FEN board with optional side and castling rights.
export const references=[
 ['FIDE Handbook, Laws of Chess, Lampiran C','https://handbook.fide.com/chapter/E012023'],
 ['Lichess Practice, pola mat dan taktik','https://lichess.org/id/practice'],
 ['Chess.com, Opening Principles','https://www.chess.com/lessons/opening-principles'],
 ['Aron Nimzowitsch, Chess Praxis','https://www.qualitychess.co.uk/ebooks/ChessPraxis-excerpt.pdf'],
 ['Jeremy Silman, Complete Endgame Course','https://www.silmanjamespress.com/shop/chess/silmans-complete-endgame-course/'],
 ['Lichess, Basic Rook Endgames','https://lichess.org/practice/rook-endgames/basic-rook-endgames/pqUSUw8Y'],
 ['Chess.com, pelajaran strategi dan kalkulasi','https://www.chess.com/lessons'],
 ['Jacob Aagaard, Grandmaster Preparation, Endgame Play','https://www.qualitychess.co.uk/ebooks/EndgamePlay-excerpt.pdf']
];
export const modules=[
['Dasar dan notasi',0,[
 ['Membaca papan','','e4','Dari sisi Putih, lajur a sampai h dibaca dari kiri. Baris 1 sampai 8 menjauh dari Anda. Temukan e2 dan majukan pion dua petak ke e4. Petak kanan bawah h1 berwarna terang.'],
 ['Kuda dan huruf N','e4 e5','Nf3','N berarti knight atau kuda. K dipakai raja. Kuda berpindah dua petak lalu satu ke samping dan dapat melompati bidak. Serang pion e5 dari f3.'],
 ['Gajah dan benteng','e4 e5 Nf3 Nc6','Bc4 Bc5 O-O','B adalah gajah yang bergerak diagonal. R adalah benteng yang bergerak lurus. Keluarkan gajah f1 ke c4. Setelah balasan, rokade dengan menggeser raja dua petak ke kanan.'],
 ['Menangkap dengan x','e4 d5','exd5 Qxd5 Nc3','Huruf kecil e menunjukkan lajur asal pion. x berarti menangkap. Ambil pion d5. Setelah menteri hitam (Q) membalas, serang menteri dengan kuda dari b1.'],
 ['Dua kuda, satu tujuan','4k3/7p/8/8/8/8/8/1N2KN2','Nbd2','Kedua kuda dapat mencapai d2. Nbd2 meminta kuda dari lajur b. Jika dua benteng selajur bisa mencapai a2, R1a2 memilih benteng dari baris pertama.'],
 ['Rokade panjang','r3k2r/8/8/8/8/8/8/R3K2R w KQkq','O-O-O','O-O-O berarti rokade panjang. Geser raja e1 ke c1. Benteng a1 pindah ke d1. Raja dan benteng belum pernah bergerak, jalur kosong, raja tidak sedang skak dan tidak melintasi atau berakhir di petak yang diserang.'],
 ['En passant','e4 a6 e5 d5','exd6','Pion d7 baru saja maju dua petak. Pion e5 boleh menangkapnya seolah berhenti di d6. Hak khusus ini hanya berlaku pada langkah langsung berikutnya.'],
 ['Promosi dan skak','7k/P7/8/8/8/8/8/4K3','a8=Q+','Majukan pion ke a8. Pilih Q untuk menteri. Tanda = menunjukkan promosi dan + berarti skak. R, B dan N juga sah. Tanda # berarti skakmat.']
]],
['Pola skakmat',1,[
 ['Raja menopang menteri','7k/8/5KQ1/8/8/8/8/8','Qg7#','Letakkan menteri di samping raja lawan. Raja f6 menjaga g7 sehingga menteri tidak dapat ditangkap.'],
 ['Benteng di tepi','7k/5K2/8/8/8/8/8/R7','Rh1#','Raja f7 menutup g7 dan g8. Cari skak sepanjang lajur h yang juga menutup h7.'],
 ['Baris belakang','6k1/5ppp/8/8/8/8/8/4R1K1','Re8#','Tiga pion memenjarakan raja sendiri. Masuk dengan benteng ke baris kedelapan.'],
 ['Tangga dua benteng','7k/R7/1R6/8/8/8/8/K7','Rb8#','Benteng a7 menyekat baris ketujuh. Pakai benteng lain untuk memberi skak di baris terakhir.'],
 ['Mat terkurung','6rk/6pp/8/4N3/8/8/8/4K3','Nf7#','Kuda bisa melompati pertahanan. Dari f7 ia menyerang h8 sementara semua petak lari sudah terisi.'],
 ['Mat cepat oleh Hitam','f3 e5 g4','Qh4#','Papan dilihat dari sisi Hitam. Pion f putih telah meninggalkan diagonal e1 sampai h4. Berikan skak dengan menteri dari d8.']
]],
['Prinsip pembukaan',2,[
 ['Dua pion pusat','d4 d5','c4','Tantang pion d5 dari samping. Gambit Menteri menawarkan pion c agar pengaruh Hitam di pusat berkurang.'],
 ['Pertahanan Sisilia','e4','c5','Jawab dari sayap. Pion c5 menguasai d4 tanpa meniru langkah Putih.'],
 ['Pembukaan Italia','e4 e5 Nf3 Nc6','Bc4','Arahkan gajah ke f7, petak yang pada posisi ini hanya dibela raja. Perhatikan jalur rokade yang terbuka.'],
 ['Pembukaan Spanyol','e4 e5 Nf3 Nc6','Bb5','Tekan kuda yang menjaga e5. Menangkapnya segera belum tentu memenangkan pion karena Hitam punya serangan balik.'],
 ['Raja aman','e4 e5 Nf3 Nc6 Bc4 Bc5','O-O','Hubungkan pertahanan raja dengan perkembangan benteng. Geser raja e1 ke g1.'],
 ['Buka pusat','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6','d4 exd4 cxd4','Dorong d4 dengan dukungan pion c3. Setelah pertukaran, rebut kembali dengan pion c dan amati dua pion pusat.']
]],
['Taktik',1,[
 ['Garpu kuda','3k3r/8/8/4N3/8/8/8/K7','Nf7+','Dari f7 kuda menyerang raja d8 dan benteng h8. Skak memberi waktu untuk mengambil benteng.'],
 ['Paku mutlak','4k3/4n3/8/8/8/8/8/R5K1','Re1','Benteng, kuda, dan raja berada di satu lajur. Kuda e7 tidak boleh bergerak karena akan membuka skak.'],
 ['Tusuk sate','4q3/8/4k3/8/8/8/8/R5K1','Re1+ Kd6 Rxe8','Skak memaksa raja keluar dari lajur e. Tangkap menteri yang ditinggalkannya.'],
 ['Serangan terbuka','4k3/8/8/8/4B3/8/8/K3R3','Bd5+','Geser gajah dari lajur e ke d5. Benteng di belakangnya memberi skak.'],
 ['Skak ganda','4k3/8/8/8/4B3/8/8/K3R3','Bc6+','Gajah di c6 dan benteng di e1 sama-sama menyerang raja e8. Satu-satunya jenis balasan adalah langkah raja.'],
 ['Tukar untuk remis','3qk3/8/8/8/8/8/8/3R2K1','Rxd8+','Selamatkan posisi dengan menukar benteng untuk menteri. Jika raja mengambil benteng di d8, hanya dua raja yang tersisa sehingga partai remis.'],
 ['Garpu pion','6k1/8/2n1b3/8/3P4/8/8/6K1','d5','Pion menyerang diagonal, bukan lurus. Dari d5 ancam dua buah minor sekaligus.'],
 ['Menutup garis skak','4r1k1/8/8/8/8/8/3B4/4K3','Be3','Gajah dari d2 memotong garis benteng e8. Skak kuda tidak dapat ditutup dengan cara ini.'],
 ['Singkirkan penjaga','6k1/5ppp/5n2/6B1/8/8/8/4R1K1','Bxf6 gxf6 Re8+','Hilangkan kuda yang menjaga e8. Setelah pion g membalas, beri skak dari e8. Pion g sudah membuka jalan lari raja.'],
 ['Serangan ganda menteri','4k3/8/8/8/7r/8/8/Q5K1','Qa4+','Cari diagonal skak ke e8. Dari a4 menteri juga membidik benteng di h4.']
]],
['Permainan posisi',3,[
 ['Lajur terbuka','6k1/pp3ppp/8/8/8/8/PP3PPP/R5K1','Rd1','Benteng paling mudah menembus barisan lawan lewat lajur tanpa pion. Ambil lajur d.'],
 ['Benteng di baris ketujuh','6k1/pp3ppp/8/8/8/8/PP3PPP/3R2K1','Rd7','Serang pion b7 dan f7 dari samping sambil membatasi ruang gerak raja.'],
 ['Petak kuat','6k1/pp3ppp/8/8/4P3/2N5/PP3PPP/6K1','Nd5','Pion e4 menopang d5. Pion lawan di lajur c dan e sudah tidak ada sehingga sulit mengusir kuda dengan pion.'],
 ['Rantai pion','6k1/5ppp/8/3P4/8/4P3/5PPP/6K1','e4','Hubungkan pion. Pion di e4 menopang d5 dari belakang dan menjadi pangkal rantai.'],
 ['Ruang di sayap','6k1/5ppp/8/8/1P6/P7/5PPP/6K1','b5','Dorong pion b agar menguasai a6 dan c6. Perhatikan bahwa a3 kini tidak lagi menjaganya.'],
 ['Gajah di diagonal panjang','6k1/5ppp/8/8/8/6P1/5P1P/4KB2','Bg2','Fianchetto menempatkan gajah di belakang pion g3. Ikuti diagonal g2 sampai a8.'],
 ['Jalan lari raja','4r1k1/5ppp/8/8/8/8/5PPP/3R2K1','h3','Sediakan h2 untuk raja sebelum benteng lawan memasuki baris pertama.'],
 ['Blokade','6k1/8/8/8/3p4/8/5N2/6K1','Nd3','Tempatkan kuda tepat di depan pion bebas hitam. Pion d4 tak dapat maju atau menangkap kuda di depannya.']
]],
['Permainan akhir',4,[
 ['Aktifkan raja','7k/7p/8/8/8/8/P7/4K3','Kd2','Setelah menteri hilang dan keadaan aman, bawa raja mendekati pusat dan jalur pion.'],
 ['Oposisi','8/4k3/8/8/4K3/8/4P3/8','Ke5','Tempatkan dua raja pada satu lajur dengan satu petak kosong di antaranya. Hitam harus mengalah.'],
 ['Aturan persegi','7k/8/8/8/P7/8/8/7K','a5','Pion tinggal tiga langkah setelah a5. Raja h8 berada di luar persegi a5 sampai d8 sehingga tak dapat mengejar.'],
 ['Pion bebas jauh','4k3/6pp/8/P7/8/8/6PP/4K3','a6','Paksa raja lawan mempertimbangkan sayap jauh sebelum ia dapat menyerang pion sisi raja.'],
 ['Benteng di belakang pion','6k1/8/P7/8/8/8/7K/3R4','Ra1','Dukung pion bebas a6 dari belakang. Saat pion maju, ruang gerak benteng ikut bertambah.'],
 ['Potong raja','5k2/8/8/2PK4/8/8/8/R7','Re1','Batasi raja f8 agar sulit menyeberangi lajur e untuk mengejar pion c.'],
 ['Hindari pat','7k/5K2/6Q1/8/8/8/8/8','Qg7#','Qg6 mengurung raja h8. Beri skak untuk menang. Jika Putih hanya menunggu dengan langkah yang tetap mengurung raja tanpa skak, hasilnya pat.'],
 ['Promosi kuda','8/2P1k3/8/8/8/8/8/K7','c8=N+','Pilih kuda. Dari c8 kuda memberi skak ke e7, sedangkan promosi menteri tidak memberi skak langsung.'],
 ['Lucena, siapkan jembatan','1K6/1P3k2/8/8/8/8/r7/3R4','Rd4 Ra1 Kc7 Rc1+ Kb6 Rb1+ Kc6 Rc1+ Kb5 Rb1+ Rb4','Siapkan jembatan di baris keempat. Keluarkan raja melalui c7, lalu hindari skak sambil mendekati benteng sendiri. Pada skak terakhir, tutup lajur b dengan benteng yang dijaga raja. Pion b7 siap promosi.'],
 ['Philidor, bertahan di baris ketiga','4k3/8/r7/4K3/4P3/8/8/7R b -','Rb6 Kd5 Ra6 e5 Rb6 e6 Rb1 Kd6 Rd1+ Ke5 Re1+ Kf6 Rf1+','Pertahankan benteng hitam di baris keenam, baris ketiga dari sisi Hitam. Tahan raja putih. Saat pion maju ke e6, beralih ke skak dari belakang.']
]],
['Kalkulasi lanjutan',6,[
 ['Korban menteri dan mat terkurung','5r1k/6pp/8/6N1/2Q5/8/8/6K1','Nf7+ Kg8 Nh6+ Kh8 Qg8+ Rxg8 Nf7#','Paksa raja ke g8, lalu berikan skak ganda dari h6. Menteri masuk ke g8 dengan perlindungan kuda. Benteng terpaksa menangkap dan menutup petak terakhir rajanya sendiri.'],
 ['Korban menteri','e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6','Nxe5 Bxd1 Bxf7+ Ke7 Nd5#','Jalur mat Légal. Setelah kuda meninggalkan f3, Hitam bisa mengambil menteri. Dalam variasi ini dua kuda dan gajah menutup semua jalan lari.'],
 ['Hitung balasan paksa','e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5','Qg5 Nxf7 Qxg2','Uji urutan jebakan Blackburne Shilling. Serang pion g2 dan kuda e5. Jika kuda mengambil f7, ancam benteng h1.'],
 ['Mat dengan kuda','e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1','Qxe4+ Be2 Nf3#','Skak menteri memancing gajah ke e2, lalu kuda d4 melompat ke f3. Periksa setiap petak di sekitar raja.'],
 ['Profilaksis','r1bqk2r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq','h3','Antisipasi lompatan kuda f6 ke g4 dengan mengendalikan g4. Bandingkan biaya satu tempo dengan manfaatnya.'],
 ['Terobosan pion','8/ppp5/8/PPP5/8/8/7k/5K2','b6 axb6 c6 bxc6 a6','Korbankan pion tengah untuk menarik pion a. Setelah c6 dan tangkapan berikutnya, pion a bebas melaju.'],
 ['Hindari jebakan pembukaan','e4 e5 Nf3 Nc6 Bc4 Nd4','O-O','Tolak pion e5 yang tampak gratis. Rokade mengamankan raja dan menyiapkan benteng di f1.'],
 ['Kombinasi di f7','e4 e5 Bc4 Nc6 Qh5 Nf6','Qxf7#','Gabungkan ancaman gajah dan menteri ke f7. Periksa mengapa raja tidak boleh menangkap menteri dan mengapa tidak ada sela untuk menutup skak.']
]]
];
