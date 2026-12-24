'use strict';
// Each row gives the initial sampling rate, folded frequency, and source index.
const signals=[[8,2,1],[9,2,2],[10,3,0],[11,4,1],[12,5,2],[14,3,1],[15,4,0],[16,7,2],[18,5,1],[20,9,2]];
let rate,frequencies,source,guess,minimum;
const intro=document.querySelector('main > p');
const basicTask=intro.dataset.task;
// Two integer cosine frequencies coincide when they fold to the same bin.
function folded(f,n){return Math.min(f%n,n-f%n)}
function begin(){
  const [base,f,index]=signals[level];
  frequencies=[f,base-f,base+f];
  source=frequencies[index];
  guess=null;
  rate=range('Sampel/s',base-3,base+5,base,1,'',draw);
  minimum=Number(rate.min);
  while(minimum<=Number(rate.max)&&frequencies.some(hz=>hz!==source&&folded(hz,minimum)===folded(source,minimum)))minimum++;
  intro.textContent=level<5?'Temukan frekuensi asli getaran.':'Cari laju sampel terendah yang sesuai.';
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
  const trial=guess?line(curve,'var(--electric)',4):'';
  const dots=samples.map((v,i)=>'<circle cx="'+x(i/count)+'" cy="'+y(v)+'" r="8" fill="var(--accent)" stroke="white" stroke-width="2"/>').join('');
  svg.innerHTML='<path d="M32 51H568M32 277H568M32 164H568M300 51V277" stroke="var(--line)" stroke-width="2"/>'+
    '<g font-size="24" fill="var(--muted)"><text x="32" y="330">0 s</text><text x="300" y="330" text-anchor="middle">0,5 s</text><text x="568" y="330" text-anchor="end">1 s</text></g>'+trial+dots;
  svg.setAttribute('aria-label',count+' sampel per detik. Amplitudo '+samples.map(v=>v.toFixed(2)).join(', '));
  document.querySelectorAll('.choices button').forEach((b,i)=>b.setAttribute('aria-pressed',String(frequencies[i]===guess)));
  const ambiguous=matches.length>1;
  $('tip').textContent=level>=5?'Mulai dari laju terendah. Naikkan sampai satu kandidat cocok.':
    ambiguous?'Geser laju satu langkah. Periksa jumlah kandidat yang cocok.':'Coba tiap frekuensi. Cari kurva dengan galat nol.';
  result(matches.length+' / 3',guess===null?'—':rms(guess).toFixed(2).replace('.',','),
    win?'Hanya '+guess+' Hz yang cocok.':ambiguous?'Beberapa frekuensi cocok. Ubah laju sampel.':!economical?'Coba laju lebih rendah dengan satu kandidat.':guess===null?'Pilih frekuensi yang melalui semua titik.':'Kurva meleset. Coba frekuensi lain.',win);
}
start();
