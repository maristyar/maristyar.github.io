'use strict';
const $=id=>document.getElementById(id);
const fmt=(v,n=2)=>v.toFixed(n).replace('.',',');
const sum=a=>a.reduce((x,y)=>x+y,0);
const mean=a=>sum(a)/a.length;
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const dot=(x,y)=>sum(x.map((v,i)=>v*y[i]));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const colors=['#006b68','#b5492e','#34599c','#855083'];
function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function gaussian(r){return Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r())}
function setup(refresh,reset){
 for(const x of document.querySelectorAll('main input[type=range]')){
  x.oninput=()=>{readouts();refresh(x.id)};
 }
 for(const group of document.querySelectorAll('.lab-choice')){
  group.onclick=e=>{
   const button=e.target.closest('button');if(!button)return;
   for(const b of group.children)b.setAttribute('aria-pressed',b===button);
   refresh(group.id);
  };
 }
 function readouts(){
  document.querySelectorAll('main input[type=range]').forEach(x=>{
   $(x.id+'Out').textContent=x.value.replace('.',',')+(x.dataset.unit||'');
  });
 }
 $('reset').onclick=()=>{
  document.querySelectorAll('main input').forEach(x=>x.value=x.defaultValue);
  document.querySelectorAll('.lab-choice').forEach(g=>[...g.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===Number(g.dataset.default||0))));
  readouts();reset();refresh('reset');
 };
 document.querySelectorAll('.math').forEach(x=>katex.render(x.textContent,x,{displayMode:true,output:'mathml'}));
 MRFormula.lab(document.querySelector('.ml'));
 readouts();refresh('reset');
 new ResizeObserver(()=>refresh('resize')).observe($('chart'));
}
function selected(id){return [...$(id).children].findIndex(b=>b.getAttribute('aria-pressed')==='true')}
function graph(id,xmin,xmax,ymin,ymax){
 const el=$(id),w=el.clientWidth,h=el.clientHeight,c=el.getContext('2d');
 el.width=2*w;el.height=2*h;c.scale(2,2);
 c.font='12px sans-serif';
 const fit=el.hasAttribute('data-fit-axes')&&matchMedia('(max-width:820px)').matches;
 const left=fit?Math.ceil(c.measureText(ymax).width)+7:44;
 const right=w-(fit?Math.ceil(c.measureText(xmax).width/2)+1:17),top=14,bottom=h-26;
 const X=x=>left+(x-xmin)/(xmax-xmin)*(right-left);
 const Y=y=>bottom-(y-ymin)/(ymax-ymin)*(bottom-top);
 function point(e){
  const r=el.getBoundingClientRect();
  return [xmin+clamp((e.clientX-r.left-left)/(right-left),0,1)*(xmax-xmin),
   ymin+clamp((bottom-e.clientY+r.top)/(bottom-top),0,1)*(ymax-ymin)];
 }
 function line(points,color,width=1,dash=[]){
  c.beginPath();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;
  for(const [x,y] of points)c.lineTo(X(x),Y(y));
  c.stroke();c.setLineDash([]);
 }
 function mark(x,y,color,r=3,ring=false){
  c.beginPath();c.arc(X(x),Y(y),r,0,2*Math.PI);
  c.fillStyle=color;c.strokeStyle=color;c.lineWidth=1.6;
  if(ring)c.stroke();else c.fill();
 }
 c.fillStyle='#526971';
 for(let i=0;i<=4;i++){
  const x=xmin+i*(xmax-xmin)/4,y=ymin+i*(ymax-ymin)/4;
  line([[xmin,y],[xmax,y]],'#d6e5e4');
  c.textAlign='right';c.fillText(String(+y.toFixed(2)).replace('.',','),left-6,Y(y)+4);
  c.textAlign='center';c.fillText(String(+x.toFixed(2)).replace('.',','),X(x),h-5);
 }
 c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
 return {el,c,point,line,mark,X,Y};
}
function interact(id,action){
 const el=$(id);
 let pointer=null;
 el.onpointerdown=e=>{
  if(e.button!==0||pointer!==null)return;
  pointer=e.pointerId;el.setPointerCapture(pointer);action(e,true);
 };
 el.onpointermove=e=>{if(pointer===e.pointerId)action(e,false)};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>pointer=null;
}

function chartKeys(move){
 const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
 $('chart').addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const delta=directions[e.key];
  if(!delta&&!['Enter','Escape','PageUp','PageDown'].includes(e.key))return;
  if(e.repeat&&e.key==='Enter')return;
  const [dx,dy]=delta||[0,0];
  if(move(e.key,dx,dy,e.shiftKey?5:1)!==false)e.preventDefault();
 });
}
