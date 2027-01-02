'use strict';
const el=id=>document.getElementById(id);
const fmt=(v,d=0)=>v.toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=v=>v>0&&v<.00005?'<0,01%':v<1&&v>.99995?'>99,99%':fmt(v*100,2)+'%';
const reportSize=matchMedia('(max-width:820px)');
reportSize.addEventListener('change',renderReport);
const colors=['#006b68','#ac432a'];
const preset={
 straight:{gap:4.25,length:3862,bends:false},
 before:{gap:4.25,length:3862,bends:true},
 design:{gap:4.12,length:3109,bends:true}
};
const defaults={width:5,first:1310,second:1550,upper:false,...preset.design};
const p={...defaults};
let channels,total,z,spectrum=false,frame,playing=false;
const fields={
 width:['Lebar inti',4,5.2,.01,'µm'],gap:['Celah',2.5,5.5,.01,'µm'],
 length:['Panjang sejajar',500,8000,1,'µm'],
 first:['A → BAR',1260,1625,1,'nm'],second:['B → CROSS',1260,1625,1,'nm']
};
const msg='Maksimalkan daya terendah dari kedua port target dengan mengubah panjang sejajar saja.';
function field(key){
 const [name,min,max,step,unit]=fields[key];
 const attrs=' min="'+min+'" max="'+max+'" step="'+step+'"';
 return '<div class="field"><div class="line"><label for="'+key+'">'+name+'</label><input id="'+key+'" type="number"'+attrs+'><small>'+unit+'</small></div><input type="range" id="'+key+'Range" aria-label="'+name+' ('+unit+')"'+attrs+'></div>';
}
el('geometry').innerHTML=['width','gap','length'].map(field).join('');
el('waves').innerHTML=['first','second'].map(field).join('');
for(const key of Object.keys(fields)){
 const input=el(key),slider=el(key+'Range');
 showInputRange(input,fields[key][4]);
 slider.setAttribute('aria-describedby',input.getAttribute('aria-describedby'));
 slider.oninput=()=>{p[key]=slider.valueAsNumber;update()};
 input.onchange=()=>{
  if(input.value!==''){slider.value=input.value;p[key]=slider.valueAsNumber}
  update();
 };
 input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
}
const selected=(id,value)=>el(id).setAttribute('aria-pressed',String(value));
const label=(x,y,text,anchor='middle',color='var(--muted)')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+color+'">'+text+'</text>';
const line=(x,y,x2,y2,c='var(--line)',dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-dasharray="'+dash+'"/>';
const dot=(x,y,c)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c+'" stroke="white" stroke-width="1.3"/>';
const values=()=>[p.first,p.second];
function geometry(){
 el('device').innerHTML=channels.map((c,i)=>'<div class="channel"><header><span style="color:'+colors[i]+'">'+(i?'B':'A')+' / '+values()[i]+' nm</span><small id="read'+i+'"></small></header><svg id="guide'+i+'" role="img" aria-label="Pandu '+values()[i]+' nm"></svg></div>').join('');
 channels.forEach((c,i)=>{
  const svg=el('guide'+i),w=svg.clientWidth,h=124,left=12,right=w-58;
  const X=s=>left+(right-left)*s/total;
  const spacing=10+(p.gap-2.5)*2;
  function Y(s,cross){
   const t=p.bends?Math.max(0,Math.min(1,(Math.min(s,total-s)-500)/1500)):1;
   const dy=spacing+(34-spacing)*(1+Math.cos(Math.PI*t))/2;
   return 60+(p.upper!==cross?-1:1)*dy;
  }
  const samples=Array.from({length:181},(_,k)=>total*k/180);
  let html='';
  if(p.bends)for(const s of [2000,total-2000])html+=line(X(s),8,X(s),110,'#aec0c1','3 4');
  for(const cross of [false,true]){
   const id='power'+i+Number(cross),color=colors[i];
   const stops=samples.map((s,k)=>{
    const power=cross?c.cross(s):1-c.cross(s);
    return '<stop offset="'+k/180+'" stop-color="'+color+'" stop-opacity="'+power.toFixed(4)+'"/>';
   }).join('');
   const path='M'+samples.map(s=>X(s).toFixed(2)+','+Y(s,cross).toFixed(2)).join(' ');
   const attr=' d="'+path+'" fill="none" stroke-linecap="round" stroke-width="'+(6+(p.width-4)*4)+'"';
   html+='<defs><linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="'+left+'" x2="'+right+'">'+stops+'</linearGradient></defs><path'+attr+' stroke="#e5ecec"/><path'+attr+' stroke="url(#'+id+')"/>';
   const y=Y(total,cross);
   html+=label(w-1,y+4,cross?'CROSS':'BAR','end');
  }
  html+=label(left,Y(0,false)+(p.upper?-12:22),'Masuk','start',colors[i]);
  svg.setAttribute('viewBox','0 0 '+w+' '+h);
  svg.innerHTML=html+'<g id="cursor'+i+'"></g>';
  svg.onclick=e=>seek((e.clientX-svg.getBoundingClientRect().left-left)/(right-left)*total);
  c.point=()=>{
   const x=X(z),power=c.cross(z);
   el('cursor'+i).innerHTML=line(x,7,x,110,'#102c39','2 3')+[1-power,power].map((v,j)=>'<g opacity="'+v+'">'+dot(x,Y(z,Boolean(j)),colors[i])+'</g>').join('');
   el('read'+i).textContent='BAR '+pct(1-power)+' / CROSS '+pct(power);
  };
 });
}
function chart(){
 const svg=el('curve'),w=svg.clientWidth,left=36,right=w-17;
 const X=t=>left+(right-left)*t,Y=v=>154-132*v;
 svg.setAttribute('viewBox','0 0 '+w+' 193');
 svg.setAttribute('aria-label',spectrum?'Fraksi daya CROSS terhadap panjang gelombang':'Fraksi daya CROSS sepanjang perangkat');
 let html=label(0,12,'%','start');
 for(const n of [0,.25,.5,.75,1])html+=line(left,Y(n),right,Y(n))+label(left-7,Y(n)+4,n*100,'end');
 const ticks=w<420?3:5;
 for(let j=0;j<=ticks;j++){
  const t=j/ticks;
  html+=label(X(t),176,fmt(spectrum?1260+365*t:total*t/1000,spectrum?0:2));
 }
 const points=Array.from({length:241},(_,k)=>k/240);
 function trace(fn,color,dash){
  return '<polyline points="'+points.map(t=>X(t).toFixed(2)+','+Y(fn(t)).toFixed(2)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-dasharray="'+dash+'"/>';
 }
 if(spectrum){
  html+=trace(t=>Diplexer.channel(p,1260+365*t).out,'#102c39','');
  channels.forEach((c,i)=>{
   const x=X((values()[i]-1260)/365);
   html+=line(x,15,x,154,colors[i],'3 3')+dot(x,Y(c.out),colors[i]);
  });
 }else{
  if(p.bends)for(const s of [2000,total-2000])html+=line(X(s/total),16,X(s/total),154,'#9fb5b7','4 4');
  channels.forEach((c,i)=>html+=trace(t=>c.cross(t*total),colors[i],i?'6 4':''));
 }
 svg.innerHTML=html+'<g id="marker"></g>';
 svg.onclick=spectrum?null:e=>seek((e.clientX-svg.getBoundingClientRect().left-left)/(right-left)*total);
 svg.style.cursor=spectrum?'default':'crosshair';
 el('legend').innerHTML=values().map((v,i)=>'<span style="color:'+colors[i]+'">'+v+' nm</span>').join('');
 el('axis').textContent=spectrum?'Spektrum daya CROSS (nm)':'Daya CROSS sepanjang pandu (mm)';
}
function inspect(){
 el('probe').value=z;
 el('distance').textContent=fmt(z/1000,3)+' mm';
 channels.forEach(c=>c.point());
 if(!spectrum){
  const x=36+(el('curve').clientWidth-53)*z/total;
  el('marker').innerHTML=line(x,16,x,154,'#102c39')+channels.map((c,i)=>dot(x,154-132*c.cross(z),colors[i])).join('');
 }
}
function pause(){
 cancelAnimationFrame(frame);playing=false;el('playback').textContent='Telusuri';
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
window.addEventListener('pagehide',pause);
function seek(value){
 pause();z=Math.round(Math.max(0,Math.min(total,value)));inspect();
}
el('probe').oninput=e=>seek(e.target.valueAsNumber);
el('playback').onclick=()=>{
 if(playing){pause();return}
 if(z===total)z=0;
 playing=true;el('playback').textContent='Jeda';
 const start=performance.now()-z/total*9000;
 function step(t){
  z=Math.max(0,Math.min(total,Math.round(total*(t-start)/9000)));inspect();
  if(z===total)pause();else frame=requestAnimationFrame(step);
 }
 frame=requestAnimationFrame(step);
};
function draw(){geometry();chart();inspect()}
function update(note=msg){
 pause();
 for(const k of Object.keys(fields))el(k).value=el(k+'Range').value=p[k];
 el('bends').checked=p.bends;
 selected('upper',p.upper);selected('lower',!p.upper);
 for(const [key,v] of Object.entries(preset))selected(key,p.width===5&&Object.keys(v).every(k=>v[k]===p[k]));
 total=Diplexer.total(p);z=total;el('probe').max=total;
 channels=values().map(nm=>Diplexer.channel(p,nm));
 draw();
 el('note').textContent=p.first===p.second?'Dua sinyal dengan panjang gelombang sama tidak dapat dipisahkan berdasarkan panjang gelombang.':note;
 renderReport();
}
function renderReport(){
 const scores=channels.map((c,i)=>i?c.out:1-c.out);
 const rows=channels.map((c,i)=>{
  const target=scores[i],er=10*Math.log10(target/(1-target));
  return [values()[i]+'<small>'+(i?'CROSS':'BAR')+' ('+(p.upper!==Boolean(i)?'atas':'bawah')+')</small>',
   pct(target).replace('%','').replace('<','&lt;'),fmt(er,2),fmt(c.L0)];
 });
 const headers=['Kanal<small>nm</small>','Daya target<small>%</small>','ER<small>dB</small>','Panjang L₀<small>µm</small>'];
 const mobile=reportSize.matches;
 const [head,...body]=mobile?headers.map((label,i)=>[label,...rows.map(r=>r[i])]):[headers,...rows];
 const tr=(cells,tag)=>'<tr>'+cells.map(cell=>'<'+tag+'>'+cell+'</'+tag+'>').join('')+'</tr>';
 el('report').innerHTML='<table class="compare"><thead>'+tr(head,'th')+'</thead><tbody>'+body.map(r=>tr(r,'td')).join('')+'</tbody></table>';
 el('summary').textContent='Estimasi model 2D untuk panjang total '+fmt(total/1000,3)+' mm. '+(Math.min(...scores)>=.99?'Kedua target mencapai 99% daya atau lebih.':'Coba capai 99% daya di kedua port target.');
}
for(const id of ['prop','spec'])el(id).onclick=()=>{
 spectrum=id==='spec';selected('prop',!spectrum);selected('spec',spectrum);chart();inspect();
};
for(const id of Object.keys(preset))el(id).onclick=()=>{
 Object.assign(p,{width:5},preset[id]);update();
};
el('reset').onclick=()=>{Object.assign(p,defaults);el('prop').click();update()};
el('bends').onchange=e=>{p.bends=e.target.checked;update()};
for(const id of ['upper','lower'])el(id).onclick=()=>{p.upper=id==='upper';update()};
el('tune').onclick=()=>{
 p.length=Diplexer.tune(p);
 update('Panjang terpilih '+fmt(p.length)+' µm. Pencarian menguji 500–8.000 µm setiap 1 µm dengan celah dan lebar tetap.');
};
const eq=MRFormula.display;
el('math').innerHTML=eq(String.raw`L_0=\frac{\pi}{2C}`)+
 '<p>Koefisien kopling C menentukan panjang pertama saat seluruh daya menyeberang. Panjang ini berbeda untuk setiap panjang gelombang.</p>'+
 eq(String.raw`\phi=\frac{\pi(L+\Delta L)}{2L_0}`)+
 '<p>Sudut kopling di keluaran bergantung pada panjang sejajar L dan panjang ekuivalen kedua lekukan. Tanpa lekukan, koreksi panjang bernilai nol.</p>'+
 eq(String.raw`P_{\rm BAR}=\cos^2\phi`)+eq(String.raw`P_{\rm CROSS}=\sin^2\phi`)+
 '<p>Kedua fraksi daya berjumlah satu. Setelah dua panjang kopling, daya kembali ke BAR. Setelah tiga, daya berada di CROSS.</p>'+
 eq(String.raw`\mathrm{ER}=10\log_{10}\frac{P_{\rm target}}{P_{\rm lain}}`)+
 '<p>Extinction ratio (ER) membandingkan daya port target terhadap kebocoran di port lain. Nilai 0 dB berarti daya terbagi rata.</p>';
MRFormula.lab(el('math'));
window.addEventListener('resize',draw);
update();
