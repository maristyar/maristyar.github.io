'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('track'),ctx=canvas.getContext('2d');
const record='mr-photon-distance';
let best=0;
try{best=Number(localStorage.getItem(record))||0}catch{}
let mode='ready',distance=0,power=100,lane=0,x=0,rows=[],next=0,flash=0;
let w,h,unit,sky,last,frame;
const horizon=90;
const desktop=matchMedia('(min-width:821px) and (pointer:fine), (min-width:1025px)');
let horizontal=desktop.matches;
function controls(){
  horizontal=desktop.matches;
  const [a,b]=horizontal?['atas','bawah']:['kiri','kanan'];
  const direction='ke '+a+' atau '+b;
  for(const [id,arrow,label] of [['left',horizontal?'↑':'←',a],['right',horizontal?'↓':'→',b]]){
    $(id).textContent=arrow;
    $(id).setAttribute('aria-label','Geser ke '+label);
  }
  canvas.setAttribute('aria-label','Tiga jalur optik. Usap '+direction+' untuk berpindah.');
  text('directions','Tekan Mulai atau Spasi. Usap '+direction+', ketuk sisi '+a+' atau '+b+' lintasan, atau gunakan tombol panah. Setiap gerakan memindahkan pulsa satu jalur.');
}
controls();
desktop.addEventListener('change',()=>{controls();resize()});
let speed,stage,trail;
function seed(){
  speed=10;stage=0;
  trail=Array.from({length:30},(_,i)=>({z:(i-30)*.3,x:lanePosition((i-30)*.3,0)}));
}
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
function reset(){
  seed();distance=0;power=100;lane=x=flash=0;
  // Each row has a clear route, including when two gates appear.
  rows=[{z:12,loss:[1],boost:-1},{z:34,loss:[-1],boost:0},{z:56,loss:[0],boost:1},{z:78,loss:[1],boost:0}];
  next=100;
}
function meters(){
  text('distance',Math.floor(distance)+' m');
  text('best',best+' m');
  if($('energy').value!==Math.ceil(power))$('energy').value=Math.ceil(power);
  text('percent',Math.ceil(power)+'%');
  text('speed',Math.round(speed)+' m/s');
  text('checkpoint',stage&&speed<10+3*stage?'Pos '+stage+' dilewati':stage>=5?'Laju maksimal':'Pos '+(stage+1)+' di '+((stage+1)*100)+' m');
}
function setMode(value){
  cancelAnimationFrame(frame);
  mode=value;
  if(mode==='over'){
    best=Math.max(best,Math.floor(distance));
    try{localStorage.setItem(record,String(best))}catch{}
  }
  $('run').textContent={ready:'Mulai',play:'Jeda',pause:'Lanjutkan',over:'Main lagi'}[mode];
  $('notice').textContent=mode==='over'?'Daya habis di '+Math.floor(distance)+' m':mode==='pause'?'Dijeda':'';
  meters();
  if(mode==='play'){last=performance.now();frame=requestAnimationFrame(loop)}
}
function toggle(){
  if(mode==='over')reset();
  setMode(mode==='play'?'pause':'play');
}
function steer(dir){
  if(mode==='ready')toggle();
  if(mode==='play')lane=Math.max(-1,Math.min(1,lane+dir));
}
function advance(dt){
  speed=Math.min(10+3*stage,speed+dt*2.4);
  distance+=dt*speed;
  const passed=Math.min(5,Math.floor(distance/100));
  if(passed>stage)stage=passed;
  power=Math.max(0,power-dt*1.6);
  x+=(lane-x)*(1-Math.exp(-dt*15));
  trail.push({z:distance,x:lanePosition(distance,x)});
  while(trail.length>1&&trail[0].z<distance-9)trail.shift();
  flash-=Math.sign(flash)*Math.min(Math.abs(flash),dt*3);
  if(next-distance<horizon){
    const sides=[-1,0,1];
    const boost=sides.splice(Math.floor(Math.random()*3),1)[0];
    const loss=distance>180&&Math.random()<.42?sides:[sides[Math.floor(Math.random()*2)]];
    rows.push({z:next,boost,loss});next+=22;
  }
  for(const row of rows){
    if(row.hit||row.z>distance)continue;
    row.hit=true;
    if(row.loss.includes(Math.round(x))){power=Math.max(0,power-35);flash=-1}
    else if(row.boost===Math.round(x)){power=Math.min(100,power+20);flash=1;row.collected=true}
  }
  while(rows[0]?.z<distance-16)rows.shift();
  if(power<=0)setMode('over');
}
function loop(now){
  advance(Math.min(.06,(now-last)/1000));last=now;
  meters();draw();
  if(mode==='play')frame=requestAnimationFrame(loop);
}
// The waveguides move with the scenery. Collision timing stays in metres.
function lanePosition(t,l){
  return .5+l*.265+(.045*Math.sin(t*.103)+.017*Math.sin(t*.205+l*.6));
}
function line(points,color,width=0){
  ctx.beginPath();
  points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));
  if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  else{ctx.fillStyle=color;ctx.fill()}
}
function circle(a,b,r,c){
  ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
}
function backdrop(){
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  for(let i=0;i<3;i++){
    const shift=distance*(i+1)*.009;
    const points=[[0,h]];
    for(let a=0;a<w+15;a+=14){
      const t=a/h+shift;
      points.push([a,h*(.58+i*.18+.076*Math.sin(t*3+i)+.045*Math.cos(t*5.5))]);
    }
    line([...points,[w,h]],['#398d9d36','#1a627d46','#0f475f77'][i]);
  }
  for(let i=0;i<4;i++){
    const a=((i*.81-distance*.003)%3.24+3.24)%3.24*h-h*.46;
    line([[a,0],[a+.22*h,0],[a-.45*h,h],[a-.63*h,h]],'#fcfffb19');
  }
  for(let i=1;i<=46;i++){
    const a=((i*.618+distance*(.0008+.0004*(i%3)))%1+1)%1;
    circle(horizontal?(1-a)*w:w*(i*.337%1),horizontal?h*(i*.337%1):a*h,.65+i%3*.38,'#ffffff70');
  }
}
function item(a,b,loss){
  ctx.save();ctx.translate(a,b);ctx.scale(unit,unit);
  ctx.lineJoin='round';ctx.lineCap='round';
  if(loss){
    // A copper shutter with a recessed horizontal slot.
    const rim=[[-.62,-1],[.62,-1],[.93,-.53],[.93,.53],[.62,1],[-.62,1],[-.93,.53],[-.93,-.53],[-.62,-1]];
    line(rim.map(([u,v])=>[u-.16,v+.13]),'#873e2d');
    line(rim,'#f47a45');line(rim,'#9b462d',.085);
    line([[-.77,-.48],[-.53,-.86],[.53,-.86],[.76,-.48]],'#ffbf8b',.13);
    line([[-.5,0],[.5,0]],'#a84728',.34);
    line([[-.47,-.04],[.47,-.04]],'#fff6d3',.19);
  }else{
    line([[0,-1.04],[.9,0],[0,1.07],[-.9,0]],'#00685f');
    line([[0,-.88],[.76,0],[0,.84],[-.76,0]],'#00ac94');
    line([[0,-.88],[.76,0],[-.76,0]],'#45e4c8');
    line([[0,-.88],[-.76,0],[-.37,0]],'#cefff4');
    line([[0,-.38],[0,.38]],'white',.17);
    line([[-.36,0],[.36,0]],'white',.17);
  }
  ctx.restore();
}
function draw(){
  if(!w||!h)return;
  backdrop();
  const length=horizontal?w:h,breadth=horizontal?h:w;
  const scale=length/Math.max(36,Math.min(60,length/breadth*32));
  const origin=length*.78;
  // Keep sprites and labels upright on both axes, without resetting the run.
  const project=(along,across)=>horizontal?[w-along,across*h]:[across*w,along];
  const depth=z=>origin-(z-distance)*scale;
  for(let l=-1;l<=1;l++){
    const rail=[];
    for(let u=-4;u<=length+10;u+=8)rail.push(project(u,lanePosition(distance+(origin-u)/scale,l)));
    line(rail,'#12536a65',unit*.65);
    line(rail,'#e4ffffac',unit*.47);
    line(rail,'#ffffffed',1.5);
  }
  for(const row of rows){
    const u=depth(row.z);
    if(u< -2*unit||u>length+2*unit)continue;
    for(const l of row.loss)item(...project(u,lanePosition(row.z,l)),true);
    if(!row.collected)item(...project(u,lanePosition(row.z,row.boost)),false);
  }
  const [a,b]=project(origin,lanePosition(distance,x)),r=unit*.87;
  for(let i=1;i<trail.length;i++){
    const q=trail[i-1],p=trail[i],k=1-(distance-p.z)/9;
    line([project(depth(q.z),q.x),project(depth(p.z),p.x)],'rgba(178,225,255,'+k+')',r*k);
  }
  circle(a,b,r*1.16,'#e6f9ffdc');
  const ball=ctx.createRadialGradient(a-r*.28,b-r*.3,0,a,b,r);
  ball.addColorStop(0,'#eaf9ff');ball.addColorStop(.42,'#499aff');
  ball.addColorStop(.78,'#135ae4');ball.addColorStop(1,'#073a91');
  circle(a,b,r,ball);
  circle(a-r*.25,b-r*.27,r*.23,'white');
  if(flash){
    ctx.globalAlpha=Math.abs(flash);
    ctx.fillStyle='#113f50';ctx.font='bold 15px sans-serif';ctx.textAlign='center';
    ctx.fillText(flash>0?'+20%':'−35%',a,b-r-10);
    ctx.globalAlpha=1;
  }
}
function resize(){
  const ratio=Math.min(2,devicePixelRatio||1);
  w=canvas.clientWidth;h=canvas.clientHeight;
  if(!w||!h)return;
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  unit=Math.min((horizontal?w:h)*.069,(horizontal?h:w)*.057,29);
  sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#d6f5ec');sky.addColorStop(.46,'#77c5c9');sky.addColorStop(1,'#276985');
  draw();
}
new ResizeObserver(resize).observe(canvas);
$('left').onclick=()=>steer(-1);
$('right').onclick=()=>steer(1);
$('run').onclick=toggle;
bindSwipe(canvas,()=>!horizontal,steer,e=>{
  const rect=canvas.getBoundingClientRect();
  steer(Math.sign(horizontal?e.clientY-rect.top-h/2:e.clientX-rect.left-w/2));
});
document.addEventListener('keydown',e=>{
  if($('theory').open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Space')toggle();else steer(['ArrowLeft','ArrowUp'].includes(e.code)?-1:1);
});
function pause(){if(mode==='play')setMode('pause')}
$('concept').onclick=()=>{pause();$('theory').showModal()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
reset();meters();
})();
