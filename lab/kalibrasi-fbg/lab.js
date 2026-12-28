'use strict';
// Known loads 0..4 N. Each residual pattern sums to zero and is orthogonal
// to load, so the true least-squares coefficients stay on the slider grid.
const trials=[[10,0,0],[14,0,0],[8,5,0],[16,10,0],[12,15,1],[6,8,1],[18,4,2],[9,17,2],[15,7,3],[11,13,4]];
const noise=[[0,0,0,0,0],[1,-2,0,2,-1],[2,-1,-2,-1,2],[-2,3,0,-1,0],[3,-4,1,-2,2]];
function readings([m,b,k]){
  return noise[k].map((e,f)=>[f,m*f+b+e]);
}
const fmt=science.format;
let data,slope,offset,best;
function lesson(m,b,points){
  return {
    title:'Bagaimana mengubah gaya menjadi sinyal FBG?',
    expression:'Δλ = mF + b',
    definition:'Titik hitam adalah data simulasi. Garis memprediksi pergeseran puncak FBG dengan sensitivitas '+m+' pm/N dan nilai awal '+b+' pm.',
    variable:'Gaya F',unit:'N',min:0,max:4,step:.1,start:2,
    axis:'Pergeseran puncak (pm) terhadap gaya (N)',
    observations:points,samples:[['Tanpa beban',0],['2 N',2],['4 N',4]],
    fn:f=>m*f+b,
    example:(f,v)=>m+' × '+fmt(f)+' + '+b+' = '+fmt(v)+' pm',
    insight:(f,v)=>{
      const obs=points.find(([load])=>load===f);
      return obs?'Sensor membaca '+obs[1]+' pm. Residu = '+obs[1]+' − '+fmt(v)+' = '+fmt(obs[1]-v)+' pm.':'Di antara dua beban acuan, garis memberikan perkiraan. Setiap tambahan 1 N menggeser puncak '+m+' pm.';
    }
  };
}
function rmse(m,b){
  return Math.sqrt(data.reduce((sum,[x,y])=>sum+(y-m*x-b)**2,0)/data.length);
}
function begin(){
  const trial=freeStudy?[12,10,4]:trials[level];
  data=readings(trial);
  best=rmse(trial[0],trial[1]);
  const intro=document.querySelector('main > p');
  intro.textContent=freeStudy?'Amati residu saat garis bergeser.':'Cari garis dengan RMSE terkecil.';
  intro.dataset.task='Atur sensitivitas m dan nilai awal b. Garis tegak menunjukkan selisih pembacaan dan prediksi pada setiap beban.';
  if(freeStudy)$('stage').textContent='Eksplorasi';
  $('right').parentElement.firstChild.textContent=freeStudy?'Minimum':'Target';
  science.views(['Kalibrasi','Residu'],draw,interpret);
  slope=range('m',4,20,5,1,' pm/N',draw);
  offset=range('b',0,20,0,1,' pm',draw);
  draw();
}
function draw(){
  const m=slope.valueAsNumber,b=offset.valueAsNumber;
  const residuals=data.map(([f,y])=>y-m*f-b);
  const error=rmse(m,b);
  const x=f=>62+124*f,y=v=>308-2.8*v;
  const label=(a,h,t)=>'<text x="'+a+'" y="'+h+'" fill="var(--ink)" text-anchor="middle" font-size="22">'+t+'</text>';
  const dots=data.map(([f,v])=>line([[x(f),y(v)],[x(f),y(m*f+b)]],'var(--accent)',4)+
    '<circle cx="'+x(f)+'" cy="'+y(v)+'" r="8" fill="var(--ink)" stroke="white" stroke-width="2"/>'+label(x(f),342,f)).join('');
  svg.innerHTML=science.alternate?science.bars(residuals.map((r,i)=>[i+' N',r]),Math.max(5,...residuals.map(Math.abs)),' pm'):
    [0,25,50,75,100].map(v=>label(28,y(v)+7,v)+line([[55,y(v)],[575,y(v)]],'var(--line)',1.5)).join('')+
    line([[x(0),y(b)],[x(4),y(4*m+b)]],'var(--electric)',4)+dots;
  svg.setAttribute('aria-label',data.map(([f,v],i)=>f+' N, '+v+' pm, residu '+residuals[i]+' pm').join('. '));
  document.querySelector('.axis').textContent=science.alternate?'Residu = pembacaan − prediksi (pm)':'Pergeseran puncak (pm) terhadap gaya (N)';
  science.formula({...lesson(m,b,data),value:m+'F + '+b+' pm'});
  const win=!freeStudy&&error<=best+1e-9;
  const mean=residuals.reduce((s,r)=>s+r,0)/5;
  const tilt=residuals.reduce((s,r,i)=>s+(i-2)*r,0);
  const advice=tilt?(tilt>0?'Naikkan':'Turunkan')+' m agar kemiringan garis sesuai.':mean?(mean>0?'Naikkan':'Turunkan')+' b untuk memusatkan residu di nol.':'Garis terbaik sudah ditemukan.';
  $('tip').textContent=advice;
  result(fmt(error)+' pm',fmt(best)+' pm',win?(best?'Galat minimum tercapai meski titik tersebar.':'Semua pembacaan tepat di garis.'):tilt?'Bandingkan residu pada beban kecil dan besar.':advice,win);
}
function interpret(){
  const m=slope.valueAsNumber,b=offset.valueAsNumber,f=1+level%4,v=f*m+b;
  const evidence='Garis hasil kalibrasi memiliki m = '+m+' pm/N dan b = '+b+' pm.';
  if(level===4||level===9)return {evidence,question:'Bagaimana menguji apakah kalibrasi berlaku pada beban baru?',
    correct:'Uji dengan beban acuan terpisah',others:['Ulangi perhitungan pada titik yang sama','Buang semua residu besar'],clue:'Cari pengukuran yang tidak dipakai untuk menentukan garis.',
    why:'Galat pada beban terpisah mengukur kemampuan prediksi di luar data kalibrasi.'};
  if(level%2)return {evidence,question:'Jika pergeseran puncak '+v+' pm, berapa taksiran gaya?',
    correct:f+' N',others:[f+1+' N',f-1+' N'],clue:'Kurangi nilai awal sebelum membagi dengan sensitivitas.',
    why:'F = ('+v+' − '+b+') / '+m+' = '+f+' N.'};
  return {evidence,question:'Berapa prediksi pergeseran puncak pada '+f+' N?',
    correct:v+' pm',others:[v+m+' pm',v-m+' pm'],clue:'Kalikan gaya dengan sensitivitas lalu tambahkan nilai awal.',
    why:'Δλ = '+m+' × '+f+' + '+b+' = '+v+' pm.'};
}
if(science.learning)science.lesson(lesson(12,10,readings([12,10,4])));
else start();
