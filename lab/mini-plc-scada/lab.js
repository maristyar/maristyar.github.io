'use strict';
(()=>{
const el=id=>document.getElementById(id),fmt=(n,d=1)=>n.toFixed(d).replace('.',',');
const color=getComputedStyle(document.body);
const teal=color.getPropertyValue('--electric'),rust=color.getPropertyValue('--accent');
let s,running,rate,device,chart,history,previous,last,bank,plotDirty;
const clock=()=>[Math.floor(s.time/60),Math.floor(s.time%60)].map(x=>String(x).padStart(2,'0')).join(':');
function log(message){
 const line=document.createElement('div'),time=document.createElement('time');
 time.textContent=clock();line.append(time,message);el('log').prepend(line);
 if(el('log').children.length>5)el('log').lastChild.remove();
}
function field(key,label,min,max,step,unit=''){
 const attrs=' min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[key]+'"';
 return '<div class="field"><div class="line"><label for="'+key+'">'+label+'</label><input type="number" id="'+key+'"'+attrs+'><small>'+unit+'</small></div><input aria-label="'+label+'" type="range" id="'+key+'Slider"'+attrs+'></div>';
}
function modes(key,options){
 return '<div class="lab-choice">'+Object.entries(options).map(([v,t])=>'<button data-key="'+key+'" data-value="'+v+'">'+t+'</button>').join('')+'</div>';
}
function row(name,id){return '<div class="readout-row">'+name+'<strong id="'+id+'"></strong></div>'}
function panel(){
 let html='';
 if(device==='valve'){
  html='<h3>FIC-101 / PID</h3>'+modes('mode',{auto:'Auto',manual:'Manual'})+
   '<div class="pid-values">'+[['PV','measured'],['SP','desired'],['MV','command']].map(([tag,id])=>'<div><b>'+tag+'</b><meter id="'+id+'Bar" min="0" max="'+(tag==='MV'?100:15)+'"></meter><output id="'+id+'"></output></div>').join('')+'</div>'+
  (s.mode==='auto'?field('sp','Setpoint (SP)',0,12,0.1,'kg/s')+'<div class="tuning-fields">'+field('kp','Kp',0,40,0.1)+field('ki','Ki',0,20,0.1)+field('kd','Kd',0,8,0.1)+'</div>':field('manual','Output (MV)',0,100,1,'%'));
 }else if(device==='inlet'){
  html='<h3>XV-101 / Katup masuk</h3>'+modes('inlet',{auto:'Auto',open:'Buka',closed:'Tutup'})+row('Posisi','position')+row('LSL 10%','lo')+row('LSH 90%','hi')+'<p>Auto mengisi tangki saat level rendah hingga mencapai batas tinggi.</p>';
 }else if(device==='pump'){
  html='<h3>P-101 / Pompa</h3>'+modes('pump',{auto:'Auto',start:'Start',stop:'Stop'})+row('Status','pumpState')+'<p>Start dan Stop adalah perintah manual. Auto menjalankan pompa jika level mencukupi dan tidak ada trip.</p>';
 }else{
  html='<h3>FIT-101 / Coriolis</h3>'+row('Laju massa','massRate')+row('Total keluar','delivered')+row('Massa di tangki','stock')+'<p>Coriolis mengirim laju aliran massa ke FIC-101 sebagai umpan balik PID.</p>';
 }
 el('panel').innerHTML=html;
 document.querySelectorAll('.station input[type=number]').forEach(x=>showInputRange(x,x.nextElementSibling.textContent));
 document.querySelectorAll('.target').forEach(x=>x.classList.toggle('selected',x.dataset.select===device));
 paint();
}
function reset(){
 s=tank();running=false;rate=1;chart='flow';el('legend').innerHTML='<span>PV</span><span>SP</span>';device='valve';bank=0;history=[];previous={};plotDirty=true;
 el('thermal').innerHTML=field('inTemp','Suhu masuk',15,45,1,'°C');
 el('loadField').innerHTML=field('load','Kapasitas aliran',30,100,1,'%');
 el('log').replaceChildren();log('Tangki kosong. LSL aktif.');
 scan(s,0);events();record();panel();
}
function events(){
 const flags={low:['LSL aktif. Pompa terkunci.','LSL normal.'],high:['LSH aktif. Katup masuk terkunci.','LSH normal.'],open:['XV-101 terbuka.','XV-101 tertutup.'],motor:['P-101 berjalan.','P-101 berhenti.']};
 for(const k in flags){
  if(previous[k]!=null&&previous[k]!==s[k])log(flags[k][s[k]?0:1]);
  previous[k]=s[k];
 }
}
function record(){
 history.push([s.time,s.pv,s.sp,s.level,s.travel,s.pressure,s.tt]);
 if(history.length>301)history.shift();
 plotDirty=true;
}
const charts={
 flow:{max:15,unit:'kg/s',series:[1,2],labels:['PV','SP']},
 tank:{max:100,unit:'%',series:[3,4],labels:['LT-101','Bukaan katup']},
 pressure:{max:3,unit:'bar(g)',series:[5],labels:['PT-101']},
 temperature:{max:50,unit:'°C',series:[6],labels:['TT-101']}
};
function draw(){
 const canvas=el('trend'),w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio,2);
 if(!w)return;
 canvas.width=w*r;canvas.height=h*r;
 const ctx=canvas.getContext('2d');ctx.scale(r,r);ctx.font='12px "IBM Plex Sans",sans-serif';
 const {max,unit,series}=charts[chart],end=Math.max(60,s.time);
 const X=t=>36+(w-62)*(t-end+60)/60,Y=v=>h-24-(h-53)*v/max;
 ctx.fillStyle=color.getPropertyValue('--muted');ctx.strokeStyle=color.getPropertyValue('--line');ctx.textAlign='right';
 for(let i=0;i<=5;i++){
  const y=Y(max*i/5);ctx.fillText(String(max*i/5).replace(".",","),28,y+4);
  ctx.beginPath();ctx.moveTo(36,y);ctx.lineTo(w-16,y);ctx.stroke();
 }
 ctx.textAlign='center';
 for(let i=0;i<=4;i++){const t=end-60+i*15;ctx.fillText(Math.round(t),X(t),h-5)}
 ctx.fillText(unit,20,12);ctx.fillText('s',w-4,h-5);
 ctx.lineWidth=2;
 for(let i of series.length===2?[1,0]:[0]){
  ctx.beginPath();ctx.strokeStyle=i?rust:teal;ctx.setLineDash(i?[6,4]:[]);
  history.forEach(a=>ctx.lineTo(X(a[0]),Y(a[series[i]])));ctx.stroke();
 }
 plotDirty=false;
}
function put(id,t){
 const x=el(id);
 if(!x||x.textContent===t)return;
 x.textContent=t;
 const target=x.closest('#plant .target');
 if(target){
  target.dataset.name??=target.getAttribute('aria-label');
  const label=Array.from(target.querySelectorAll('text'),node=>node.textContent).join(' ');
  target.setAttribute('aria-label',label+', '+target.dataset.name.replace(/ [A-Z]+-101$/,''));
 }
}
function paint(){
 if(el('measured')){
  put('measured',fmt(s.pv,2)+' kg/s');put('desired',fmt(s.sp)+' kg/s');
  el('measuredBar').value=s.pv;el('desiredBar').value=s.sp;el('commandBar').value=s.out;
 }
 put('clock',clock());put('run',running?'Jeda':s.time?'Lanjut':'Mulai');
 put('level',fmt(s.level)+'%');put('temp',s.mass?fmt(s.tt)+' °C':'—');put('pressure',fmt(s.pressure,2)+' bar');put('opening',fmt(s.travel,0)+'%');put('feed',s.feed+' kg/s');
 put('controller','FIC-101 / '+(s.mode==='auto'?'Auto':'Manual'));put('pv',fmt(s.pv,2)+' kg/s');
 put('command',fmt(s.out)+'%');put('position',s.open?'Terbuka':'Tertutup');
 put('lo',s.low?'Aktif':'Normal');put('hi',s.high?'Aktif':'Normal');
 put('pumpState',s.motor?'Berjalan':'Berhenti');put('stock',fmt(s.mass)+' kg');put('massRate',fmt(s.pv,2)+' kg/s');put('delivered',fmt(s.delivered)+' kg');
 put('state','XV '+(s.open?'terbuka':'tertutup')+' / Pompa '+(s.motor?'aktif':'berhenti'));
 put('alarm',[s.trip?'Trip pompa':'',s.low?'LSL aktif':'',s.high?'LSH aktif':''].filter(Boolean).join(' / '));
 put('trip',s.trip?'Reset trip':'Trip pompa');
 el('liquid').setAttribute('y',225-s.mass*.15);
 el('levelGauge').setAttribute('d','M113 126V'+(126-s.level*.2));
 el('feedArrow').style.fill=s.open?teal:'#aabdc0';
 el('jet').setAttribute('d','M96 75V'+(225-s.mass*.15));
 el('jet').style.visibility=s.open?'visible':'hidden';
 const motion=matchMedia('(prefers-reduced-motion: reduce)').matches?0:s.time;
 for(const id of ['jet','inStream','outStream']){
  const active=id==='outStream'?s.flow>0.05:s.open;
  el(id).style.opacity=active?1:0;
  el(id).style.strokeDashoffset=-(id==='outStream'?s.delivered*(motion?4:0):motion*36);
 }
 for(const [id,active] of Object.entries({high:s.high,low:s.low,motor:s.motor,xv:s.open,fcv:s.travel>0.5})){
  el(id).style.fill=active?(id==='high'||id==='low'?rust:teal):'#aabdc0';
 }
 el('rotor').setAttribute('transform','rotate('+(s.motor?motion*150:0)+' 262 206)');
 el('stem').setAttribute('transform','translate(0 '+(-s.travel*.1)+')');
 document.querySelectorAll('button[data-key],button[data-select],button[data-rate],button[data-chart]').forEach(b=>{
  const d=b.dataset;
  const on=d.key?s[d.key]===d.value:d.select?device===d.select:d.rate?rate===+d.rate:chart===d.chart;
  if(b.ariaPressed!==String(on))b.setAttribute('aria-pressed',String(on));
  if(d.value==='start')b.disabled=s.low||s.trip;
  if(d.value==='open')b.disabled=s.high;
 });
 if(plotDirty)draw();
}
function setDevice(node){
 device=node.dataset.select;panel();
 if(device==='meter')el('chartMode').querySelector('[data-chart=flow]').click();
 if(node.closest('svg')&&innerWidth<=820)el('devices').scrollIntoView({block:'center'});
}
el('plant').addEventListener('keydown',e=>{
 if((e.target.dataset.select||e.target.dataset.chart)&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
});
document.querySelector('.station').addEventListener('click',e=>{
 const b=e.target.closest('[data-select],[data-chart],button');if(!b||b.classList.contains('range-info'))return;
 const d=b.dataset;
 if(d.select)return setDevice(b);
 if(b.id==='resetSim')return reset();
 if(b.id==='run'){running=!running;last=performance.now();log(running?'Simulasi berjalan.':'Simulasi dijeda.')}
 if(b.id==='trip'){s.trip=!s.trip;log(s.trip?'Trip pompa dipicu.':'Trip direset.')}
 if(d.rate)rate=+d.rate;
 if(d.chart){
  chart=d.chart;plotDirty=true;
  el('legend').replaceChildren(...charts[chart].labels.map(t=>{const x=document.createElement('span');x.textContent=t;return x}));
  if(b.closest('svg')&&innerWidth<=820)el('trend').scrollIntoView({block:'center'});
 }
 if(d.key){
  if(s[d.key]===d.value)return;
  if(d.value==='manual')s.manual=Math.round(s.out);
  s[d.key]=d.value;log(el('panel').querySelector('h3').textContent.split(' /')[0]+' / '+b.textContent);
 }
 scan(s,0);events();
 if(d.key==='mode'){panel();el('panel').querySelector('[aria-pressed=true]').focus({preventScroll:true})}else paint();
});
function input(e){
 const x=e.target;if(!x.matches('input'))return;
 const key=x.id.replace('Slider',''),slider=el(key+'Slider');
 if(e.type==='input'&&x.type==='number'&&!x.validity.valid)return;
 if(x.value===''){if(e.type==='change')x.value=s[key];return}
 slider.value=x.value;s[key]=+slider.value;
 if(x===slider||e.type==='change')el(key).value=s[key];
 if(e.type==='change')log(el(key).labels[0].textContent+' = '+fmt(s[key]));
 scan(s,0);events();paint();
}
document.querySelector('.station').addEventListener('input',input);
document.querySelector('.station').addEventListener('change',input);
function frame(now){
 if(running&&!document.hidden){
  bank+=Math.max(0,Math.min((now-last)/1000,.25))*rate;
  if(bank>=.05){
   while(bank>=.05){scan(s);events();bank-=.05;if(Math.round(s.time*20)%4===0)record()}
   paint();
  }
 }
 last=now;requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{last=performance.now()});
new ResizeObserver(draw).observe(el('trend'));
document.querySelectorAll('.math').forEach(x=>katex.render(x.textContent,x,{displayMode:true,output:'mathml'}));
MRFormula.lab(document.querySelector('.station'));
reset();requestAnimationFrame(frame);
})();
