'use strict';
const by=id=>document.getElementById(id),svg=by('instrument');
const sea='#006b68',fire='#b04625',dark='#12343d',mist='#e4f2ef',rule='#d6e4e1';
const fmt=(x,n=2)=>Number(x.toFixed(n)).toLocaleString('id-ID',{maximumFractionDigits:n});
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const line=(d,c=sea,w=2,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
const plot=(n,fn,c,w,dash)=>line('M'+times(n+1,i=>fn(i/n).join(' ')+' '),c,w,dash);
const dot=(x,y,r=5,c=sea)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const box=(x,y,w,h,c=mist,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
const label=(x,y,t,c=dark,align='start',size=19)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" font-size="'+size+'" fill="'+c+'">'+t+'</text>';
const marker=(x,y)=>dot(x,y,14,'#ffffff')+dot(x,y,10,fire)+dot(x,y,3,'white');
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const range=(key,title,min,max,step,unit)=>({key,title,min,max,step,unit});
const choices=(key,items)=>({key,items});
function discover({initial,steps,draw,drag,animate}){
 let i=0,state,step,controls,asked=false;
 const history=[],names=['Amati','Temukan','Buktikan','Periksa','Eksplorasi bebas'];
 const forward=by('next'),back=by('back'),params=by('params');
 const value=f=>typeof f==='function'?f(state,i):f;
 function update(){
  const [art,caption,description=caption]=draw(state,i);
  svg.innerHTML=art;
  if(animate)animate(state,0,i);
  by('caption').textContent=caption;
  svg.setAttribute('aria-label',description);
  for(const c of controls){
   const v=state[c.key];
   if(c.items)c.nodes.forEach((b,j)=>b.setAttribute('aria-pressed',String(c.items[j][0]===v)));
   else{
    c.input.value=v;
    const text=typeof c.unit==='function'?c.unit(v):fmt(v,3)+' '+c.unit;
    c.output.textContent=text;
    c.input.setAttribute('aria-valuetext',text);
   }
  }
  const ok=!step.goal||step.goal(state);
  by('equation').textContent=value(step.formula)||'';
  by('finding').textContent=(asked&&!ok&&step.hint?value(step.hint):value(step.note))||'';
  forward.textContent=i===4?'Mulai lagi':ok?(i===3?'Eksplorasi bebas':'Lanjut'):asked?'Tutup petunjuk':'Petunjuk';
  forward.classList.toggle('ready',ok);
 }
 function change(key,v){
  if(v===state[key])return;
  state[key]=v;asked=false;update();
 }
 function enter(n,restore=false){
  i=n;step=steps[n];asked=false;
  state=restore?history[n]:{...(n?state:initial),...value(step.set)};
  by('task').textContent=value(step.task);
  by('progress').textContent=i===4?names[i]:names[i]+' — '+(i+1)+' dari 4';
  back.hidden=!i;by('reset').hidden=i===4;
  svg.onkeydown=null;
  svg.removeAttribute('tabindex');
  if(step.keys){
   svg.setAttribute('tabindex','0');
   svg.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();Object.assign(state,step.keys(e.key,state));update();
   }
  }
  svg.classList.toggle('active',!!drag&&!!step.touch);
  params.replaceChildren();
  controls=value(step.controls)||[];
  for(const c of controls){
   if(c.items){
    const row=document.createElement('div');row.className='options';
    c.nodes=c.items.map(([v,text])=>{
     const b=document.createElement('button');b.textContent=text;
     b.onclick=()=>change(c.key,v);row.append(b);return b;
    });params.append(row);
   }else{
    const row=document.createElement('label');
    row.innerHTML='<span>'+c.title+'</span><output></output><input type="range">';
    c.input=row.querySelector('input');c.output=row.querySelector('output');
    Object.assign(c.input,{id:'input-'+c.key,min:c.min,max:c.max,step:c.step});
    row.htmlFor=c.input.id;
    c.input.oninput=()=>change(c.key,c.input.valueAsNumber);
    params.append(row);
   }
  }
  update();
 }
 forward.onclick=()=>{
  if(step.goal&&!step.goal(state)){asked=!asked;update();return}
  history[i]={...state};enter((i+1)%steps.length);
  by('task').focus({preventScroll:true});
 };
 back.onclick=()=>{if(i){enter(i-1,true);by('task').focus({preventScroll:true})}};
 by('reset').onclick=()=>{enter(0);by('task').focus({preventScroll:true})};
 by('concept').onclick=()=>by('theory').showModal();
 function move(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const pair=drag(p.x,p.y,state,i,e.type);
  if(!pair)return;
  if(!Array.isArray(pair)){Object.assign(state,pair);update();return}
  const [key,v]=pair,c=controls.find(c=>c.key===key);
  if(!c)return;
  if(c.items){if(c.items.some(item=>item[0]===v))change(key,v)}
  else{c.input.value=v;change(key,c.input.valueAsNumber)}
 }
 svg.onpointerdown=e=>{
  if(!step.touch||!e.isPrimary)return;
  svg.setPointerCapture(e.pointerId);move(e)
 };
 svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))move(e)};
 svg.onpointerup=e=>{if(step.touch&&svg.hasPointerCapture(e.pointerId))move(e)};
 svg.onpointercancel=()=>update();
 enter(0);
 if(animate){
  let last=0;
  function tick(t){
   if(!document.hidden&&!by('theory').open)animate(state,Math.min(.06,(t-last)/1000),i);
   last=t;requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 }
}
