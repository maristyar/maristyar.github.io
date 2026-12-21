'use strict';
const stations=[[72,72],[528,96],[246,312]];
const points=[[360,204],[174,132],[432,252],[112,230],[334,68],[474,198],[278,256],[198,176],[392,134],[306,112]];
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
let cursor,sliders;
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
function draw(){
  const aim=points[level],diff=distance(aim,cursor)/2;
  const limit=[12,8,5,5,4,4,3,3,2,1][level];
  const win=diff<=limit;
  const count=[3,3,3,2,2,1,1,0,0,0][level];
  const delay=level===9?12:0;
  document.querySelector('main > p').textContent='Temukan sumber dengan toleransi '+limit+' m. '+(count===3?'Cari perpotongan tiga lingkaran.':'Cocokkan waktu tiba terukur dengan prediksi penanda.' )+(delay?' Kurangi 12 ms dari waktu terukur untuk mengoreksi jeda perekam.':'');
  const circle=(p,r,stroke,fill='none')=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" stroke="'+stroke+'" stroke-width="3" fill="'+fill+'"/>';
  const rings=stations.slice(0,count).map(p=>circle(p,distance(aim,p),'#729eff')).join('');
  const dots=stations.map((p,i)=>circle(p,8,'white','#2455ff')+
    '<text x="'+(p[0]+14)+'" y="'+(p[1]-10)+'" fill="white" font-size="24">'+ 'ABC'[i]+'</text>').join('');
  const [x,y]=cursor;
  svg.innerHTML=grid()+rings+dots+line([[x,0],[x,360]],'#ffb265',2,'5 6')+
    line([[0,y],[600,y]],'#ffb265',2,'5 6')+circle(cursor,10,'#ff902e')+circle(cursor,2,'#ff902e','#ff902e')+
    (win?circle(aim,5,'white','white'):'');
  const fmt=n=>n.toFixed(1).replace('.',',');
  $('sensors').innerHTML=stations.map((p,i)=>'<span><strong>'+'ABC'[i]+'</strong> '+fmt(distance(aim,p)/3+delay)+' / '+fmt(distance(cursor,p)/3)+'</span>').join('');
  document.querySelector('.axis').textContent='Terukur / prediksi (ms) · Satu kotak = 30 m';
  $('tip').textContent=win?'Titik putih menandai sumber sebenarnya.':'Geser penanda ke '+(Math.abs(x-aim[0])>Math.abs(y-aim[1])?(x>aim[0]?'kiri':'kanan'):(y>aim[1]?'atas':'bawah'))+'. Waktu prediksi mengecil saat mendekati hidrofon.';
  document.querySelector('.results div').firstChild.textContent=level>=5?'Galat waktu maks.':'Jarak ke sumber';
  const error=Math.max(...stations.map(p=>Math.abs(distance(aim,p)-distance(cursor,p))/3));
  result(level>=5?fmt(error)+' ms':fmt(diff)+' m','≤ '+limit+' m',win?'Lokasi sumber ditemukan.':count===3?'Pilih perpotongan lingkaran.':'Jika waktu prediksi terlalu besar, mendekatlah ke hidrofon tersebut.',win);
}
start();
