'use strict';
const key='mr-power-1',grid=el('tilesGrid');
let {state,best,previous}=loadPuzzle(key,{state:Power.fresh(),best:0,previous:null});
const format=n=>n.toLocaleString('id-ID');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
function paint(change){
 const before=[...grid.children].map(node=>node.getBoundingClientRect());
 grid.replaceChildren();
 state.cells.forEach((n,i)=>{
  const tile=document.createElement('div');
  tile.className='piece';
  if(n){
   tile.textContent=n;
   tile.dataset.tone=Math.min(Math.log2(n),11);
   tile.style.setProperty('--digits',String(n).length);
   if(i===state.lock){
    tile.classList.add('locked');
    tile.setAttribute('aria-label',n+', terkunci '+(2-state.turn%4)+' langkah');
   }
  }
  grid.append(tile);
 });
 if(change&&!reduce.matches){
  for(const [from,to] of change.travel){
   if(change.merges.includes(to))continue;
   const tile=grid.children[to],r=before[to];
   tile.animate([{transform:'translate('+(before[from].x-r.x)+'px,'+(before[from].y-r.y)+'px)'},{transform:'none'}],{duration:115,easing:'ease-out'});
  }
  for(const i of [change.added,...change.merges])grid.children[i].animate([{transform:'scale(.62)',opacity:.6},{transform:'scale(1)'}],{duration:165,easing:'ease-out'});
 }
 el('score').textContent=format(state.score);
 best=Math.max(best,state.score);el('best').textContent=format(best);
 el('nextTile').textContent=state.next;
 el('undo').disabled=!previous;
 el('message').textContent=state.over?'Papan penuh. Tidak ada langkah tersisa.':state.lock>=0?'Gembok terbuka setelah '+(2-state.turn%4)+' langkah.':'Usap papan atau tekan tombol panah. Gembok berikutnya dalam '+(4-state.turn%4)+' langkah.';
 savePuzzle(key,{state,best,previous});
}
function reset(){state=Power.fresh();previous=null;paint()}
function undo(){if(previous){state=previous;previous=null;paint()}}
function move(dir){
 if(state.over||document.querySelector('dialog[open]'))return;
 const change=Power.move(state,dir);
 if(!change)return;
 previous=state;state=change.state;paint(change);
 if(state.over)showPopup('Papan penuh','Skor '+format(state.score)+'. Rekor '+format(best)+'. Keping tertinggi '+format(Math.max(...state.cells))+'.',[['Main lagi',reset],['Urungkan',undo]],false,'finish');
 else if(Math.max(...state.cells)>Math.max(...previous.cells)&&Math.max(...state.cells)>=2048)
  showPopup('Keping '+format(Math.max(...state.cells))+' tercapai','Skor '+format(state.score)+'. Anda masih bisa melanjutkan permainan.',[['Lanjutkan',()=>{}]],false,'win');
}
el('restart').onclick=()=>showPopup('Mulai gim baru?','Papan saat ini akan diganti. Rekor tetap tersimpan.',[['Mulai baru',reset]]);
el('undo').onclick=undo;
document.addEventListener('keydown',event=>{
 if(event.altKey||event.metaKey||event.ctrlKey||document.querySelector('dialog[open]'))return;
 const i=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].indexOf(event.key);
 if(i>=0){event.preventDefault();move(i)}
});
let start=null;
grid.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 start=[e.clientX,e.clientY];grid.setPointerCapture(e.pointerId);
};
grid.onpointercancel=()=>start=null;
grid.onpointerup=e=>{
 if(!start||!e.isPrimary)return;
 const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
 if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;
 move(Math.abs(dx)>Math.abs(dy)?dx>0?2:0:dy>0?3:1);
};
paint();
