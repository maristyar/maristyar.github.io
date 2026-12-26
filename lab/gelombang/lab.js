'use strict';
const targets=[[7,4],[5,-4,3],[-3,6,-5],[4,3,-2,2],[-4,5,2,-3],[3,-4,5,-3,1],
  [-4,-2,2,4,-3],[5,-3,2,1],[-4,2,3,-1,2],[3,-2,1,2,1]];
let sliders;
function begin(){
  sliders=(freeStudy?[0,0,0,0]:targets[level]).map((_,i)=>range((i+1)+' Hz',-8,8,i===0?2:0,1,'',draw));
  const intro=document.querySelector('main > p');
  intro.textContent=level<7?'Padukan '+sliders.length+' gelombang sesuai pola.':'Atur pasangan gelombang sesuai pola.';
  intro.dataset.task=level<7?'Gabungkan '+sliders.length+' gelombang sinus hingga kurva toska mengikuti target merah bata.':'Kontrol berpasangan. '+(level===9?'Setiap penggeser juga menambah amplitudo frekuensi berikutnya sebesar nilainya.':'Penggeser 1 Hz juga menambah amplitudo 2 Hz sebesar nilainya.')+' Cocokkan kedua kurva.';
  if(freeStudy){
    $('stage').textContent='Eksplorasi';
    intro.textContent='Ciptakan pola gelombang sendiri.';
    intro.dataset.task='Ubah satu penggeser setiap kali dan lihat cara pola bergabung.';
    document.querySelector('.axis').textContent='Jumlah empat gelombang selama satu detik';
    $('left').parentNode.firstChild.textContent='Puncak mutlak';
    $('right').parentNode.firstChild.textContent='Komponen aktif';
  }
  draw();
}
function wave(weights){
  return Array.from({length:601},(_,x)=>[x,180-10*weights.reduce((a,k,i)=>a+k*Math.sin((i+1)*Math.PI*x/300),0)]);
}
function draw(){
  const values=sliders.map(s=>s.valueAsNumber),target=freeStudy?values:targets[level];
  if(!freeStudy&&level>=7){
    for(let i=level===9?values.length-1:1;i>0;i--)values[i]+=values[i-1];
  }
  const delta=values.map((a,i)=>target[i]-a);
  const error=Math.hypot(...delta)/Math.sqrt(2);
  const win=error===0;
  const i=delta.findIndex(Boolean);
  // Same vertical scale for both traces, including extreme combinations.
  const scale=16/Math.max(24,values.reduce((sum,x)=>sum+Math.abs(x),0));
  svg.setAttribute('aria-label','Amplitudo target dari 1 Hz: '+target.join(', ')+'. Hasil: '+values.join(', '));
  svg.innerHTML=grid()+'<path d="M0 180H600" stroke="var(--muted)"/>'+
    '<g transform="translate(0 '+(180*(1-scale))+') scale(1 '+scale+')">'+
    line(wave(values),'var(--electric)',8)+(freeStudy?'':line(wave(target),'var(--accent)',5,'12 7'))+'</g>'+
    '<g fill="var(--ink)" font-size="20"><text x="6" y="348">0 s</text><text x="300" y="348" text-anchor="middle">0,5 s</text><text x="594" y="348" text-anchor="end">1 s</text></g>';
  if(freeStudy){
    const peak=Math.max(...wave(values).map(([,y])=>Math.abs(y-180)/10));
    svg.setAttribute('aria-label','Amplitudo dari 1 Hz: '+values.join(', '));
    $('tip').textContent='Coba 6 pada 1 Hz, 2 pada 3 Hz, dan nol pada penggeser lain.';
    result(peak.toFixed(1).replace('.',','),values.filter(Boolean).length+' / 4','Balik tanda amplitudo untuk menukar puncak dan lembah.',false);
    return;
  }
  $('tip').textContent=win?'Semua amplitudo sudah tepat.':(delta[i]>0?'Naikkan':'Turunkan')+' penggeser '+(i+1)+' Hz. Amati selisih kurva.';
  result(error.toFixed(2).replace('.',','),delta.filter(n=>!n).length+' / '+target.length,
    win?(level>=7?'Kopling terimbangi. Galat RMS nol.':'Jumlah gelombang tepat sama dengan target.'):'Geser hingga garis toska menutupi garis putus-putus.',win);
}
start();