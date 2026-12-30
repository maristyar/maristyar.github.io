'use strict';
const rad=Math.PI/180;
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
function arrayResponse({count,spacing,freq,steer,source,speed=1500,mode=0}){
 const wavelength=speed/freq,d=spacing/100,ratio=d/wavelength;
 const radius=d/(2*Math.sin(Math.PI/count));
 const points=Array.from({length:count},(_,i)=>{
  const angle=2*Math.PI*i/count;
  return mode?[radius*Math.cos(angle),radius*Math.sin(angle)]:[(i-(count-1)/2)*d,0];
 });
 const k=2*Math.PI/wavelength;
 function vector(angle,distance=Infinity){
  const a=angle*rad;
  const phases=points.map(([x,y])=>k*(Number.isFinite(distance)?
   distance-Math.hypot(distance*Math.sin(a)-x,distance*Math.cos(a)-y):
   x*Math.sin(a)+y*Math.cos(a)));
  return phases.map(Math.cos).concat(phases.map(Math.sin));
 }
 const look=vector(steer);
 const quadrature=v=>v.slice(count).map(t=>-t).concat(v.slice(0,count));
 const shifted=quadrature(look);
 function amplitude(angle){
  const v=vector(angle);
  return Math.min(1,Math.hypot(dot(look,v),dot(shifted,v))/count);
 }
 const gain=a=>20*Math.log10(amplitude(a));
 return {wavelength,points,vector,quadrature,amplitude,gain,level:gain(source),
  delay:d*Math.sin(steer*rad)/speed,alias:!mode&&ratio*(1+Math.abs(Math.sin(steer*rad)))>=1-1e-12};
}
// A complex Hermitian matrix is stored as [Re -Im; Im Re].
function estimate(p,array){
 const {vector,quadrature}=array,n=p.count,m=2*n;
 const matrix=()=>Array.from({length:m},()=>new Float64Array(m));
 const R=matrix(),L=matrix(),signal=vector(p.source,p.distance);
 let seed=739;
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296-.5)*Math.sqrt(6);
 const sigma=10**(-p.snr/20),snapshots=96;
 for(let t=0;t<snapshots;t++){
  const v=signal.map(x=>x+sigma*random());
  const q=quadrature(v);
  for(let i=0;i<m;i++)for(let j=0;j<=i;j++)R[i][j]+=(v[i]*v[j]+q[i]*q[j])/snapshots;
 }
 // Diagonal loading and Cholesky factorization for Capon's spectrum.
 for(let i=0;i<m;i++){
  R[i][i]+=.001*(1+sigma*sigma);
  for(let j=0;j<=i;j++){
   R[j][i]=R[i][j];
   let s=R[i][j];
   for(let a=0;a<j;a++)s-=L[i][a]*L[j][a];
   L[i][j]=i===j?Math.sqrt(s):s/L[j][j];
  }
 }
 // One source: project out the principal eigenvector and its quadrature.
 let u=Array.from({length:m},(_,i)=>+(i===0));
 for(let t=0;t<40;t++){
  const v=R.map(row=>dot(row,u)),norm=Math.hypot(...v);
  u=v.map(x=>x/norm);
 }
 const q=quadrature(u),y=new Float64Array(m);
 const traces=[[],[],[]];
 for(let step=0;step<=720;step++){
  const angle=step/4-90,v=vector(angle);
  let power=0;
  for(let i=0;i<m;i++){
   power+=v[i]*dot(R[i],v);
   let s=v[i];
   for(let j=0;j<i;j++)s-=L[i][j]*y[j];
   y[i]=s/L[i][i];
  }
  traces[0].push(power/(n*n));
  traces[1].push(1/dot(y,y));
  traces[2].push(1/Math.max(1e-12,n-dot(v,u)**2-dot(v,q)**2));
 }
 return traces.map(values=>{
  const peak=Math.max(...values),angle=values.indexOf(peak)/4-90;
  return {angle,error:Math.abs(angle-p.source),series:values.map((v,i)=>[i/4-90,Math.max(-60,10*Math.log10(v/peak))])};
 });
}
function waves(p,array){
 const svg=el('waves'),w=svg.clientWidth,x=w/2,y=156;
 const range=88+48*Math.log(p.distance/5)/Math.log(100);
 const sx=x+Math.sin(p.source*rad)*Math.min(x-14,range),sy=y-Math.cos(p.source*rad)*range;
 const spread=Math.max(...array.points.map(v=>Math.hypot(...v)));
 const scale=Math.min((x-18)/spread,44/spread,260);
 const pitch=Math.min(55,Math.max(10,array.wavelength*100));
 let html='<g fill="none" stroke="'+green+'" opacity=".35">';
 for(let r=pitch;r<w+210;r+=pitch)html+='<circle cx="'+sx+'" cy="'+sy+'" r="'+r+'"><animate attributeName="r" from="'+r+'" to="'+(r+pitch)+'" dur="1.6s" repeatCount="indefinite"/></circle>';
 html+='</g>'+line(sx,sy,x,y,rust,'4 4')+'<circle cx="'+sx+'" cy="'+sy+'" r="5" fill="'+rust+'"/>';
 for(const [a,b] of array.points)html+='<circle cx="'+(x+a*scale)+'" cy="'+(y-b*scale)+'" r="3.4" fill="'+ink+'"/>';
 draw(svg,212,html);
 if(!p.playing)svg.pauseAnimations();else svg.unpauseAnimations();
 el('motion').textContent=p.playing?'Jeda':'Putar';
}
function polar(p,array,view){
 const w=view.clientWidth,x=w/2,r=Math.min(152,x-28),y=r+29;
 const point=(a,b)=>[x+b*Math.sin(a*rad),y-b*Math.cos(a*rad)];
 let html='';
 for(const ratio of [.25,.5,.75,1])html+=curve(seq(181,i=>point(i-90,r*ratio)),grid);
 for(const a of [-90,-45,0,45,90]){
  html+=line(x,y,...point(a,r));
  html+=textAt(...point(a,r+14),a+'°');
 }
 html+=curve([[x,y],...seq(721,i=>point(i/4-90,r*array.amplitude(i/4-90))),[x,y]],green,'','rgba(0,107,104,.10)');
 html+=line(x,y,...point(p.steer,r),green)+line(x,y,...point(p.source,r),rust,'5 3');
 const [sx,sy]=point(p.source,r);
 html+='<circle cx="'+sx+'" cy="'+sy+'" r="4.5" fill="'+rust+'"/>';
 draw(view,y+18,html);
}
function renderBeam(p,view,plot){
 const array=arrayResponse(p);
 const {wavelength,level,alias}=array;
 const key=[p.count,p.spacing,p.mode,p.speed,p.source,p.freq,p.snr,p.distance].join();
 if(p.key!==key||p.w!==view.clientWidth){
  p.w=view.clientWidth;
  p.key=key;
  p.estimates=estimate(p,array);
  waves(p,array);
 }
 polar(p,array,view);
 const names=['Delay-and-Sum','MVDR','MUSIC'];
 const colors=[green,rust,ink],dash=['','6 3','2 4'];
 graph(plot,{range:[-90,90,-60,0],handle:[p.steer,0],marks:[[p.steer,green],[p.source,rust]],series:p.estimates.map((s,i)=>[s.series,colors[i],dash[i]])});
 el('axis').textContent='Daya relatif (dB) · Sudut (°)';
 el('legend').innerHTML=names.map((name,i)=>'<span style="color:'+colors[i]+'">'+name+'</span>').join('');
 el('direction').innerHTML=p.estimates.map((s,i)=>'<tr><td>'+names[i]+'</td><td>'+fmt(s.angle)+'</td><td>'+fmt(s.error)+'</td></tr>').join('');
 el('liveValue').textContent='Fokus '+p.steer+'°';
 const aperture=2*Math.max(...array.points.map(v=>Math.hypot(...v)));
 results([['Panjang gelombang',fmt(wavelength*100,2)+' cm'],['Jarak sumber',fmt(p.distance)+' m'],['Respons fokus',level<-100?' < −100 dB':fmt(level,1)+' dB']],
 'Arah sumber '+p.source+'°. '+(alias?'Ada puncak tambahan dengan respons sama kuat. ':'')+
 (p.spacing/100>wavelength/2?'Jarak antarsensor melebihi setengah panjang gelombang. ':'')+
 (p.distance<2*aperture**2/wavelength?'Sumber dekat dengan larik sehingga model gelombang bidang dapat menghasilkan galat arah.':'Fokus manual mengubah pola polar. Estimasi arah dihitung dari data sensor.'));
}
if(typeof module!=='undefined')module.exports=Object.assign(arrayResponse,{estimate});
else experiment({
 fields:{
  count:['Hidrofon',8,3,24,1,''],
  spacing:['Jarak sensor',7.5,1,30,.1,'cm'],
  freq:['Frekuensi',10000,1000,20000,100,'Hz'],
  source:['Arah sumber',30,-90,90,1,'°'],
  steer:['Fokus',10,-90,90,1,'°'],
  distance:['Jarak sumber',50,5,500,1,'m'],
  speed:['Cepat rambat',1500,1400,1600,1,'m/s'],
  snr:['SNR',10,-20,40,1,'dB']
 },
 modes:['Linear','Circular'],
 reset:p=>{
  p.playing=false;p.key=null;
  el('motion').onclick=()=>{
   p.playing=!p.playing;
   if(p.playing)el('waves').unpauseAnimations();else el('waves').pauseAnimations();
   el('motion').textContent=p.playing?'Jeda':'Putar';
  };
 },
 touchHint:'Geser garis untuk mengatur fokus.',
 hint:'Ketuk grafik untuk mengubah arah fokus.',
 probe:(p,a)=>['steer',a],
 action:p=>p.steer=p.source,render:renderBeam
});
