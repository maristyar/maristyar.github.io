'use strict';
const targets=[[7,4],[5,-4,3],[-3,6,-5],[4,3,-2,2],[-4,5,2,-3],[3,-4,5,-3,1],
  [-4,-2,2,4,-3],[5,-3,2,1],[-4,2,3,-1,2],[3,-2,1,2,1]];
let sliders;
function interpret(){
  const v=targets[level],i=level%v.length,a=v[i];
  const evidence='Amplitudo komponen '+(i+1)+' Hz adalah '+a+'.';
  if(level>=7){
    const n=level===9?2:1;
    return {evidence,question:'Penggeser '+n+' Hz dinaikkan satu langkah. Amplitudo mana yang berubah?',
      correct:n+' Hz dan '+(n+1)+' Hz',others:['Hanya '+n+' Hz','Semua komponen'],
      clue:'Periksa hubungan antar-penggeser di level ini.',
      why:'Satu langkah menambah 1 pada dua komponen yang berdekatan. Keduanya perlu diperhitungkan saat menyetel sinyal.'};
  }
  if(level%2)return {evidence,question:'Jika tanda komponen ini dibalik, apa yang terjadi pada RMS sinyal selama satu detik?',
    correct:'Tetap sama',others:['Selalu naik','Selalu turun'],clue:'RMS untuk komponen ini bergantung pada kuadrat amplitudonya.',
    why:'Komponen sinus berfrekuensi bulat saling ortogonal dalam satu detik. Bentuk sinyal berubah, tetapi jumlah kuadrat amplitudo tetap.'};
  const time=1/(4*(i+1));
  return {evidence,question:'Jika komponen ini dihapus, berapa perubahan sinyal pada t = 1/'+4*(i+1)+' detik?',
    correct:String(-a),others:[String(a),'0'],clue:'Sinus bernilai +1 pada seperempat siklus. Kurangi kontribusi komponen itu.',
    why:'Pada seperempat siklus, sinus bernilai 1. Kontribusinya '+a+' pada t ≈ '+time.toLocaleString('id-ID')+' detik. Menghapusnya mengubah jumlah sebesar '+(-a)+'.'};
}
function begin(){
  science.views(['Sinyal','Spektrum'],draw,interpret);
  sliders=(freeStudy?[0,0,0,0]:targets[level]).map((_,i)=>range((i+1)+' Hz',-8,8,i===0?2:0,1,'',draw));
  const intro=document.querySelector('main > p');
  intro.textContent=level<7?'Padukan '+sliders.length+' gelombang sesuai pola.':'Atur pasangan gelombang sesuai pola.';
  intro.dataset.task=level<7?'Gabungkan '+sliders.length+' gelombang sinus hingga kurva toska mengikuti target merah bata.':'Kontrol berpasangan. '+(level===9?'Setiap penggeser juga menambah amplitudo frekuensi berikutnya sebesar nilainya.':'Penggeser 1 Hz juga menambah amplitudo 2 Hz sebesar nilainya.')+' Cocokkan kedua kurva.';
  if(freeStudy){
    $('stage').textContent='Eksplorasi';
    intro.textContent='Susun sinyal getaran FBG.';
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
  const f=science.format,terms=t=>values.map((a,i)=>a*Math.sin(2*Math.PI*(i+1)*t));
  const total=t=>terms(t).reduce((a,b)=>a+b,0);
  science.formula({
    title:'Mengapa dua gelombang bisa saling menghapus?',
    expression:'y(t) = Σ Aₖ sin(2πkt)',
    value:'y(0,1) = '+f(total(.1)),
    definition:'Pada waktu t detik, jumlahkan simpangan setiap gelombang. k adalah frekuensi dalam Hz dan Aₖ amplitudo bertanda pada spektrum. Sumbu tegak menunjukkan simpangan total.',
    variable:'Waktu t',unit:'s',min:0,max:1,step:.001,start:.1,fn:total,
    example:(t,v)=>'y('+f(t)+') ≈ '+terms(t).map(a=>a<-.0005?'('+f(a)+')':f(a)).join(' + ')+' ≈ '+f(v),
    insight:t=>{
      const a=terms(t);
      return a.some(n=>n<-.001)&&a.some(n=>n>.001)?'Ada simpangan positif dan negatif. Keduanya saling mengurangi pada saat ini.':Math.abs(total(t))<.001?'Simpangan total hampir nol. Geser waktu untuk mencari puncaknya.':'Simpangan yang searah saling menguatkan. Bandingkan pada waktu lain.'
    }
  });
  const error=Math.hypot(...delta)/Math.sqrt(2);
  const win=error===0;
  const i=delta.findIndex(Boolean);
  // Same vertical scale for both traces, including extreme combinations.
  const scale=16/Math.max(24,values.reduce((sum,x)=>sum+Math.abs(x),0));
  svg.setAttribute('aria-label','Amplitudo target dari 1 Hz: '+target.join(', ')+'. Hasil: '+values.join(', '));
  const signal=weights=>wave(weights).map(([x,y])=>[24+x*.92,164+(y-180)*scale*.8]);
  svg.innerHTML=science.track(8,20,584,288)+
    '<path d="M24 164H576M300 20V308" stroke="var(--muted)" stroke-dasharray="5 5"/>'+
    science.trace(signal(values),164)+(freeStudy?'':line(signal(target),'var(--accent)',4,'10 7'))+
    '<g fill="var(--ink)" font-size="23"><text x="12" y="344">0 s</text><text x="300" y="344" text-anchor="middle">0,5 s</text><text x="588" y="344" text-anchor="end">1 s</text></g>';
  document.querySelector('.axis').textContent=science.alternate?(freeStudy?'Amplitudo bertanda tiap frekuensi':'Batang toska = hasil, lingkaran = target'):(freeStudy?'Jumlah empat gelombang selama satu detik':'Toska = hasil, garis putus-putus = target');
  if(science.alternate)svg.innerHTML=science.bars(values.map((v,i)=>[(i+1)+' Hz',v,freeStudy?null:target[i]]),level>=7&&!freeStudy?16:8,'');
  if(freeStudy){
    const peak=Math.max(...wave(values).map(([,y])=>Math.abs(y-180)/10));
    svg.setAttribute('aria-label','Amplitudo dari 1 Hz: '+values.join(', '));
    $('tip').textContent='Coba 6 pada 1 Hz, 2 pada 3 Hz, dan nol pada penggeser lain.';
    result(peak.toFixed(1).replace('.',','),values.filter(Boolean).length+' / 4','Balik tanda amplitudo untuk menukar puncak dan lembah.',false);
    return;
  }
  $('tip').textContent=win?'Semua amplitudo sudah tepat.':(delta[i]>0?'Naikkan':'Turunkan')+' penggeser '+(i+1)+' Hz. Amati selisih kurva.';
  result(error.toFixed(2).replace('.',','),delta.filter(n=>!n).length+' / '+target.length,
    win?(level>=7?'Kopling terimbangi. Galat RMS nol.':'Jumlah gelombang tepat sama dengan target.'):level>=7?(level===9?'Setiap penggeser juga mengubah frekuensi berikutnya.':'Penggeser 1 Hz ikut mengubah 2 Hz.'):'Selisih terbesar ada di '+(1+delta.map(Math.abs).indexOf(Math.max(...delta.map(Math.abs))))+' Hz. Periksa spektrum.',win);
}
if(science.learning){
  const a=t=>Math.sin(2*Math.PI*t),b=t=>Math.sin(6*Math.PI*t);
  science.lesson({
    title:'Kapan dua getaran saling meniadakan?',
    expression:'y(t) = y₁(t) + y₂(t)',
    definition:'Dua getaran 1 Hz dan 3 Hz menggeser puncak FBG. Garis utuh adalah jumlah kedua pergeseran pada saat yang sama.',
    axis:'Pergeseran puncak FBG (pm) terhadap waktu (s)',
    variable:'Waktu t',unit:'s',min:0,max:1,step:.001,start:.125,
    samples:[['Searah',.125],['Berlawanan',.2],['Saling hapus',.25]],
    fn:t=>a(t)+b(t),components:[a,b],
    example:(t,v)=>science.format(a(t))+' + ('+science.format(b(t))+') ≈ '+science.format(v),
    insight:(t,v)=>Math.abs(a(t))<.001?'Kedua gelombang melewati titik nol bersamaan.':Math.abs(v)<.001?'Simpangan sama besar dan berlawanan arah. Keduanya saling meniadakan meski masing-masing masih bergetar.':Math.abs(b(t))<.001?'Simpangan kedua nol. Hasilnya sama dengan simpangan pertama.':a(t)*b(t)<0?'Simpangan berbeda tanda. Gelombang yang satu mengurangi simpangan yang lain.':'Simpangan searah saling menguatkan.'
  });
}else start();
