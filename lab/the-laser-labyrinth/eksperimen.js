'use strict';
const $ = id => document.getElementById(id);
const svg = $('map');
let level=0, moves=0, solved=false;
function grid(step=60){
  const width=svg.viewBox.baseVal.width;
  let s='';
  for(let x=0;x<=width;x+=step)s+='<path d="M'+x+' 0v360"/>';
  for(let y=0;y<=360;y+=step)s+='<path d="M0 '+y+'h'+width+'"/>';
  return '<g stroke="var(--line)" stroke-width="1">'+s+'</g>';
}
function line(points,color,width=3,dash=''){
  return '<polyline points="'+points.join(' ')+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'" fill="none" stroke-linejoin="round"/>';
}
function range(name,min,max,value,step,unit,callback){
  const id='r'+$('controls').children.length;
  $('controls').insertAdjacentHTML('beforeend','<div class="pair"><label for="'+id+'">'+name+'</label><output for="'+id+'"></output></div><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+value+'" step="'+step+'">');
  const el=$(id);
  el.sync=()=>{
    const text=el.valueAsNumber.toLocaleString('id-ID')+unit;
    el.previousElementSibling.lastElementChild.textContent=text;
    el.setAttribute('aria-valuetext',text);
  };
  el.sync();
  el.oninput=()=>{el.sync();callback()};
  return el;
}
function result(left,right,message,win){
  $('left').textContent=left;
  $('right').textContent=right;
  if(window.science){
    window.science.report(win,message);
    solved=win;
    return;
  }
  if(win){
    progress.pass(level);
    message=window.recordSolution(level,message);
  }
  $('status').textContent=win?(progress.complete()?'Semua level tuntas! '+message:'Berhasil! '+message):message;
  $('status').classList.toggle('success',win);
  $('next').hidden=!win;
  $('next').textContent=level===progress.total-1?'Kembali ke level 1':'Level berikutnya';
  solved=win;
}
function start(){
  level=progress.current();
  moves=0;solved=false;
  $('stage').textContent='Level '+(level+1)+' / '+progress.total;
  $('controls').replaceChildren();
  $('tip').hidden=true;
  $('hint').setAttribute('aria-expanded','false');
  begin();
}
$('hint').onclick=()=>{
  $('tip').hidden=!$('tip').hidden;
  $('hint').setAttribute('aria-expanded',String(!$('tip').hidden));
  draw();
};
$('reset').onclick=()=>window.restartLab();
$('next').onclick=()=>{
  if(!solved||!progress.advance())return;
  start();
  $('stage').focus({preventScroll:true});
  $('arena').scrollIntoView({block:'nearest'});
};
const progress=levelProgress(document.querySelector('.tuning'),new URL('../cermin/',location.href).pathname);
