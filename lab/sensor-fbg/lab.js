'use strict';
// Synthetic shifts in pm. The reference follows only temperature.
const cases=[[4,0],[0,50],[3,25],[-5,50],[6,-50],[-8,-25],[9,75],[-6,100],[12,-75],[-11,125]];
let temperature,strain;
function begin(){
  svg.classList.add('spectrum');
  temperature=range('Suhu ΔT',-12,12,0,1,' °C',draw);
  strain=range('Regangan',-125,125,0,5,' µε',draw);
  draw();
}
function peaks(t,e){return [10*t,10*t+Math.round(1.2*e)]}
function draw(){
  const target=peaks(...cases[level]);
  const actual=peaks(temperature.valueAsNumber,strain.valueAsNumber);
  const errors=actual.map((x,i)=>Math.abs(target[i]-x));
  const win=errors.every(x=>x===0);
  const x=v=>300+v*.94;
  function peak(center,base,color,dash){
    const points=Array.from({length:281},(_,i)=>{
      const shift=2*i-280;
      return [x(shift),base-76*Math.exp(-.5*((shift-center)/13)**2)];
    });
    return line(points,color,dash?4:6,dash);
  }
  const labels=['Acuan','Sensor'];
  svg.setAttribute('aria-label',labels.map((s,i)=>s+' '+actual[i]+' pm, target '+target[i]+' pm').join('. '));
  svg.innerHTML='<g font-size="24" fill="var(--ink)">'+
    [-200,-100,0,100,200].map(v=>'<path stroke="var(--line)" stroke-width="2" d="M'+x(v)+' 50V312"/><text x="'+x(v)+'" y="345" text-anchor="middle">'+v+'</text>').join('')+
    labels.map((name,i)=>{
      const base=146+i*157;
      return '<text x="24" y="'+(base-110)+'" font-weight="600">'+name+'</text>'+
        '<text x="576" y="'+(base-110)+'" text-anchor="end" fill="var(--accent)">Target '+target[i]+' pm</text>'+
        peak(actual[i],base,'var(--electric)','')+peak(target[i],base,'var(--accent)','9 8');
    }).join('')+'</g>';
  $('tip').textContent=errors[0]?'Bagi pergeseran acuan dengan 10 untuk mencari ΔT.':'Kurangi target sensor dengan target acuan, lalu bagi 1,2.';
  result(errors[0]+' pm',errors[1]+' pm',win?'Kedua puncak tepat.':errors[0]?'Cocokkan puncak acuan dengan mengubah suhu.':'Suhu tepat. Atur regangan hingga galat sensor nol.',win);
}
start();
