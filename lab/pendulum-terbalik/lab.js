'use strict';
const $=id=>document.getElementById(id);
const fmt=(v,n=2)=>Number(v.toFixed(n)).toLocaleString('id-ID',{maximumFractionDigits:n});
const colors=['#006b68','#ac432a'],letters=['A','B'];
const defaults={L:1,M:.5,m:.2,load:.1,b:.15,angle:8,rail:2,ref:.25,limit:15,duration:10,push:3,start:1,width:1};
const tuning={kp:45,ki:.5,kd:9,kx:4,kv:6,qx:12,qa:100,r:.2,n:65,qi:10,pole:1.8};
const labels={
 L:['Panjang batang','m',.2,1.5,.05],M:['Massa kereta','kg',.2,6,.1],m:['Massa batang','kg',.05,1,.05],
 load:['Beban ujung','kg',0,1,.05],b:['Gesekan','N⋅s/m',0,3,.05],angle:['Sudut awal','°',-40,40,1],
 rail:['Batas rel per sisi','m',.5,10,.1],ref:['Target posisi','m',-1,1,.05],limit:['Batas gaya','N',1,60,1],push:['Dorongan','N',-20,20,1],duration:['Durasi','s',5,20,1],
 start:['Mulai dorongan','s',0,19.98,.02],width:['Lama dorongan','s',.02,20,.02],
 pole:['Laju kutub','1/s',.2,5,.1],qi:['Bobot integral','',.1,500,.1],
 kp:['Kp sudut','',0,300,1],ki:['Ki sudut','',0,80,.1],kd:['Kd sudut','',0,80,.5],kx:['Gain posisi','',0,60,.5],kv:['Gain kecepatan','',0,60,.5],
 qx:['Bobot posisi','',.1,500,.1],qa:['Bobot sudut','',.1,500,.1],r:['Biaya gaya','',.01,10,.01],n:['Horizon','sampel',5,100,1]
};
let linearMass,params,controllers,sys,runs,sceneScale,index=0,playing=false,frame,rate=1,tab=0,signal='deg',section='results',preview=true;
const initialIntro=$('intro').textContent;
$('startMode').onclick=e=>{
 const key=e.target.dataset.key;
 if(!key)return;
 params.swing=key==='swing';
 fields();reset();
};
const modeName=m=>m==='Off'?'Bebas':m;
function choose(group,key){
 for(const b of $(group).querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.key===String(key)));
}
const methods={Off:'Open Loop',PD:'Proportional–Derivative',PID:'Proportional–Integral–Derivative',PP:'Pole Placement',LQR:'Linear Quadratic Regulator',LQI:'Linear Quadratic Integral',MPC:'Model Predictive Control'};
const keysByMode={Off:[],PD:['kp','kd'],PID:['kp','ki','kd','kx','kv'],PP:['pole'],LQR:['qx','qa','r'],LQI:['qx','qa','r','qi'],MPC:['qx','qa','r','n']};
const picker=$('controller');
function modes(){
 $('modes').innerHTML=controllers.map(({mode},i)=>'<div class="mode '+(i?'b':'a')+'"><b>'+letters[i]+'</b><button aria-haspopup="dialog" aria-label="'+modeName(mode)+' '+methods[mode]+', pengendali '+letters[i]+'" data-i="'+i+'">'+modeName(mode)+' <small>'+methods[mode]+'</small></button></div>').join('');
}
$('modes').onclick=e=>{
 const button=e.target.closest('button');if(!button)return;
 const i=Number(button.dataset.i);
 picker.dataset.i=i;
 $('pickerTitle').textContent='Pengendali '+letters[i];
 $('choices').innerHTML=Object.entries(methods).map(([key,title])=>'<button data-mode="'+key+'" aria-pressed="'+(controllers[i].mode===key)+'">'+modeName(key)+'<small>'+title+'</small></button>').join('');
 picker.showModal();
 const rect=button.getBoundingClientRect();
 picker.style.setProperty('--left',Math.max(12,Math.min(rect.left,innerWidth-picker.offsetWidth-20))+'px');
 picker.style.setProperty('--top',Math.max(12,Math.min(rect.bottom+6,innerHeight-picker.offsetHeight-16))+'px');
 $('choices').querySelector('[aria-pressed=true]').focus();
};
picker.onclick=e=>{
 const b=e.target.closest('button');
 if(!b&&e.target!==picker)return;
 picker.close();
 if(!b?.dataset.mode)return;
 const i=Number(picker.dataset.i);
 controllers[i].mode=b.dataset.mode;tab=i+1;
 modes();fields();reset();
 $('modes').querySelectorAll('button')[i].focus({preventScroll:true});
};
function updateRanges(){
 $('m').min=+(params.L*.1).toFixed(4);
 $('m').max=params.L;
 $('m').step='any';
 const bound=Number((params.rail-.05).toFixed(2));
 $('ref').min=-bound;$('ref').max=bound;
 params.ref=Math.max(-bound,Math.min(bound,params.ref));
 $('ref').value=params.ref;
 $('start').max=(params.duration-Pendulum.dt).toFixed(2);
 $('width').max=(params.duration-params.start).toFixed(2);
 for(const input of $('settings').querySelectorAll('input')){
  showInputRange(input,labels[input.id][1]);
 }
}
function fields(){
 choose('panels',tab);
 const obj=tab?controllers[tab-1]:params;
 $('systemPanel').inert=!!tab;
 $('controlPanel').inert=!tab;
 function populate(id,keys,values){
 $(id).innerHTML=keys.map(k=>{
  if(k==='angle'&&params.swing)return '<div class="parameter"><label>Sudut awal<span><input id="angle" type="number" value="180" readonly aria-label="Sudut awal tetap"><small>°</small></span></label></div>';
  const [title,unit,min,max,step]=labels[k];
  return '<div class="parameter"><label>'+title+'<span><input type="number" id="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+values[k]+'"><small>'+unit+'</small></span></label></div>';
 }).join('');
 }
 populate('fields',Object.keys(defaults),params);
 populate('controlFields',tab?keysByMode[obj.mode]:[],obj);
 updateRanges();
 $('controlGuide').textContent=!tab?'':({
 PD:'PD menjaga sudut tanpa mengatur posisi. Amati apakah kereta mencapai ujung rel meski batang tegak.',
 PP:'Penempatan kutub mengatur laju respons model linear. Laju lebih tinggi dapat menuntut gaya lebih besar.',
 LQI:'LQI menambahkan integral galat posisi ke LQR. Coba dorongan yang berlangsung sampai akhir simulasi.',
 PID:'PID menjaga sudut tetap nol. Dua gain tambahan mengoreksi posisi dan kecepatan kereta. Coba kurangi Kd untuk melihat efek redaman.',
 LQR:'LQR menyeimbangkan galat keadaan dan usaha kendali. Naikkan biaya gaya untuk mengurangi agresivitas pengendali.',
 MPC:'MPC menghitung ulang rencana gaya setiap 20 ms. Horizon saat ini '+fmt(obj.n*.02)+' s. Horizon yang terlalu pendek bisa membuat sistem tidak stabil.',
 Off:'Tanpa pengendali, kereta hanya merespons gaya luar dan gerak pendulum.'
 })[obj.mode];
}

$('settings').onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input'))e.target.blur()};
$('settings').onchange=e=>{
 const el=e.target,k=el.id,obj=tab?controllers[tab-1]:params;
 if(el.readOnly)return;
 let v=el.valueAsNumber;
 if(!Number.isFinite(v))v=obj[k];
 v=Math.max(+el.min,Math.min(+el.max,v));
 obj[k]=k==='rail'?Math.round(v*10)/10:['duration','n'].includes(k)?Math.round(v):v;el.value=obj[k];
 if(!tab){
  if(k==='m')linearMass=params.m/params.L;
  if(k==='L'){
   params.m=Number((linearMass*params.L).toFixed(4));
   $('m').value=params.m;
  }
  const ticks=Math.round(params.duration/Pendulum.dt);
  const start=Math.min(ticks-1,Math.round(params.start/Pendulum.dt));
  const width=Math.max(1,Math.min(ticks-start,Math.round(params.width/Pendulum.dt)));
  params.start=Number((start*Pendulum.dt).toFixed(2));
  params.width=Number((width*Pendulum.dt).toFixed(2));
  $('start').value=params.start;$('width').value=params.width;
  updateRanges();
 }
 if(k==='n')fields();
 reset();
};
for(const id of ['panels','signals','tabs'])$(id).onclick=e=>{
 const key=e.target.dataset.key;if(key===undefined)return;
 choose(id,key);
 if(id==='panels'){tab=+key;fields()}
 if(id==='signals'){signal=key;chart()}
 if(id==='tabs'){section=key;explain()}
};
$('pulse').onclick=()=>{
 tab=0;fields();
 $('push').focus({preventScroll:true});
 $('push').scrollIntoView({block:'center'});
};
function init(){
 params={...defaults};linearMass=params.m/params.L;controllers=[{...tuning,mode:'PID'},{...tuning,mode:'LQR'}];
 tab=0;modes();fields();reset();
}
const name=i=>letters[i]+' / '+modeName(controllers[i].mode);
function reset(){
 index=0;pause();preview=true;
 choose('startMode',params.swing?'swing':'balance');
 $('intro').textContent=params.swing?'Kereta bergerak bolak-balik untuk mengayun batang dari bawah. Saat mendekati tegak, pengendali mengambil alih.':initialIntro;
 $('views').classList.toggle('swing',!!params.swing);
 sys=Pendulum.plant(params);
 runs=controllers.map(c=>Pendulum.run(params,c,sys));
 // Both axes and both carts share one fixed metres-to-pixels ratio.
 sceneScale=Math.min(140,110/params.L);
 const lifted=runs.find(r=>r.capture!==null);
 $('pulse').classList.toggle('off',!params.push);
 $('pulse').textContent=params.push?'Dorongan '+fmt(params.push)+' N dari '+fmt(params.start)+' hingga '+fmt(params.start+params.width)+' s':'Tanpa gangguan';
 $('handoff').textContent=params.swing?(lifted?'Garis putus-putus menandai awal stabilisasi pada '+fmt(lifted.capture)+' s.':'Belum ada peralihan ke stabilisasi.'):'';
 $('time').max=Math.round(params.duration/Pendulum.dt);
 $('views').innerHTML=runs.map((r,i)=>'<article><div class="line"><strong class="'+(i?'b':'a')+'">'+name(i)+'</strong><small id="status'+i+'"></small></div><svg viewBox="0 0 360 '+(params.swing?288:202)+'" id="scene'+i+'" aria-label="Kereta '+letters[i]+'"></svg><div class="state" id="state'+i+'"></div></article>').join('');
 render();explain();
}
const line=(x,y,u,v,stroke='#9eb1b5',width=1,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
const circle=(x,y,r,fill,stroke=fill,width=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const label=(x,y,s,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+s+'</text>';
const sample=r=>r.rows[Math.min(r.rows.length-1,index)];
function scene(i,scale){
 const run=runs[i],r=sample(run),c=colors[i],ink='#102c39';
 // A fixed centre zone prevents camera jitter near the origin.
 const y=143,len=params.L*scale,centre=198;
 const free=Math.min(75,128-len);
 const shift=Math.sign(r.x)*Math.max(0,Math.abs(r.x)*scale-free);
 const screenX=metres=>centre+metres*scale-shift;
 const x=screenX(r.x),X=x+len*Math.sin(r.a),Y=y-len*Math.cos(r.a),goal=screenX(params.ref);
 const svg=$('scene'+i),stop=run.stop&&index>=run.rows.length-1;
 const radius=Math.max(76,len);
 if(params.swing)svg.setAttribute('viewBox','0 '+(143-radius-20)+' 360 '+(radius*2+65));
 const reason=run.stop==='Batas rel'?(r.x<0?'Batas kiri':'Batas kanan'):run.stop;
 const status=$('status'+i);
 status.classList.toggle('stopped',Boolean(stop));
 status.textContent=stop?reason+' pada '+fmt(r.t)+' s':r.lifting?(run.mode==='Off'?'Tanpa kendali':'Mengayun')+' / '+fmt(r.tilt)+'°':r.d?'Dorongan':Math.abs(r.deg)<=1&&Math.abs(r.x-params.ref)<=.02?'Dalam toleransi':'Sudut '+fmt(r.deg,1)+'°';
 const bottom=params.swing?y+radius:167;
 const tickLabelY=params.swing?bottom+33:196;
 const axis=44,top=params.swing?y-radius-6:16;
 const minX=Math.max(axis,screenX(-params.rail)-28),maxX=Math.min(348,screenX(params.rail)+28);
 let s='<g class="axes" data-scale="'+scale+'" data-origin="'+screenX(0)+'">';
 const step=scale<108?1:.5;
 const tick=step/2;
 // Values use the hinge, not the lower edge of the trolley, as vertical zero.
 s+=line(axis,top,axis,bottom,'#9eb1b5')+label(axis-6,top+2,'y (m)','end');
 for(let j=-8;j<=8;j++){
  const pos=y-j*tick*scale;
  if(pos<top+11||pos>bottom+2)continue;
  s+=line(axis-(j%2?3:6),pos,axis,pos);
  if(!(j%2)||(!params.swing&&scale<108)){
   s+=label(axis-9,pos+4,fmt(j*tick),'end');
   s+=line(axis,pos,348,pos,'#dce6e6',.8,'2 5');
  }
 }
 const first=Math.ceil(Math.max(-params.rail,(axis-screenX(0))/scale)/tick);
 const last=Math.floor(Math.min(params.rail,(348-screenX(0))/scale)/tick);
 for(let j=first;j<=last;j++){
  const u=screenX(j*tick);
  s+=line(u,168,u,j%2?173:178);
  if(!(j%2)&&u>axis+6&&u<340)s+=label(u,tickLabelY,fmt(j*tick));
 }
 s+=label(axis-6,tickLabelY,'x (m)','end');
 for(const edge of [screenX(-params.rail)-28,screenX(params.rail)+28]){
  if(edge>=axis&&edge<=348)s+=line(edge,153,edge,168,ink,3);
 }
 s+=line(minX,167,maxX,167,ink,1.7);
 if(goal>axis+6&&goal<342)s+=line(goal,top,goal,166,'#91a3a8',1.3,'4 5')+line(goal-6,166,goal+6,166,ink,3);
 s+='</g>';
 s+=line(x,y,x,y-len,'#bad0cf',1,'3 4');
 for(const u of [x-17,x+17])s+=circle(u,161,5.4,ink)+circle(u,161,1.7,'white');
 s+='<rect x="'+(x-28)+'" y="137" width="56" height="20" rx="4" fill="'+c+'"/>';
 s+=line(x,y,X,Y,ink,5)+line(x,y,X,Y,c,2)+circle(x,y,5,'white',ink,2);
 s+=circle(X,Y,params.load?7+7*Math.sqrt(params.load):3,c,'white',1.5);
 if(Math.abs(r.u)>.08){
  const sign=Math.sign(r.u),a=x+sign*32,u=Math.max(47,Math.min(350,a+sign*(9+Math.min(45,Math.abs(r.u)*3))));
  s+=line(a,147,u,147,c,2)+line(u,147,u-sign*6,142,c,2)+line(u,147,u-sign*6,152,c,2);
 }
 svg.innerHTML=s;
 $('state'+i).innerHTML='<b>'+inline('x')+' '+fmt(r.x)+' m</b><b>'+inline('u')+' '+fmt(r.u,1)+' N</b>';
}
const variables={deg:'\\theta',x:'x',u:'u'};
const units={deg:'°',x:'m',u:'N'};
const captions={deg:'Sudut batang',x:'Posisi kereta',u:'Gaya kendali'};
const plotInset={left:40,right:16};
function chart(){
 const svg=$('graph'),width=Math.max(250,svg.clientWidth),mobile=narrowTable.matches;
 const height=mobile?Math.round(Math.min(300,Math.max(210,width*.68))):svg.clientHeight;
 svg.setAttribute('viewBox','0 0 '+width+' '+height);
 const right=width-plotInset.right,top=mobile?14:26,bottom=height-32,left=plotInset.left,goal=signal==='x'?params.ref:0;
 // Keep one scale across both controllers, including the entire run during playback.
 const tilt=params.swing&&signal==='deg',key=tilt?'tilt':signal;
 const data=runs.flatMap(r=>r.rows.map(v=>v[key]));
 const lo=Math.min(0,goal,...data),hi=Math.max(0,goal,...data);
 const span=Math.max(.05,hi-lo);
 const base=10**Math.floor(Math.log10(span/5));
 const step=tilt?45:[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*base>=span/5)*base;
 const low=hi===lo?-2:Math.floor(lo/step),high=hi===lo?2:Math.ceil(hi/step);
 const X=t=>left+(right-left)*t/params.duration;
 const Y=v=>top+(bottom-top)*(high-v/step+.15)/(high-low+.3);
 let html='';
 const ticks=Array.from({length:high-low+1},(_,i)=>(low+i)*step);
 for(const v of ticks){
  html+=line(left,Y(v),right,Y(v),v?'#cfdddf':'#93abad')+label(left-7,Y(v)+4,fmt(v,step<.02?3:2),'end');
 }
 if(mobile){
  const caption=(tilt?'Simpangan':captions[signal])+' ('+units[signal]+') terhadap waktu (s)';
  if($('axis').textContent!==caption)$('axis').textContent=caption;
 }else{
  html+='<foreignObject x="1" y="0" width="42" height="18"><div xmlns="http://www.w3.org/1999/xhtml">'+inline(tilt?'|'+variables[signal]+'|':variables[signal])+' ('+units[signal]+')</div></foreignObject>';
 }
 for(let i=0;i<=5;i++){
  const t=i*params.duration/5;
  html+=label(X(t),bottom+21,fmt(t,1)+(!mobile&&i===5?' s':''));
 }
 if(params.push)html+='<rect x="'+X(params.start)+'" y="'+top+'" width="'+(Math.max(1,X(params.start+params.width)-X(params.start)))+'" height="'+(bottom-top)+'" fill="#ac432a" opacity=".11"/>';
 if(params.swing){
  for(const t of new Set(runs.map(r=>r.capture).filter(t=>t!==null))){
   html+=line(X(t),top,X(t),bottom,'#506974',1,'4 3');
  }
 }
 if(goal)html+=line(left,Y(goal),right,Y(goal),'#506974',1,'3 4');
 runs.forEach((run,i)=>{
  const data=run.rows.slice(0,preview?undefined:index+1);
  const pts=data.map(r=>X(r.t).toFixed(2)+','+Y(r[key]).toFixed(2)).join(' ');
  html+='<polyline fill="none" stroke="'+colors[i]+'" stroke-width="2" stroke-linejoin="round" stroke-dasharray="'+(i?'6 4':'none')+'" points="'+pts+'"/>';
 });
 html+=line(X(index*.02),top,X(index*.02),bottom,'#102c39',1);
 runs.forEach((run,i)=>{const r=sample(run);html+=circle(X(r.t),Y(r[key]),3.5,colors[i],'white')});
 svg.innerHTML=html;
 $('legend').innerHTML=runs.map((r,i)=>'<span class="'+(i?'b':'a')+'">'+name(i)+' &nbsp; '+fmt(sample(r)[key])+' '+units[signal]+'</span>').join('');
}
function render(){
 runs.forEach((_,i)=>scene(i,sceneScale));
 $('time').value=index;$('clock').textContent=(index*.02).toFixed(2).replace('.',',')+' s';
 chart();
}
let startTime;
function pause(){
 playing=false;cancelAnimationFrame(frame);
 $('run').textContent=index&&index<+$('time').max?'Lanjutkan':index?'Putar ulang':'Mulai simulasi';
 $('run').classList.remove('playing');
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
window.addEventListener('pagehide',()=>{if(playing)pause()});
function tick(now){
 const i=Math.min(+$('time').max,Math.floor((now-startTime)*rate/20));
 if(i>index){index=i;render()}
 if(index>=+$('time').max||runs.every(r=>r.stop&&index>=r.rows.length-1)){pause();$('run').textContent='Putar ulang';return}
 frame=requestAnimationFrame(tick);
}
$('run').onclick=()=>{
 if(playing){pause();return}
 if(index>=+$('time').max||runs.every(r=>r.stop&&index>=r.rows.length-1))index=0;
 playing=true;preview=false;startTime=performance.now()-index*20/rate;
 $('run').textContent='Jeda';$('run').classList.add('playing');render();frame=requestAnimationFrame(tick);
};
$('speed').onclick=()=>{rate=rate===1?2:rate===2?.5:1;startTime=performance.now()-index*20/rate;$('speed').textContent=fmt(rate)+'×'};
$('rewind').onclick=()=>{index=0;pause();preview=true;render()};
function seek(i){index=Math.max(0,Math.min(+$('time').max,Math.round(i)));pause();preview=true;render()}
$('time').oninput=e=>seek(+e.target.value);
$('graph').onclick=e=>{const r=$('graph').getBoundingClientRect();seek((e.clientX-r.left-plotInset.left)/(r.width-plotInset.left-plotInset.right)*+$('time').max)};
const compact=matchMedia('(max-width:600px)');
compact.addEventListener('change',explain);
new ResizeObserver(chart).observe($('graph'));

const narrowTable=matchMedia('(max-width:820px)');
narrowTable.addEventListener('change',explain);
function table(headers,rows){
 if(narrowTable.matches){
  const columns=headers.map((h,i)=>[h,...rows.map(r=>r[i])]);
  [headers,...rows]=columns;
 }
 const row=(a,t)=>'<tr>'+a.map(x=>'<'+t+'>'+x+'</'+t+'>').join('')+'</tr>';
 return '<div class="scroll"><table class="compare '+section+'"><thead>'+row(headers,'th')+'</thead><tbody>'+rows.map(a=>row(a,'td')).join('')+'</tbody></table></div>';
}
const tex=String.raw;
const numberTex=(n,d=3)=>fmt(n,d).replace(',','{,}');
const matrix=A=>tex`\begin{bmatrix}`+A.map(row=>row.map(v=>numberTex(v)).join(' & ')).join(' \\\\ ')+tex`\end{bmatrix}`;
function equations(...expressions){
 return expressions.map(MRFormula.display).join('');
}
const symbols=new Map();
function inline(source){
 if(!symbols.has(source))symbols.set(source,katex.renderToString(source,{output:'mathml'}));
 return symbols.get(source);
}
function controllerNotes(c,r){
 const paragraph=text=>'<p>'+text+'</p>';
 const gain=()=>equations(compact.matches?'K^\\top='+matrix(r.K.map(v=>[v])):'K='+matrix([r.K]));
 switch(c.mode){
 case 'Off':return paragraph('Gaya kendali nol. Gerak hanya ditentukan oleh kondisi awal, gravitasi, gesekan dan gangguan luar.');
 case 'PD':return equations(tex`u_c=K_p\theta+K_d\omega`)+
  paragraph('PD mendorong kereta ke arah kemiringan batang. Suku proporsional merespons sudut dan suku derivatif meredam putaran. Posisi kereta tidak dikoreksi sehingga kereta dapat terus bergerak.');
 case 'PID':return equations(tex`u_\theta=K_p\theta+K_i\int\theta\,dt+K_d\omega`)+
  paragraph('Ketiga suku merespons kemiringan saat ini, akumulasi kemiringan dan laju putar. Simulasi menahan akumulasi bila penambahannya memperparah kejenuhan aktuator.')+
  equations(tex`u_c=u_\theta+K_x(x-x_r)+K_vv`)+
  paragraph('Dua suku terakhir mengoreksi selisih posisi terhadap target dan kecepatan kereta. Tanda positif mengikuti konvensi sudut ke kanan. Kereta perlu bergerak sesaat untuk memiringkan batang sebelum berbalik.');
 case 'PP':return paragraph('Pole Placement (PP) menentukan empat laju peluruhan model linear kontinu. Makin besar laju dasar, makin cepat respons yang diminta.')+
  equations(tex`a=`+numberTex(c.pole)+tex`\,\mathrm{s}^{-1}`,tex`p_i=-a\,c_i`,tex`c_i\in\{1,1{,}5,2,2{,}5\}`)+
  equations(tex`\det(\lambda I-A+BK)=\prod_{i=1}^4(\lambda-p_i)`)+
  paragraph('Koefisien polinom kiri dicocokkan dengan polinom kutub pilihan di kanan untuk memperoleh empat penguatan. Identitas ini berlaku untuk model kontinu. Pencuplikan dan batas gaya dapat mengubah respons aktual.')+
  equations('u_c=Ke')+gain()+paragraph('Setiap elemen penguatan mengalikan satu komponen galat, berurutan dari posisi hingga kecepatan sudut.');
 case 'LQR':return equations(tex`u_c=Ke`)+gain()+
  paragraph('LQR memilih penguatan melalui iterasi Riccati diskret untuk meminimalkan total biaya pada horizon tak hingga. Empat penguatan mengubah galat posisi, kecepatan, sudut dan laju putar menjadi gaya. Batas gaya diterapkan sesudah perhitungan.');
 case 'LQI':return equations(tex`z_{k+1}=z_k+T_s(x_r-x_k)`)+
  paragraph('LQI mengakumulasi galat posisi setiap periode cuplik (20 ms) untuk mengoreksi penyimpangan yang bertahan akibat gaya luar. Akumulasi ditahan saat memperparah kejenuhan.')+
  equations(tex`u_c=K[e^\top\;z]^\top`,tex`\ell'_k=\ell_k+q_i z_k^2`)+gain()+
  paragraph('LQI menghitung penguatan seperti LQR dengan satu keadaan tambahan. Penguatan kelima bekerja pada integral. Bobot integral yang lebih besar memberi penalti lebih tinggi pada galat yang menumpuk.');
 case 'MPC':return equations(tex`J_N=\sum_{j=0}^{N-1}\ell_j+e_N^\top Qe_N`,tex`|u_j|\le u_{\max}`)+
  paragraph('MPC menjumlahkan biaya '+c.n+' langkah mendatang dan penalti galat akhir. Setiap gaya prediksi dibatasi hingga '+fmt(params.limit)+' N. Hanya gaya pertama yang diterapkan. Setiap 20 ms rencana dihitung ulang dari keadaan terbaru, dengan maksimal 24 iterasi ADMM jika batas aktif.');
 }
}
function loop(i){
 const label=(x,y,value)=>{
  if(!['Σ','+','−','r','e','u','s(t)','d(t)'].includes(value))return '<text x="'+x+'" y="'+y+'" text-anchor="middle">'+value+'</text>';
  const latex=value==='Σ'?tex`\Sigma`:value==='−'?'-':value;
  return '<foreignObject x="'+(x-20)+'" y="'+(y-18)+'" width="40" height="26"><div xmlns="http://www.w3.org/1999/xhtml">'+inline(latex)+'</div></foreignObject>';
 };
 const c=controllers[i],r=runs[i];
 const block=(x,w,title)=>'<rect x="'+x+'" y="38" width="'+w+'" height="46" fill="white" stroke="'+colors[i]+'" rx="5"/>'+label(x+w/2,66,title);
 const arrow=d=>'<path d="'+d+'" stroke="#102c39" stroke-width="1.5" fill="none" marker-end="url(#arr'+i+')"/>';
 let s='<svg viewBox="0 0 680 154" role="img" aria-label="Diagram kendali '+modeName(c.mode)+'"><defs><marker id="arr'+i+'" viewBox="0 0 10 10" markerWidth="6" markerHeight="6" refX="9" refY="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#102c39"/></marker></defs>';
 if(compact.matches){
  s=s.replace('680 154','360 224');
  if(c.mode!=='Off'){
   s+=label(16,48,'r')+arrow('M8 61H52')+circle(69,61,16,'white','#102c39')+label(69,66,'Σ')+label(45,52,'+')+label(55,94,'−')+
    arrow('M85 61H129')+label(106,50,'e')+block(131,92,c.mode)+arrow('M223 61H299')+label(260,50,'u')+
    arrow('M69 162V78')+circle(69,162,3,'#102c39')+label(173,211,'Umpan balik keadaan');
  }else s+=label(180,50,'Tanpa gaya kendali')+arrow('M120 61H299');
  s+=circle(316,61,16,'white','#102c39')+label(316,66,'+')+arrow('M316 8V44')+label(340,25,'d(t)')+
   arrow('M316 77V162H246')+'<g transform="translate(0 101)">'+block(105,139,'Kereta + batang')+'</g>'+
   arrow('M105 162H10')+label(30,149,'s(t)')+'</svg>';
 }else{
 if(c.mode!=='Off'){
  s+=label(28,49,'r')+arrow('M12 61H83')+circle(101,61,16,'white','#102c39')+label(101,66,'Σ')+label(76,55,'+')+label(88,94,'−')+arrow('M117 61H166')+label(141,50,'e')+block(168,124,c.mode)+arrow('M292 61H367')+label(330,50,'u')+arrow('M605 61V126H101V78')+label(345,147,'Umpan balik keadaan')+circle(605,61,3,'#102c39');
 }else s+=label(302,50,'Tanpa gaya')+arrow('M276 61H367');
 s+=circle(385,61,16,'white','#102c39')+label(385,66,'+')+arrow('M385 9V43')+label(412,22,'d(t)')+arrow('M401 61H461')+block(463,119,'Kereta + batang')+arrow('M582 61H658')+label(640,48,'s(t)')+'</svg>';
 }
 return '<h3>'+name(i)+' — '+methods[c.mode]+'</h3><div class="scroll">'+s+'</div>'+controllerNotes(c,r);
}
function swingNotes(){
 return '<h3>Swing-up berbasis energi</h3><p>Di posisi bawah, batang diam. Kereta bergerak ke kanan selama 0,1 s untuk memulai ayunan. Kontrol energi kemudian mengatur percepatan kereta sebelum kendali penyeimbang bekerja.</p>'+
 equations(tex`E=\frac12 J\omega^2+gh\cos\theta`,tex`E_*=gh`,tex`\dot E=-h\omega\cos\theta\,\ddot x`)+
 '<p>Energi batang adalah jumlah energi putar dan energi potensial. Targetnya adalah energi saat batang tegak tanpa berputar. Percepatan kereta menentukan apakah energi bertambah atau berkurang.</p>'+
 equations(tex`e_E=(E-E_*)/E_*`,tex`a_c=4e_E\omega\cos\theta-6x-3v`)+
 '<p>Galat energi relatif mengatur ayunan. Dua suku terakhir menjaga kereta dekat pusat rel dan meredam kecepatannya. Percepatan yang diminta dibatasi hingga ±6 m/s², lalu dikonversi menjadi gaya melalui persamaan gerak. Batas gaya aktuator tetap berlaku.</p>'+
 equations(tex`|\theta|<0{,}28\,\mathrm{rad}`,tex`|\omega|<2{,}2\,\mathrm{rad/s}`)+
 '<p>Jika kedua syarat terpenuhi, pengendali pilihan mengambil alih. Diagram di bawah menjelaskan fase stabilisasi. Mode Bebas tidak menggerakkan kereta.</p>';
}
function explain(){
 const box=$('explain');
 if(section==='results'){
  box.innerHTML=table(['Pengendali','Waktu tunak<small>s</small>','Waktu pulih<small>s</small>','Sudut puncak<small>°</small>','Galat akhir<small>cm</small>','Gaya RMS<small>N</small>','Hasil'],runs.map((r,i)=>[
   name(i),r.settled===null?'-':fmt(r.settled),r.recovery===null?'-':fmt(r.recovery),fmt(r.peak,1),fmt(Math.abs(r.last.x-params.ref)*100,1),fmt(r.rms),r.stop?r.stop+' ('+fmt(r.last.t)+' s)':r.settled===null?'Belum tunak':'Tunak'
  ]))+'<h3>Gerak kereta dan pendulum</h3><p>Skala X dan Y sama dan tetap selama pemutaran. Titik nol tinggi berada di engsel. Saat kereta mendekati tepi, skala horizontal bergeser mengikuti kereta. Garis putus-putus di rel menandai target. Panah menunjukkan gaya kendali. Geser penanda waktu untuk memeriksa respons atau pilih keterangan dorongan untuk mengatur gangguan.</p><section class="lab-note"><h2>Cara membaca hasil</h2><p>Waktu tunak dihitung sejak simulasi dimulai. Waktu pulih dihitung sejak dorongan berakhir. Keduanya mengukur waktu yang diperlukan agar sudut berada dalam batas ±1° dan galat posisi dalam batas ±2 cm hingga akhir simulasi, setidaknya selama 0,5 s.</p><p>Tanda pisah berarti pengukuran belum tersedia, misalnya karena tidak ada dorongan. Simulasi berhenti saat batang mencapai 90° atau kereta mencapai ujung rel pada ±'+fmt(params.rail)+' m. Panel yang berhenti menampilkan sampel terakhir sementara simulasi lain dapat berlanjut.</p>'+
  equations(tex`\theta_{\rm puncak}=\max_k|\theta_k|`,tex`E_x=|x_{\rm akhir}-x_r|`)+
  '<p>Sudut puncak adalah simpangan terbesar dari posisi tegak, termasuk saat awal. Galat akhir mengukur jarak kereta ke target pada sampel terakhir.</p>'+
  equations(tex`u_{\rm RMS}=\sqrt{\frac{1}{n}\sum_{k=1}^{n}u_k^2}`)+
  '<p>Akar rata-rata kuadrat gaya memakai semua sampel yang tersedia. Gaya besar lebih berpengaruh karena dikuadratkan. Jika kereta berhenti lebih awal, durasi perbandingan berbeda.</p></section>';
 }
 if(params.swing&&section==='results'){
   const note=box.querySelector('.lab-note');
   note.querySelectorAll('p')[1].textContent='Pada Swing-up, sudut grafik adalah besar simpangan dari tegak. Batang boleh melewati posisi horizontal selama mengayun. Setelah stabilisasi dimulai, simpangan 90° menghentikan percobaan. Batas rel ±'+fmt(params.rail)+' m selalu berlaku. Saat satu simulasi berhenti, panelnya menampilkan sampel terakhir sementara simulasi lain dapat berlanjut.';
   note.querySelector('h2').insertAdjacentHTML('afterend','<p>'+runs.map((r,i)=>name(i)+(r.mode==='Off'?' tanpa penggerak':r.capture===null?' belum mencapai syarat stabilisasi':' mulai menstabilkan pada '+fmt(r.capture)+' s')).join('. ')+'.</p>');
 }
 if(section==='loop'){
  const optimal=controllers.some(c=>['LQR','LQI','MPC'].includes(c.mode));
  box.innerHTML='<h3>Target dan galat kendali</h3><p>Target posisi '+fmt(params.ref)+' m, batang tegak dan kedua kecepatan nol. Galat adalah selisih antara target dan keadaan aktual. Urutan komponennya ialah posisi, kecepatan, sudut dan laju putar.</p>'+
   equations(tex`r=[x_r\;0\;0\;0]^\top`,'e=r-s')+
   equations(tex`u=\operatorname{sat}(u_c,\pm u_{\max})`,'F=u+d')+
   '<p>Aktuator membatasi perintah pengendali menjadi gaya yang tersedia. Dorongan luar ditambahkan setelah pembatas. Keduanya menentukan gaya total pada kereta. Pengendali tidak mengetahui jadwal dorongan.</p>'+
   (optimal?'<h3>Biaya kendali optimal</h3>'+equations(tex`\ell_k=e_k^\top Qe_k+Ru_k^2`,tex`Q=\operatorname{diag}(q_x,1,q_\theta,1)`)+
    '<p>Pada sampel ke-'+inline('k')+', suku pertama mengukur biaya galat keadaan dan suku kedua mengukur biaya penggunaan gaya. Bobot posisi dan sudut dapat diubah. Kedua bobot kecepatan bernilai satu. Menaikkan '+inline('R')+' membuat gaya besar lebih mahal.</p>':'')+
   loop(0)+loop(1);
  if(params.swing)box.insertAdjacentHTML('afterbegin',swingNotes());
 }
 if(section==='state'){
  box.innerHTML='<h3>Linearisasi di sekitar posisi tegak</h3><p>Keadaan sistem mencakup posisi (m), kecepatan (m/s), sudut (rad) dan kecepatan sudut (rad/s). Sudut positif berarti batang condong ke kanan.</p>'+
   equations(tex`s=[x\;v\;\theta\;\omega]^\top`, 'F=u+d')+
   '<p>Urutan vektor keadaan sama dengan urutan besaran di atas. Gaya total merupakan jumlah gaya aktuator dan gangguan.</p>'+
   equations(tex`\dot{s}=As+BF`, 'y=Cs+DF')+
   '<p>Persamaan pertama memprediksi laju perubahan keadaan. Matriks A menyatakan pengaruh keadaan saat ini dan B menyatakan pengaruh gaya. Persamaan kedua menentukan keluaran yang diamati.</p>'+
   equations('A='+matrix(sys.A),'B='+matrix(sys.B.map(v=>[v])))+
   equations('C='+matrix([[1,0,0,0],[0,0,1,0]]),'D='+matrix([[0],[0]]))+
   '<p>Matriks C mengambil posisi dan sudut dari vektor keadaan. Matriks D bernilai nol karena gaya memengaruhi keduanya melalui percepatan. Pengendali menerima keempat keadaan tanpa derau. LQR dan MPC memakai model linear dengan penahan orde nol 20 ms. Animasi mengikuti model nonlinear dengan integrasi RK4 setiap 5 ms.</p>'+
   '<h3>Dari gaya dan momen ke persamaan gerak</h3><p>Kereta bermassa M membawa batang seragam bermassa m dan panjang L dengan beban titik p di ujung. Perubahan panjang mempertahankan massa per meter. Mengedit massa batang mengubah massa per meter tersebut.</p>'+
   equations(tex`m=\lambda L`,tex`\lambda=`+numberTex(linearMass,4)+tex`\,\mathrm{kg/m}`)+
   '<p>Massa total, momen pertama dan momen inersia terhadap engsel mengikuti persamaan berikut.</p>'+
   equations('T=M+m+p='+numberTex(sys.T)+tex`\,\mathrm{kg}`)+
   '<p>Ketiga massa bergerak bersama kereta. Momen pertama menimbang massa dengan jarak dari engsel, setengah panjang untuk pusat massa batang dan panjang penuh untuk beban.</p>'+
   equations(tex`h=L\left(\frac{m}{2}+p\right)=`+numberTex(sys.h,4)+tex`\,\mathrm{kg\,m}`)+
   '<p>Momen inersia mengukur hambatan terhadap percepatan sudut. Batang seragam menyumbang sepertiga hasil kali massa dan kuadrat panjang, sedangkan beban ujung menyumbang seluruhnya.</p>'+
   equations(tex`J=L^2\left(\frac{m}{3}+p\right)=`+numberTex(sys.J,4)+tex`\,\mathrm{kg\,m^2}`)+
   '<p>Keseimbangan gaya horizontal dan momen terhadap engsel menghasilkan dua persamaan gerak.</p>'+
   equations(tex`T\ddot x+b\dot x+h\ddot\theta\cos\theta-h\omega^2\sin\theta=F`)+
   '<p>Gaya horizontal mengatasi inersia total, gesekan viskos dan dua pengaruh gerak batang, yaitu percepatan sudut dan putaran. Persamaan berikutnya menyeimbangkan momen inersia dan pengaruh percepatan kereta dengan momen gravitasi.</p>'+
   equations(tex`J\ddot\theta+h\ddot x\cos\theta=gh\sin\theta`)+
   '<p>Di dekat posisi tegak, gunakan pendekatan sudut kecil dan abaikan suku orde tinggi.</p>'+
   equations(tex`\sin\theta\approx\theta`,tex`\cos\theta\approx1`,tex`\Delta=TJ-h^2`)+
   '<p>Untuk sudut kecil dalam radian, sinus mendekati sudut dan kosinus mendekati satu. Determinan matriks inersia menjadi penyebut saat dua persamaan diselesaikan untuk percepatan kereta dan percepatan sudut.</p>'+
   equations(tex`\ddot x=\frac{J(F-bv)-gh^2\theta}{\Delta}`,tex`\ddot\theta=\frac{Tgh\theta-h(F-bv)}{\Delta}`)+
   '<p>Koefisien kedua percepatan membentuk baris kedua dan keempat matriks A dan B. Model memakai gravitasi 9,81 m/s² dan gesekan viskos pada kereta. Engsel dianggap tanpa gesekan.</p>';
 }
 if(section==='id'){
  box.innerHTML='<h3>Bisakah massa kereta diketahui dari geraknya?</h3><p>Gunakan gaya dan keadaan simulasi untuk mengestimasi M dan b. Panjang, massa batang, beban dan dorongan luar dianggap diketahui. Ubah massa kereta, lalu bandingkan estimasi dengan nilai acuan.</p>'+
  table(['Data','Massa<small>kg</small>','Gesekan<small>N\u22c5s/m</small>','RMSE impuls<small>N\u22c5s</small>'],[['Acuan',fmt(params.M),fmt(params.b),'\u2014'],...runs.map((r,i)=>{
   const fit=Pendulum.identify(r.rows,sys);
   if(!fit)return [name(i),'Data kurang','\u2014','\u2014'];
   const [value,exponent]=fit.error.toExponential(1).split('e');
   const error=fit.error===0?'0':'<span class="number">'+value.replace('.',',')+'\u00d710<sup>'+Number(exponent)+'</sup></span>';
   return [name(i),fmt(fit.M,4),fmt(fit.b,4),error];
  })])+equations(tex`I=\int F\,dt-h\Delta(\omega\cos\theta)`,tex`M\Delta v+b\Delta x=I-(m+p)\Delta v`)+'<p>Persamaan pertama mengurangi impuls gaya total dengan perubahan momentum akibat putaran batang. Persamaan kedua memisahkan pengaruh massa batang dan beban sehingga tersisa dua parameter yang dicari, massa kereta dan gesekan. Simbol Δ menyatakan nilai akhir dikurangi nilai awal pada setiap interval 0,1 s. Metode kuadrat terkecil memakai 70% interval pertama untuk mengestimasi parameter. Sisanya menguji galat impuls. Jika gerak terlalu kecil, tambah dorongan atau sudut awal. Data sintetis tanpa derau membuat galat jauh lebih kecil daripada pengukuran nyata.</p>'+
  equations(tex`\varepsilon_i=M_{\rm est}\Delta v_i+b_{\rm est}\Delta x_i`+'-I_i',tex`I_i=I-(m+p)\Delta v_i`,tex`\mathrm{RMSE}=\sqrt{\frac1n\sum_{i=1}^{n}\varepsilon_i^2}`)+
  '<p>Untuk setiap interval, impuls terukur dikoreksi dengan mengurangi kontribusi massa batang dan beban. Selisih antara impuls prediksi dan impuls terkoreksi adalah residu. RMSE merangkum besarnya residu pada interval validasi dalam satuan newton detik.</p>';
 }
 MRFormula.lab(box);
}
init();

