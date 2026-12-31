'use strict';
const mobile=matchMedia("(max-width:820px)");
const el=id=>document.getElementById(id);
const ink='var(--ink)',green='var(--electric)',rust='var(--accent)',grid='var(--line)';
const fmt=(n,d=2)=>Number(n.toFixed(d)).toLocaleString('id-ID',{maximumFractionDigits:d});
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const line=(x,y,u,v,color=grid,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-dasharray="'+dash+'"/>';
const textAt=(x,y,t,color=ink,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+color+'">'+t+'</text>';
const curve=(pts,color,dash='',fill='none')=>'<polyline points="'+pts.join(' ')+'" fill="'+fill+'" stroke="'+color+'" stroke-width="1.8" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
function draw(svg,h,content){
 svg.setAttribute('viewBox','0 0 '+svg.clientWidth+' '+h);
 svg.innerHTML=content;
}
// All screen widths use the same sampling and grid intervals.
function graph(svg,{range,series,handle,marks=[],height=218,xTicks=4,yTicks=4}){
 if(mobile.matches)height=svg.id==='plotData'?Math.min(184,Math.max(142,Math.round(innerHeight*.22))):164;
 const [a,b,c,d]=range,w=svg.clientWidth,left=38,right=w-24,bottom=height-30;
 svg.readX=clientX=>a+(b-a)*Math.max(0,Math.min(1,(clientX-svg.getBoundingClientRect().left-left)/(right-left)));
 const X=v=>left+(right-left)*(v-a)/(b-a),Y=v=>bottom-(bottom-15)*(v-c)/(d-c);
 let html='';
 for(let i=0;i<=xTicks;i++){
  const v=a+(b-a)*i/xTicks;
  html+=line(X(v),15,X(v),bottom)+textAt(X(v),height-9,fmt(v));
 }
 for(let i=0;i<=yTicks;i++){
  const v=c+(d-c)*i/yTicks;
  html+=line(left,Y(v),right,Y(v))+textAt(left-6,Y(v)+4,fmt(v),ink,'end');
 }
 for(const [x,color] of marks)html+=line(X(x),15,X(x),bottom,color,'3 4');
 for(const [data,color,dash] of series){
  html+=curve(data.map(([x,y])=>X(x).toFixed(2)+','+Y(y).toFixed(2)),color,dash);
 }
 if(mobile.matches&&handle){
  html+='<circle cx="'+X(handle[0])+'" cy="'+Y(handle[1])+'" r="5" fill="'+green+'" stroke="white" stroke-width="1.5"/>';
 }
 draw(svg,height,html);
}
function results(values,message){
 el('metrics').innerHTML=values.map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join('');
 el('reading').textContent=message;
}
function experiment({fields,hint,touchHint,probe,modes=[],select=()=>{},render,action,reset=()=>{}}){
 const state={},inputs=el('inputs'),view=el('view'),plot=el('plotData');
 const update=()=>render(state,view,plot);
 function sync(){
  for(const key in fields)el(key).value=el(key+'Range').value=state[key];
  [...el('modes').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.mode)));
  update();
 }
 function init(){
  state.mode=0;
  for(const key in fields)state[key]=fields[key][1];
  reset(state,update,sync);sync();
 }
 for(const [key,[label,value,min,max,step,unit]] of Object.entries(fields)){
  const attrs=' min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"';
  inputs.insertAdjacentHTML('beforeend','<div class="field"><div class="line"><label for="'+key+'">'+label+'</label><input type="number" id="'+key+'"'+attrs+'><small>'+unit+'</small></div><input aria-label="'+label+' '+unit+'" type="range" id="'+key+'Range"'+attrs+'></div>');
  const input=el(key),slider=el(key+'Range');
  showInputRange(input,unit);
  slider.setAttribute('aria-describedby',key+'Bounds');
  slider.oninput=()=>{input.value=state[key]=slider.valueAsNumber;update()};
  input.onchange=()=>{
   if(input.value!=='')slider.value=input.value;
   slider.oninput();
  };
  input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
 }
 modes.forEach((title,i)=>{
  const button=document.createElement('button');
  button.textContent=title;
  button.onclick=()=>{if(state.mode!==i)select(state,i);state.mode=i;sync()};
  el('modes').append(button);
 });
 el('legend').insertAdjacentHTML('afterend','<p id="plotHint">'+hint+'</p>');
 function adjust(clientX){
  const [key,value]=probe(state,plot.readX(clientX));
  const slider=el(key+'Range');
  slider.value=value;
  slider.oninput();
  if(start?.drag){
   const unit=fields[key][5];
   el('plotHint').textContent=el(key).labels[0].textContent+' '+fmt(state[key])+(unit==='°'?unit:' '+unit);
  }
 }
 // Wait for horizontal intent so vertical swipes still scroll the page.
 let start;
 plot.onpointerdown=e=>{
  if(!mobile.matches||!e.isPrimary||e.button!==0)return;
  start={x:e.clientX,y:e.clientY,id:e.pointerId,drag:false};
  plot.setPointerCapture(e.pointerId);
 };
 plot.onpointermove=e=>{
  if(start?.id!==e.pointerId)return;
  if(!start.drag){
   const dx=Math.abs(e.clientX-start.x);
   if(dx<6||dx<Math.abs(e.clientY-start.y))return;
   start.drag=true;
   plot.dragSpan=plot.span;
   plot.classList.add('scrubbing');
  }
  adjust(e.clientX);
 };
 plot.onpointerup=e=>{
  if(start?.id!==e.pointerId)return;
  if(start.drag||Math.abs(e.clientY-start.y)<8)adjust(e.clientX);
 };
 plot.onlostpointercapture=e=>{
  if(start?.id!==e.pointerId)return;
  plot.classList.remove('scrubbing');
  el('plotHint').textContent=mobile.matches?touchHint:hint;
  if(plot.dragSpan){delete plot.dragSpan;update()}
  start=null;
 };
 plot.onclick=e=>{if(!mobile.matches)adjust(e.clientX)};
 const layout=()=>{
  el('plotHint').textContent=mobile.matches?touchHint:hint;
  update();
 };
 el('tune').onclick=()=>{action(state);sync()};
 el('reset').onclick=init;
 for(const math of document.querySelectorAll('.math'))katex.render(math.textContent,math,{displayMode:true,output:'mathml'});
 MRFormula.lab(document.querySelector('main.science-lab'));
 init();
 el('plotHint').textContent=mobile.matches?touchHint:hint;
 mobile.addEventListener('change',layout);
 let width=view.clientWidth;
 new ResizeObserver(()=>{if(width!==view.clientWidth){width=view.clientWidth;update()}}).observe(view);
}
function choices(id,labels,active,change){
 const root=el(id);
 root.replaceChildren();
 labels.forEach((title,i)=>{
  const b=document.createElement('button');
  b.textContent=title;
  b.setAttribute('aria-pressed',String(i===active));
  b.onclick=()=>{
   for(const item of root.children)item.setAttribute('aria-pressed',String(item===b));
   change(i);
  };
  root.append(b);
 });
}
function legends(axis,first,second){
 el('axis').textContent=axis;
 el('legend').innerHTML='<span style="color:var(--electric)">'+first+'</span><span style="color:var(--accent)">'+second+'</span>';
}
