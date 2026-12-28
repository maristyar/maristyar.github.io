# Mesin dan aturan catur

- [chess.js 1.4.0](https://www.npmjs.com/package/chess.js/v/1.4.0) memakai distribusi ESM dari `dist/esm/chess.js`. Lihat [lisensi BSD](chess-LICENSE.txt).
- [Stockfish.js 18.0.0](https://www.npmjs.com/package/stockfish/v/18.0.0) memakai pasangan `stockfish-18-lite-single.js` dan `stockfish-18-lite-single.wasm` tanpa modifikasi. Copyright Stockfish contributors dan Chess.com, LLC. Lihat [GNU GPL versi 3](stockfish-LICENSE.txt).
- [Kode sumber, instruksi kompilasi dan skrip build](https://github.com/nmrugg/stockfish.js/tree/3f5d4d17bee569cbec41d5f6abed23717eb17c01) dan [arsip sumber](https://github.com/nmrugg/stockfish.js/archive/3f5d4d17bee569cbec41d5f6abed23717eb17c01.tar.gz). Jaringan evaluasi oleh Linmiao Xu disertakan dalam biner. [Berkas jaringan](https://tests.stockfishchess.org/nns?network_name=nn-9067e33176e).
- Mesin berjalan dalam Worker terpisah lewat pesan UCI. Saat memperbarui mesin, cocokkan nama berkas di `../engine.js`, versi, lisensi, jaringan, dan tautan sumber di sini serta di panduan aplikasi.

