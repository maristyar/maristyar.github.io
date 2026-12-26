'use strict';
const flatLevels=['R','U','L','RU','DL','UR','RUL','DRU','ULD','RULD'];
const flatSides={U:'baris atas',D:'baris bawah',L:'kolom kiri',R:'kolom kanan'};
let flatLevel=0,flatHint;
const progressDots=flatLevels.map(()=>document.getElementById('progress').appendChild(document.createElement('span')));
const flatArrows=[...document.querySelectorAll('[data-flip]')];
function flatStage(){
  return flatLevel===null?'Acakan bebas':'Level '+(flatLevel+1)+' dari 10';
}
function flatNext(){
  if(flatLevel===null)setup(variant,true);
  else setup(variant,false,(flatLevel+1)%flatLevels.length);
}
function placeArrows(visible,position){
  if(!model?.flat)return;
  for(const b of flatArrows){
    const side=b.dataset.flip;
    const suggested=manual?flatHint:plan.steps[index]?.m[0];
    b.hidden=!visible||(!manual&&side!==suggested);
    b.classList.toggle('point',suggested===side);
    if(visible){
      const [x,y]=position(side);
      b.style.left=x+'px';b.style.top=y+'px';
    }
  }
  el('home').classList.toggle('away',!visible&&!request);
}
function flatRender(solved){
  el('board').classList.toggle('won',solved);
  el('board').classList.toggle('coded',labels);
  el('levels').textContent=flatStage();
  el('progress').hidden=flatLevel===null;
  progressDots.forEach((dot,i)=>dot.classList.toggle('filled',i<=flatLevel));
  el('task').textContent=solved?'Berhasil!':'Buat semua hijau';
  el('hint').hidden=solved;
  el('solve').hidden=!solved;
  el('hint').disabled=solved;
  el('stage').textContent=flatStage();
  el('stage').setAttribute('aria-label',flatStage()+'. Pilih level');
  const next=flatLevel===null?'Acak lagi':flatLevel===9?'Main lagi':'Level berikutnya';
  el('solve').textContent=solved?next:'Lihat solusi';
  el('manualInfo').textContent=solved?'Semua warna sudah cocok.':flatHint?'Ketuk panah di '+flatSides[flatHint]+'.':'Ketuk panah untuk membalik baris atau kolom.';
  if(solved){
    el('auto').textContent=next;
    document.querySelector('.strip').textContent='Berhasil!';
  }
}
function showLevels(){
  stop();
  el('stepTitle').textContent='Pilih level';
  el('list').replaceChildren();
  flatLevels.forEach((pattern,i)=>{
    const b=document.createElement('button');
    b.textContent='Level '+(i+1);
    const note=document.createElement('small');
    note.textContent=pattern.length+' putaran';
    b.append(note);
    b.setAttribute('aria-pressed',flatLevel===i);
    b.onclick=()=>{el('stages').close();setup(variant,false,i)};
    el('list').append(b);
  });
  el('stages').showModal();
  el('list').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
}
function bindFlatControls(){
  for(const b of flatArrows)b.onclick=()=>{
    if(manual)turn(b.dataset.flip+'2');
    else el('forward').click();
  };
  el('levels').onclick=showLevels;
  el('retry').onclick=()=>{stop();historyMoves=[];flatHint=null;plan=model.solve(model.apply(model.home,base));startChapter();view.reset();render()};
  el('hint').onclick=()=>{
    if(request)return;
    flatHint=model.solution(current())[0]?.[0];
    view.reset();render();
  };
  const keys={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D'};
  document.addEventListener('keydown',e=>{
    if(!model.flat||!manual||e.defaultPrevented||document.querySelector('dialog[open]')||!keys[e.key]||e.altKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();if(!e.repeat)turn(keys[e.key]+'2');
  });
}
