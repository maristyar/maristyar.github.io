'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('track'),ctx=canvas.getContext('2d');
const record='mr-photon-distance';
let best=0;
try{best=Number(localStorage.getItem(record))||0}catch{}
let mode='ready',distance=0,power=100,lane=0,x=0,rows=[],next=0,effect=null;
let w,h,unit,sky,last,frame;
const horizon=90;
let maneuver=0,elapsed=0,shield=false,pattern=0;
const lead=1.3,grace=.12;
let duration=0;
function lift(){
  if(!maneuver)return 0;
  const phase=Math.min(1,elapsed/.18,(duration-elapsed)/.23);
  return maneuver*phase*phase*(3-2*phase);
}
function nextGate(){
  return rows.find(row=>row.action&&!row.hit);
}
function dodge(direction){
  if(mode!=='play')toggle();
  const gate=nextGate();
  const eta=gate?(gate.z-distance)/speed:Infinity;
  // A swipe made while the cue is visible lasts through the crossing.
  const hold=gate?.action===direction&&eta<=lead+.06?Math.max(.86,eta+.36):.86;
  if(maneuver===direction&&elapsed<duration-.2){
    duration=Math.max(duration,elapsed+hold);
    return;
  }
  maneuver=direction;elapsed=0;duration=hold;
  canvas.dataset.move=direction<0?'jump':'duck';
}
function controls(){
  const touch=matchMedia('(pointer:coarse)').matches;
  canvas.setAttribute('aria-label','Photon Drift. Kiri dan kanan pindah jalur, atas lompat, bawah menunduk.');
  text('directions','Usap atau gunakan tombol panah. Kiri dan kanan untuk berpindah jalur, atas untuk melompat, bawah untuk menunduk.');
  text('hint',{
    ready:touch?'Ketuk untuk mulai.':'Klik lintasan atau tekan Spasi.',
    play:touch?'Usap ke empat arah. Ketuk untuk jeda.':'Gunakan tombol panah. Spasi untuk jeda.',
    pause:touch?'Ketuk untuk lanjut.':'Spasi untuk lanjut.',
    over:touch?'Ketuk untuk main lagi.':'Spasi untuk main lagi.'
  }[mode]);
}
function guide(){
  const cue=$('cue');
  if(mode!=='play'){cue.hidden=true;return}
  const gate=nextGate();
  const time=gate?(gate.z-distance)/speed:Infinity;
  const active=gate&&gate.action===maneuver&&duration-elapsed>time+.1;
  if(effect&&(!gate||time>.85)){
    cue.hidden=false;cue.dataset.type=effect.positive?'good':'bad';
    text('cue',effect.label);
  }else if(time<=lead){
    cue.hidden=false;cue.dataset.type=active?'good':gate.action<0?'up':'down';
    text('cue',active?(maneuver<0?'↑ Melompat':'↓ Menunduk'):(gate.action<0?'↑ Lompat sekarang':'↓ Tunduk sekarang'));
  }else cue.hidden=true;
  const hint=shield?'Perisai aktif':matchMedia('(pointer:coarse)').matches?'Usap untuk bergerak. Ketuk untuk jeda.':'Panah untuk bergerak. Spasi untuk jeda.';
  text('hint',hint);
}
let speed,stage;
function seed(){
  speed=10;stage=0;
}
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
function reset(){
  maneuver=elapsed=pattern=0;shield=false;
  canvas.dataset.move='cruise';
  seed();distance=0;power=100;lane=x=0;effect=null;
  // Each row has a clear route, including when two gates appear.
  rows=[];
  spawn(12,-1,[1],10,40);
  barrier(23,-1);
  spawn(34,0,[-1],20,20);
  barrier(45,1);
  spawn(56,1,[0],30,40);
  rows.push({z:67,items:[{l:0,kind:'shield'}]});
  rows.push({z:78,items:[{l:1,kind:'block'},{l:-1,value:20}]});
  next=100;
}
function meters(){
  text('distance',Math.floor(distance)+' m');
  text('best',best+' m');
  if($('energy').value!==Math.ceil(power))$('energy').value=Math.ceil(power);
  $('energy').classList.toggle('low',power<=40);
  text('percent',Math.ceil(power)+'%');
  if(mode!=='ready')text('speed',Math.round(speed)+' m/s');
  text('checkpoint',mode==='ready'?'Pos 1 di 100 m':stage&&speed<10+3*stage?'Pos '+stage+' dilewati':stage>=5?'Laju maksimal':'Pos '+(stage+1)+' di '+((stage+1)*100)+' m');
}
function setMode(value){
  cancelAnimationFrame(frame);
  mode=value;
  if(mode==='over'){
    best=Math.max(best,Math.floor(distance));
    try{localStorage.setItem(record,String(best))}catch{}
  }
  canvas.dataset.state=mode;
  controls();guide();
  $('notice').textContent=mode==='over'?'Daya habis di '+Math.floor(distance)+' m':mode==='pause'?'Dijeda':'';
  meters();
  if(mode==='play'){last=performance.now();frame=requestAnimationFrame(loop)}
}
function toggle(){
  if(mode==='over')reset();
  setMode(mode==='play'?'pause':'play');
}
function steer(dir){
  if(mode!=='play')toggle();
  if(mode==='play')lane=Math.max(-1,Math.min(1,lane+dir));
}
const gains=[10,20,30],losses=[20,30,40];
const pick=values=>values[Math.floor(Math.random()*values.length)];
function spawn(z,boost,danger,gain=pick(gains),cost=pick(losses)){
  rows.push({z,items:[{l:boost,value:gain},...danger.map((l,i)=>({l,value:-(i?pick(losses):cost)}))]});
}
function barrier(z,action){
  rows.push({z,action,items:[]});
}
function feedback(label,positive){
  effect={label,positive,age:0};
}
function recharge(amount,gate=false){
  const before=Math.ceil(power);
  power=Math.min(100,power+amount);
  const delta=Math.ceil(power)-before;
  feedback((gate?'Lolos  ':'')+(delta?'+'+delta+'%':'Daya penuh'),true);
}
function damage(amount,cause){
  if(shield){
    shield=false;
    feedback('Perisai terpakai',true);
  }else{
    power=Math.max(0,power-amount);
    feedback(cause+'  −'+amount+'%',false);
  }
}
function generate(){
  const sides=[-1,0,1];
  const boost=sides.splice(Math.floor(Math.random()*3),1)[0];
  const turn=pattern++%6;
  if(turn===1||turn===4){
    barrier(next,pick([-1,1]));
  }else if(turn===2){
    rows.push({z:next,items:[{l:boost,kind:'shield'},{l:pick(sides),kind:'block'}]});
  }else{
    spawn(next,boost,turn===5?sides:[pick(sides)]);
    if(turn===3)rows.at(-1).items.push({l:sides.find(l=>l!==rows.at(-1).items[1].l),kind:'block'});
  }
  next+=Math.max(22,speed*1.02);
}
// Test the entire segment travelled relative to each object's centre, including
// lane changes starting after the row passed the centre of the photon.
function contacts(previous,previousLane){
  for(const row of rows){
    if(row.action){
      if(row.hit||distance<row.z)continue;
      // Allow for a late gesture while the gate still overlaps the craft.
      if(maneuver===row.action){
        row.hit=true;
        recharge(10,true);
      }else if(distance-row.z>=Math.min(speed*grace,2.3)){
        row.hit=true;
        damage(row.z<100?15:25,row.action<0?'Pembatas':'Gerbang');
      }
      if(!power)return;
      continue;
    }
    // Match the raised centre of the rendered pickup as it approaches the ship.
    if(row.z-distance>8||row.z-previous< -5)continue;
    const s0=perspective(row.z-previous),s1=perspective(row.z-distance);
    const u=ground(s0)-1.35*unit*s0-ground(1);
    const du=(.625*h-1.35*unit)*(s1-s0);
    for(const item of row.items){
      if(item.hit)continue;
      const v=trackX(previousLane,1)-trackX(item.l,s0);
      const dv=trackX(x,1)-trackX(item.l,s1)-v;
      const t=Math.max(0,Math.min(1,-(u*du+v*dv)/(du*du+dv*dv||1)));
      const along=Math.abs(u+t*du),across=Math.abs(v+t*dv);
      // A round core against the bevelled face, with a little tolerance at the tips.
      const radius=unit*(1.22+(s0+t*(s1-s0))*(item.value>0?1.12:1.22));
      if(along*along+across*across>radius*radius)continue;
      item.hit=true;
      if(item.kind==='shield'){
        shield=true;feedback('Perisai aktif',true);continue;
      }
      if(item.kind==='block'||item.value<0){
        if(!item.kind&&lift()<-.5)feedback('Lolos',true);
        else damage(item.kind==='block'?40:-item.value,item.kind?'Blok':'Ranjau');
        if(!power)return;
        continue;
      }
      recharge(item.value);
    }
  }
}
function advance(dt){
  const previous=distance,previousLane=x;
  speed=Math.min(10+3*stage,speed+dt*2.4);
  distance+=dt*speed;
  if(maneuver&&(elapsed+=dt)>=duration){
    maneuver=elapsed=0;canvas.dataset.move='cruise';
  }
  const passed=Math.min(5,Math.floor(distance/100));
  if(passed>stage)stage=passed;
  power=Math.max(0,power-dt*1.6);
  x+=(lane-x)*(1-Math.exp(-dt*15));

  if(effect&&(effect.age+=dt)>.52)effect=null;
  if(next-distance<horizon)generate();
  if(power>0)contacts(previous,previousLane);
  while(rows[0]?.z<distance-16)rows.shift();
  if(power<=0)setMode('over');
}
function loop(now){
  let remaining=Math.max(0,Math.min(.18,(now-last)/1000));last=now;
  while(remaining>0&&mode==='play'){
    const dt=Math.min(remaining,1/60);advance(dt);remaining-=dt;
  }
  meters();guide();draw();
  if(mode==='play')frame=requestAnimationFrame(loop);
}
// A single vanishing point keeps each lane readable all the way to the horizon.
const perspective=d=>1/(1+.052*d);
const ground=s=>h*(.175+.625*s);
const trackX=(l,s)=>w*(.5+.29*l*s);
function line(points,color,width=0){
  ctx.beginPath();
  points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));
  if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  else{ctx.fillStyle=color;ctx.fill()}
}
function circle(a,b,r,c){
  ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
}
function rect(a,b,width,height,r,c){
  ctx.beginPath();ctx.roundRect(a,b,width,height,r);ctx.fillStyle=c;ctx.fill();
}
function gradient(y1,y2,...colors){
  const g=ctx.createLinearGradient(0,y1,0,y2);
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
}
function landscape(ratio){
  const view=document.createElement('canvas');
  view.width=canvas.width;view.height=canvas.height;
  const c=view.getContext('2d');
  c.scale(ratio,ratio);
  const sky=c.createLinearGradient(0,0,0,h);
  for(const [stop,color] of [[0,'#488caa'],[.108,'#b9ded9'],[.185,'#ffe5b4'],[.34,'#8fc3bf'],[1,'#22576c']])sky.addColorStop(stop,color);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const sunX=w*.65,sunY=h*.126,r=Math.min(w,h)*.083;
  const glow=c.createRadialGradient(sunX,sunY,r*.8,sunX,sunY,r*3.5);
  glow.addColorStop(0,'#fff2bbad');glow.addColorStop(1,'#ffdda000');
  c.fillStyle=glow;c.fillRect(0,0,w,h*.34);
  c.fillStyle='#fff9d9';c.beginPath();c.arc(sunX,sunY,r,0,Math.PI*2);c.fill();
  let n=27;
  const random=()=>((n=n*16807%2147483647)/2147483647);
  for(let i=0;i<25;i++){
    const y=h*(.045+random()*.12);
    c.fillStyle='#fffbe65c';c.fillRect(random()*w,y,random()*w*.23,random()*2+.5);
  }
  // Folded ridges, with a lit and shaded side on each peak.
  for(let k=0;k<3;k++){
    const base=h*(.214+.052*k);
    for(let j=-2;j<13;j++){
      const px=(j+random())*.095*w;
      const peak=base-h*(.018+random()*.065+Math.abs(px/w-.5)*.14);
      const span=w*(.09+random()*.19);
      for(const sign of [-1,1]){
        c.beginPath();c.moveTo(px,peak);
        c.lineTo(px+sign*span,base);c.lineTo(px-span*.24,base);
        c.fillStyle=(sign===1?['#a6c6bd','#699fa1','#377983']:['#89afb1','#508893','#265f72'])[k];
        c.fill();
      }
    }
    c.fillStyle=['#a6c6bd','#699fa1','#377983'][k];c.fillRect(0,base,w,h*.018);
  }
  const water=c.createLinearGradient(0,h*.31,0,h);
  water.addColorStop(0,'#8cc1bc');water.addColorStop(1,'#104e63');
  c.fillStyle=water;c.fillRect(0,h*.314,w,h);
  for(let i=0;i<300;i++){
    c.fillStyle=i%4?'#e4fff524':'#0a465628';
    c.fillRect(random()*w,h*(.32+.68*random()),w*random()*.125,.5+random()*1.8);
  }
  const haze=c.createLinearGradient(0,h*.165,0,h*.385);
  haze.addColorStop(0,'#fff7d500');haze.addColorStop(.62,'#d4e4d465');haze.addColorStop(1,'#94bfb900');
  c.fillStyle=haze;c.fillRect(0,0,w,h*.39);
  return view;
}
function road(){
  ctx.drawImage(sky,0,0,w,h);
  const near=1.4,far=.026;
  const pt=(l,s)=>[trackX(l,s),ground(s)];
  const strip=(l,r,color,a=far,b=near)=>line([pt(l,a),pt(r,a),pt(r,b),pt(l,b)],color);
  strip(-1.59,1.59,gradient(ground(far),h,'#74969b','#274358','#102537'));
  for(const side of [-1,1]){
    strip(side*1.5,side*1.59,'#143343');
    strip(side*1.46,side*1.5,'#a8ebe3');
    strip(side*1.1,side*1.46,'#bcebee08');
    strip(side*.493,side*.507,'#c3ecec63');
  }
  strip(x-.46,x+.46,gradient(h*.33,h,'#19dbdb00','#25e8cc25','#16e0c955'));
  for(let z=Math.ceil((distance-5)/5)*5;z<distance+98;z+=5){
    const s=perspective(z-distance);
    line([pt(-1.46,s),pt(1.46,s)],'#cdeeff1a',s);
    for(const side of [-1,1]){
      strip(side*1.51,side*1.57,'#e3ffff',s,perspective(z-distance-1.8));
      strip(side*.484,side*.516,'#daffffac',s,perspective(z-distance-1.7));
    }
  }
  const mist=gradient(ground(far),ground(.34),'#91bcb9','#b5d6ce00');
  strip(-1.59,1.59,mist,far,.34);
  // The lane lights converge at a small pass in the mountains.
  rect(w*.468,ground(far)-unit*.51,w*.064,unit*.55,unit*.14,'#92b7ae');
  rect(w*.479,ground(far)-unit*.36,w*.042,unit*.4,unit*.08,'#678f8d');
}
function barrierArt(row,s){
  const jump=row.action<0,span=w*.437/unit;
  ctx.save();ctx.translate(w/2,ground(s));ctx.scale(unit*s,unit*s);
  const ink=jump?'#683315':'#302454',front=jump?'#ff9039':'#8562de',edge=jump?'#ffda83':'#d8c6ff';
  const y=jump?-1.25:-3.7;
  rect(-span,-.12,span*2,.4,.15,'#06192c99');
  if(!jump){
    for(const sign of [-1,1]){
      const a=sign*(span-.31);
      rect(a-.34,y-.15,.68,-y+.24,.14,'#1d1a42');
      rect(a-.23,y,.46,-y-.18,.07,front);
      rect(a-.06,y,.12,-y-.25,.06,edge);
      rect(a-.51,-.42,1.02,.5,.1,ink);
    }
  }
  line([[-span,y],[span,y],[span-.49,y-.28],[-span+.49,y-.28]],edge);
  rect(-span,y,span*2,1.22,.09,ink);
  rect(-span,y,span*2,.94,.08,front);
  for(const sign of [-1,1]){
    for(let a=2.55;a<span-.65;a+=1.22){
      const dx=sign*a;
      if(jump)line([[dx,y],[dx+sign*.58,y],[dx,y+.94],[dx-sign*.58,y+.94]],ink);
      else line([[dx-.43,y+.28],[dx,y+.69],[dx+.43,y+.28]],'#efeaff',.16);
    }
  }
  const mid=y+.47;
  ctx.translate(0,mid);
  const zoom=Math.max(1,Math.min(1.65,13/(unit*s*.83)));
  ctx.scale(zoom,zoom);
  rect(-.85,-.81,1.7,1.62,.26,ink);
  const dir=row.action,cx=0;
  line([[cx,-dir*.45],[cx,dir*.45]],'white',.15);
  line([[cx-.36,dir*.09],[cx,dir*.46],[cx+.36,dir*.09]],'white',.15);
  ctx.restore();
}
function obstacle(obj,s){
  ctx.save();
  ctx.translate(trackX(obj.l,s),ground(s));
  ctx.scale(unit*s,unit*s);
  ctx.fillStyle='#06172788';ctx.beginPath();ctx.ellipse(0,.1,1.14,.22,0,0,2*Math.PI);ctx.fill();
  ctx.translate(0,-1.35);
  if(obj.kind==='block'){
    rect(-1.56,-1.75,3.12,3.1,.21,'#061625');
    rect(-1.45,-1.69,2.9,2.8,.18,'#9c5147');
    rect(-1.27,-1.49,2.54,2.38,.12,'#421d2a');
    for(const side of [-1,1])line([[-.69,-.31+side*.68],[.69,-.31-side*.68]],'#ffb0a1',.32);
  }else if(obj.kind==='shield'){
    const rim=[[0,-1.3],[1.13,-.84],[.98,.35],[.55,.89],[0,1.31],[-.55,.89],[-.98,.35],[-1.13,-.84],[0,-1.3]];
    line(rim,'#076398');line(rim,'#d1feff',.13);
    line([[0,-1.16],[1,-.76],[.8,.34],[0,1.14]],'#32bded');
    line([[-.48,-.06],[-.12,.29],[.55,-.42]],'white',.18);
  }else{
    if(obj.value>0){
      const rim=[[0,-1.54],[1.32,-.46],[1.1,.6],[0,1.45],[-1.1,.6],[-1.32,-.46],[0,-1.54]];
      line(rim,'#00584d');
      const colors=['#70ffdb','#17d3aa','#00a58e','#00d4ae','#73ffe2','#c3fff5'];
      for(let i=0;i<6;i++){
        const inner=([a,b])=>[a*.78,b*.52];
        line([rim[i],rim[i+1],inner(rim[i+1]),inner(rim[i])],colors[i]);
      }
      line(rim,'#affff4',.075);
    }else{
      for(let j=0;j<8;j++){
        ctx.rotate(Math.PI/4);
        line([[-.36,-1],[0,-1.51],[.36,-1]],'#ff8d79');
      }
      circle(0,0,1.18,'#f26150');circle(0,0,.96,'#891e29');
      line([[-.56,-.77],[-.16,-.91]],'#ffbc9e',.12);
    }
    ctx.font='bold .86px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
    ctx.fillText((obj.value>0?'+':'−')+Math.abs(obj.value),0,0,1.72);
  }
  ctx.restore();
}
function draw(){
  if(!w||!h)return;
  ctx.lineCap='round';ctx.lineJoin='round';
  road();
  const a=trackX(x,1),b=ground(1);
  const gates=[];
  const upcoming=nextGate();

  for(let i=rows.length-1;i>=0;i--){
    const row=rows[i],d=row.z-distance;
    if(d>46||d< -5)continue;
    // Keep the next instruction clear before bringing another gate into view.
    if(row.action&&!row.hit&&row!==upcoming)continue;
    const s=perspective(d);
    ctx.globalAlpha=Math.min(1,(46-d)/10,(d+5)/2);
    if(upcoming&&row.z>upcoming.z&&upcoming.action>0){
      const gap=ground(perspective(upcoming.z-distance))-ground(s);
      ctx.globalAlpha*=Math.min(1,Math.max(0,(gap/unit-3.3)/1.4));
    }
    if(row.action){
      if(row.hit)ctx.globalAlpha*=Math.max(0,1+d/3);
      if(row.action>0&&d<4)gates.push([row,s,ctx.globalAlpha]);
      else barrierArt(row,s);
    }else for(const obj of row.items)if(!obj.hit)obstacle(obj,s);
  }
  ctx.globalAlpha=1;
  ctx.fillStyle='#06142499';ctx.beginPath();ctx.ellipse(a,b+.55*unit,1.24*unit,.46*unit,0,0,2*Math.PI);ctx.fill();
  const tail=b+unit*(lift()<0?lift()*2.1:lift()*.24);
  const thrust=gradient(tail,h,'#99fff6','#32e6d88a','#21f7df00');
  for(const side of [-1,1]){
    line([[a+unit*side*.23,tail],[a+unit*side*.58,tail],[a+unit*side*.98,h],[a+unit*side*.25,h]],thrust);
  }
  photon(a,b);
  for(const [row,s,alpha] of gates){
    ctx.globalAlpha=alpha;barrierArt(row,s);
  }
  ctx.globalAlpha=1;
}
function photon(a,b){
  ctx.save();
  const height=lift();
  ctx.translate(a,b+unit*(height<0?height*2.72:height*.42));
  if(shield){
    circle(0,0,unit*1.6,'#63eaff29');
    ctx.strokeStyle='#99fbff';ctx.lineWidth=1.7;ctx.stroke();
  }
  ctx.rotate(-Math.PI/2+(lane-x)*.31);
  ctx.scale(unit*(1.19-height*.51),unit*(1.37-height*.41));
  ctx.lineJoin='round';
  const metal=ctx.createLinearGradient(0,-.5,0,.5);
  metal.addColorStop(0,'#a9c6cf');metal.addColorStop(.32,'white');
  metal.addColorStop(.62,'#deedef');metal.addColorStop(1,'#728ca1');
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);
    const wing=[[.66,.08],[-.76,1.03],[-1.1,1.03],[-.78,.33],[-1.04,.12]];
    line([...wing,wing[0]],'#092338',.16);line(wing,metal);
    line([[.04,.4],[-.77,.95],[-.56,.52]],'#184259');
    line([[-.67,.73],[-.79,.95],[-.96,.95],[-.86,.73]],'#fb8044');
    line([[-.31,.25],[-.95,.31],[-.99,.55],[-.46,.53]],'#123146');
    line([[-1,.32],[-1,.51]],'#90ffed',.115);
    ctx.restore();
  }
  const hull=[[1.36,0],[.61,-.29],[-.38,-.46],[-.85,-.28],[-.85,.28],[-.38,.46],[.61,.29]];
  line([...hull,hull[0]],'#0b273b',.15);line(hull,metal);
  line([[.73,0],[.26,-.22],[-.18,-.24],[-.03,0],[-.18,.24],[.26,.22]],'#0a3445');
  line([[.56,-.03],[.23,-.14],[-.02,-.15],[.1,-.02]],'#52ead2');
  line([[-.5,-.33],[-.37,0],[-.5,.33]],'#0a4c59',.1);
  line([[-.87,-.17],[-.87,.17]],'#f2fff5',.14);
  ctx.restore();
}
function resize(){
  const ratio=Math.min(2,devicePixelRatio||1);
  w=canvas.clientWidth;h=canvas.clientHeight;
  if(!w||!h)return;
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  unit=Math.min(h*.069,w*.062,32);
  sky=landscape(ratio);
  draw();
}
new ResizeObserver(resize).observe(canvas);
bindRunner(canvas,()=>true,steer,toggle,dodge);
function pause(){if(mode==='play')setMode('pause')}
$('concept').onclick=()=>{pause();$('theory').showModal()};
$('theory').addEventListener('close',()=>canvas.focus({preventScroll:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
reset();canvas.dataset.state=mode;controls();meters();
})();
