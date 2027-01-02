'use strict';
(()=>{
const by=id=>document.getElementById(id);
const canvas=by('ocean'), c=canvas.getContext('2d');
const key='mr-auv-distance-v1';
const floor=311, cruise=216, duration=1.18;
const portrait=matchMedia('(max-width:700px) and (orientation:portrait)');
let topY=0,bottomY=360;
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
  canvas.dataset.state=state;
  by('distance').textContent=meters()+' m';
  by('best').textContent=best+' m';
  by('status').textContent=matchMedia('(pointer:coarse)').matches?{
    ready:'Ketuk untuk mulai.',running:'Usap atas atau bawah. Ketuk untuk jeda.',
    paused:'Ketuk untuk lanjut.',over:(record?'Rekor baru! ':hit+' tersentuh. ')+'Ketuk untuk main lagi.'
  }[state]:{
    ready:'Ketuk lintasan atau tekan Spasi untuk mulai.',
    running:'Panah atau usap atas dan bawah. Ketuk atau tekan Spasi untuk jeda.',
    paused:'Ketuk lintasan atau tekan Spasi untuk lanjut.',
    over:hit+' tersentuh. '+(record?'Rekor baru! ':'')+'Ketuk atau tekan Spasi untuk main lagi.'
  }[state];
}
function pause(){
  if(state!=='running')return;
  state='paused';cancelAnimationFrame(frame);update();paint();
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
      update();
      gameResult(record?'Rekor baru!':hit+' tersentuh',meters()+' m ditempuh. '+(record?hit+' tersentuh.':'Rekor '+best+' m.'),
        'Main lagi',action,record?'record':'finish','Lihat lintasan');
      return;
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
function surface(){
  c.save();c.translate(0,topY);
  c.fillStyle=gradient(0,58,['#ffffff83','#ffffff00']);
  c.fillRect(0,0,W,58);
  for(let i=0;i<24;i++){
    const x=(i*137+time*6+W)%(W+100)-50;
    const y=5+(i*13)%37+2*Math.sin(time+i);
    oval(x,y,8+18*(1+Math.sin(i*11+time*.6)),i%3*.6+.5,'#ffffff78');
  }
  c.restore();
}
const fan=new Path2D('M0 0Q-9 -24 0 -55M-3 -11Q-26 -18 -31 -43M-21 -25L-21 -48M-27 -34L-41 -39M-11 -16L-14 -33M-3 -29L-11 -44V-55M-3 -38L8 -52M-4 -17Q19 -23 25 -49M10 -25L11 -39M18 -33L33 -41V-51M-2 -9Q21 -10 35 -26M24 -16L25 -25');
const blade=new Path2D('M0 0Q-13 -23 2 -55Q-1 -33 6 -21Q10 -9 0 0');
function foreground(){
  const depth=bottomY-floor;
  c.fillStyle=gradient(320,bottomY,['#113c50','#082535']);
  c.fillRect(0,320,W,bottomY-320);
  for(let j=0;j<2;j++){
    const shift=distance*(1.03+j*.12);
    const base=floor+depth*(.48+j*.4);
    for(let i=Math.floor(shift/86)-1;i<(shift+W)/86+1;i++){
      const x=i*86-shift, y=base+Math.sin(i*4+j)*depth*.07;
      const ink=j?'#071f30':'#16475a';
      c.fillStyle=ink;c.fillRect(x-44,y,88,bottomY-y);
      oval(x,y,68,17+8*Math.cos(i*2),ink);
      oval(x+4,y-9,34,5,j?'#103245':'#20586a');
      if((i+j)%3===1)continue;
      c.save();c.translate(x,y-9);
      const size=Math.min(1,depth/168);
      c.scale(size,size);
      if((i+j)%3===2){
        c.strokeStyle=j?'#10505a':'#29717a';
        c.lineCap='round';c.lineWidth=4;c.stroke(fan);
      }else for(let k=-2;k<=2;k++){
        c.save();c.rotate(k*.32+.07*Math.sin(time*1.4+i+k));
        c.scale(1,.65+.4*Math.cos(k*3+i));
        c.fillStyle=j?'#0b3040':'#1c5864';c.fill(blade);
        c.restore();
      }
      c.restore();
    }
  }
}
function sea(){
  c.fillStyle=gradient(topY,360,['#c7f4eb','#77cfce','#398e9e','#1d5b70']);
  c.fillRect(0,topY,W,360-topY);
  if(topY<0)surface();
  c.fillStyle=gradient(topY,255,['#ffffff47','#ffffff00']);
  for(let x=-(distance*.04%262)-80;x<W+380;x+=262){
    c.beginPath();c.moveTo(x,topY);c.lineTo(x+84,topY);c.lineTo(x-99,263);c.lineTo(x-226,263);c.fill();
  }
  for(let i=0;i<46;i++){
    const span=320-topY;
    const x=(i*157.1-distance*.08%W+W)%W,y=topY+(i*71+span-time*5%span)%span;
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
    const x=W+60-((time*22+i*27+95)%(W+130)),y=85+topY*.7+Math.sin(i*45)*17;
    oval(x,y,8,3,'#17627080');shape('#17627080','M'+(x+6)+' '+y+'l6 -4v8Z');
  }
  c.fillStyle='#113c50';c.fillRect(0,floor,W,50);
  if(bottomY>360)foreground();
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
  c.save();c.translate(playerX()+x,topY);
  h-=topY;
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
    c.fillStyle='#082d4180';c.fillRect(0,topY,W,bottomY-topY);
    c.fillStyle='white';c.textAlign='center';c.font='600 30px "IBM Plex Sans", sans-serif';
    c.fillText(state==='paused'?'Jeda':meters()+' m',W/2,(topY+bottomY)/2+6);
  }
}
function resize(){
  const {width,height}=canvas.getBoundingClientRect();
  if(!height||!width)return;
  // Keep the original horizontal field of view and collision coordinates.
  const unit=(portrait.matches?Math.min(height,innerWidth*.85):height)/360;
  W=width/unit;
  const extra=Math.max(0,height/unit-360);
  topY=-extra*.56;
  bottomY=360+extra*.44;
  const dpr=Math.min(2,devicePixelRatio);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  const scale=canvas.height/(bottomY-topY);
  c.setTransform(canvas.width/W,0,0,scale,0,-topY*scale);
  if(state==='ready')reset();
  paint();
}
new ResizeObserver(resize).observe(canvas);
bindRunner(canvas,()=>false,dir=>{
  if(state!=='running')action();
  action(dir>0);
},()=>state==='running'?pause():action());
by('concept').onclick=()=>{pause();by('theory').showModal()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
reset();update();resize();
})();
