'use strict';
const stations=[[72,72],[528,96],[246,312]];
const points=[[360,204],[174,132],[432,252],[112,230],[334,68],[474,198],[278,256],[198,176],[392,134],[306,112]];
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const missions=['pelampung','pemancar penyelam','perekam laut','drone bawah air','kapal survei','penanda terumbu','kotak hitam','robot inspeksi','sinyal misterius','suar darurat'];
let cursor,sliders;
function recovered([x,y]){
  return `<g transform="translate(${x} ${y})">
    <circle r="27" fill="#e9fff7" stroke="#075656" stroke-width="3"/>
    <path d="M-13 0L-4 10L14 -10" stroke="#00695e" stroke-width="6" stroke-linecap="round" fill="none"/>
  </g>`;
}
function begin(){
  cursor=[300,180];
  sliders=['X','Y'].map((k,i)=>range('Posisi '+k,0,i?180:300,cursor[i]/2,1,' m',()=>{
    cursor=sliders.map(s=>s.valueAsNumber*2);draw();
  }));
  draw();
}
function seek(e){
  const box=svg.getBoundingClientRect();
  [e.clientX-box.left,e.clientY-box.top].forEach((v,i)=>{
    sliders[i].value=Math.round(v/(i?box.height:box.width)*(i?180:300));
    sliders[i].sync();
  });
  sliders[0].oninput();
}
svg.onpointerdown=e=>{if(e.isPrimary){svg.setPointerCapture(e.pointerId);seek(e)}};
svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))seek(e)};
svg.style.touchAction='none';
// A top-down sea chart preserves equal distances on both axes.
const seaChart=instrumentDefs+`<defs>
  <linearGradient id="water" x2=".78" y2="1">
    <stop stop-color="#e3f4ef"/><stop offset="1" stop-color="#9dd4d6"/>
  </linearGradient>
  <path id="shoal" d="M-30 -8H206Q182 62 120 72T43 160Q30 185 -30 184Z"/>
  <g id="coast">
    <use href="#shoal" transform="scale(.68)" fill="#f5edd6"/>
    <use href="#shoal" transform="scale(.57)" fill="#83b69e"/>
  </g>
  <g id="buoy">
    <ellipse cy="4" rx="17" ry="16" fill="#004756" opacity=".2"/>
    <circle r="17" fill="url(#alloy)" stroke="#28505a" stroke-width="1.5"/>
    <circle r="12" fill="#095862"/><circle r="5" fill="#c4fff5"/>
  </g>
</defs>
<rect width="600" height="360" fill="url(#water)"/>
<use href="#coast"/><use href="#coast" transform="translate(600 360) rotate(180) scale(1.25 .9)"/>
<path d="M60 0V360M120 0V360M180 0V360M240 0V360M300 0V360M360 0V360M420 0V360M480 0V360M540 0V360
  M0 60H600M0 120H600M0 180H600M0 240H600M0 300H600" stroke="#06485d" stroke-width="1.5" opacity=".21"/>`;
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
  const rings=stations.slice(0,count).map(p=>circle(p,distance(aim,p),'#084c59','none')).join('');
  const assist=count<3&&!$('tip').hidden&&!win
    ?circle(stations[count],distance(aim,stations[count]),'#084c59','none','10 8'):'';
  const dots=stations.map(([sx,sy],i)=>`<g transform="translate(${sx} ${sy})">
    <use href="#buoy"/><text x="18" y="-16" fill="#092e40" stroke="#e6fffa" stroke-width="3" paint-order="stroke" font-size="26" font-weight="600">${'ABC'[i]}</text></g>`).join('');
  const [x,y]=cursor;
  svg.innerHTML=seaChart+rings+assist+dots+line([[x,0],[x,360]],'#903422',2,'7 7')+
    line([[0,y],[600,y]],'#903422',2,'7 7')+circle(cursor,17,'white')+circle(cursor,12,'#9e351d','url(#bead)')+
    (win?recovered(aim):'');
  svg.setAttribute('aria-label','Misi '+(level+1)+'. Temukan '+missions[level]+'. Posisi penanda '+x/2+', '+y/2+' meter.');
  const fmt=n=>n.toFixed(1).replace('.',',');
  $('sensors').innerHTML=stations.map((p,i)=>{
    const actual=distance(aim,p)/3,estimate=distance(cursor,p)/3;
    const aligned=Math.abs(actual-estimate)<=limit/1.5;
    return '<span><strong>'+'ABC'[i]+(aligned?' ✓':'')+'</strong> '+fmt(actual+delay)+' / '+fmt(estimate)+'</span>';
  }).join('');
  document.querySelector('.axis').textContent=delay?'Koreksi waktu terukur dengan −12 ms':'Terukur / prediksi (ms). ✓ mendekati target';
  $('tip').textContent=win?'Sumber ditandai pada peta.':count===3?'Tarik titik jingga menuju perpotongan ketiga lingkaran.':'Garis putus-putus menunjukkan jarak ke hidrofon '+'ABC'[count]+'. Geser penanda di sepanjang garis itu.';
  document.querySelector('.results div').firstChild.textContent='Jarak ke sumber';
  result(fmt(diff)+' m','≤ '+limit+' m',win?missions[level][0].toUpperCase()+missions[level].slice(1)+' ditemukan.':count===3?'Geser titik ke perpotongan lingkaran.':delay?'Kurangi 12 ms dari setiap pengukuran.':'Cocokkan waktu di ketiga hidrofon.',win);
}
start();
