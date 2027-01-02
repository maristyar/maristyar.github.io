'use strict';
(()=>{
const $=id=>document.getElementById(id),board=$('garden'),ctx=board.getContext('2d');
const n=17,rim=.65,key='mr-garden-best';
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const delay=()=>Math.max(82,230-Math.floor(score/3)*16);
let previous,train,cargo,dir,queue,score,best=0,state='ready',frame,time,clock=0,elapsed=0;
try{best=Number(localStorage.getItem(key))||0}catch{}
function reset(){
  previous=null;train=[[8,8]];
  dir=[1,0];queue=[];score=clock=elapsed=0;cargo=[13,8];updateStats();
}
function updateStats(){
  $('score').textContent=score;$('best').textContent=best;
  const level=1+Math.min(10,Math.floor(score/3));
  $('level').textContent=level;
  $('progress').value=level===11?3:score%3;
  $('next-level').textContent=level===11?'Kecepatan maksimum':(3-score%3)+' peti lagi ke level '+(level+1);
}
const pad=matchMedia('(max-width:820px),(pointer:coarse)');
const padKey='mr-freight-pad',switchPad=$('pad-switch'),directions=$('directions');
function showPad(show){
  directions.hidden=!show;
  switchPad.setAttribute('aria-expanded',String(show));
  switchPad.setAttribute('aria-label',show?'Sembunyikan tombol arah':'Tampilkan tombol arah');
}
try{showPad(localStorage.getItem(padKey)==='on')}catch{}
switchPad.onclick=()=>{
  pause();
  showPad(directions.hidden);
  try{localStorage.setItem(padKey,directions.hidden?'off':'on')}catch{}
};
pad.onchange=()=>controls(state);
function controls(mode){
  $('notice').textContent=({ready:'',play:'',pause:'Dijeda',over:'Skor '+score+'   Rekor '+best+'\n' + (pad.matches?'Ketuk papan':'Tekan Spasi')+' untuk main lagi',won:'Papan penuh! '+score+' peti'})[mode];
  const touch=pad.matches;
  $('toggle').setAttribute('aria-label',({play:'Jeda',pause:'Lanjut',ready:'Mulai',over:'Main lagi',won:'Main lagi'})[mode]);
  $('toggle').classList.toggle('playing',mode==='play');
  $('restart').disabled=mode==='ready';
  const action=touch?'Ketuk papan':'Klik papan atau tekan Spasi';
  const hint=touch?'Usap untuk berbelok, ketuk untuk jeda.':'Panah untuk berbelok, Spasi untuk jeda.';
  $('hint').textContent=mode==='play'?hint:action+' untuk '+(mode==='ready'?'mulai':mode==='pause'?'lanjut':'main lagi')+'.';
}
function status(mode){
  cancelAnimationFrame(frame);state=board.dataset.state=mode;
  controls(mode);
  draw();
  if(mode==='over'||mode==='won'){
    gameResult(mode==='won'?'Semua peti terangkut!':'Kereta terhenti',score+' peti diangkut. Rekor '+best+' peti.',
      'Main lagi',toggle,mode==='won'?'win':'finish');
  }
  if(mode==='play'){time=performance.now();frame=requestAnimationFrame(loop)}
}
function toggle(){
  if(state==='over'||state==='won')reset();
  status(state==='play'?'pause':'play');
}
function steer(x,y){
  if(state!=='play')toggle();
  const [dx,dy]=queue.at(-1)||dir;
  if(queue.length<2&&dx*x+dy*y===0)queue.push([x,y]);
}
function step(){
  dir=queue.shift()||dir;
  const x=train[0][0]+dir[0],y=train[0][1]+dir[1],pickup=x===cargo[0]&&y===cargo[1];
  if(x<0||x>=n||y<0||y>=n||train.some(([a,b],i)=>a===x&&b===y&&(pickup||i<train.length-1))){
    previous=null;status('over');return;
  }
  previous=train.slice();
  train.unshift([x,y]);
  if(!pickup){train.pop();return}
  score++;
  if(score>best){
    best=score;try{localStorage.setItem(key,best)}catch{}
  }
  updateStats();
  const used=new Set(train.map(([a,b])=>b*n+a)),free=[];
  for(let i=0;i<n*n;i++)if(!used.has(i))free.push([i%n,Math.floor(i/n)]);
  cargo=free[Math.floor(Math.random()*free.length)];
  if(!cargo){previous=null;status('won')}
}
function loop(now){
  const dt=Math.min(250,now-time);time=now;clock+=dt;elapsed+=dt;
  const interval=delay();
  while(elapsed>=interval&&state==='play'){elapsed-=interval;step()}
  if(state==='play'){draw();frame=requestAnimationFrame(loop)}
}
function oval(x,y,a,b,color,angle=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,angle,0,Math.PI*2);ctx.fill();
}
// One unit is one playable tile. The harbour sits entirely above the yard.
const yard=document.createElement('canvas'),harbour=4;
function scenery(){
  yard.width=board.width;yard.height=board.height;
  const g=yard.getContext('2d'),k=yard.width/(n+2*rim);
  g.scale(k,k);
  let seed=73;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  function path(d,color,w){
    if(w){g.lineWidth=w;g.strokeStyle=color;g.stroke(new Path2D(d))}
    else{g.fillStyle=color;g.fill(new Path2D(d))}
  }
  function gradient(y,h,colors){
    const fill=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
    return fill;
  }
  const navy='#193648',rust='#bd4b30',gold='#ffbf68';
  rect(0,0,19,2.7,gradient(0,2.6,['#6996b2','#f2b29a','#ffe8af']));
  const sun=g.createRadialGradient(11.3,1.8,.54,11.3,1.8,3.7);
  sun.addColorStop(0,'#fff5c4');sun.addColorStop(1,'#ffa55300');
  rect(7,0,9,2.6,sun);
  g.fillStyle='#fffce1';g.beginPath();g.arc(11.3,1.8,.53,0,Math.PI*2);g.fill();
  for(let i=0;i<32;i++)rect(rand()*18,rand()*1.7,.3+rand()*2,.012+rand()*.04,'#fff1ce55');
  path('M0 1L3 1.8L4.5 1.46L7 2.16L8.7 1.88L10.5 2.4L12 2.2L14 1.58L15 1.77L18.4 .94V3H0Z','#ab8e88');
  for(let i=0;i<110;i++){
    const x=rand()*18.4,h=.09+rand()*.065*Math.abs(11-x);
    rect(x,2.62-h,.1+rand()*.44,h,'#5b7080');
    if(i%4===0)rect(x,2.62-h-.19,.035,.2,'#475b70');
  }
  rect(0,2.58,19,1.5,gradient(2.58,1.45,['#9fb8b6','#468598','#23546e']));
  for(let i=0;i<340;i++){
    const x=rand()*18.4,y=rand()*1.4;
    rect(x,2.6+y,.04+rand()*.46,.012+rand()*.027,Math.abs(x-11.15)<rand()*(1.6-y*.6)?'#ffe2a4bf':'#e2f9ff47');
  }
  for(const [x,y] of [[7.1,.85],[7.72,.58],[8.1,1.1]]){
    g.save();g.translate(x,y);path('M-.22 0Q-.1 -.03 0 .1Q.09 -.05 .24 -.06',navy,.035);g.restore();
  }
  function stack(x,y,cols,rows,size){
    g.save();g.translate(x,y);g.scale(size,size);
    const colors=['#c55738','#287186','#db994d','#743d3a','#447e80'];
    for(let i=0;i<cols;i++)for(let j=1;j<=rows;j++){
      const a=i*.72,b=-j*.32;
      rect(a,b,.72,.32,navy);rect(a,b,.69,.29,colors[Math.floor(rand()*5)]);
      rect(a,b,.69,.035,'#ffdeb477');
      for(let l=1;l<8;l++)rect(a+l*.08,b+.05,.025,.21,'#17243255');
    }
    g.restore();
  }
  // Ocean freighter with stern bridge and red waterline.
  path('M3.7 2.85H8.5L9.5 2.63L9 3.35H4.1Z',navy);
  path('M4 3.21H9.12L9 3.37H4.12Z',rust);
  rect(4.12,1.86,.72,1,'#fff0cb');rect(4.02,1.8,.92,.23,'#fcebc3');
  rect(4.09,1.86,.78,.1,navy);rect(4.35,1.29,.05,.54,navy);
  rect(3.86,2.1,.2,.7,rust);rect(3.86,2.06,.2,.17,navy);
  stack(4.88,2.85,4,3,.92);stack(7.53,2.85,2,2,.92);
  for(let i=0;i<45;i++)rect(4+rand()*4.8,3.39+rand()*.43,rand()*.5,.035,'#172d4766');
  function crane(x,s){
    g.save();g.translate(x,4);g.scale(s,Math.abs(s));
    path('M-.78 0L-.23 -2.5H.58L1.1 0M-.64 -.55H.96M-.38 -1.8L.93 -.6M.74 -1.8L-.62 -.6',navy,.13);
    path('M-1.1 -2.54L-.18 -3.66L.23 -3.66L3.72 -2.54M.23 -3.66L1.76 -2.54',navy,.05);
    path('M-.27 -2.5L-.18 -3.68H.22L.48 -2.5M-1.14 -2.5H3.81',rust,.18);
    rect(-1.14,-2.62,4.95,.045,gold);
    rect(-1.06,-2.42,.7,.41,navy);rect(1.56,-2.45,.45,.29,navy);
    rect(1.62,-2.42,.26,.18,'#9fd3da');
    rect(-.23,-3.85,.09,.13,'#ffe39b');g.restore();
  }
  crane(15,-.79);crane(17.23,-1);crane(1.27,.98);
  stack(0,4,4,2,.89);stack(14.75,4,5,2,1);
  g.translate(rim,harbour+rim);
  rect(-rim,-rim,19,19,navy);
  // Concrete slabs, expansion joints, recessed marker lights and dock bumpers.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    rect(x,y,1.02,1.02,(x+y)%2?'#899ba0':'#96a6a8');
    rect(x,y,1,.037,'#465d6890');rect(x,y,.037,1,'#465d6890');
    rect(x+.04,y+.045,.94,.023,'#fff9dd66');
    for(let j=0;j<21;j++)rect(x+rand(),y+rand(),.018+rand()*.046,.026,j%2?'#fff8dc30':'#26394a23');
  }
  rect(0,0,n,n,gradient(0,n,['#ffcd8848','#ffe6bb0c','#1337514a']));
  for(let side=0;side<4;side++){
    rect(-.65,-.63,18.3,.54,'#334b57');
    rect(-.5,-.55,18,.04,'#81919a');
    rect(-.1,-.1,n+.2,.08,'#ffe2a0');
    for(let j=0;j<n;j++){
      if(j%4===0){
        rect(j,-.51,1,.34,'#1d303b');
        for(let i=0;i<3;i++){
          g.save();g.translate(j+i*.29,-.49);
          path('M0 0H.16L.3 .3H.14Z','#ebb551');g.restore();
        }
      }else if(j%2===0){
        rect(j+.26,-.47,.48,.23,'#152936');rect(j+.31,-.44,.38,.13,'#fff0b6');
      }else rect(j+.16,-.41,.7,.1,'#172f3b');
    }
    g.translate(n,0);g.rotate(Math.PI/2);
  }
}
function box(x,y,w,h,color,r=.03){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function stripe(a,b,c){
  const g=ctx.createLinearGradient(0,-.38,0,.38);
  g.addColorStop(0,a);g.addColorStop(.33,b);g.addColorStop(1,c);return g;
}
function crate([x,y]){
  ctx.save();ctx.translate(x+.5,y+.5);
  const halo=ctx.createRadialGradient(0,0,.38,0,0,1);
  halo.addColorStop(0,'#ffef80d9');halo.addColorStop(1,'#ffb32200');
  oval(0,0,1,1,halo);
  box(-.46,-.33,.94,.8,'#583518',.07);
  box(-.46,-.41,.92,.74,stripe('#fffaaf','#ffcb25','#ed850c'),.04);
  for(let i=-3;i<=3;i++){
    box(i*.11-.03,-.31,.055,.56,'#d8780b');
    box(i*.11,-.31,.034,.56,'#fff299');
  }
  ctx.lineWidth=.066;ctx.strokeStyle='#fffae2';
  ctx.stroke(new Path2D('M-.62 -.28V-.57H-.32M.62 -.28V-.57H.32M-.62 .3V.57H-.32M.62 .3V.57H.32'));
  ctx.restore();
}
function engine(){
  box(-.56,-.39,1.12,.78,'#151f26');
  box(.46,-.43,.14,.86,'#cb4026');
  box(-.14,-.32,.61,.64,stripe('#152934','#648797','#10222b'),.11);
  for(const x of [-.07,.35])box(x,-.31,.062,.62,'#ffc265');
  oval(.2,0,.16,.16,'#141b25');
  oval(.2,0,.12,.12,'#82939a');
  oval(.2,0,.085,.085,'#18252b');
  box(-.32,-.44,.15,.88,'#f4b746');
  box(-.59,-.43,.39,.86,stripe('#ffae77','#ec482c','#95252a'),.07);
  box(-.53,-.35,.26,.7,'#a52b22');
  box(-.51,-.33,.22,.62,'#ed5d37');
  const glow=ctx.createRadialGradient(.65,0,.02,.65,0,.56);
  glow.addColorStop(0,'#fff5aecc');glow.addColorStop(1,'#ffe38000');
  oval(.65,0,.56,.56,glow);
  oval(.56,0,.1,.11,'#fff9c1');
}
function wagon(i){
  const colors=[['#ffe6b2','#e9ab56','#8a4c29'],['#bee9e9','#568d9c','#214756'],['#ffb28c','#c75334','#7d2e1e']][i%3];
  box(-.46,-.37,.92,.74,'#142935',.075);
  box(-.415,-.336,.83,.65,stripe(...colors),.04);
  for(let j=-2;j<=2;j++){
    box(j*.145-.029,-.29,.043,.55,'#14212a50');
    box(j*.145+.014,-.29,.03,.55,'#ffffff4a');
  }
  box(-.38,-.32,.76,.044,'#fff3d28c');
}
// Move the suspended load and the sun glitter only while playing.
function waterfront(){
  const t=reduced.matches?0:clock/1000;
  for(let i=0;i<16;i++){
    const x=11.3+Math.sin(i*27)*.78;
    const y=2.66+i*.076+.018*Math.sin(t*2+i);
    ctx.globalAlpha=.44+.33*Math.sin(t*3+i*7);
    ctx.fillStyle='#fff2c9';ctx.fillRect(x,y,.1+.25*Math.abs(Math.cos(t+i)),.036);
  }
  ctx.globalAlpha=1;
  for(const [x,s] of [[1.27,.98],[15,-.79],[17.23,-1]]){
    ctx.save();ctx.translate(x,4);ctx.scale(s,Math.abs(s));
    const lift=.18+.32*Math.sin(t*.82+x);
    box(2.25,-2.43,.035,1.14-lift,'#193648',0);
    box(2.81,-2.43,.035,1.14-lift,'#193648',0);
    box(2.14,-1.37-lift,.84,.12,'#193648',0);
    box(2.16,-1.26-lift,.74,.33,'#193648',0);
    box(2.17,-1.26-lift,.71,.28,s<0?'#bd4b30':'#287186',0);
    for(let j=1;j<8;j++)box(2.17+j*.085,-1.23-lift,.028,.24,'#19364877',0);
    ctx.restore();
  }
}
function draw(){
  if(!board.width||!yard.width)return;
  const k=board.width/(n+2*rim);
  ctx.resetTransform();ctx.drawImage(yard,0,0);
  ctx.scale(k,k);waterfront();ctx.translate(rim,harbour+rim);
  const t=previous&&!reduced.matches?Math.min(1,elapsed/delay()):1;
  const cars=train.map(([x,y],i)=>{
    const [a,b]=previous?.[i]||[x,y];
    return [a+.5+(x-a)*t,b+.5+(y-b)*t];
  });
  const [hx,hy]=cars[0];
  const run=Math.min(2.15,dir[0]>0?n-hx:dir[0]<0?hx:dir[1]>0?n-hy:hy);
  ctx.save();ctx.translate(hx,hy);ctx.rotate(Math.atan2(dir[1],dir[0]));
  for(let i=.24;i<run-.09;i+=.31)box(i,-.35,.09,.7,'#573624');
  for(const y of [-.24,.18]){
    box(0,y,run,.1,'#364041');box(0,y,run,.055,'#e1e4d6');
  }
  ctx.restore();
  const route=new Path2D();
  for(const [x,y] of cars)route.lineTo(x,y);
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.strokeStyle='#142a27';ctx.lineWidth=.24;ctx.stroke(route);
  ctx.strokeStyle='#acada1';ctx.lineWidth=.075;ctx.stroke(route);
  if(cargo)crate(cargo);
  for(let i=cars.length-1;i>=0;i--){
    const [x,y]=cars[i],before=cars[i+1]||cars[i],after=cars[i-1]||cars[i];
    const angle=i?Math.atan2(after[1]-before[1],after[0]-before[0]):Math.atan2(dir[1],dir[0]);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    box(-.45,-.26,.94,.77,'#0d282d99',.09);
    for(const a of [-.31,.22])box(a,-.415,.13,.83,'#122028');
    if(i===0){ctx.scale(1.09,1.07);engine()}else wagon(i);
    ctx.restore();
  }
}
new ResizeObserver(()=>{board.width=Math.round(board.clientWidth*Math.min(devicePixelRatio,2));board.height=Math.round(board.width*(n+2*rim+harbour)/(n+2*rim));scenery();draw()}).observe(board);
for(const button of document.querySelectorAll('[data-dir]')){
  button.onclick=e=>{steer(...button.dataset.dir.split(',').map(Number));if(e.detail)board.focus({preventScroll:true})};
}
$('toggle').onclick=e=>{toggle();if(e.detail)board.focus({preventScroll:true})};
$('restart').onclick=()=>{reset();status('ready');board.focus({preventScroll:true})};
bindRunner(board,()=>true,d=>steer(d,0),toggle,d=>steer(0,d));
function pause(){if(state==='play')status('pause')}
$('concept').onclick=()=>{pause();$('theory').showModal()};
$('theory').onclose=()=>board.focus({preventScroll:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
reset();status('ready');
})();
