'use strict';
const lengths=[[1573,1107],[1764,1210],[1931,1303],[2237,1463],[2465,1592]];

const lengthControl=range('L','Panjang L',0,5000,1,'µm');
const gap=range('g','Celah pandu',0,4,1,idx=>fmt(3.75+idx*.25)+' µm');
const power=({L,g})=>lengths[g].map((l,i)=>100*(i?Math.sin:Math.cos)(Math.PI*L/(2*l))**2);
const separated=s=>Math.min(...power(s))>=97;
const result=s=>'Ke tujuan masing-masing '+power(s).map(p=>fmt(p,1)+'%').join(' dan ')+'. '+(separated(s)?'Kedua warna sudah terpisah.':'Cari A tebal di atas dan B tebal di bawah.');
const formula='P(B) / P(masuk) = sin²(πL / 2L₀)';
function guides({L,g}){
 const [a,b]=lengths[g],x=55+L*.076;
 function route(wave,L0,cy,c){
  const p=l=>Math.cos(Math.PI*l/(2*L0))**2;
  const rows=times(2,j=>{
   const y=cy+(j?31:-31);
   const edge=(t,sign)=>[55+380*t,y+sign*15*(j?1-p(5000*t):p(5000*t))];
   const band=times(201,i=>edge(i/200,1).join(' ')+' ')+times(201,i=>edge(1-i/200,-1).join(' ')+' ');
   return box(54,y-16,382,32,mist,6)+'<polygon fill="'+c+'" points="'+band+'"/>'+
   label(511,y+6,fmt(100*(j?1-p(L):p(L)),1)+'%',dark,'end',17)+dot(x,y,5,'white')+dot(x,y,3,c);
  });
  return label(24,cy-62,wave+' nm',c)+label(500,cy-62,'L₀ = '+fmt(L0)+' µm',dark,'end',17)+
   label(44,cy-25,'A',dark,'end')+label(44,cy+37,'B',dark,'end')+rows;
 }
 const art=route(1310,a,92,sea)+route(1550,b,255,fire)+line('M'+x+' 43V145M'+x+' 206V313',dark,2,'5 4')+marker(x,322)+label(260,355,'L = '+fmt(L)+' µm',dark,'middle',17);

 return [art,'Ketebalan pita menunjukkan daya di setiap pandu.'];
}
discover({
 initial:{L:0,g:2},draw:guides,drag:x=>['L',Math.round((x-55)/.076)],
 steps:[
 {hint:'Coba panjang L di antara 1.900 dan 1.960 µm.',task:'Pindahkan 1310 nm dari A ke B.',touch:true,controls:[lengthControl],goal:s=>power(s)[0]<=1,
 note:s=>power(s)[0]<=1?'Hampir semua daya di B. Jarak pindah penuh pertama disebut panjang kopling L₀.':'Geser garis ke kanan sampai B menerima minimal 99% daya hijau. Coba dekat 1.931 µm.'},
 {hint:'Dua kali panjang kopling hijau adalah 3.862 µm.',task:'Kembalikan hijau ke A sambil menjaga jingga di B.',touch:true,controls:[lengthControl],goal:separated,
 formula,note:s=>separated(s)?'Di dekat 3.862 µm, hijau menempuh 2L₀ dan jingga hampir 3L₀. Keduanya keluar di port berbeda.':'Cari minimal 97% di tiap tujuan. Coba dua kali L₀ hijau.'},
 {task:'Celah melebar ke 4,75 µm. Pisahkan lagi kedua warna.',set:{g:4},touch:true,controls:[lengthControl],
 goal:separated,note:s=>separated(s)?'Berhasil. Celah yang lebih lebar membutuhkan pandu lebih panjang dalam model ini.':'Target 97% di A hijau dan B jingga. Perhatikan nilai L₀ yang baru.',
 hint:'Mulai dari dua kali L₀ hijau, lalu geser sedikit ke kiri bila perlu.'},
 {hint:'Mulai di A, lalu berpindah ke B, ke A, dan sekali lagi ke port seberang.',task:'Di mana cahaya keluar setelah 3L₀?',set:{L:4776,guess:null},controls:[choices('guess',[[0,'Port A'],[1,'Port B'],[2,'Terbagi rata']])],
 goal:s=>s.guess===1,note:s=>s.guess===1?'Benar. Kelipatan ganjil menukar port. Kelipatan genap mengembalikan cahaya ke port asal.':'Ikuti pita jingga dari A. Setiap jarak L₀ menukar port keluar.'},
 {task:'Uji rancangan Anda.',touch:true,controls:[lengthControl,gap],formula,note:result}
 ]
});
