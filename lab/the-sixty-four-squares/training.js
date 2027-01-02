import {Chess,SQUARES} from './vendor/chess.js';
import {icon} from './pieces.js';
import {names,side,position} from './course.js';

// Each challenge starts afresh. The first target shows legal moves, the second tests recall.
export const drills=[
 ['p','Pion maju lurus dan menangkap satu petak secara diagonal.',['7k/8/8/8/8/8/4P3/K7','e2','e4','Maju dua petak dari posisi awal.'],['7k/8/8/3p4/4P3/8/8/K7','e4','d5','Tangkap pion hitam.']],
 ['r','Benteng bergerak lurus tanpa melompati buah.',['7k/8/8/8/3R4/8/8/K7','d4','d7','Naik tiga petak.'],['7k/8/8/8/1n3R2/8/8/K7','f4','b4','Tangkap kuda di baris yang sama.']],
 ['b','Gajah selalu berada di petak dengan warna yang sama.',['6k1/8/8/8/3B4/8/8/K7','d4','g7','Ikuti diagonal ke g7.'],['7k/8/8/1r6/8/8/4B3/K7','e2','b5','Tangkap benteng.']],
 ['n','Kuda bergerak membentuk huruf L dan boleh melompat.',['7k/8/8/8/3N4/8/8/K7','d4','e6','Dua ke atas lalu satu ke kanan.'],['7k/8/8/8/8/5p2/6PP/K5N1','g1','f3','Lompati barisan dan tangkap pion.']],
 ['q','Menteri menggabungkan gerak benteng dan gajah.',['6k1/8/8/8/3Q4/8/8/K7','d4','a7','Bergerak diagonal ke a7.'],['7k/8/3r4/8/8/3Q4/8/K7','d3','d6','Ambil benteng di lajur d.']],
 ['k','Raja bergerak satu petak dan harus menghindari serangan.',['7k/8/8/8/3K4/8/8/8','d4','e5','Maju diagonal ke e5.'],['7k/8/8/3p4/3Kp3/8/8/8','d4','d5','Tangkap pion yang tidak dilindungi.']]
];

// One edge per position keeps the explanation specific to the move.
export const branches={
 '':[
 ['e4','Pion raja','Kuasai d5 dan buka jalan gajah f1.'],
 ['d4','Pion menteri','Kuasai e5 dengan pion yang dijaga menteri.'],
 ['c4','Inggris','Tekan d5 dari sayap sambil menunda langkah pion pusat.']],
 'e4':[
 ['e5','Permainan terbuka','Imbangi pusat dan bebaskan gajah f8.'],
 ['c5','Sisilia','Tantang d4 dengan pion sayap.'],
 ['e6','Prancis','Siapkan dorongan d5 dengan dukungan pion e6.'],
 ['c6','Caro-Kann','Siapkan d5 sambil menjaga diagonal gajah c8 tetap terbuka.']],
 'e4 e5':[['Nf3','Kuda raja','Kembangkan kuda sambil menyerang e5.'],['Bc4','Pembukaan gajah','Bidik f7 dengan segera.']],
 'e4 e5 Nf3':[['Nc6','Pertahanan klasik','Lindungi e5 dan kendalikan d4.'],['Nf6','Petrov','Balas ancaman dengan menyerang e4.']],
 'e4 e5 Nf3 Nc6':[['Bc4','Italia','Bidik f7 dan siapkan rokade pendek.'],['Bb5','Spanyol','Beri tekanan pada kuda penjaga e5.'],['d4','Skotlandia','Buka pusat sebelum Hitam selesai berkembang.']],
 'e4 e5 Nf3 Nc6 Bc4':[['Bc5','Giuoco Piano','Arahkan gajah ke f2.'],['Nf6','Dua kuda','Serang e4 dan dekatkan rokade.']],
 'e4 e5 Nf3 Nc6 Bb5':[['a6','Morphy','Paksa gajah mundur atau bertukar.'],['Nf6','Berlin','Tekan pion e4 tanpa mengusir gajah.']],
 'e4 c5':[['Nf3','Menuju Sisilia terbuka','Siapkan d4 dengan dukungan kuda.'],['c3','Alapin','Siapkan d4 agar bisa membalas tangkapan dengan pion.']],
 'e4 c6':[['d4','Pusat luas','Kuasai pusat sebelum Hitam memainkan d5.']],
 'e4 e6':[['d4','Dua pion pusat','Bangun pusat yang akan diuji oleh d5.']],
 'd4':[['d5','Pusat simetris','Jaga e4 dan buka diagonal gajah c8.'],['Nf6','Pertahanan India','Kendalikan e4 dengan kuda.']],
 'd4 d5':[['c4','Gambit menteri','Tawarkan pion sayap untuk mengalihkan pion d5.'],['Bf4','London','Keluarkan gajah sebelum memainkan e3.']],
 'd4 d5 c4':[['e6','Gambit ditolak','Pertahankan d5 dengan pion e6.'],['dxc4','Gambit diterima','Tukar kendali pusat dengan pion c4.'],['c6','Slavia','Jaga d5 tanpa menutup jalan gajah c8.']],
 'c4':[['e5','Sisilia terbalik','Ambil ruang di pusat dan kendalikan d4.'],['c5','Inggris simetris','Imbangi kendali pusat dari sayap.']]
};

export function classroom({sheet,html,button,content,add,learned,persist,path}){
 function diagram(game,from='',attempt,show=false,last){
  const grid=html('div','','diagram');
  const moves=from?game.moves({square:from,verbose:true}):[];
  SQUARES.forEach((sq,i)=>{
   const piece=game.get(sq);
   const cell=attempt?button('',()=>attempt(sq,moves)):html('div','');
   cell.className=((i+(i>>3))%2?'shade ':'')+(sq===from||[last?.from,last?.to].includes(sq)?'origin ':'')+(show&&moves.some(m=>m.to===sq)?'possible':'');
   if(piece)cell.innerHTML=icon(piece.type,piece.color);
   cell.setAttribute('aria-label',sq+(piece?' '+names[piece.type]+' '+side(piece.color):''));
   if(i%8===0)cell.append(html('small',sq[1],'rank'));
   if(i>=56)cell.append(html('small',sq[0],'file'));
   grid.append(cell);
  });
  content.append(grid)
 }
 function drill(i,round=0){
  const [type,rule,...tasks]=drills[i], [setup,from,to,goal]=tasks[round],game=position(setup);
  sheet('Gerak '+names[type],rule);
  const prompt=html('p',goal);prompt.setAttribute('role','status');
  const attempt=(sq,moves)=>{
   if(sq!==to){
    prompt.textContent=(moves.some(m=>m.to===sq)?'Sah, tetapi belum sesuai sasaran. ':type==='k'&&game.isAttacked(sq,'b')?'Petak itu diserang lawan. ':'Periksa pola geraknya. ')+goal;
    return
   }
   const m=game.move({from,to});
   sheet('Gerak '+names[type],'Tepat! '+m.san+' dari '+from+' ke '+to+'.');
   content.closest('dialog').dataset.result='win';
   diagram(game,'',null,false,m);
   if(round===0)add('Uji sendiri',()=>drill(i,1),'solid');
   else{
    learned.add(type);persist();
    const next=drills.findIndex(d=>!learned.has(d[0]));
    if(next>=0)add('Lanjut ke '+names[drills[next][0]],()=>drill(next),'solid')
   }
   add('Jalur belajar',path)
  };
  diagram(game,from,attempt,!round);
  content.append(prompt);
  add('Jalur belajar',path)
 }
 function explore(line=[],last){
  const game=new Chess(),history=line.map(s=>game.move(s)),key=line.join(' ');
  sheet(last?.[1]||'Jelajah pembukaan',last?.[2]||'Pilih langkah untuk melihat posisi dan rencana di baliknya.');
  diagram(game,'',null,false,history.at(-1));
  if(line.length)content.append(html('p',line.map((m,i)=>(i%2?'':(i/2+1)+'. ')+m).join(' '),'moves'));
  if(branches[key]){
   content.append(html('h3','Langkah '+side(game.turn())));
   for(const option of branches[key])add(option[0]+'   '+option[1],()=>explore([...line,option[0]],option))
  }else content.append(html('p','Akhir variasi contoh. Kembali satu langkah untuk mencoba cabang lain.'));
  if(line.length)add('Mundur satu langkah',()=>{
   const prev=line.slice(0,-1);
   explore(prev,prev.length?branches[prev.slice(0,-1).join(' ')].find(o=>o[0]===prev.at(-1)):null)
  },'outline');
  add('Jalur belajar',path)
 }
 return {drill,explore}
}
