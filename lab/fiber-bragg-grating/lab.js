'use strict';
// Uniform, lossless grating. All optical lengths are converted to nm.
function bragg({index,period,length,strain,temp,modulation}){
 const base=2*index*period,ks=base*.00078,kt=base*.0065;
 const mechanical=ks*strain,thermal=kt*(temp-20),shift=mechanical+thermal;
 const peak=base+shift/1000,L=length*1e6,k=Math.PI*modulation*1e-4/peak;
 function reflect(lambda){
  const delta=2*Math.PI*index*(1/lambda-1/peak);
  const q=k*k-delta*delta,z=Math.sqrt(Math.abs(q))*L;
  const u=k*L*(z<1e-8?1:(q>0?Math.sinh(z):Math.sin(z))/z);
  return u*u/(1+u*u);
 }
 return {base,ks,kt,mechanical,thermal,shift,peak,reflect,raw:shift/ks};
}
function transmission(sensors,lambda){
 return sensors.reduce((power,s)=>power*(1-s.reflect(lambda)),1);
}
const fields={
 period:['Periode kisi',535,520,550,.01,'nm'],
 index:['Indeks efektif',1.4486,1.43,1.47,.0001,''],
 length:['Panjang kisi',10,2,25,.5,'mm'],
 modulation:['Modulasi',1,.1,3,.1,'×10⁻⁴'],
 strain:['Regangan',350,-1500,1500,1,'µε'],
 temp:['Suhu',35,-20,100,1,'°C']
};
function setupFBG(p,update,sync){
 p.active=0;p.count=1;
 p.bank=seq(5,i=>({...Object.fromEntries(Object.keys(fields).map(k=>[k,p[k]])),period:535+i*1.04}));
 function activate(i){
  p.active=i;
  Object.assign(p,p.bank[i]);
  sync();
 }
 function list(){
  choices('sensorPick',seq(p.count,i=>i+1),p.active,activate);
 }
 choices('wdm',['1','2','3','4','5'],0,i=>{
  p.count=i+1;
  activate(Math.min(p.active,i));list();
 });
 list();
}
function renderFBG(p,view,plot){
 for(const k in fields)p.bank[p.active][k]=p[k];
 const sensors=p.bank.slice(0,p.count).map(bragg);
 const current=sensors[p.active],{shift,peak,thermal,ks,raw,base}=current;
 const w=view.clientWidth,dx=(w-70)/p.count;
 let svg=textAt(w/2,24,'FBG '+(p.active+1)+'  ·  '+fmt(peak,3)+' nm',green)+
 '<rect x="12" y="58" width="'+(w-24)+'" height="46" rx="6" fill="#edf5f4" stroke="'+grid+'"/>'+
 '<rect x="12" y="72" width="'+(w-24)+'" height="18" fill="#d4e8e5"/>';
 sensors.forEach((s,i)=>{
  const x=35+(i+.5)*dx,c=p.active===i?green:ink;
  const gap=Math.min(dx*.065,11)*(1+p.bank[i].strain*.00013)*p.bank[i].period/535;
  const n=Math.min(6,Math.round(2+p.bank[i].length/6));
  for(let j=-n;j<=n;j++)svg+=line(x+j*gap,69,x+j*gap,93,c);
  svg+=textAt(x,49,'#'+(i+1),c);
 });
 svg+=curve([[14,78],[31,78],[25,73]],green)+curve([[31,86],[14,86],[20,91]],rust)+
 curve([[w-31,81],[w-14,81],[w-20,76]],green)+textAt(12,126,'Pantulan',rust,'start')+textAt(w-12,126,'Transmisi',green,'end');
 draw(view,144,svg);
 const lo=Math.min(...sensors.map(s=>Math.min(s.peak,s.base)));
 const hi=Math.max(...sensors.map(s=>Math.max(s.peak,s.base)));
 const center=Math.round((lo+hi)/2),span=Math.max(1,Math.ceil((hi-lo)/2+1));
 const [origin,radius]=plot.dragSpan??[center,span];
 plot.span=[origin,radius];p.origin=origin;
 // Include the exact peak of every grating even for widely separated channels.
 const xs=seq(1201,i=>origin+radius*(i/600-1)).concat(sensors.map(s=>s.peak)).sort((a,b)=>a-b);
 const data=xs.map(x=>[x-origin,100*transmission(sensors,x)]);
 const power=100*(1-transmission(sensors,peak));
 graph(plot,{range:[-radius,radius,0,100],handle:[peak-origin,power],marks:[[base-origin,ink]],
  series:[ [data.map(([x,y])=>[x,100-y]),green],[data,rust,'5 4'] ]});
 legends('Daya (%) · Selisih dari '+fmt(origin)+' nm','Refleksi','Transmisi');
 el('tune').textContent=p.mode?'Tanpa kompensasi':'Kompensasi suhu';
 const estimate=p.mode?(shift-thermal)/ks:raw;
 el('liveValue').textContent=fmt(estimate,1)+' µε';
 el('sensitivity').innerHTML=sensors.map((s,i)=>'<tr class="'+(i===p.active?'current':'')+'"><td>'+(i+1)+'</td><td>'+fmt(s.peak,3)+'</td><td>'+fmt(s.ks,4)+'</td><td>'+fmt(s.kt,3)+'</td></tr>').join('');
 const overlap=sensors.some((s,i)=>sensors.some((t,j)=>i!==j&&t.reflect(s.peak)>.1*t.reflect(t.peak)));
 results([['Pergeseran puncak',fmt(shift,1)+' pm'],['Pengaruh suhu',fmt(thermal,1)+' pm'],['Regangan terbaca',fmt(estimate,1)+' µε']],
 'FBG '+(p.active+1)+' memiliki acuan '+fmt(base,4)+' nm. '+(p.mode?'Kompensasi suhu aktif.':'Galat termal '+fmt(Math.abs(raw-p.strain),1)+' µε.')+
 (overlap?' Puncak kanal saling tumpang tindih. Perbesar selisih periode kisi.':''));
}
if(typeof module!=='undefined')module.exports=Object.assign(bragg,{transmission});
else experiment({fields,reset:setupFBG,
 touchHint:'Geser puncak untuk mengatur regangan.',
 hint:'Ketuk grafik untuk menggeser puncak sensor aktif.',
 probe:(p,x)=>{const s=bragg(p);return ['strain',((x+p.origin-s.base)*1000-s.thermal)/s.ks]},
 action:p=>p.mode=1-p.mode,render:renderFBG
});
