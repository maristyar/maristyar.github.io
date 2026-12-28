import {Chess} from './vendor/chess.js';
import {modules,references} from './lessons.js';
import {puzzles} from './puzzles.js';
export const names={p:'pion',n:'kuda',b:'gajah',r:'benteng',q:'menteri',k:'raja'};
export const side=c=>c==='w'?'Putih':'Hitam';
export function explain(m){
 if(m.isKingsideCastle())return 'rokade pendek';
 if(m.isQueensideCastle())return 'rokade panjang';
 return names[m.piece]+' '+m.from+(m.captured?' mengambil '+names[m.captured]+' di ':' ke ')+m.to+
 (m.isEnPassant()?' en passant':'')+(m.promotion?', promosi '+names[m.promotion]:'')+
 (m.san.endsWith('#')?', skakmat':m.san.endsWith('+')?', skak':'');
}
export const lessons=modules.flatMap(([group,ref,rows])=>rows.map(([title,setup,line,body])=>({
 group,title,setup,line:line.split(' '),body,ref:references[title.startsWith('Lucena')||title.startsWith('Philidor')?5:title==='Terobosan pion'?7:ref]
})));
const themes=['Mat dalam 1','Mat dalam 2','Mat dalam 3','Taktik','Bertahan','Akhir benteng'];
export const challenges=puzzles.map(([setup,line],i)=>{
 const key=[20,40,55,70,85,100].findIndex(n=>i<n);
 return {setup,line:line.split(' '),group:themes[key],title:'Puzzle '+(i+1),body:[
 'Temukan skakmat dalam satu langkah.','Paksa skakmat dalam dua langkah.','Cari rangkaian mat dalam tiga langkah.',
 'Cari langkah terkuat, lalu manfaatkan balasannya.','Selamatkan raja dari skak dan temukan kelanjutannya.','Hitung ancaman benteng dan perlombaan promosi.'
 ][key]};
});
export function position(setup){
 if(setup.includes('/'))return new Chess(setup.split(' ').length===6?setup:setup+(setup.includes(' ')?'':' w -')+' - 0 1');
 const g=new Chess();
 if(setup)for(const san of setup.split(' '))g.move(san);
 return new Chess(g.fen());
}
export const notation=[
 ['Papan','Dari sisi Putih, lajur a–h dibaca dari kiri ke kanan dan baris 1–8 dari bawah ke atas. e4 berarti lajur e, baris 4. Koordinat tetap saat papan dibalik.'],
 ['Buah catur','K = king (raja), Q = queen (menteri), R = rook (benteng), B = bishop (gajah), N = knight (kuda). Pion tidak memakai huruf dalam notasi langkah SAN.'],
 ['Bergerak','Raja satu petak ke segala arah, menteri sepanjang garis lurus atau diagonal. Benteng lurus, gajah diagonal. Kuda melompat dua petak lalu satu menyamping. Pion maju satu, boleh dua dari petak awal jika jalur kosong, dan menangkap satu petak diagonal ke depan.'],
 ['Menang dan pat','Tujuan catur adalah skakmat. Raja yang diserang harus keluar dari skak. Raja tidak pernah ditangkap dan kedua raja tidak boleh bersebelahan. Jika tidak ada langkah sah dan raja tidak sedang skak, hasilnya remis karena pat.'],
 ['Nilai relatif','Untuk menilai pertukaran, gunakan perkiraan pion 1, kuda dan gajah 3, benteng 5, menteri 9. Raja tidak punya harga tukar. Posisi, keselamatan raja, dan ancaman mat dapat mengubah keputusan.'],
 ['1. e4 e5 2. Nf3','Nomor diikuti langkah Putih lalu Hitam. e4 berarti pion ke e4. 1...e5 adalah balasan pertama Hitam. Nf3 berarti kuda ke f3. Klik langkah saat bermain untuk membaca asal dan tujuannya.'],
 ['x, + dan #','Bxc6 berarti gajah menangkap di c6. exd5 berarti pion dari lajur e menangkap di d5. + berarti skak dan # skakmat. Jika skak, pindahkan raja, tangkap penyerang, atau tutup garis serang bila sah.'],
 ['Nbd2, R1e2, Qh4e1','Bila lebih dari satu buah sejenis bisa ke tujuan, tambahkan lajur asal, baris asal, atau keduanya. Nbd2 berarti kuda dari lajur b ke d2.'],
 ['O-O, O-O-O, =Q','Rokade pendek dan panjang ditulis dengan huruf O. Untuk rokade pindahkan raja dua petak ke arah benteng. e8=Q berarti pion berubah menjadi menteri. e.p. menandai en passant.'],
 ['!, ?, !?, ?!','Anotasi komentator. ! langkah baik, !! luar biasa, ? kesalahan, ?? blunder, !? menarik dan ?! meragukan. Tanda ini bukan bagian wajib SAN.'],
 ['Hasil dan waktu','1-0 Putih menang, 0-1 Hitam menang, 1/2-1/2 remis, * belum selesai. 3+2 berarti tiga menit per pemain dan tambahan dua detik setelah tiap langkah.'],
 ['Remis','Pat terjadi saat pemain tanpa langkah sah tidak sedang skak. Remis juga bisa disepakati atau terjadi karena materi tidak cukup. Klaim pengulangan tiga kali atau 50 langkah tanpa gerak pion maupun tangkapan lewat menu. Lima pengulangan dan 75 langkah berlaku otomatis.'],
 ['PGN, FEN, UCI','PGN menyimpan catatan partai. FEN menyimpan posisi, giliran, hak rokade, petak en passant dan dua penghitung. Huruf besar FEN untuk Putih, kecil untuk Hitam. Angka berarti petak kosong. UCI seperti e2e4 atau e7e8q menyebut asal, tujuan dan promosi.']
];
