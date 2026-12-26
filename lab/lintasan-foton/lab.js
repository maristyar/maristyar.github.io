'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('track'),ctx=canvas.getContext('2d');
const record='mr-photon-distance';
let best=0;
try{best=Number(localStorage.getItem(record))||0}catch{}
let mode='ready',distance=0,power=100,lane=0,x=0,rows=[],next=0,effects=[];
let w,h,unit,sky,last,frame;
const horizon=90;
function controls(){
  const direction='kiri dan kanan';
  canvas.setAttribute('aria-label','Photon Drift. Gunakan panah atau usap ke '+direction+'.');
  text('directions','Ketuk lintasan atau tekan Spasi untuk mulai. Gunakan tombol panah atau usap ke '+direction+' untuk berpindah jalur.');
  text('hint',matchMedia('(pointer:coarse)').matches?{
    ready:'Ketuk untuk mulai.',play:'Usap kiri atau kanan. Ketuk untuk jeda.',
    pause:'Ketuk untuk lanjut.',over:'Ketuk untuk main lagi.'
  }[mode]:{
    ready:'Ketuk lintasan atau tekan Spasi untuk mulai.',
    play:'Panah atau usap '+direction+'. Ketuk atau tekan Spasi untuk jeda.',
    pause:'Ketuk atau tekan Spasi untuk lanjut.',
    over:'Ketuk atau tekan Spasi untuk main lagi.'
  }[mode]);
}
controls();
let speed,stage,trail;
function seed(){
  speed=10;stage=0;
  trail=Array.from({length:30},(_,i)=>({z:(i-30)*.3,x:lanePosition((i-30)*.3,0)}));
}
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
function reset(){
  seed();distance=0;power=100;lane=x=0;effects=[];
  // Each row has a clear route, including when two gates appear.
  rows=[];
  spawn(12,-1,[1],10,40);
  spawn(34,0,[-1],20,20);
  spawn(56,1,[0],30,40);
  spawn(78,0,[1],10,30);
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
  controls();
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
// The same projected coordinates drive rendering and swept contact tests.
function geometry(){
  const length=h,breadth=w;
  const scale=length/Math.max(50,Math.min(60,length/breadth*32));
  const origin=length*.78;
  const project=(along,across)=>[across*w,along];
  const depth=z=>origin-(z-distance)*scale;
  return {length,breadth,scale,origin,project,depth};
}
const gains=[10,20,30],losses=[20,30,40];
const pick=values=>values[Math.floor(Math.random()*values.length)];
function spawn(z,boost,danger,gain=pick(gains),cost=pick(losses)){
  rows.push({z,items:[{l:boost,value:gain},...danger.map((l,i)=>({l,value:-(i?pick(losses):cost)}))]});
}
// Test the entire segment travelled relative to each object's centre, including
// lane changes starting after the row passed the centre of the photon.
function contacts(previous,previousLane){
  const {scale,breadth}=geometry();
  const start=lanePosition(previous,previousLane),end=lanePosition(distance,x);
  for(const row of rows){
    const u=(previous-row.z)*scale,du=(distance-previous)*scale;
    if(u>unit*2.4||u+du< -unit*2.4)continue;
    for(const item of row.items){
      if(item.hit)continue;
      const v=(start-lanePosition(row.z,item.l))*breadth,dv=(end-start)*breadth;
      const t=Math.max(0,Math.min(1,-(u*du+v*dv)/(du*du+dv*dv||1)));
      const along=Math.abs(u+t*du),across=Math.abs(v+t*dv);
      // A round core against the bevelled face, with a little tolerance at the tips.
      const radius=unit*(item.value>0?1.86:1.98);
      if(along*along+across*across>radius*radius)continue;
      item.hit=true;
      const before=Math.ceil(power);
      power=Math.max(0,Math.min(100,power+item.value));
      const delta=Math.ceil(power)-before;
      const label=delta===0?'Penuh':(delta>0?'+':'−')+Math.abs(delta)+'%';
      effects.push({l:item.l,z:row.z,positive:item.value>0,label,age:0});
      if(!power)return;
    }
  }
}
function advance(dt){
  const previous=distance,previousLane=x;
  speed=Math.min(10+3*stage,speed+dt*2.4);
  distance+=dt*speed;
  const passed=Math.min(5,Math.floor(distance/100));
  if(passed>stage)stage=passed;
  power=Math.max(0,power-dt*1.6);
  x+=(lane-x)*(1-Math.exp(-dt*15));
  trail.push({z:distance,x:lanePosition(distance,x)});
  while(trail.length>1&&trail[0].z<distance-9)trail.shift();
  for(const fx of effects)fx.age+=dt;
  effects=effects.filter(fx=>fx.age<.64);
  if(next-distance<horizon){
    const sides=[-1,0,1];
    const boost=sides.splice(Math.floor(Math.random()*3),1)[0];
    const loss=distance>180&&Math.random()<.42?sides:[sides[Math.floor(Math.random()*2)]];
    spawn(next,boost,loss);next+=22;
  }
  if(power>0)contacts(previous,previousLane);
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
// Paint the distant landscape only on resize. The dust moves with the pulse.
function landscape(ratio){
  const view=document.createElement('canvas');
  view.width=canvas.width;view.height=canvas.height;
  const c=view.getContext('2d');
  c.scale(ratio,ratio);
  const gradient=c.createLinearGradient(0,0,0,h);
  for(const [p,color] of [[0,'#081529'],[.4,'#112944'],[.69,'#124052'],[.86,'#1e6877'],[1,'#22465b']])gradient.addColorStop(p,color);
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  const orb=(a,b,r,fill)=>{
    c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  };
  const size=Math.min(w,h);
  let seed=13;
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  for(let i=0;i<w*h/2900;i++){
    const a=w*random(),b=h*.71*random(),r=.4+random()*.8;
    c.globalAlpha=.23+random()*.52;
    orb(a,b,r,'#eefaff');
    if(i%13===0){
      c.fillRect(a-.5,b-3,1,6);c.fillRect(a-2,b-.5,4,1);
    }
  }
  c.globalAlpha=1;
  // Ringed planet, with its near ring passing in front of the limb.
  c.save();
  c.translate(w*.626,h*.104);
  c.rotate(-.31);
  const r=size*.078;
  const planet=c.createLinearGradient(0,-r,0,r);
  planet.addColorStop(0,'#fcf4da');planet.addColorStop(.45,'#a6c9ca');planet.addColorStop(1,'#43758b');
  function ring(start){
    c.beginPath();c.ellipse(0,0,1.73*r,.27*r,0,start,start+Math.PI);
    c.strokeStyle='#e2e5faab';c.lineWidth=r*.095;c.stroke();
  }
  ring(Math.PI);orb(0,0,r,planet);
  c.save();c.clip();
  c.fillStyle='#f7e5d836';c.fillRect(-r,-.38*r,2*r,.17*r);
  c.fillRect(-r,-.11*r,2*r,.06*r);
  orb(.38*r,.62*r,1.06*r,'#11374991');
  c.restore();ring(0);c.restore();
  // Curved atmospheric limb with two distant ribbons of aurora.
  const radius=Math.max(w,h)*1.65,cy=h*.88+radius;
  const edge=c.createRadialGradient(w*.52,cy,radius-size*.018,w*.52,cy,radius+size*.15);
  edge.addColorStop(0,'#aefff5');edge.addColorStop(.16,'#33cfce8c');edge.addColorStop(1,'#0c747800');
  orb(w*.52,cy,radius+size*.15,edge);
  const surface=c.createLinearGradient(0,h*.88,0,h);
  surface.addColorStop(0,'#69cfc9');surface.addColorStop(.16,'#1c7181');surface.addColorStop(1,'#0a263d');
  orb(w*.52,cy,radius,surface);
  c.save();c.clip();
  for(let i=0;i<180;i++){
    const a=random()*w,b=h*(.88+random()*.13);
    c.fillStyle=i%4?'#bae9de26':'#fff5caa8';
    c.fillRect(a,b,random()*size*.025+1,random()*1.3+.5);
  }
  c.restore();
  for(let i=0;i<2;i++){
    const light=c.createLinearGradient(0,h*.42,0,h*.9);
    light.addColorStop(0,'#25cba900');light.addColorStop(.8,'#49efd51f');light.addColorStop(1,'#36bfcc00');
    c.beginPath();c.moveTo(0,h*(.33+i*.14));
    c.bezierCurveTo(w*.37,h*.95,w*.62,h*(.22+i*.27),w,h*.7);
    c.lineTo(w,h);c.lineTo(0,h);c.fillStyle=light;c.fill();
  }
  return view;
}
function backdrop(){
  ctx.drawImage(sky,0,0,w,h);
  for(let i=1;i<=22;i++){
    const t=(i*.618+distance*(.001+.0005*(i%3)))%1;
    const a=w*(i*.337%1),b=t*h;
    const streak=mode==='play'?speed*(.16+.14*(i%3)):1;
    line([[a,b],[a,b-streak]],'#d5faff75',1+i%3*.35);
  }
}
function item(a,b,value){
  ctx.save();ctx.translate(a,b);ctx.scale(unit,unit);
  ctx.lineJoin='round';ctx.lineCap='round';
  const gain=value>0;
  const rim=gain?
    [[0,-1.28],[1.04,-.56],[1.04,.46],[0,1.28],[-1.04,.46],[-1.04,-.56]]:
    [[-.76,-1],[.76,-1],[1.13,-.61],[1.13,.61],[.76,1],[-.76,1],[-1.13,.61],[-1.13,-.61]];
  const facets=gain?['#83ffe1','#16baaa','#008b81','#0bb29f','#37dfbf','#cefff8']:
    ['#ffbe79','#ff9150','#de512e','#ff8043','#a73424','#f26c39','#ffad5f','#ffdfac'];
  const inner=rim.map(([u,v])=>[u*.79,v*.64]);
  line(rim.map(([u,v])=>[u,v+.12]),gain?'#064956':'#692832');
  line(rim,gain?'#00695e':'#933124');
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    line([rim[i],rim[j],inner[j],inner[i]],facets[i]);
  }
  line([...rim,rim[0]],gain?'#c3fff2':'#ffe3b2',.055);
  if(gain){
    line([[-.67,-.72],[-.38,-.89],[-.51,-.58]],'white');
  }else{
    for(const side of [-1,1]){
      for(let i=-1;i<=1;i++)line([[i*.35-.06,side*.73],[i*.35+.06,side*.89]],'#84332a',.075);
    }
  }
  ctx.restore();
  ctx.save();ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+Math.max(10,unit*.78)+'px Arial,sans-serif';
  ctx.fillText((gain?'+':'−')+Math.abs(value),a,b+unit*.04,unit*1.59);
  ctx.restore();
}
function photon(a,b){
  ctx.save();
  ctx.translate(a,b);
  // Align the nose with the tangent of the guide, then bank toward the new lane.
  const {scale,breadth}=geometry();
  const slope=(lanePosition(distance+.1,x)-lanePosition(distance-.1,x))*breadth/(.2*scale);
  ctx.rotate((-Math.PI/2)+Math.atan(slope)*.65+(lane-x)*.24);
  ctx.scale(unit,unit);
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
function draw(){
  if(!w||!h)return;
  backdrop();
  const {length,scale,origin,project,depth}=geometry();
  ctx.lineCap='round';ctx.lineJoin='round';
  for(let l=-1;l<=1;l++){
    const rail=[];
    for(let u=-4;u<=length+10;u+=7)rail.push(project(u,lanePosition(distance+(origin-u)/scale,l)));
    const active=l===lane;
    line(rail,'#16254670',unit*.62);
    line(rail,active?'#8affea':'#c3deea9c',unit*.49);
    line(rail,active?'#007e7b':'#466782',unit*.34);
    line(rail,active?'#edfff9':'#c1e1eb',active?2.3:1.25);
    for(let z=Math.floor((distance-16)/6)*6;z<distance+60;z+=6){
      const u=depth(z);
      if(u<0||u>length)continue;
      const v=lanePosition(z,l);
      const [a,b]=project(u,v);
      ctx.save();ctx.translate(a,b);ctx.rotate(-Math.PI/2);
      const k=unit*.18;
      line([[-k,-k],[0,0],[-k,k]],active?'white':'#e6faffb0',1.5);
      ctx.restore();
    }
  }
  for(const row of rows){
    const u=depth(row.z);
    if(u< -2*unit||u>length+2*unit)continue;
    for(const obj of row.items)if(!obj.hit)item(...project(u,lanePosition(row.z,obj.l)),obj.value);
  }
  const [a,b]=project(origin,lanePosition(distance,x));
  for(let i=1;i<trail.length;i++){
    const q=trail[i-1],p=trail[i],k=1-(distance-p.z)/9;
    const segment=[project(depth(q.z),q.x),project(depth(p.z),p.x)];
    line(segment,'rgba(35,255,209,'+k*.42+')',unit*.97*k);
    for(const side of [-1,1]){
      const off=side*unit*.41*k;
      line(segment.map(([u,v])=>[u+off,v]),'rgba(99,255,225,'+k+')',unit*.12*k);
    }
    line(segment,'rgba(227,255,252,'+k+')',unit*.21*k);
  }
  photon(a,b);
  for(const fx of effects){
    const [u,v]=project(origin,lanePosition(fx.z,fx.l));
    ctx.save();
    const t=Math.min(1,fx.age/.36);
    ctx.globalAlpha=1-t;
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4,dist=unit*(1+1.5*t);
      circle(u+Math.cos(angle)*dist,v+Math.sin(angle)*dist,unit*.13,fx.positive?'#8affee':'#ff9c66');
    }
    ctx.globalAlpha=Math.min(1,(.64-fx.age)*5);
    ctx.font='bold 15px Arial,sans-serif';ctx.textAlign='center';
    const y=Math.max(20,v-unit*1.5-14*t);
    ctx.fillStyle='#112942';ctx.beginPath();ctx.roundRect(u-29,y-16,58,22,7);ctx.fill();
    ctx.fillStyle=fx.positive?'#96fff0':'#ffba94';ctx.fillText(fx.label,u,y);
    ctx.restore();
  }
}
function resize(){
  const ratio=Math.min(2,devicePixelRatio||1);
  w=canvas.clientWidth;h=canvas.clientHeight;
  if(!w||!h)return;
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  unit=Math.min(h*.069,w*.057,29);
  sky=landscape(ratio);
  draw();
}
new ResizeObserver(resize).observe(canvas);
bindRunner(canvas,()=>true,steer,toggle);
function pause(){if(mode==='play')setMode('pause')}
$('concept').onclick=()=>{pause();$('theory').showModal()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
reset();canvas.dataset.state=mode;meters();
})();
