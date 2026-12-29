'use strict';
// Synthetic training set. The independently verified test point is held out.
const base=[[14,23,0],[22,42,0],[33,42,0],[28,31,0],[40,25,0],[49,39,0],[18,64,0],[43,60,0],[57,51,1],[56,75,1],[68,67,1],[72,43,1],[81,25,1],[84,83,1],[68,90,1],[29,75,1]];
const extra=[[37,33,1],[32,35,1],[37,38,1]];
let readings=base;
function train(count){
 if(readings.length===base.length+count)return;
 readings=base.concat(extra.slice(0,count));
 fields.clear();
}
function classify(x,y,k){
 const near=readings.map(([a,b,c])=>({a,b,c,d:Math.hypot(a-x,b-y)})).sort((a,b)=>a.d-b.d).slice(0,k);
 const votes=near.reduce((v,p)=>v+p.c,0);
 return {near,votes,high:votes>k/2};
}
const X=a=>46+a*2.82,Y=b=>303-b*2.82;
const point=(x,y,c)=>c?'<path d="M'+x+' '+(y-8)+'l8 14h-16Z" fill="'+fire+'"/>':dot(x,y,6,sea);
const fields=new Map();
function field(k){
 if(!fields.has(k)){
  let bg='';
  for(let j=0;j<100;j++){
   let left=0,prev=classify(.5,j+.5,k).high;
   for(let i=1;i<=100;i++){
    const next=i<100?classify(i+.5,j+.5,k).high:!prev;
    if(next!==prev){bg+=box(X(left),Y(j+1),(i-left)*2.82,3.2,prev?'#fae4d9':mist,0);prev=next;left=i}
   }
  }
  fields.set(k,bg);
 }
 return fields.get(k);
}

const examples=range('n','Contoh tambahan',0,3,1,'');
const neighbors=range('k','Tetangga k',1,9,2,'');
const votesFor=s=>classify(s.x,s.y,s.k);
const voteText=s=>{
 const r=votesFor(s);
 return (r.high?'Kuat':'Stabil')+' menang '+Math.max(r.votes,s.k-r.votes)+' dari '+s.k+' suara.';
};
function chart({k,x,y,n}){
 train(n);
 const {near,votes,high}=classify(x,y,k);
 const art='<defs><clipPath id="frame"><rect x="46" y="21" width="282" height="282"/></clipPath></defs><g clip-path="url(#frame)">'+
 field(k)+
 times(4,i=>line('M46 '+Y(20*(i+1))+'H328M'+X(20*(i+1))+' 21V303','#fff',1))+
 '<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="'+near.at(-1).d*2.82+'" fill="none" stroke="'+dark+'" stroke-dasharray="4 3"/>'+
 near.map(p=>line('M'+X(x)+' '+Y(y)+'L'+X(p.a)+' '+Y(p.b),dark,1.5)).join('')+
 readings.map(([a,b,c])=>point(X(a),Y(b),c)).join('')+'</g>'+
 dot(X(x),Y(y),6,'white')+dot(X(x),Y(y),4,dark)+
 label(188,340,'Amplitudo',dark,'middle',18)+'<g transform="translate(27 160) rotate(-90)">'+label(0,0,'Frekuensi',dark,'middle',18)+'</g>'+
 label(355,54,'k = '+k,dark,'start',24)+point(362,98,0)+label(379,104,'Stabil',sea)+
 label(355,135,(k-votes)+' suara')+point(362,186,1)+label(379,192,'Kuat',fire)+
 label(355,223,votes+' suara')+dot(362,276,7,dark)+label(379,282,'Data uji',dark,'start',17);

 return [art,'Prediksi KNN: '+(high?'getaran kuat':'mesin stabil')+'.'];
}
discover({
 initial:{k:5,n:0,x:35,y:36,guess:null},draw:chart,
 drag:(x,y)=>({x:clamp(Math.round((x-46)/2.82),0,100),y:clamp(Math.round((303-y)/2.82),0,100)}),
 steps:[
 {hint:'Apakah contoh mesin dengan getaran kuat tersedia di sekitar titik uji?',task:'Lima tetangga sepakat. Pasti benar?',controls:[choices('guess',[[1,'Pasti'],[2,'Belum tentu']])],goal:s=>s.guess===2,
 note:s=>s.guess===null?'Titik hitam adalah mesin yang diuji. Semua tetangga terdekatnya berlabel stabil.':'Pemeriksaan terpisah menemukan getaran kuat. Lima suara bulat pun bisa salah saat data latih kurang beragam.'},
 {hint:'Dari lima suara, butuh tiga untuk mengubah mayoritas.',task:'Tambahkan contoh getaran kuat di dekat titik uji.',controls:[examples],goal:s=>votesFor(s).high,
 formula:'Kelas = mayoritas dari k tetangga',
 note:s=>voteText(s)+(s.n===3?' Contoh baru mengubah prediksi tanpa mengubah mesin.':' Geser sampai prediksi sesuai hasil pemeriksaan.')},
 {hint:'Pada k = 5 ada tiga suara kuat. Tambahkan dua tetangga stabil.',task:'Cari k terkecil yang membuat prediksi salah lagi.',controls:[neighbors],goal:s=>s.k===7,
 note:s=>voteText(s)+(s.k===7?' Empat tetangga stabil mengalahkan tiga contoh kuat.':s.k>7?' Coba k lebih kecil.':' Perbesar k untuk menyertakan tetangga yang lebih jauh.')},
 {hint:'Kesepakatan data latih tidak memastikan keadaan mesin uji.',task:'Apa arti 5 dari 5 suara stabil?',set:{n:0,k:5,guess:null},controls:[choices('guess',[[1,'Mesin pasti stabil'],[2,'Tetangga sepakat']])],goal:s=>s.guess===2,
 note:s=>s.guess===2?'Tepat. Uji model dengan data terpisah sebelum memercayai prediksinya.':'Skor suara hanya menghitung label contoh terdekat. Ingat hasil pemeriksaan mesin.'},
 {task:'Geser titik uji pada peta.',controls:[examples,neighbors],touch:true,
 keys:(key,s)=>({x:clamp(s.x+(key==='ArrowRight')-(key==='ArrowLeft'),0,100),y:clamp(s.y+(key==='ArrowUp')-(key==='ArrowDown'),0,100)}),
 formula:'d = √(Δx² + Δy²)',note:s=>voteText(s)+' Warna latar menunjukkan kelas prediksi di setiap posisi.'}
 ]
});
