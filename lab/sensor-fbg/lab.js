'use strict';
// Synthetic shifts in pm. The reference follows only temperature.
const cases=[[4,0],[0,50],[3,25],[-5,50],[6,-50],[-8,-25],[9,75],[-6,100],[12,-75],[-11,125]];
// Temperature and strain coefficients in pm per degree and pm per microstrain.
const calibration=[[8,1],[9,0.8],[10,1],[8,1.2],[9,0.8]];
let temperature,strain,thermal,sensitivity;
function interpret(){
  const [t,e]=cases[level], [a,b]=peaks(t,e);
  const evidence='Acuan '+a+' pm, sensor '+b+' pm. Selisih keduanya '+(b-a)+' pm.';
  const step=level%2? -2:3;
  if(level%3===0)return {evidence,question:'Suhu berubah lagi sebesar '+step+' °C. Regangan tetap. Berapa selisih sensor dan acuan sekarang?',
    correct:(b-a)+' pm',others:[b-a+thermal*step+' pm',b-a-thermal*step+' pm'],
    clue:'Kedua kisi merespons suhu dengan koefisien yang sama.',
    why:'Kedua puncak bergeser '+thermal*step+' pm. Dengan mengurangkan acuan, pengaruh suhu hilang.'};
  if(level%3===1)return {evidence,question:'Jika beban dilepas dan regangan kembali nol pada suhu ini, di mana puncak sensor?',
    correct:a+' pm',others:[b+' pm',a-(b-a)+' pm'],clue:'Tanpa regangan, hanya suhu yang menggeser puncak.',
    why:'Sensor kembali ke '+a+' pm, tepat di puncak acuan. Pergeseran akibat beban tadinya '+(b-a)+' pm.'};
  const extra=level===2?25:-50;
  return {evidence,question:'Pada suhu tetap, regangan berubah lagi sebesar '+extra+' µε. Berapa pergeseran sensor dari titik nol awal?',
    correct:b+extra*sensitivity+' pm',others:[b-extra*sensitivity+' pm',b+' pm'],
    clue:'Tambahkan '+sensitivity.toLocaleString('id-ID')+' pm untuk setiap mikroregangan baru, termasuk tandanya.',
    why:'Kontribusi tambahan sebesar '+extra*sensitivity+' pm hanya menggeser sensor. Acuan tetap '+a+' pm.'};
}
function begin(){
  [thermal,sensitivity]=freeStudy||level<5?[10,1.2]:calibration[level-5];
  science.views(['Puncak','Selisih'],draw,interpret);
  const intro=document.querySelector('main > p');
  intro.textContent=freeStudy?'Uji pengaruh suhu dan tarikan serat.':[
    'Apakah serat tertarik atau hanya memanas?', 'Ukur tarikan saat suhu tetap.', 'Pisahkan pemanasan dari tarikan.',
    'Ukur tarikan saat serat mendingin.', 'Temukan kompresi yang tertutup panas.', 'Pisahkan pendinginan dan kompresi.',
    'Taksir beban saat suhu melonjak.', 'Dua puncak berlawanan. Apa sebabnya?', 'Baca kompresi di tengah pemanasan.', 'Cari tarikan yang melawan pendinginan.'
  ][level];
  svg.classList.add('spectrum');
  if(freeStudy){
    $('stage').textContent='Eksplorasi';
    document.querySelector('main > p').dataset.task='Ubah suhu, lalu regangan. Bandingkan puncak acuan dan sensor.';
    document.querySelector('.axis').textContent='Pergeseran panjang gelombang (pm)';
    $('left').parentNode.firstChild.textContent='Acuan';
    $('right').parentNode.firstChild.textContent='Sensor';
  }
  temperature=range('Suhu ΔT',-12,12,0,1,' °C',draw);
  strain=range('Regangan',-125,125,0,5,' µε',draw);
  draw();
}
function peaks(t,e){return [thermal*t,thermal*t+Math.round(sensitivity*e)]}
function draw(){
  const target=peaks(...cases[level]);
  const actual=peaks(temperature.valueAsNumber,strain.valueAsNumber);
  const errors=actual.map((x,i)=>Math.abs(target[i]-x));
  const win=errors.every(x=>x===0);
  const x=v=>300+v*.94;
  function peak(center,base,color,dash){
    const points=Array.from({length:281},(_,i)=>{
      const shift=2*i-280;
      return [x(shift),base-76*Math.exp(-.5*((shift-center)/13)**2)];
    });
    return dash?line(points,color,4,dash):science.trace(points,base);
  }
  const labels=['Acuan','Sensor'];
  svg.setAttribute('aria-label',labels.map((s,i)=>s+' '+actual[i]+' pm'+(freeStudy?'':', target '+target[i]+' pm')).join('. '));
  svg.innerHTML='<g font-size="24" fill="var(--ink)">'+
    science.track(16,52,568,104)+science.track(16,209,568,104)+
    [-200,-100,0,100,200].map(v=>'<path stroke="var(--line)" stroke-width="2" d="M'+x(v)+' 52v104m0 53v104"/><text x="'+x(v)+'" y="345" text-anchor="middle">'+v+'</text>').join('')+
    labels.map((name,i)=>{
      const base=146+i*157;
      return '<text x="24" y="'+(base-110)+'" font-weight="500">'+name+'</text>'+
        (freeStudy?'':'<text x="576" y="'+(base-110)+'" text-anchor="end" fill="var(--accent)">Target '+target[i]+' pm</text>')+
        peak(actual[i],base,'var(--electric)','')+(freeStudy?'':peak(target[i],base,'var(--accent)','9 8'));
    }).join('')+'</g>';
  document.querySelector('.axis').textContent=!freeStudy&&level>=5?'Kalibrasi '+thermal+' pm/\u00b0C dan '+sensitivity.toLocaleString('id-ID')+' pm/\u00b5\u03b5':science.alternate?'Regangan = (sensor − acuan) / 1,2':freeStudy?'Pergeseran panjang gelombang (pm)':'Garis putus-putus menunjukkan target.';
  if(science.alternate){
    svg.innerHTML=science.bars(['Acuan','Sensor','Selisih'].map((label,i)=>[label,i===2?actual[1]-actual[0]:actual[i],freeStudy?null:i===2?target[1]-target[0]:target[i]]),270,' pm');
  }
  if(freeStudy){
    $('tip').textContent='Suhu menggeser kedua puncak 10 pm/°C. Regangan hanya menggeser sensor, sebesar 1,2 pm/µε.';
    const diff=actual[1]-actual[0];
    result(actual[0]+' pm',actual[1]+' pm',diff?'Selisih akibat regangan sebesar '+diff+' pm.':'Ubah suhu. Kedua puncak bergeser bersama.',false);
    return;
  }
  $('tip').textContent=errors[0]?'Bagi pergeseran acuan dengan '+thermal+' untuk mencari ΔT.':'Kurangi target sensor dengan target acuan, lalu bagi '+sensitivity.toLocaleString('id-ID')+'.';
  result(errors[0]+' pm',errors[1]+' pm',win?'Selisih '+(actual[1]-actual[0])+' pm menunjukkan '+strain.value+' µε.':errors[0]?'Suhu menggeser kedua puncak bersama. Lihat selisihnya.':'Acuan tepat. Selisih saat ini '+(actual[1]-actual[0])+' pm.',win);
}
start();
