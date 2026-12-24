'use strict';
(()=>{
const by=id=>document.getElementById(id);
const field=by('ocean'), canvas=field.querySelector('canvas'), c=canvas.getContext('2d');
const key='mr-auv-distance-v1';
const floor=311, cruise=216, duration=1.18;
let W=800, state='ready', best=0, distance=0, time=0, phase=0, speed=215;
let obstacles=[], last=0, frame=0, record=false, diving=false, hit='';
try{best=Math.max(0,Number(localStorage.getItem(key))||0)}catch{}
const playerX=()=>Math.min(160,W*.21);
const depth=()=>cruise+4*(diving?68:-124)*phase*(1-phase);
const meters=()=>Math.floor(distance/22);
function reset(){
  distance=time=phase=0; speed=215;
  const x=W*.83-playerX();
  obstacles=[{x,h:130},{x:x+570,net:true,h:232}];
  record=false;
}
function update(){
  const playing=state==='running';
  by('pause').disabled=!playing;
  by('dive').hidden=!playing;
  by('distance').textContent=meters()+' m';
  by('best').textContent=best+' m';
  by('go').textContent={ready:'Mulai',running:'Naik',paused:'Lanjutkan',over:'Main lagi'}[state];
  field.setAttribute('aria-label',by('go').textContent+' — Kemudikan AUV');
  by('status').textContent={
    ready:'Ketuk untuk naik. Geser ke bawah untuk menyelam.',
    running:'↑ Karang · ↓ Jaring',
    paused:'Jeda. Lanjutkan saat siap.',
    over:hit+' tersentuh. '+(record?'Rekor baru! ':'')+meters()+' m.'
  }[state];
}
function pause(){
  if(state!=='running')return;
  state='paused';cancelAnimationFrame(frame);update();
}
function action(dive=false){
  if(by('theory').open)return;
  if(state==='running'){
    if(!phase){diving=dive;phase=.0001}
    return;
  }
  if(state==='over')reset();
  state='running';update();last=performance.now();
  frame=requestAnimationFrame(tick);
}
function advance(dt){
  time+=dt;
  speed=215+Math.min(130,time*3);
  const dx=dt*speed;
  distance+=dx;
  if(phase){phase+=dt/duration;if(phase>=1)phase=0}
  // Positions are relative to the vehicle, so rotating the screen preserves timing.
  for(const item of obstacles)item.x-=dx;
  if(obstacles[0].x < -playerX()-50)obstacles.shift();
  while(obstacles.at(-1).x<W){
    const x=obstacles.at(-1).x;
    const interval=1.65+Math.random()*.78+Math.max(0,.5-time/50);
    const net=Math.random()<.45;
    const h=net?230+Math.random()*16:128+Math.random()*Math.min(36,12+time);
    obstacles.push({x:x+speed*interval,net,h});
  }
  const y=depth();
  for(const {x,h,net} of obstacles){
    if(Math.abs(x)>59)continue;
    const collision=net ? Math.abs(x)<49&&y-12<h :
      [[0,h],[-18,h*.72],[19,h*.84]].some(([offset,top])=>
        Math.abs(x+offset)<35&&y+10>floor-top+3);
    if(collision){
      hit=net?'Jaring':'Karang';
      state='over';record=meters()>best;
      if(record){best=meters();try{localStorage.setItem(key,String(best))}catch{}}
      update();return;
    }
  }
  if(Math.floor((distance-dx)/22)!==meters())by('distance').textContent=meters()+' m';
}
function tick(now){
  if(state!=='running')return;
  let elapsed=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  while(elapsed>0&&state==='running'){
    const dt=Math.min(1/120,elapsed);advance(dt);elapsed-=dt;
  }
  paint();
  if(state==='running')frame=requestAnimationFrame(tick);
}
function shape(color,path){
  c.fillStyle=color;c.fill(new Path2D(path));
}
function oval(x,y,rx,ry,color){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function gradient(y,end,colors){
  const g=c.createLinearGradient(0,y,0,end);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
function sea(){
  c.fillStyle=gradient(0,360,['#c7f4eb','#77cfce','#398e9e','#1d5b70']);
  c.fillRect(0,0,W,360);
  c.fillStyle=gradient(0,255,['#ffffff47','#ffffff00']);
  for(let x=-(distance*.04%262)-80;x<W+160;x+=262){
    c.beginPath();c.moveTo(x,0);c.lineTo(x+84,0);c.lineTo(x-99,263);c.lineTo(x-226,263);c.fill();
  }
  for(let i=0;i<46;i++){
    const x=(i*157.1-distance*.08%W+W)%W,y=(i*71+320-time*5%320)%320;
    oval(x,y,1+i%3*.4,1+i%3*.4,'#ffffff70');
  }
  for(let j=0;j<3;j++){
    const offset=distance*(.10+j*.11);
    c.beginPath();c.moveTo(0,360);
    for(let x=0;x<=W+8;x+=8){
      const a=x+offset;
      c.lineTo(x,200+j*48+Math.sin(a/(85-j*18)+j)*29+Math.cos(a/24+j)*7+Math.sin(a/11)*3);
    }
    c.lineTo(W,360);c.fillStyle=['#408d9b66','#21677d73','#164e6380'][j];c.fill();
  }
  for(let i=0;i<6;i++){
    const x=W+60-((time*22+i*27+95)%(W+130)),y=85+Math.sin(i*45)*17;
    oval(x,y,8,3,'#17627080');shape('#17627080','M'+(x+6)+' '+y+'l6 -4v8Z');
  }
  c.fillStyle='#113c50';c.fillRect(0,floor,W,50);
  for(let i=Math.floor(distance/32);i<=(distance+W+32)/32;i++){
    const x=i*32-distance;
    oval(x,318,24,9+3*Math.sin(i*6.74),'#185063');
    oval(x+7,335+7*Math.cos(i),6,3,'#236073');
    if(i%7===0){
      c.save();c.translate(x,325);
      shape('#123f51','M0 0Q-18 -7 -20 -30Q-4 -20 0 -6Q-9 -33 2 -43Q10 -28 4 -6Q8 -26 22 -26Q17 -5 0 0');c.restore();
    }
  }
}
function coral({x,h}){
  c.save();c.translate(playerX()+x,floor);c.lineCap='round';c.lineJoin='round';
  const branches=new Path2D('M0 2V-'+(h-7)+' M0 -'+(h*.36)+'L-18 -'+(h*.49)+'V-'+(h*.72-6)+' M0 -'+(h*.53)+'L19 -'+(h*.65)+'V-'+(h*.84-6));
  c.strokeStyle='#8c342b';c.lineWidth=16;c.stroke(branches);
  c.strokeStyle=gradient(-h,0,['#ffab72','#ed6544','#ba442e']);c.lineWidth=12;c.stroke(branches);
  oval(0,2,25,6,'#9c3f30');c.restore();
}
function drawNet({x,h}){
  c.save();c.translate(playerX()+x,0);
  c.fillStyle='#123e5140';c.fillRect(-20,0,40,h);
  c.save();c.beginPath();c.rect(-20,0,40,h);c.clip();
  c.strokeStyle='#17475b';c.lineWidth=2.5;c.beginPath();
  for(let y=-40;y<h;y+=20){
    c.moveTo(-20,y);c.lineTo(20,y+40);
    c.moveTo(20,y);c.lineTo(-20,y+40);
  }
  c.stroke();c.restore();
  c.lineWidth=4;c.beginPath();c.moveTo(-20,0);c.lineTo(-20,h);
  c.lineTo(20,h);c.lineTo(20,0);c.strokeStyle='#123549';c.stroke();
  c.lineCap='round';c.lineWidth=10;c.strokeStyle='#e76637';
  c.beginPath();c.moveTo(-21,h-4);c.lineTo(21,h-4);c.stroke();
  for(const side of [-1,1])oval(side*19,h-4,6,6,'#ffbb66');
  c.restore();
}
function vehicle(){
  const y=depth();
  c.save();c.translate(playerX(),y);
  c.rotate(phase?(phase-.5)*(diving?-.42:.61):0);
  const beam=c.createLinearGradient(32,0,151,0);beam.addColorStop(0,'#fffacb99');beam.addColorStop(1,'#fffacb00');
  shape(beam,'M34 -4L151 -20V27L34 4Z');
  for(let i=0;i<8;i++){
    const v=(time*1.5+i/8)%1;
    oval(-48-66*v,Math.sin(i*31)*5-10*v,3-v*2,3-v*2,'#e3fff6ae');
  }
  const ink='#0a3446';
  shape(ink,'M-23 -8L-38 -22H-43L-38 0L-43 22H-38L-23 8Z M-9 -11V-23H4L12 -11Z');
  oval(-44,0,3,3+10*Math.abs(Math.cos(time*19)),ink);
  oval(-4,-22,4,2,'#ffca63');
  const body=new Path2D('M-36 -7Q-26 -15 -10 -15H15C45 -15 45 15 15 15H-10Q-26 15 -36 7Z');
  c.fillStyle=gradient(-15,15,['#ffffff','#e8f7f2','#a2cacb']);c.fill(body);
  c.strokeStyle=ink;c.lineWidth=2;c.stroke(body);
  c.fillStyle='#ef802c';c.fillRect(-16,-14,8,28);
  oval(20,0,10,10,ink);oval(20,0,6,6,'#008581');oval(22,-2,2,2,'#c7ffed');
  oval(37,0,2,4,'#fff8b7');
  c.restore();
}
function paint(){
  sea();
  for(const item of obstacles)if(item.x+playerX()<W+35){
    if(item.net)drawNet(item);else coral(item);
  }
  vehicle();
  if(state==='over'||state==='paused'){
    c.fillStyle='#082d4180';c.fillRect(0,0,W,360);
    c.fillStyle='white';c.textAlign='center';c.font='600 30px "IBM Plex Sans", sans-serif';
    c.fillText(state==='paused'?'Jeda':meters()+' m',W/2,186);
  }
}
function resize(){
  const {width,height}=canvas.getBoundingClientRect();
  if(!height||!width)return;
  W=360*width/height;
  const dpr=Math.min(2,devicePixelRatio);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  c.setTransform(canvas.width/W,0,0,canvas.height/360,0,0);
  if(state==='ready')reset();
  paint();
}
new ResizeObserver(resize).observe(field);
let startY=null,swiped=false;
field.onpointerdown=e=>{startY=e.clientY;swiped=false};
field.onpointermove=e=>{
  if(startY===null||e.clientY-startY<20)return;
  swiped=true;startY=null;action(true);
};
field.onpointerup=field.onpointercancel=()=>{startY=null};
field.onclick=e=>{if(!swiped||!e.detail)action()};
by('go').onclick=()=>action();
by('dive').onclick=()=>action(true);
by('pause').onclick=()=>{pause();by('go').focus({preventScroll:true})};
by('concept').onclick=()=>{pause();by('theory').showModal()};
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||by('theory').open)return;
  if(e.code==='KeyP'&&!e.repeat){
    if(state==='running')pause();else if(state==='paused')action();
  }
  if(!['Space','ArrowUp','ArrowDown'].includes(e.code))return;
  if(e.code==='Space'&&e.target.closest('button:not(#go,#ocean,#dive),a'))return;
  e.preventDefault();if(!e.repeat)action(e.code==='ArrowDown');
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
reset();update();resize();
})();
