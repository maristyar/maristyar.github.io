
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('plot'),ctx=canvas.getContext('2d');
const theme = getComputedStyle(document.documentElement);
const colors = ['--electric', '--ink', '--accent'].map(key => theme.getPropertyValue(key).trim());
const noiseColor = '#929292';
const rotationSeconds = 288;
const lightMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const titles=['Sinyal dan noise','Medan magnet','Rekonstruksi pola','Ilmuwan di BRIN'];
const heading=document.querySelector('#play h1');
const opening=heading.innerHTML;
const identity='<span>Maristya</span> <span><em>Rahmadiansyah</em></span>';
const instructions=[
 'Sapu minimal 90% titik abu-abu.\nJaga sinyal dengan sapuan pelan.',
 'Tarik magnet ke kelompok sewarna.\nLepaskan saat muncul centang.',
 'Putar titik di tepi lingkaran.\nSejajarkan pola dengan garis acuan.',
 'Fotonika untuk memahami hidrodinamika dan akustik bawah air.'
];
const compactPlay=matchMedia('(max-width:820px)');
const portraitPlay=matchMedia('(max-width:820px) and (orientation:portrait)');
const hints=[
 'Ikuti pusaran. Cincin merah bata berarti sapuan terlalu cepat.',
 'Dekati pusat kelompok sewarna sampai magnet berubah menjadi centang.',
 'Ikuti garis putus-putus. Lepaskan saat cincin tertutup.'
];
for(const text of instructions){
 const el=document.createElement('p');el.textContent=text;el.className='reserve';
 el.setAttribute('aria-hidden','true');$('copybox').append(el)
}
let seed=126;
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
const tau=Math.PI*2,normal=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(tau*random());
let w,h,scale,phase,clock=0,held=-1,down=false,focusPoint=null;
let clarity=0;
let removed,lost,locks,magnets,goals,angles,aligned,done,tip;
const points=[],brushRadius=.102,ring=.392;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const angleAt=([x,y])=>Math.atan2(x,-y);
const dialPos=a=>[ring*Math.sin(a),-ring*Math.cos(a)];
const centers=[[-.30,.04],[0,-.19],[.29,.06]];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// Titik tujuan disampel dari garis pembentuk huruf M dan R.
const strokes=[
 [-.41,.21,-.41,-.21],[-.41,-.21,-.24,.05],[-.24,.05,-.07,-.21],[-.07,-.21,-.07,.21],
 [.06,.21,.06,-.21],[.06,-.21,.29,-.21],[.29,-.21,.38,-.15],[.38,-.15,.38,-.05],
 [.38,-.05,.29,.01],[.29,.01,.06,.01],[.23,.01,.41,.21]
];
// Tiap kelompok mempertahankan identitasnya sampai pola tersusun.
const parts=[[0,1,2],[3,4,5],[6,7,8,9,10]].map(indices=>{
 const lines=indices.map(i=>strokes[i]);
 const lens=lines.map(([x,y,a,b])=>Math.hypot(a-x,b-y));
 return {lines,lens,length:lens.reduce((a,b)=>a+b,0)};
});
function monogram(g){
 const {lines,lens,length}=parts[g];
 let t=random()*length,i=0;
 while(t>lens[i])t-=lens[i++];
 const [x,y,a,b]=lines[i];t/=lens[i];
 return [x+t*(a-x)+normal()*.013,y+t*(b-y)+normal()*.014]
}
// Satu blok 2^12 sampel: tiga kanal sinyal dan satu kanal noise.
const sampleCount = 2 ** 12;
const noiseCount = sampleCount / 4;
const signalCount = sampleCount - noiseCount;
const requiredNoise = Math.ceil(noiseCount * 0.9);
for(let i=0;i<sampleCount;i++){
 const g=i%3,noise=i>=signalCount,r=Math.sqrt(random());
 const arm=r*5.7+g*tau/3,a=arm+normal()*(noise?.64:.29);
 const u=r*Math.cos(a),v=r*Math.sin(a),x=.416*u,y=.314*v;
 points.push({g,noise,x,y,u,v,cleanU:r*Math.cos(arm),cleanV:r*Math.sin(arm),dx:normal()*.05,dy:normal()*.05,size:.65+random()**3*1.85,
 a:1,target:monogram(g),vx:0,vy:0})
}
// Sebagian partikel merah bata membentuk titik di garis dasar R.
// Koordinat disimpan agar setiap partikel kembali ke posisi semula setelah disapu.
for (let i = 2; i < signalCount; i += 24) {
 const angle = random() * tau;
 const radius = .036 * Math.sqrt(random());
 points[i].period = [.386 + radius * Math.cos(angle), .222 + radius * Math.sin(angle)];
}
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;scale=matchMedia('(max-width: 820px)').matches
   ? Math.min(w*1.075,h*1.06,Math.max(1,(h/2-23)/ring))
   : Math.min(w,h*1.035);
 const d=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(w*d))canvas.width=Math.round(w*d);
 if(canvas.height!==Math.round(h*d))canvas.height=Math.round(h*d);
 ctx.setTransform(d,0,0,d,0,0)
}
new ResizeObserver(resize).observe(canvas);resize();
function center(i){
 if(locks[i])return magnets[i];
 const t=clock*.85+i*2.2;
 return [centers[i][0]+.066*Math.sin(t),centers[i][1]+.053*Math.cos(t*1.3)]
}
function charge(i){
 if(locks[i])return 1;
 if(held!==i)return 0;
 const distance=dist(magnets[i],center(i));
 return distance<=.075?1:Math.max(0,(.30-distance)/.225);
}
function magnetFeedback(strength){
 const message=strength===1?'Lepaskan untuk mengunci.':strength>0?'Geser sedikit lagi ke pusat kelompok.':'Dekati kelompok sewarna.';
 if(tip!==message){tip=message;$('feedback').textContent=tip}
}
// Balanced accuracy gives the two classes equal weight despite the 3:1 sample ratio.
const fidelity=()=>((removed/noiseCount)+(1-lost/signalCount))/2;
const number=new Intl.NumberFormat('id-ID',{maximumFractionDigits:1});
const percent=v=>number.format(100*v)+'%';
const rotationError=i=>wrap(angles[i]-goals[i]);
// Normalized dot product between each rotated stroke and its reference.
const match=i=>(1+Math.cos(rotationError(i)))/2;
const tolerance=.15;
let sweepingAt=0,fastUntil=0,dragged=false;
let transition=null,settle=0,buttonState='';
const pause=.22,fade=.14;
const unit=x=>Math.max(0,Math.min(1,x));
function smooth(x){x=unit(x);return x*x*x*(10+x*(-15+6*x))}
const panel=['phase','instruction','label','value','feedback','action','counter','metric'];
const progressRow=document.querySelector('#play .row');
const readout=document.querySelector('#play .readout');
const finalPanel=[heading,$('phase'),$('copybox'),document.querySelector('#play .panel'),readout];
function revealText(progress){
 // Use the same clock as the particles, including when the tab is paused.
 finalPanel.forEach((el,i)=>{
  const alpha=smooth((progress-[.56,.66,.71,.69,.69][i])/.29);
  el.style.opacity=alpha===1?'':String(alpha);
 });
}
function layoutPlay(){
 (compactPlay.matches?progressRow:readout).append($('metric'));
 updateInstructions();
}
function updateInstructions(){
 $('instruction').textContent=instructions[phase];
 $('label').textContent=(compactPlay.matches?
   ['Tersapu','Terkunci','Selaras','Kualitas']:
   ['Titik abu-abu tersapu','Magnet terkunci','Bagian selaras','Kualitas'])[phase];
}
compactPlay.addEventListener('change',layoutPlay);
function nextStage(){
 if(phase>=3||transition)return;
 if(lightMotion){stage(phase+1);return}
 transition={elapsed:0,from:phase,duration:[1.26,1.18,1.92][phase],switched:false};
 $('action').disabled=true;
 if(phase===2)return;
 for(const id of panel)$(id).animate([{opacity:1},{opacity:0}],{duration:fade*1000});
}
function advance(dt){
 if(!transition){
 if(done&&!down&&phase<3&&!lightMotion){
 settle+=dt;if(settle>=pause)nextStage()
 }
 return
 }
 const tr=transition;tr.elapsed+=dt;
 if(tr.from===2&&!tr.switched){
  for(const el of finalPanel)el.style.opacity=String(1-smooth(tr.elapsed/fade));
 }
 if(!tr.switched&&tr.elapsed>=fade){
 // Sample the moving field at the handoff, after the outgoing text fades.
 for(const p of points){
  p.sx=p.x;p.sy=p.y;p.vx=p.vy=0;p.before=p.color;
  p.delay=tr.from===2?(p.period?.24:(p.target[0]+.45)*.12):Math.hypot(p.x,p.y)*.3;
 }
 const before=canvas.getBoundingClientRect(),oldScale=scale;
 tr.switched=true;stage(tr.from+1);
 if(phase===3){
  // Preserve the screen position when the final score changes the mobile layout.
  resize();
  const after=canvas.getBoundingClientRect();
  tr.shift=(before.top+before.bottom-after.top-after.bottom)/2;
  tr.ratio=oldScale/scale;
 }else{
  for(const id of panel)$(id).animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
   {duration:320,delay:70,easing:'ease-out',fill:'backwards'});
 }
 }
 if(tr.from===2&&tr.switched)revealText((tr.elapsed-fade)/(tr.duration-fade));
 if(tr.elapsed>=tr.duration){transition=null;$('action').disabled=false}
}
function ui(){
 const n=locks.filter(Boolean).length;
 done=[!down&&removed>=requiredNoise,n===3,aligned===3,true][phase];
 const quality=fidelity();
 const kept=percent(1-lost/signalCount);
 const filtered=percent(removed/noiseCount);
 $('value').textContent=[Math.floor(100*removed/noiseCount)+'%',n+' / 3',aligned+' / 3',percent(quality)][phase];
 $('fill').style.transform='scaleX('+[Math.min(removed/requiredNoise,1),n/3,aligned/3,quality][phase]+')';
 $('counter').textContent=(sampleCount-removed-lost).toLocaleString('id-ID')+' titik';
 $('metric').textContent=phase===3?'':'Sinyal '+kept;
 $('details').hidden=phase!==3;
 const detail=$('details').getAttribute('aria-expanded')==='true';

 const summary=detail?'Noise tersaring '+filtered+'. Sinyal terjaga '+kept+'.\nKualitas adalah rata-rata keduanya.':lightMotion?'Titik-titik ini membentuk inisial saya.':'Usap huruf MR. Titik-titik akan menyebar lalu menyatu kembali.';
 const message=done?['Sinyal terlihat.','Semua magnet terkunci.','Ketiga bagian menyatu.',summary][phase]:phase===0&&down?sweepMessage():tip;
 if($('feedback').textContent!==message)$('feedback').textContent=message;
 const state=phase+'-'+done;
 if(done)$('action').removeAttribute('aria-expanded');
 else $('action').setAttribute('aria-expanded',String(tip===hints[phase]));
 if(state===buttonState)return;
 buttonState=state;
 const automatic=done&&phase<3&&!lightMotion;
 $('action').classList.toggle('is-hint', !done||automatic);
 $('action').classList.toggle('ready',done&&phase<3&&!lightMotion);
 $('action').innerHTML=automatic?'Lanjut':done?['Kelompokkan sinyal','Susun pola','Buka pola','Kenali saya'][phase]+' <i class="mr-icon mr-arrow-right" aria-hidden="true"></i>':'<i class="mr-icon mr-help" aria-hidden="true"></i> Petunjuk'
}
function stage(n){
 if(!n)$('details').setAttribute('aria-expanded','false');
 if(n)document.dispatchEvent(new CustomEvent('milestone',{detail:n}));
 settle=0;
 if(n===0){
  transition=null;$('action').disabled=false;
  revealText(1);
  for(const el of [heading,...panel.map($)])el.getAnimations().forEach(a=>a.cancel());
 }
 if(n===0||n===3){
  heading.classList.toggle('identity',n===3);
  heading.innerHTML=n===3?identity:opening;
 }
 
 phase=n;down=false;held=-1;focusPoint=null;tip=n===2?'Putar kelompok hijau laut terlebih dahulu.':'';
 $('feedback').classList.toggle('live-result',n===1||n===2);
 if(!n){
 clarity=removed=lost=aligned=fastUntil=0;clock=0;
 goals=centers.map(()=>Math.random()*tau-Math.PI);
 angles=goals.map(a=>wrap(a+(Math.random()<.5?-1:1)*(1.1+Math.random()*1.8)));
 points.forEach(p=>{p.gone=false;p.vx=p.vy=0;p.x=.416*p.u;p.y=.314*p.v;p.a=1});
 locks=[false,false,false];magnets=[[.27,.29],[-.27,.29],[0,.29]];
 }
 $('phase').textContent=titles[n];
 updateInstructions();
 progressRow.classList.toggle('final-score',n===3);
 document.querySelectorAll('.steps span').forEach((el,i)=>el.classList.toggle('active',i===n));
 canvas.style.cursor=n===0||n===3?'crosshair':'grab';ui()
}
function hint(){
 tip=tip===hints[phase]?'':hints[phase];
 ui()
}
$('details').onclick=()=>{
 const open=$('details').getAttribute('aria-expanded')==='true';
 $('details').setAttribute('aria-expanded',String(!open));ui()
};
function revealProfile(){
 if(lightMotion){location.hash='about';return}
 // A few existing particles travel to the signature before the page scrolls.
 const logo=document.querySelector('#play .brand img').getBoundingClientRect();
 const box=canvas.getBoundingClientRect();
 const target=[logo.x+logo.width/2,logo.y+logo.height/2];
 const flight=document.createElement('div');
 flight.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:20';
 document.body.append(flight);
 for(let i=0;i<signalCount;i+=97){
 const p=points[i];if(p.gone)continue;
 const x=box.x+w/2+p.x*scale,y=box.y+h/2+p.y*scale;
 const dot=document.createElement('i');
 dot.style.cssText='position:absolute;left:0;top:0;width:4px;height:4px;border-radius:50%;background:'+p.color;
 flight.append(dot);
 dot.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+target[0]+'px,'+target[1]+'px)',opacity:0}],{duration:390,delay:i%90,easing:'ease-in-out',fill:'both'});
 }
 $('action').disabled=true;
 setTimeout(()=>{
 flight.remove();$('action').disabled=false;
 if(phase===3&&location.hash!=='#about'&&inView)location.hash='about';
 },480)
}
$('action').onclick=()=>{
 if(transition)return;
 if(!done)hint();else if(phase<3)nextStage();else revealProfile()
};
$('cta').onclick=()=>stage(0);
$('restart').onclick=()=>stage(0);

stage(0);
layoutPlay();
function nearest(arr,pos,r){
 let index=-1;
 arr.forEach((a,i)=>{let d=dist(a,pos);if(d<r){r=d;index=i}});
 return index
}
function sweepMessage(){
 if(removed>=requiredNoise)return 'Lepaskan untuk melanjutkan.';
 // On small screens the brush ring already signals speed without flashing text.
 return tip||(!compactPlay.matches&&performance.now()<fastUntil?'Perlambat sapuan agar sinyal tetap utuh.':'');
}
// Uji jarak ke seluruh segmen agar sapuan cepat tetap mengenai titik.
function sweep(a,b,moving=false){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
 const now=performance.now();
 // Speed is measured in plot widths per second. Keyboard steps stay precise.
 const speed=moving&&pointer!==null?Math.sqrt(len)*1000/Math.max(4,now-sweepingAt):0;
 if(moving)sweepingAt=now;
 const risk=unit((speed-.85)/1.7);
 if(risk>0)fastUntil=now+180;
 const before=removed+lost;
 for(let i=risk?0:signalCount;i<points.length;i++){
 const p=points[i];if(p.gone)continue;
 // A fixed vulnerability per sample avoids repeated damage at higher refresh rates.
 if(!p.noise&&((i*2654435761)>>>0)/4294967296>=risk*.24)continue;
 const t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.y-a[1])*dy)/(len||1)));
 const x=p.x-a[0]-dx*t,y=p.y-a[1]-dy*t;
 if(x*x+y*y<brushRadius**2){
 p.gone=true;if(p.noise)removed++;else lost++;
 p.vx=x*.32;p.vy=y*.32;
 }
 }
 if(before!==removed+lost)ui()
}
// A short impulse remains visible after the finger leaves the monogram.
function scatter([x,y]){
 if(lightMotion)return;
 const radius=brushRadius*1.55;
 for(const p of points){
  if(p.gone||p.noise)continue;
  const dx=p.x-x,dy=p.y-y,d2=dx*dx+dy*dy;
  if(d2>=radius*radius)continue;
  const push=.042*(1-d2/(radius*radius))**2/Math.max(.006,Math.sqrt(d2));
  p.vx=dx*push;p.vy=dy*push;
 }
}
function start(pos){
 if(transition)return;
 focusPoint=pos;down=true;
 if(done&&phase!==3){down=false;return}
 if(phase===3)scatter(pos);
 if(phase===0){dragged=false;sweepingAt=performance.now();sweep(pos,pos)}
 if(phase===1){
 held=nearest(magnets,pos,Math.max(.084,23/scale));
 if(held>=0&&locks[held])held=-1;
 if(held>=0){tip='';move(pos)}else{tip='Ambil salah satu magnet yang belum terkunci.';ui()}
 }
 if(phase===2){
 if(dist(pos,dialPos(angles[aligned]))<Math.max(.095,23/scale)){held=aligned;rotationFeedback()}
 else{down=false;tip='Ambil titik besar di tepi lingkaran.'}
 ui()
 }
}
function move(pos){
 if(transition)return;
 const prev=focusPoint;focusPoint=pos;
 if(down&&phase===3){scatter(pos);return}
 if(!down||(done&&phase!==0))return;
 if(phase===2&&held>=0&&Math.hypot(...pos)>.06){
 angles[held]=angleAt(pos);rotationFeedback()
 }
 if(phase===0&&prev){
  if(!dragged&&dist(prev,pos)>0){
   dragged=true;
   if(tip===tapHint){tip='';ui()}
  }
  sweep(prev,pos,true);
 }
 if(phase===1&&held>=0){
 magnets[held]=pos;
 magnetFeedback(charge(held))
 }
}
const tapHint='Tahan lalu geser untuk menyapu titik abu-abu.';
function release(pos,cancel=false){
 if(!down)return;
 if(!cancel)move(pos);
 down=false;
 if(phase===0&&!cancel&&!dragged&&!tip&&pointer!==null)tip=tapHint;
 if(phase===1&&held>=0){
 if(!cancel&&charge(held)===1){magnets[held]=center(held);locks[held]=true;tip='Terkunci!'}
 else{
 magnets[held]=[[.27,.29],[-.27,.29],[0,.29]][held];
 tip=cancel?'':'Lepaskan setelah muncul centang.'
 }
 }
 if(phase===2&&held>=0&&!cancel)lockPart();
 held=-1;ui()
}
function rotationFeedback(){
 tip=Math.abs(rotationError(aligned))<=tolerance?'Selaras! Lepaskan untuk mengunci.':'Kecocokan '+percent(match(aligned));
 $('feedback').textContent=tip
}
function lockPart(){
 if(Math.abs(rotationError(aligned))<=tolerance){
 angles[aligned]=goals[aligned];aligned++;
 tip=aligned===1?'Bagian hijau laut terkunci. Berikutnya, biru tua.':'Bagian biru tua terkunci. Sekarang putar bagian merah bata.'
 }else tip='Belum sejajar. Lanjutkan dari posisi terakhir.'
}
const clamp=(x,m)=>Math.max(-m,Math.min(m,x));
function position(e){
 const b=canvas.getBoundingClientRect();
 return [clamp((e.clientX-b.left-w/2)/scale,.47),clamp((e.clientY-b.top-h/2)/scale,.395)]
}
let pointer=null;
canvas.onpointerdown=e=>{
 if(transition||pointer!==null||e.button!==0)return;
 pointer=e.pointerId;canvas.setPointerCapture(pointer);start(position(e))
};
canvas.onpointermove=e=>{if(pointer===null||pointer===e.pointerId)move(position(e))};
canvas.onpointerup=canvas.onpointercancel=e=>{
 if(pointer!==e.pointerId)return;
 release(position(e),e.type==='pointercancel');pointer=null;
 if(e.pointerType==='touch')focusPoint=null
};
canvas.onpointerleave=()=>{if(!down)focusPoint=null};
canvas.onkeydown=e=>{
 if(transition)return;
 const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
 if(phase===2&&!done){
 if(keys[e.key]){
 e.preventDefault();angles[aligned]=wrap(angles[aligned]+(keys[e.key][0]+keys[e.key][1])*.14);
 rotationFeedback();if(Math.abs(rotationError(aligned))<=tolerance)$('feedback').textContent='Selaras! Tekan Enter untuk mengunci.'
 }else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat){lockPart();ui()}}
 return
 }
 if(e.key===' '||e.key==='Enter'){
 e.preventDefault();if(e.repeat)return;
 if(down)release(focusPoint);else start(focusPoint||[0,0])
 }else if(keys[e.key]){
 e.preventDefault();let [x,y]=focusPoint||[0,0],[a,b]=keys[e.key];
 move([clamp(x+a*.035,.46),clamp(y+b*.035,.38)])
 }
};
function circle(x,y,r,color,fill=false,width=1){
 ctx.beginPath();ctx.arc(x*scale,y*scale,r,0,tau);
 if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
}
function handleIcon(x,y,r,ready,angle=null){
 ctx.save();
 ctx.translate(x*scale,y*scale);
 ctx.scale(r/20,r/20);
 ctx.strokeStyle='white';
 ctx.beginPath();
 if(ready){
  ctx.lineWidth=2.8;ctx.lineJoin=ctx.lineCap='round';
  ctx.moveTo(-8,0);ctx.lineTo(-2.5,5.5);ctx.lineTo(8,-6);
 }else if(angle!==null){
  // The two arrowheads follow the tangent of the dial.
  ctx.rotate(angle);
  ctx.lineWidth=2.5;ctx.lineJoin=ctx.lineCap='round';
  ctx.moveTo(-10,3);ctx.quadraticCurveTo(0,-8,10,3);
  ctx.moveTo(-9,-3);ctx.lineTo(-10,3);ctx.lineTo(-4,4);
  ctx.moveTo(9,-3);ctx.lineTo(10,3);ctx.lineTo(4,4);
 }else{
  ctx.rotate(Math.PI/4);
  ctx.lineWidth=4.6;ctx.lineCap='butt';
  ctx.moveTo(-6.5,-4);ctx.lineTo(-6.5,2);
  ctx.arc(0,2,6.5,Math.PI,0,true);
  ctx.lineTo(6.5,-4);
  for(const pole of [-6.5,6.5]){
   ctx.moveTo(pole,-9.5);ctx.lineTo(pole,-5.6);
  }
 }
 ctx.stroke();ctx.restore();
}
function drawDial(){
 const a=angles[aligned],color=colors[aligned],r=Math.max(18,scale*.04);
 const [x,y]=dialPos(a),ready=Math.abs(rotationError(aligned))<=tolerance;
 circle(0,0,scale*ring,colors[1]+'66',false,1.4);
 ctx.save();
 ctx.strokeStyle=color;ctx.lineWidth=2.4;ctx.beginPath();
 ctx.arc(0,0,scale*ring,-Math.PI/2,-Math.PI/2+tau*(ready?1:Math.min(.985,match(aligned))));ctx.stroke();
 ctx.restore();
 circle(x,y,r+3,'white',true);circle(x,y,r,color,true);
 handleIcon(x,y,r,ready,a)
}
function reference(){
 ctx.save();ctx.strokeStyle=colors[aligned];ctx.lineWidth=2;
 ctx.setLineDash([5,5]);ctx.globalAlpha*=.65;
 ctx.beginPath();
 for(const [x,y,u,v] of parts[aligned].lines){
 ctx.moveTo(x*.752*scale,y*.752*scale);ctx.lineTo(u*.752*scale,v*.752*scale)
 }
 ctx.stroke();ctx.restore()
}
// Render reusable particle textures once.
const dots={};
for(const color of [...colors,noiseColor]){
 const image=document.createElement('canvas');image.width=image.height=24;
 const brush=image.getContext('2d');brush.fillStyle=color;brush.beginPath();
 brush.arc(12,12,11.5,0,tau);brush.fill();dots[color]=image
}
let last=0, frameId=0, inView=false;
function scheduleFrame(){
 if(inView && !document.hidden && !frameId)frameId=requestAnimationFrame(frame);
}
function frame(t){
 frameId=0;
 if(!lightMotion)scheduleFrame();
 const dt=Math.min(.04,(t-last)/1000);last=t;if(!lightMotion)clock+=dt;
 advance(dt);
 const tr=transition?.switched?transition:null;
 const blend=tr?unit((tr.elapsed-fade)/(tr.duration-fade)):1;
 const controls=tr?smooth((blend-.56)/.44):transition?1-smooth(transition.elapsed/fade):1;
 const final=tr?.from===2;
 const growth=final?smooth(blend/.88):1;
 const flick=tr&&!final?Math.sin(blend*Math.PI):0;
 const spiralSize=portraitPlay.matches&&phase===0?Math.min(1.13,.485*w/(scale*.416)):1;
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);
 if(final){
  const zoom=1+(tr.ratio-1)*(1-growth);
  ctx.translate(0,tr.shift*(1-growth));
  ctx.scale(zoom,zoom);
 }
 ctx.setLineDash([2,5]);
 for(const r of [.18,.32,.404])circle(0,0,scale*(r+flick*.022),colors[0]+'33');
 ctx.setLineDash([]);
 const fields=centers.map((_,i)=>center(i)),charges=fields.map((_,i)=>charge(i));
 // Rotate in the unit disk before projection so the major axis stays horizontal.
 const spin=clock*tau/rotationSeconds,cos=Math.cos(spin),sin=Math.sin(spin);
 const tilt=Math.PI/30*Math.sin(clock*.14),ct=Math.cos(tilt),st=Math.sin(tilt);
 const purity=unit(removed/requiredNoise)*(1-lost/signalCount);
 clarity+=(purity-clarity)*(lightMotion?1:1-Math.exp(-dt*3));
 if(phase===0&&down&&focusPoint&&!done&&!tr){
  sweep(focusPoint,focusPoint);
  if(!tip&&removed<requiredNoise){
   const message=sweepMessage();
   if($('feedback').textContent!==message)$('feedback').textContent=message;
  }
 }
 const rot=angles.map((_,i)=>[Math.cos(rotationError(i)),Math.sin(rotationError(i))]);
 if(phase===2&&!done){ctx.globalAlpha=controls;reference()}
 const signalScale=1+.23*clarity*(phase===0?1:tr?.from===0?1-smooth(blend):0);
 const drift=phase===0?.003*(1-.85*clarity):phase===3?.0006:.002;
 const k=lightMotion?1:1-Math.exp(-dt*(phase===3?6:12));
 if(phase===1&&held>=0)magnetFeedback(charges[held]);
 const magnetRadius=Math.max(19,.042*scale);
 // Keep the cluster visible around the handle on small screens.
 const packed=Math.min(1,Math.max(.68,magnetRadius/scale*13));
 for(let i=0;i<points.length;i++){
 const p=points[i],g=p.g;const prevX=p.x,prevY=p.y;
 p.a+=((p.gone?0:p.noise&&phase!==0?.38:1)-p.a)*k;
 if(p.a<.01)continue;
 let x=p.u,y=p.v,color=p.noise?noiseColor:colors[g];
 if(phase===0||p.noise){
 const order=p.noise?0:clarity*.29;
 const u=p.u+order*(p.cleanU-p.u),v=p.v+order*(p.cleanV-p.v);
 const major=.416*spiralSize*(u*cos-v*sin),minor=.314*spiralSize*(u*sin+v*cos);
 x=major*ct-minor*st;y=major*st+minor*ct;
 }else if(phase===1){
 const f=fields[g],m=magnets[g],pull=charges[g];
 const attraction=pull*(1+(1-pull)*.48*Math.sin(i));
 const spread=1.25-(1.25-packed)*pull;
 x=f[0]+(m[0]-f[0])*attraction+p.dx*spread;
 y=f[1]+(m[1]-f[1])*attraction+p.dy*spread;
 }else if(phase===2){
 const [c,s]=rot[g],u=p.target[0]*.752,v=p.target[1]*.752;
 x=c*u-s*v;y=s*u+c*v
 }else if(phase===3){
 if (p.period) {
   [x,y] = p.period;
   color = colors[2];
 } else {
   x = p.target[0] * .89 - .033;
   y = p.target[1] * 1.18;
   color = colors[p.target[0] > 0 ? 1 : 0];
 }
 }
 // A local current bends the signal around the pointer. Noise stays easy to sweep.
 if(focusPoint&&!p.noise&&(phase===0||phase===3)&&!lightMotion&&!tr){
  const dx=x-focusPoint[0],dy=y-focusPoint[1];
  const radius=brushRadius*(down?1.65:1.35);
  const force=Math.max(0,1-(dx*dx+dy*dy)/(radius*radius))**2*(down?1.18:.62);
  x+=(dx-.52*dy)*force;y+=(dy+.52*dx)*force;
 }
 if(tr){
 const end=final?(p.period?.92:.8):1;
 const a=smooth((blend-p.delay)/(end-p.delay));
 const bend=a*(1-a)*(final?(p.period?.36:0):g===1?-.68:.68);
 p.x=p.sx+(x-p.sx)*a-(y-p.sy)*bend;
 p.y=p.sy+(y-p.sy)*a+(x-p.sx)*bend;
 if(phase===1&&!p.noise){
  const swirl=1.7*a*(1-a)*(1-a);
  p.x-=p.sy*swirl;p.y+=p.sx*swirl;
 }
 if(!final&&a<.34+.31*(i%13)/13&&p.before)color=p.before
 }else{
 const drag=Math.pow(.87,dt*60);
 p.vx*=drag;p.vy*=drag;p.x+=(x-p.x)*k+p.vx*dt*60;p.y+=(y-p.y)*k+p.vy*dt*60
 }
 p.color=color;
 ctx.globalAlpha=p.a*(p.noise?.85:phase===0?.76:phase===2&&g>aligned?.22:.82);
 const radius=p.size*Math.min(1.25,scale/510+.2)*(p.noise?1.14:phase===3?1+.24*growth:signalScale);
 if(final&&p.before&&color!==p.before&&growth<1){
  const alpha=ctx.globalAlpha;
  ctx.globalAlpha=alpha*(1-growth);
  ctx.drawImage(dots[p.before],p.x*scale-radius,p.y*scale-radius,radius*2,radius*2);
  ctx.globalAlpha=alpha*growth;
 }
 if(!lightMotion&&(down||tr)&&i%4===0){
 const dx=p.x-prevX,dy=p.y-prevY;
 if(dx*dx+dy*dy>.00002){
 ctx.globalAlpha*=.24;ctx.drawImage(dots[color],(p.x-dx*.75)*scale-radius,(p.y-dy*.75)*scale-radius,radius*2,radius*2);
 ctx.globalAlpha/=.24;
 }
 }
 ctx.drawImage(dots[color],p.x*scale-radius,(p.y+drift*Math.sin(clock*1.8+i))*scale-radius,radius*2,radius*2)
 }
 ctx.globalAlpha=controls;
 if((phase===0&&!done||phase===3)&&focusPoint)circle(...focusPoint,brushRadius*scale,phase===0&&t<fastUntil?colors[2]:colors[1],false,1.4);
 if(phase===1)magnets.forEach(([x,y],i)=>{
 const r=magnetRadius;
 circle(x,y,r+2,'white',true);circle(x,y,r,colors[i],true);
 handleIcon(x,y,r,charges[i]===1)
 });
 if(phase===2&&!done)drawDial();
 if(focusPoint&&phase===1&&document.activeElement===canvas&&!down)circle(...focusPoint,10,colors[0]);
 ctx.restore()
}
function refreshCanvas(){
 cancelAnimationFrame(frameId);
 frameId=0;
 last=performance.now();
 scheduleFrame();
}
new IntersectionObserver(([entry])=>{
 inView=entry.isIntersecting;
 refreshCanvas();
}).observe(canvas);
document.addEventListener('visibilitychange',refreshCanvas);
if(lightMotion){
 new ResizeObserver(scheduleFrame).observe(canvas);
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','pointerleave','keydown','focus','blur']){
  canvas.addEventListener(type,scheduleFrame);
 }
 for(const id of ['restart','action','cta'])$(id).addEventListener('click',scheduleFrame);
}
