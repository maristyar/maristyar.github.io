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
  canvas.setAttribute('aria-label','Chasing the Light. Kiri dan kanan pindah jalur, atas naik, bawah turun.');
  text('directions','Usap atau gunakan tombol panah. Kiri dan kanan untuk berpindah jalur, atas untuk naik, bawah untuk terbang rendah.');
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
    text('cue',active?(maneuver<0?'↑ Naik':'↓ Terbang rendah'):(gate.action<0?'↑ Naik sekarang':'↓ Turun sekarang'));
  }else cue.hidden=true;
  const hint=shield?'Pelampung aktif':matchMedia('(pointer:coarse)').matches?'Usap untuk bergerak. Ketuk untuk jeda.':'Panah untuk bergerak. Spasi untuk jeda.';
  text('hint',hint);
}
let speed,stage,streak;
// Preserve the first five checkpoints, then make smaller gains without a final speed.
const pace=pos=>pos<=5?10+3*pos:25+2*Math.sqrt(pos-5);
function seed(){
  speed=10;stage=streak=0;
}
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
function reset(){
  maneuver=elapsed=pattern=0;shield=false;
  canvas.dataset.move='cruise';
  seed();distance=0;power=100;lane=x=0;effect=null;
  // Each row has a clear route, including when two gates appear.
  rows=[];
  spawn(12,-1,[1],10,50);
  barrier(23,-1);
  spawn(34,0,[-1],15,40);
  barrier(45,1);
  spawn(56,1,[0],20,60);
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
  if(mode!=='ready')text('speed',speedLabel());
  text('checkpoint',stage&&speed<pace(stage)?'Pos '+stage+' dilewati':'Pos '+(stage+1)+' di '+((stage+1)*100)+' m');
}
function speedLabel(){
  const value=stage>5?Math.round(speed*10)/10:Math.round(speed);
  return String(value).replace('.',',')+' m/s';
}
function setMode(value){
  cancelAnimationFrame(frame);
  mode=value;
  if(mode==='over'){
    const recordRun=Math.floor(distance)>best;
    best=Math.max(best,Math.floor(distance));
    try{localStorage.setItem(record,String(best))}catch{}
    const summary=Math.floor(distance)+' m pada '+speedLabel()+'.';
    gameResult(recordRun?'Rekor baru!':'Daya habis',recordRun?summary:summary+' Rekor '+best+' m.',
      'Main lagi',toggle,recordRun?'record':'finish','Lihat lintasan');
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
const gains=[10,15,20],losses=[40,50,60];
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
  feedback((gate?(streak%3===0?'Bonus 3 gerbang  ':'Lolos  '):'')+(delta?'+'+delta+'%':'Daya penuh'),true);
}
function damage(amount,cause){
  streak=0;
  if(shield){
    shield=false;
    feedback('Pelampung terpakai',true);
  }else{
    power=Math.max(0,power-amount);
    feedback(cause+'  −'+amount+'%',false);
  }
}
// Generate from the row's checkpoint, not the player's position 90 m behind it.
function generate(){
  const tier=Math.floor(next/100);
  const turn=(pattern++ + 2)%10;
  const lanes=[-1,0,1];
  const previous=rows.at(-1);
  const slalom=tier>=1&&(turn===7||turn===8||(tier>=3&&turn===9));
  if(slalom){
    const choices=lanes.filter(l=>previous.open==null||Math.abs(l-previous.open)===1);
    const open=pick(choices);
    rows.push({z:next,open,items:lanes.map(l=>l===open?{l,value:10}:{l,kind:'block'})});
  }else if(turn===6||turn===1||(tier>=3&&turn===2)){
    barrier(next,turn===2?-previous.action:pick([-1,1]));
  }else{
    const lastSafe=previous.items.find(i=>i.value>0)?.l;
    const safe=pick(lanes.filter(l=>tier<2||l!==lastSafe));
    lanes.splice(lanes.indexOf(safe),1);
    if(turn===3&&tier<4){
      rows.push({z:next,items:[{l:safe,kind:'shield'},{l:pick(lanes),kind:'block'}]});
    }else{
      const crowded=tier>=2||turn===5;
      spawn(next,safe,crowded?lanes:[pick(lanes)]);
      if(tier>=3&&(turn===4||turn===0))rows.at(-1).items[1]={l:lanes[0],kind:'block'};
      if(turn===3&&pattern%20===12)rows.at(-1).items[0]={l:safe,kind:'shield'};
    }
  }
  // Keep time for two swipes after a gate. Slalom openings only move one lane.
  const gap=slalom&&turn!==7?16:turn===1&&tier>=3?23:21;
  next+=Math.max(gap,pace(tier+1)*(slalom ? .70 : .82));
}
// Test the entire segment travelled relative to each object's centre, including
// lane changes starting after the row passed the centre of the plane.
function contacts(previous,previousLane){
  for(const row of rows){
    if(row.action){
      if(row.hit||distance<row.z)continue;
      // Allow for a late gesture while the gate still overlaps the craft.
      if(maneuver===row.action){
        row.hit=true;
        streak++;
        recharge(streak%3===0?10:5,true);
      }else if(distance-row.z>=Math.min(speed*grace,2.3)){
        row.hit=true;
        damage(row.z<100?35:50,row.action<0?'Pembatas':'Jembatan');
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
      // Use the solid centre of the plane, allowing clearance at the wingtips.
      const radius=unit*(1.22+(s0+t*(s1-s0))*(item.value>0?1.12:1.22));
      if(along*along+across*across>radius*radius)continue;
      item.hit=true;
      if(item.kind==='shield'){
        shield=true;feedback('Pelampung aktif',true);continue;
      }
      if(item.kind==='block'||item.value<0){
        if(!item.kind&&lift()<-.5)feedback('Lolos',true);
        else damage(item.kind==='block'?65:-item.value,item.kind?'Kapal':'Suar');
        if(!power)return;
        continue;
      }
      recharge(item.value);
    }
  }
}
function advance(dt){
  const previous=distance,previousLane=x;
  speed=Math.min(pace(stage),speed+dt*2.4);
  distance+=dt*speed;
  if(maneuver&&(elapsed+=dt)>=duration){
    maneuver=elapsed=0;canvas.dataset.move='cruise';
  }
  stage=Math.floor(distance/100);
  power=Math.max(0,power-dt*(1.6+.4*Math.min(5,stage)));
  x+=(lane-x)*(1-Math.exp(-dt*15));

  if(effect&&(effect.age+=dt)>.52)effect=null;
  if(next-distance<Math.max(horizon,3*speed))generate();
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
function oval(x,y,a,b,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill();
}
function landscape(ratio){
  // Paint the coastline once at display resolution.
  const view=document.createElement('canvas');
  view.width=canvas.width;view.height=canvas.height;
  const c=view.getContext('2d');
  c.scale(ratio,ratio);
  let seed=711;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function poly(points,color){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.fillStyle=color;c.fill();
  }
  function box(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b)}
  function disc(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
  const water=h*.263,light=w*.603,r=Math.min(w*.071,h*.061);
  const bg=c.createLinearGradient(0,0,0,h);
  for(const [k,color] of [[0,'#719eba'],[.09,'#e8bdad'],[.185,'#ffdc9f'],[.26,'#ffeece'],[.264,'#ecc4a0'],[.34,'#7ba6a6'],[.52,'#347887'],[1,'#0a364d']])bg.addColorStop(k,color);
  box(0,0,w,h,bg);
  const glow=c.createRadialGradient(light,.18*h,r*.8,light,.18*h,r*3.9);
  glow.addColorStop(0,'#fff1ae');glow.addColorStop(1,'#ffbe6b00');
  box(0,0,w,water,glow);
  disc(light,.178*h,r,'#fff9d6');
  for(let i=0;i<26;i++){
    const x=rand()*w,y=h*(.015+.132*rand()),a=w*(.016+.13*rand());
    poly([[x-a,y],[x,y-rand()*r*.14],[x+a*.7,y],[x+.15*a,y+1]],i%3?'#fff4d950':'#957c9125');
  }
  for(let j=0;j<3;j++){
    const pts=[[0,water]];
    let jitter=0;
    for(let i=0;i<=150;i++){
      jitter=jitter*.85+(rand()-.5)*.011;
      const t=i/150;
      pts.push([t*w,water-h*Math.max(.002,.018*(3-j)+.016*Math.sin(17*t+j*3)+.013*Math.sin(32*t+j*4)+jitter+Math.abs(t-.56)*.10)]);
    }
    poly([...pts,[w,water]],['#c19b92aa','#927e86ab','#516d7cce'][j]);
  }
  // The sun path narrows at the horizon. Interrupted reflections leave room for play.
  for(let i=0;i<1750;i++){
    const t=rand()**1.9,y=water+t*h*.74;
    const x=rand()*w,len=w*(.003+rand()*.05)*(.45+t);
    box(x,y,len,.3+rand()*(.5+t*1.8),i%3?'#c8f8ff23':'#002e492a');
    if(i%2===0){
      const x=light+(rand()+rand()-1)*(.075+t*.24)*w;
      c.globalAlpha=(1-t)**3*(.2+rand()*.75);
      box(x,y,len*1.6,.7+t*2,'#ffdf98');c.globalAlpha=1;
    }
  }
  function pine(x,y,size){
    box(x-size*.025,y-size*.65,size*.05,size*.69,'#1a3744');
    for(let i=0;i<4;i++){
      const a=size*(.08+i*.042),b=y-size*(1-i*.18);
      poly([[x,b],[x-a,b+size*.37],[x,b+size*.33],[x+a,b+size*.37]],'#153d48');
    }
  }
  for(const side of [-1,1]){
    c.save();if(side===1){c.translate(w,0);c.scale(-1,1)}
    const bank=side<0?.34:.255;
    for(let i=0;i<82;i++){
      const t=rand(),x=w*t*bank,y=water+h*(.026-.019*t);
      pine(x,y,(1-t*.8)*h*(.04+rand()*.126));
    }
    const pts=[[0,water+h*.058]];
    for(let i=0;i<=40;i++){
      const t=i/40;
      pts.push([t*w*bank*1.14,water+h*(.012-(1-t)*(.049+rand()*.021))]);
    }
    poly([...pts,[0,water+h*.07]],'#203c47');
    for(let i=0;i<62;i++){
      const t=rand(),x=t*w*bank,y=water+h*(.012+(.054+rand()*.015)*(1-t)),a=(1-t*.8)*w*.048;
      poly([[x-a,y],[x-a*.56,y-a*.49],[x,y-a*.64],[x+a,y]],i%3?'#284654':'#48606a');
      poly([[x,y-a*.64],[x+a,y],[x+a*.26,y-.12*a]],'#d79b6b');
      box(x,y+2,a*(.2+rand()),1,'#ffe7bd8c');
      box(x,y+h*.04*rand(),a,.9,'#18384788');
    }
    c.restore();
  }
  // Whitewashed beacon, copper gallery and striped light tower.
  c.save();c.translate(w*.217,water+.002*h);
  const scale=Math.min(h*.00205,w*.0027);c.scale(scale,scale);
  const ray=c.createLinearGradient(0,0,210,0);
  ray.addColorStop(0,'#fff8bcca');ray.addColorStop(1,'#fff0b000');
  poly([[0,-83],[212,-111],[212,-58],[0,-79]],ray);
  box(11,-20,30,22,'#ffebbf');box(11,-20,12,22,'#ad7262');
  poly([[6,-19],[15,-31],[37,-31],[46,-19]],'#87382e');
  box(29,-13,6,14,'#233949');
  for(let i=0;i<5;i++){
    const a=15-i*1.4,b=a-1.4,y=-14*i;
    poly([[-a,y],[a,y],[b,y-14],[-b,y-14]],i%2?'#d7472d':'#fff5dc');
    poly([[-a,y],[0,y],[-1,y-14],[-b,y-14]],'#302c4c50');
    if(i%2===0)box(2,y-10,3,6,'#22384a');
  }
  box(-13,-73,26,4,'#132f40');box(-8,-89,16,16,'#243947');
  box(-5,-87,11,11,'#ffe27b');disc(1,-82,4,'white');
  for(let x=-12;x<=12;x+=4)box(x,-79,1,8,'#253444');
  box(-13,-79,26,1,'#253444');
  poly([[-11,-89],[0,-97],[11,-89]],'#812f25');box(-.7,-101,1.4,6,'#232d3a');
  c.restore();
  for(let i=0;i<75;i++){
    const t=rand(),x=w*(.217+(rand()-.5)*(.031+t*.12));
    c.globalAlpha=(1-t)*.52;
    box(x,water+h*(.042+t*.117),w*(.006+rand()*.028),1.1,i%3?'#fff4be':'#dc6741');
  }
  c.globalAlpha=1;
  for(let i=0;i<4;i++){
    const x=w*(.72+.12*rand()),y=h*(.06+.045*rand()),a=2+rand()*3;
    poly([[x-a,y-2],[x,y],[x+a,y-2],[x,y+1.4]],'#344a5b');
  }
  return view;
}
function road(){
  ctx.drawImage(sky,0,0,w,h);
  // Reflected light on the lane in use, with floating course markers.
  const pt=(l,s)=>[trackX(l,s),ground(s)];
  line([pt(x-.48,.22),pt(x+.48,.22),pt(x+.48,1.42),pt(x-.48,1.42)],gradient(h*.3,h,'#ffffff00','#8ae9e710','#78ecec33'));
  for(let z=Math.floor((distance+86)/6)*6;z>distance-6;z-=6){
    const s=perspective(z-distance),k=s*unit,y=ground(s);
    for(const sign of [-1,1]){
      const a=trackX(sign*1.48,s);
      ctx.save();ctx.translate(a,y);ctx.scale(k,k);
      oval(0,.06,.45,.105,'#b9e6dfaa');
      rect(-.19,-.54,.38,.58,.14,'#9c3924');
      rect(-.14,-.54,.32,.49,.11,'#ff8040');
      rect(-.18,-.41,.37,.17,.02,'#fff8dd');
      oval(0,-.54,.14,.05,'#ffc673');ctx.restore();
      const p=trackX(sign*.5,s);
      line([[p,y],pt(sign*.5,perspective(z-distance-1.25))],'#d9f6ed88',k*.075);
      oval(p,y,k*.17,k*.062,'#fff6da');
    }
    for(let i=0;i<7;i++){
      const t=(z*.37+i*1.354)%3.45-1.72;
      const a=trackX(t,s),b=y+k*Math.sin(z+i);
      line([[a-k*.55,b],[a,b-k*.035],[a+k*.5,b]],'#ecf8ec47',k*.041);
    }
  }
}
function ripple(a,b,width){
  oval(a,b,width,.21,'#082c4285');
  for(const sign of [-1,1]){
    line([[a+sign*width*.6,b-.04],[a+sign*width,b],[a+sign*width*.54,b+.12]],'#d1f7edb0',.05);
  }
}
function barrierArt(row,s){
  const up=row.action<0,span=w*.437/unit;
  ctx.save();ctx.translate(w/2,ground(s));ctx.scale(unit*s,unit*s);
  const y=up?-1.06:-3.75;
  if(up){
    // A linked line of floating booms with rubber collars.
    oval(0,.02,span,.24,'#0b3748a1');
    const count=Math.max(3,Math.round(span/1.3)),pitch=span*2/count;
    rect(-span,-.66,span*2,.32,.12,'#132f3c');
    for(let i=0;i<count;i++){
      const a=-span+i*pitch;
      rect(a+.06,y,pitch-.12,1.06,.24,gradient(y,0,'#fff0ac','#ffad36','#f36310','#97371f'));
      for(const d of [.29,pitch-.53])rect(a+d,y+.016,.22,1.02,.04,gradient(y,0,'#fffdeb','#fff3ce','#ad8670'));
      line([[a+.19,.09],[a+pitch*.33,.16],[a+pitch*.86,.09]],'#cce3d3ac',.06);
    }
    for(const side of [-1,1]){
      const a=side*(span-.16);
      rect(a-.09,-2,.18,2,.05,'#432e2a');
      line([[a,-2],[a-side*.95,-1.71],[a,-1.45]],'#f55b1d');
    }
  }else{
    // Steel through-truss bridge with concrete abutments.
    rect(-span,-.18,span*2,.62,.08,'#10253673');
    for(const sign of [-1,1]){
      const a=sign*(span-.38);
      rect(a-.48,y,.96,-y,.06,gradient(y,0,'#172f41','#718386','#233e4d'));
      rect(a-.16,y,.61,-y,0,'#ccb79677');
      rect(a-.63,-.55,1.26,.56,.08,'#193148');
      ripple(a,0,.83);
    }
    rect(-span,y+.94,2*span,.49,.03,'#152942');
    rect(-span,y+.98,2*span,.12,0,'#e0b28b');
    const count=Math.round(span/1.2),pitch=2*span/count;
    for(let i=0;i<count;i++){
      const a=-span+i*pitch;
      const truss=[[a,y+1],[a+pitch/2,y-.36],[a+pitch,y+1]];
      line(truss,'#102c43',.24);line(truss,'#6499b1',.11);
    }
    rect(-span,y-.44,2*span,.23,.02,'#233b52');
    rect(-span,y-.46,2*span,.075,.02,'#e4d0ad');
    for(let i=-2;i<=2;i++)circle(i*span*.45,y-.41,.095,'#ffcf63');
  }
  // Large painted direction signs stay legible as the obstacles approach.
  ctx.translate(0,y+.4);
  const scale=Math.max(1,Math.min(1.7,14/(unit*s)));
  ctx.scale(scale,scale);
  rect(-.91,-.88,1.82,1.82,.24,'#162c38');
  rect(-.85,-.85,1.7,1.7,.21,'#fff9df');
  rect(-.75,-.75,1.5,1.5,.16,up?'#ac430c':'#18547c');
  const dir=row.action;
  line([[0,-dir*.46],[0,dir*.46]],'white',.18);
  line([[-.38,dir*.06],[0,dir*.46],[.38,dir*.06]],'white',.18);
  ctx.restore();
}
function obstacle(obj,s){
  ctx.save();ctx.translate(trackX(obj.l,s),ground(s));ctx.scale(unit*s,unit*s);
  ripple(0,0,1.62);
  if(obj.kind==='block'){
    // Fishing trawler: mast, rigging, wheelhouse and a flared hull.
    line([[0,-4.3],[0,-2]],'#372e2b',.11);
    for(const side of [-1,1]){
      line([[0,-3.96],[side*1.23,-1.2]],'#142e42',.05);
      line([[side*.89,-1.8],[side*1.48,-3.08]],'#643424',.1);
    }
    line([[0,-4.26],[.88,-4.07],[0,-3.87]],'#ff5c36');
    rect(-.92,-2.72,1.84,1.68,.1,'#ffedc9');
    rect(-1.1,-2.8,2.2,.22,.05,'#a2301e');
    for(let j=-1;j<=1;j++)rect(j*.54-.22,-2.44,.45,.71,.045,'#143949');
    line([[-1.57,-1.43],[1.57,-1.43],[1.13,-.04],[-1.13,-.04]],gradient(-1.5,0,'#734737','#242e3d','#0d2431'));
    line([[-1.55,-1.4],[1.55,-1.4]],'#fffadf',.14);
    line([[-1.22,-.34],[1.22,-.34]],'#dd5035',.28);
    for(const a of [-1,1]){circle(a,-.92,.35,'#091a24');circle(a,-.92,.19,'#555256')}
    for(const side of [-1,1])line([[-.42,-1.06+side*.41],[.42,-1.06-side*.41]],'#fff2dc',.21);
  }else if(obj.kind==='shield'){
    ctx.translate(0,-1.33);
    oval(0,.12,1.27,1.3,'#6e3323');
    circle(0,0,1.3,'#fff4d5');
    for(let j=0;j<4;j++){
      ctx.rotate(Math.PI/2);
      ctx.beginPath();ctx.arc(0,0,1.03,-.38,.38);ctx.strokeStyle='#f05e25';ctx.lineWidth=.57;ctx.stroke();
    }
    circle(0,0,.76,'#125578');
    line([[-.45,0],[-.1,.34],[.45,-.31]],'white',.19);
  }else{
    const good=obj.value>0;
    if(good){
      // Waterproof battery case on a small foam float.
      rect(-1.42,-.45,2.84,.45,.17,'#153744');
      rect(-1.32,-.42,2.64,.15,.07,'#fff2d1');
      rect(-.62,-2.97,1.24,.66,.16,'#163944');
      rect(-.4,-2.81,.8,.38,.05,'#a7d7cb');
      rect(-1.26,-2.51,2.52,2.15,.19,'#043a36');
      rect(-1.15,-2.48,2.27,2.02,.13,gradient(-2.48,-.46,'#68fbd5','#00c991','#067d6c'));
      rect(-1.32,-2.55,2.64,.34,.11,'#6dffcf');
      for(const a of [-.91,.91])rect(a-.1,-2.61,.2,.57,.045,'#225555');
      rect(-1.06,-1.95,2.12,1.14,.09,'#014a42');
      line([[.14,-2.99],[-.35,-2.49],[.01,-2.49],[-.12,-2.02],[.42,-2.65],[.09,-2.65]],'#fff7ae');
    }else{
      // Red navigation buoy with a flashing cap and weighted skirt.
      rect(-.37,-2.94,.74,.88,.13,'#253845');
      circle(0,-2.93,.3,'#ff5032');circle(0,-3,.17,'#fff5ba');
      line([[-.7,-2.53],[.7,-2.53],[1.24,-.55],[-1.24,-.55]],gradient(-2.55,-.55,'#ff8d59','#e43620','#941930'));
      rect(-.87,-2.25,1.74,.28,.05,'#fff1d2');
      rect(-1.32,-.72,2.64,.65,.23,gradient(-.72,0,'#ff784e','#be2521','#6c2330'));
      rect(-1.09,-1.97,2.18,1.16,.14,'#7b1925');
    }
    ctx.font='bold .86px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
    ctx.fillText((good?'+':'−')+Math.abs(obj.value),0,-1.36,1.87);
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
  const sight=Math.max(46,speed*1.65);

  for(let i=rows.length-1;i>=0;i--){
    const row=rows[i],d=row.z-distance;
    if(d>sight||d< -5)continue;
    // Keep the next instruction clear before bringing another gate into view.
    if(row.action&&!row.hit&&row!==upcoming&&upcoming.z-distance>6)continue;
    const s=perspective(d);
    ctx.globalAlpha=Math.min(1,(sight-d)/10,(d+5)/2);
    if(upcoming&&!row.action&&row.z>upcoming.z&&upcoming.action>0){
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
  const heading=Math.atan2(w/2-a,b-ground(0))+(lane-x)*.32;
  const height=lift(),bank=(lane-x)*.32;
  const offset=unit*(height<0?height*2.72:height*.42);
  const px=a-offset*Math.tan(heading),py=b+offset;
  // Twin float wakes lengthen when skimming the water.
  if(height>-.75){
    ctx.save();ctx.translate(a,b);ctx.rotate(heading);ctx.scale(unit,unit);
    ctx.globalAlpha=(.48+Math.max(0,height)*.42)*(1+Math.min(0,height));
    const foam=gradient(0,5,'#fffde3','#b9f6f7a0','#e3ffff00');
    for(const sign of [-1,1]){
      line([[sign*.49,0],[sign*.62,0],[sign*2.15,5],[sign*.85,5]],foam);
      for(let j=0;j<14;j++){
        const q=(distance*.14+j*.19)%1;
        oval(sign*(.54+q*(1.2+.36*Math.sin(j*67))),.4+4*q,.045+q*.04,.07,foam);
      }
    }
    ctx.restore();
  }
  oval(a,b+unit*.6,unit*1.45,unit*.27,'#07253760');
  seaplane(px,py,heading,bank,height);
  for(const [row,s,alpha] of gates){ctx.globalAlpha=alpha;barrierArt(row,s)}
  ctx.globalAlpha=1;
}
function seaplane(a,b,heading,bank,height){
  ctx.save();ctx.translate(a,b);ctx.rotate(heading+bank);
  ctx.scale(unit*(1-height*.14),unit*(1-height*.27));
  if(shield){
    circle(0,0,2.15,'#83faff24');ctx.lineWidth=.065;ctx.strokeStyle='#d4fff7';ctx.stroke();
  }
  const alloy=ctx.createLinearGradient(-.32,0,.32,0);
  alloy.addColorStop(0,'#835334');alloy.addColorStop(.23,'#ffb22c');alloy.addColorStop(.55,'#ffdf74');alloy.addColorStop(1,'#c46716');
  const trim='#163443';
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(sign,1);
    // Floats, diagonal struts and horizontal stabilizer.
    rect(.46,-.97,.34,2.34,.16,trim);
    rect(.5,-.92,.25,2.18,.12,gradient(-.9,1.28,'#f3fbf9','#6a8994','#c9dcdd','#617b87'));
    line([[.15,.23],[.62,.85],[1.21,-.18]],trim,.071);
    line([[.15,.23],[.62,.83],[1.21,-.2]],'#eef8e9',.023);
    const tail=[[0,.75],[.8,1.14],[.81,1.42],[0,1.33],[0,.75]];
    line(tail,trim,.09);line(tail,'#f4b436');
    line([[.55,1.05],[.8,1.14],[.81,1.42],[.55,1.38]],'#cc3c23');
    ctx.restore();
  }
  // Spinning propeller, engine cowling and glass canopy.
  oval(0,-1.39,1.05,.17,'#e8ffff54');
  const blade=Math.cos(distance*1.21);
  line([[-blade,-1.39],[blade,-1.39]],'#ecf7ed9c',.065);
  rect(-.14,-1.62,.28,.42,.13,trim);
  const body=[[0,-1.47],[.27,-1.32],[.37,-.6],[.28,.29],[.11,1.44],[-.11,1.44],[-.28,.29],[-.37,-.6],[-.27,-1.32],[0,-1.47]];
  line(body,trim,.11);line(body,alloy);
  rect(-.28,-1.32,.56,.26,.09,'#bd3b22');
  rect(-.28,-1.04,.56,1.13,.19,gradient(-1,0,'#80c4d1','#1a4961','#052c43'));
  line([[0,-1.05],[0,-.72]],'#fff3bd',.046);
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(sign,1);
    const wing=[[.16,-.73],[1.78,-.65],[1.96,-.52],[1.95,.02],[1.77,.12],[.25,.04],[.16,-.73]];
    line(wing,trim,.1);line(wing,gradient(-.74,.12,'#fff4c0','#ffce49','#ffa618','#ce6717'));
    line([[1.45,-.66],[1.6,-.66],[1.6,.11],[1.45,.11]],'#fff5dd');
    line([[1.62,-.66],[1.78,-.65],[1.95,-.52],[1.94,0],[1.77,.12],[1.62,.11]],'#da4222');
    line([[.5,-.12],[1.8,-.1]],'#8a551d',.033);
    for(let j=0;j<4;j++)line([[.5+j*.24,-.55],[.5+j*.24,-.13]],'#fff4b259',.028);
    circle(1.91,-.35,.055,sign<0?'#ff9271':'#aaffd8');
    ctx.restore();
  }
  rect(-.19,-.74,.38,.51,.09,'#ffdb64');
  line([[0,.39],[.13,1.08],[0,1.58],[-.13,1.08]],'#ad321e');
  line([[0,.4],[0,1.43]],'#ffe4a4',.052);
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
