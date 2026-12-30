'use strict';
const Diplexer=(()=>{
 // BPM 2D, artikel diplexer. Celah 2,50–5,50 µm, langkah 0,25 µm.
 const samples=[[903,705],[1003,768],[1115,838],[1256,922],[1421,1016],
  [1573,1107],[1764,1210],[1931,1303],[2237,1463],[2465,1592],
  [2783,1746],[3049,1879],[3520,2105]];
 const mix=(a,b,t)=>a+(b-a)*t;
 const dispersion=nm=>(nm-1310)/240;
 // Fundamental even TE mode of an isolated symmetric slab.
 // Only relative changes of its weak-coupling coefficient are used.
 function slab(width,gap,nm){
  const a=width/2,k=2000*Math.PI/nm,n=mix(1.4468,1.444,dispersion(nm));
  const V=k*a*Math.sqrt((n+.005)**2-n*n);
  let lo=0,hi=Math.min(V,Math.PI/2);
  for(let i=0;i<32;i++){
   const u=(lo+hi)/2;
   if(u<V*Math.cos(u))lo=u;else hi=u;
  }
  const u=(lo+hi)/2,q=V*Math.sin(u),beta=Math.hypot(k*n,q/a);
  return u*u*q*q*Math.exp(-q*gap/a)/(beta*a*a*(1+q)*V*V);
 }
 function coupling({width,gap},nm){
  const ix=(gap-2.5)*4,i=Math.min(11,Math.floor(ix));
  const anchors=samples[i].map((v,j)=>mix(v,samples[i+1][j],ix-i)*slab(5,gap,j?1550:1310));
  return mix(...anchors,dispersion(nm))/slab(width,gap,nm);
 }
 const total=p=>p.length+(p.bends?4000:0);
 // Smooth cumulative equivalent length through a 1500 µm transition.
 function progress(t){
  t=Math.max(0,Math.min(1,t));
  return t-Math.sin(Math.PI*t)/Math.PI;
 }
 function channel(p,nm){
  const L0=coupling(p,nm),extra=p.bends?mix(581,657,dispersion(nm)):0;
  const size=total(p);
  function effective(z){
   if(!p.bends)return z;
   if(z<2000)return extra/2*progress((z-500)/1500);
   if(z<=2000+p.length)return extra/2+z-2000;
   return p.length+extra*(1-progress((size-z-500)/1500)/2);
  }
  const cross=z=>Math.sin(Math.PI*effective(z)/(2*L0))**2;
  return {L0,extra,cross,out:cross(size)};
 }
 const score=(a,b)=>Math.min(1-a,b);
 function tune(p){
  const a=channel(p,p.first),b=channel(p,p.second);
  let length=0,best=-1;
  for(let l=500;l<=8000;l++){
   const power=c=>Math.sin(Math.PI*(l+c.extra)/(2*c.L0))**2;
   const value=score(power(a),power(b));
   if(value>best){best=value;length=l}
  }
  return length;
 }
 return {channel,total,tune};
})();
if(typeof module!=='undefined')module.exports=Diplexer;
