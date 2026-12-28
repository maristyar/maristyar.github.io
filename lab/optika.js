'use strict';
// A model supplies a primary variable, a secondary setting and one physical response.
const fmt=science.format;
const teal='var(--electric)',rust='var(--accent)',ink='var(--ink)',soft='#dcefeb';
const path=(d,color=teal,width=2,dash='')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
const rect=(x,y,w,h,color=soft,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'" rx="'+r+'"/>';
const circle=(x,y,r,color=rust)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';
const text=(x,y,t,color=ink,anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-size="14" text-anchor="'+anchor+'" fill="'+color+'">'+t+'</text>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
let lab,control,secondary,variant=0,goal;
function lessonModel(p){
  const model=lab.model(p,variant);
  return {...lab.main,...model,title:lab.title,fn:x=>model.calculate(x)};
}
function switcher(parent,update){
  if(!lab.variants)return;
  const bar=document.createElement('div');
  bar.className='views variant';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label',lab.variantTitle);
  lab.variants.forEach((name,i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.setAttribute('aria-pressed',variant===i);
    button.onclick=()=>{
      variant=i;
      for(const item of bar.children)item.setAttribute('aria-pressed',item===button);
      update();
    };
    bar.append(button);
  });
  parent.append(bar);
}
function instrument(config){
  lab=config;
  lab.title=document.querySelector('main > p').textContent;
  if(!science.learning){start();return}
  const scene=document.createElementNS('http://www.w3.org/2000/svg','svg');
  scene.setAttribute('viewBox','0 0 360 132');
  scene.setAttribute('role','img');
  scene.classList.add('apparatus');
  function setup(){
    const model=lessonModel(lab.extra.start);
    model.onChange=(v,out)=>{
      scene.innerHTML=model.scene(v,out);
      scene.setAttribute('aria-label',model.insight(v,out));
    };
    return model;
  }
  const update=science.lesson(setup());
  const plot=document.querySelector('.lesson .plot');
  plot.prepend(scene);
  const tools=document.createElement('div');
  tools.className='plot-tools';
  plot.before(tools);
  const toggle=document.createElement('button');
  toggle.className='plot-switch';
  toggle.textContent='Lihat grafik';
  toggle.onclick=()=>{
    const show=plot.classList.toggle('show-curve');
    toggle.textContent=show?'Lihat model':'Lihat grafik';
  };
  switcher(tools,()=>update(setup()));
  tools.append(toggle);
}
function makeSlider(o,value){
  return range(o.variable,o.min,o.max,value,o.step,o.unit?' '+o.unit:'',draw);
}
function begin(){
  const [target,p]=lab.tasks[level];
  variant=freeStudy?0:lab.variants&&level>=5?1:0;
  const model=lessonModel(freeStudy?lab.extra.start:p);
  goal=model.fn(target);
  const first=fmt(model.fn(lab.main.start))!==fmt(goal)?lab.main.start:lab.main.min;
  control=makeSlider(lab.main,freeStudy?lab.main.start:first);
  secondary=freeStudy?makeSlider(lab.extra,lab.extra.start):null;
  if(freeStudy)switcher($('controls'),draw);
  else document.querySelector('main > p').textContent='Cari '+lab.main.symbol+' agar '+model.quantity+' = '+fmt(goal)+model.suffix+'.';
  $('stage').textContent=freeStudy?'Eksplorasi':'Level '+(level+1)+' / 10';
  science.views(['Model','Bandingkan'],draw,interpret);
  draw();
}
function settings(){return secondary?secondary.valueAsNumber:lab.tasks[level][1]}
function draw(){
  const p=settings(),model=lessonModel(p),v=control.valueAsNumber,out=model.fn(v);
  const comparison=freeStudy?model.fn(lab.main.start):goal;
  const axis=document.querySelector('.axis');
  const fixed=(lab.variants?lab.variants[variant]+' / ':'')+lab.extra.variable+' = '+fmt(p)+' '+lab.extra.unit;
  axis.textContent=science.alternate?model.quantity+' ('+(model.suffix.trim()||'tanpa satuan')+')':fixed;
  svg.setAttribute('viewBox',science.alternate?'0 0 600 360':'0 0 360 132');
  svg.innerHTML=science.alternate?science.bars([['Hasil',out], [freeStudy?'Awal':'Target',comparison]],Math.max(.001,Math.abs(out),Math.abs(comparison)),model.suffix):model.scene(v,out);
  svg.setAttribute('aria-label',fixed+'. '+model.example(v,out));
  const value=fmt(out)+model.suffix;
  science.formula({...model,start:v,value});
  $('right').parentElement.firstChild.textContent=freeStudy?'Awal':'Target';
  $('tip').textContent=model.hint;
  const win=!freeStudy&&fmt(out)===fmt(goal);
  const status=freeStudy?model.insight(v,out):win?'Target tercapai. '+model.quantity+' = '+value+'.':fixed+'. '+(out<goal?'Hasil masih rendah.':'Hasil terlalu tinggi.');
  result(value,fmt(comparison)+model.suffix,status,win);
}
// Ask about a different point on the same response curve.
function interpret(){
  const model=lessonModel(settings());
  const x=lab.tasks[(level+3)%lab.tasks.length][0];
  const show=v=>fmt(model.fn(v))+model.suffix;
  const correct=show(x);
  const options=[...new Set(lab.tasks.map(([v])=>show(v)))].filter(s=>s!==correct);
  return {evidence:model.example(control.valueAsNumber,model.fn(control.valueAsNumber)),
    question:'Jika '+lab.main.symbol+' menjadi '+fmt(x)+' '+lab.main.unit+', berapa '+model.quantity+' pada pengaturan yang sama?',
    correct,others:options.slice(0,2),clue:model.hint,why:model.example(x,model.fn(x))+'. '+model.insight(x,model.fn(x))};
}
