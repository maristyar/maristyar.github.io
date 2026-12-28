'use strict';
const stations=[[72,72],[528,96],[246,312]];
const points=[[360,204],[174,132],[432,252],[112,230],[334,68],[474,198],[278,256],[198,176],[392,134],[306,112]];
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const missions=['pelampung','pemancar penyelam','perekam laut','drone bawah air','kapal survei','penanda terumbu','kotak hitam','robot inspeksi','sinyal misterius','suar darurat'];
let cursor,sliders;
function recovered([x,y]){
  return `<g transform="translate(${x} ${y})">
    <circle r="27" fill="white" stroke="var(--electric)" stroke-width="3"/>
    <path d="M-13 0L-4 10L14 -10" stroke="#00695e" stroke-width="6" stroke-linecap="round" fill="none"/>
  </g>`;
}
function interpret(){
  const aim=points[level],times=stations.map(p=>distance(aim,p)/3);
  const delay=level===9?12:0;
  const evidence='Waktu tempuh A, B, C setelah koreksi (ms): '+times.map(t=>t.toFixed(1).replace('.',',')).join(' / ')+'.';
  if(delay)return {evidence,question:'Jika jeda perekam 12 ms diabaikan, seberapa besar bias setiap jarak?',
    correct:'18 m terlalu jauh',others:['18 m terlalu dekat','8 m terlalu jauh'],clue:'Dalam 1 ms, bunyi menempuh 1,5 m.',
    why:'Jeda 12 ms menambah 18 m pada setiap radius. Selisih waktu antarhidrofon tetap karena ketiganya mengalami jeda yang sama.'};
  if(level%3===0){
    const nearest='ABC'[times.indexOf(Math.min(...times))];
    return {evidence,question:'Jika ketiga hidrofon merekam pulsa yang sama, mana yang paling dekat dengan sumber?',
      correct:nearest,others:[...'ABC'].filter(c=>c!==nearest),clue:'Pada laju rambat yang sama, bandingkan waktu paling singkat.',
      why:'Hidrofon '+nearest+' menerima pulsa lebih dulu. Jarak terdekatnya sekitar '+Math.round(Math.min(...times)*1.5)+' m.'};
  }
  const dt=2*(level+1),sign=level%2?1:-1,dr=1.5*dt;
  return {evidence,question:'Waktu tempuh ke A '+(sign===1?'bertambah':'berkurang')+' '+dt+' ms. Bagaimana jarak sumber ke A berubah?',
    correct:dr+' m lebih '+(sign===1?'jauh':'dekat'),others:[dr+' m lebih '+(sign===1?'dekat':'jauh'),'Tidak berubah'],
    clue:'Waktu tempuh yang lebih panjang berarti lintasan lebih jauh.',
    why:'Ini pengukuran satu arah. Selisih '+dt+' ms pada 1,5 m/ms setara dengan '+dr+' m, tanpa dibagi dua.'};
}
function begin(){
  science.views(['Peta','Waktu'],draw,interpret);
  cursor=[300,180];
  sliders=['X','Y'].map((k,i)=>range('Posisi '+k,0,i?180:300,cursor[i]/2,1,' m',()=>{
    cursor=sliders.map(s=>s.valueAsNumber*2);draw();
  }));
  draw();
}
function seek(e){
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  [point.x,point.y].forEach((v,i)=>{
    sliders[i].value=Math.round(v/2);
    sliders[i].sync();
  });
  sliders[0].oninput();
}
svg.onpointerdown=e=>{if(e.isPrimary&&!science.alternate){svg.setPointerCapture(e.pointerId);seek(e)}};
svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))seek(e)};
svg.style.touchAction='none';
// Each square represents 30 m on both axes.
const seaChart=science.track(1,1,598,358)+grid();
function draw(){
  const aim=points[level],diff=distance(aim,cursor)/2;
  const limit=[12,8,5,5,4,4,3,3,2,1][level];
  const win=diff<=limit;
  const count=[3,3,3,2,2,1,1,0,0,0][level];
  const delay=level===9?12:0;
  const intro=document.querySelector('main > p');
  intro.textContent='Lacak '+missions[level]+' dalam radius '+limit+' m.';
  intro.dataset.task='Temukan sumber dengan toleransi '+limit+' m. '+(count===3?'Cari perpotongan tiga lingkaran.':'Cocokkan waktu tiba terukur dengan prediksi penanda.' )+(delay?' Kurangi 12 ms dari waktu terukur untuk mengoreksi jeda perekam.':'');
  const circle=(p,r,stroke,fill='none',dash='')=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" stroke="'+stroke+'" stroke-width="3" stroke-dasharray="'+(dash||'none')+'" fill="'+fill+'"/>';
  const rings=stations.slice(0,count).map(p=>circle(p,distance(aim,p),'var(--electric)','none')).join('');
  const assist=count<3&&!$('tip').hidden&&!win
    ?circle(stations[count],distance(aim,stations[count]),'var(--electric)','none','10 8'):'';
  const dots=stations.map(([sx,sy],i)=>`<g transform="translate(${sx} ${sy})">
    <circle r="13" fill="var(--electric)" stroke="white" stroke-width="3"/>
    <text x="16" y="-15" fill="var(--ink)" stroke="var(--paper)" stroke-width="5" paint-order="stroke" font-size="26" font-weight="600">${'ABC'[i]}</text></g>`).join('');
  const [x,y]=cursor;
  svg.innerHTML=seaChart+rings+assist+dots+line([[x,0],[x,360]],'var(--accent)',2,'7 7')+
    line([[0,y],[600,y]],'var(--accent)',2,'7 7')+circle(cursor,19,'var(--accent)','white')+circle(cursor,10,'var(--accent)','var(--accent)')+
    (win?recovered(aim):'');
  svg.setAttribute('aria-label','Misi '+(level+1)+'. Temukan '+missions[level]+'. Posisi penanda '+x/2+', '+y/2+' meter.');
  const fmt=n=>n.toFixed(1).replace('.',',');
  $('sensors').innerHTML=stations.map((p,i)=>{
    const actual=distance(aim,p)/3,estimate=distance(cursor,p)/3;
    const aligned=Math.abs(actual-estimate)<=limit/1.5;
    return '<span><strong>'+'ABC'[i]+(aligned?' ✓':'')+'</strong> '+fmt(actual+delay)+' / '+fmt(estimate)+'</span>';
  }).join('');
  document.querySelector('.axis').textContent=delay?'Koreksi waktu terukur dengan −12 ms':'Terukur / prediksi (ms). ✓ mendekati target';
  $('tip').textContent=win?'Sumber ditandai pada peta.':count===3?'Tarik titik merah bata menuju perpotongan ketiga lingkaran.':'Garis putus-putus menunjukkan jarak ke hidrofon '+'ABC'[count]+'. Geser penanda di sepanjang garis itu.';
  const residual=stations.map(p=>(distance(cursor,p)-distance(aim,p))/3);
  const largest=residual.map(Math.abs).indexOf(Math.max(...residual.map(Math.abs)));
  if(science.alternate){
    svg.innerHTML=science.bars(residual.map((v,i)=>['Sensor '+'ABC'[i],v]),Math.max(5,...residual.map(Math.abs)),' ms');
    svg.setAttribute('aria-label','Prediksi dikurangi waktu tempuh, dalam ms: '+residual.map(fmt).join(', '));
    document.querySelector('.axis').textContent='Kiri = terlalu dekat, kanan = terlalu jauh';
  }
  document.querySelector('.results div').firstChild.textContent=win?'Galat posisi':'Selisih waktu maks.';
  document.querySelector('.results div:last-child').firstChild.textContent='Toleransi';
  result(win?fmt(diff)+' m':fmt(Math.abs(residual[largest]))+' ms','≤ '+limit+' m',win?missions[level][0].toUpperCase()+missions[level].slice(1)+' ditemukan.':count===3?'Geser titik ke perpotongan lingkaran.':delay?'Kurangi 12 ms dari setiap pengukuran.':'Prediksi di '+'ABC'[largest]+(residual[largest]>0?' terlambat. Dekati hidrofon itu.':' terlalu dini. Jauhi hidrofon itu.'),win);
}
start();
