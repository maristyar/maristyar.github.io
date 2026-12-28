'use strict';
// Each row gives the initial sampling rate, folded frequency, and source index.
const signals=[
  [8,2,1],[9,2,2],[10,3,0],[11,4,1],[12,5,2],
  [14,3,1,7],[15,2,0,5],[16,7,2,5],[18,4,1,8],[20,8,2,9]
];
let rate,frequencies,source,guess,minimum;
const intro=document.querySelector('main > p');
const basicTask=intro.dataset.task;
// Two integer cosine frequencies coincide when they fold to the same bin.
function folded(f,n){return Math.min(f%n,n-f%n)}
function interpret(){
  const n=rate.valueAsNumber,base=signals[level][0];
  const evidence='Dari tiga kandidat, hanya '+source+' Hz yang cocok pada '+n+' sampel/s.';
  if(level%3===0)return {evidence,question:'Jika laju dikembalikan ke '+base+' sampel/s, berapa kandidat yang kembali cocok?',
    correct:'Tiga',others:['Satu','Dua'],clue:'Bandingkan f, laju − f, dan laju + f pada sampel kosinus.',
    why:frequencies.join(', ')+' Hz memberi sampel yang sama pada laju awal. Galat nol saja belum membuktikan sumbernya.'};
  if(level%3===1){
    const f=folded(source,base);
    return {evidence,question:'Pada '+base+' sampel/s, berapa frekuensi terendah yang memberi titik yang sama?',
      correct:f+' Hz',others:[base-f+' Hz',base+f+' Hz'],clue:'Lipat frekuensi ke rentang nol hingga setengah laju sampel.',
      why:'Ketiga frekuensi terlipat ke '+f+' Hz. Bentuk gelombang di antara titik tetap bisa berbeda.'};
  }
  return {evidence,question:'Jika sinyal bisa memiliki frekuensi apa pun sampai '+source+' Hz, laju mana yang melampaui dua kali frekuensi tertinggi?',
    correct:(2*source+1)+' sampel/s',others:[(2*source-1)+' sampel/s',source+' sampel/s'],
    clue:'Kalikan batas frekuensi dengan dua, lalu pilih angka di atasnya.',
    why:'Membedakan tiga kandidat lebih mudah daripada merekonstruksi semua sinyal dalam pita yang sama. Untuk pita ini pilih laju di atas '+2*source+' sampel/s.'};
}
function begin(){
  science.views(['Jejak','Bandingkan'],draw,interpret);
  const [base,f,index,low=base-3]=signals[level];
  frequencies=[f,base-f,base+f];
  source=frequencies[index];
  guess=null;
  rate=range('Sampel/s',low,base+5,base,1,'',draw);
  minimum=Number(rate.min);
  while(minimum<=Number(rate.max)&&frequencies.some(hz=>hz!==source&&folded(hz,minimum)===folded(source,minimum)))minimum++;
  intro.textContent=level<5?'Getaran mana yang meninggalkan jejak ini?':'Cari laju sampel terendah yang sesuai.';
  intro.dataset.task=basicTask+(level<5?'':' Gunakan laju terendah yang tersedia di penggeser yang masih membedakan sinyal asli dari kedua kandidat lain.');
  const choices=document.createElement('div');
  choices.className='choices';
  choices.setAttribute('role','group');
  choices.setAttribute('aria-label','Dugaan frekuensi');
  for(const hz of frequencies){
    const b=document.createElement('button');
    b.textContent=hz+' Hz';
    b.onclick=()=>{guess=hz;draw()};
    choices.append(b);
  }
  $('controls').append(choices);
  draw();
}
const amplitude=(f,t)=>Math.cos(2*Math.PI*f*t);
function draw(){
  const count=rate.valueAsNumber;
  const samples=Array.from({length:count},(_,i)=>amplitude(source,i/count));
  function rms(f){
    return Math.sqrt(samples.reduce((s,y,i)=>s+(y-amplitude(f,i/count))**2,0)/count);
  }
  const matches=frequencies.filter(f=>rms(f)<1e-8);
  const economical=level<5||count===minimum;
  const win=matches.length===1&&matches[0]===guess&&economical;
  const x=t=>32+536*t, y=a=>164-113*a;
  const curve=Array.from({length:721},(_,i)=>[x(i/720),y(amplitude(guess,i/720))]);
  const residual=guess?samples.map((v,i)=>{
    const predicted=amplitude(guess,i/count);
    if(Math.abs(predicted-v)<1e-8)return '';
    const a=x(i/count);
    return line([[a,y(v)],[a,y(predicted)]],'var(--accent)',2,'5 4');
  }).join(''):'';
  document.querySelector('.axis').textContent=!guess?'Pilih frekuensi untuk menguji kurvanya.':rms(guess)<1e-8?'Kurva melewati semua titik.':'Garis putus-putus menunjukkan selisih.';
  const trial=guess?science.trace(curve,164):'';
  const dots=samples.map((v,i)=>'<circle cx="'+x(i/count)+'" cy="'+y(v)+'" r="8" fill="var(--accent)" stroke="white" stroke-width="2"/>').join('');
  const stems=samples.map((v,i)=>'<path d="M'+x(i/count)+' 164V'+y(v)+'" stroke="var(--accent)" opacity=".45" stroke-width="2"/>').join('');
  svg.innerHTML=science.track(8,20,584,288)+stems+'<path d="M32 51H568M32 277H568M32 164H568M300 51V277" stroke="var(--line)" stroke-width="2"/>'+
    '<g font-size="23" fill="var(--ink)"><text x="12" y="344">0 s</text><text x="300" y="344" text-anchor="middle">0,5 s</text><text x="588" y="344" text-anchor="end">1 s</text></g>'+residual+trial+dots;
  if(science.alternate){
    const foldedSource=folded(source,count);
    svg.innerHTML=science.bars(frequencies.map(hz=>[hz+' Hz',folded(hz,count),foldedSource]),count/2,' Hz',false);
    document.querySelector('.axis').textContent='Frekuensi terlipat. Lingkaran menandai hasil ukur.';
  }
  svg.setAttribute('aria-label',science.alternate?'Pada '+count+' sampel/s, hasil terlipat '+folded(source,count)+' Hz. Kandidat '+frequencies.map(f=>f+' Hz menjadi '+folded(f,count)+' Hz').join(', '):count+' sampel per detik. Amplitudo '+samples.map(v=>v.toFixed(2)).join(', '));
  document.querySelectorAll('.choices button').forEach((b,i)=>b.setAttribute('aria-pressed',String(frequencies[i]===guess)));
  const ambiguous=matches.length>1;
  $('tip').textContent=level>=5?'Bandingkan laju berurutan dari kiri. Cari laju pertama dengan satu kandidat.':
    ambiguous?'Geser laju satu langkah. Periksa jumlah kandidat yang cocok.':'Coba tiap frekuensi. Cari kurva dengan galat nol.';
  result(matches.length+' / 3',guess===null?'—':rms(guess).toFixed(2).replace('.',','),
    win?'Hanya '+guess+' Hz yang cocok pada '+count+' sampel/s.':ambiguous?(guess?'Coba ubah sampel/s agar hanya satu kurva cocok.':'Tiga sinyal bisa terlihat sama. Ubah laju sampel.'):!economical?'Coba laju lebih rendah dengan satu kandidat.':guess===null?'Pilih frekuensi yang melalui semua titik.':'Kurva meleset. Coba frekuensi lain.',win);
}
start();
