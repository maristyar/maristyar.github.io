'use strict';
// Capture one dominant-axis swipe per pointer. A small movement still counts as a tap.
function bindSwipe(surface, horizontal, swipe, tap, cross){
  let start=null;
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    surface.setPointerCapture(e.pointerId);
    start={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  function move(e){
    if(start?.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;
    const [along,across]=horizontal()?[dx,dy]:[dy,dx];
    start=null;
    if(Math.abs(along)>=Math.abs(across))swipe(Math.sign(along));
    else cross?.(Math.sign(across));
  }
  surface.addEventListener('pointermove',move);
  surface.addEventListener('pointerup',e=>{
    move(e);
    if(start?.id!==e.pointerId)return;
    start=null;
    tap(e);
  });
  const cancel=e=>{if(start?.id===e.pointerId)start=null};
  surface.addEventListener('pointercancel',cancel);
  surface.addEventListener('lostpointercapture',cancel);
}

function bindRunner(surface,sideways,move,toggle,cross){
  bindSwipe(surface,sideways,move,toggle,cross);
  surface.onclick=e=>{if(e.detail===0)toggle()};
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
    if(e.target.closest('a,button,input,select,textarea')&&!e.code.startsWith('Arrow'))return;
    if(cross&&['ArrowUp','ArrowDown'].includes(e.code)){
      e.preventDefault();
      if(!e.repeat)cross(e.code==='ArrowUp'?-1:1);
      return;
    }
    const arrows=sideways()?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
    const index=arrows.indexOf(e.code);
    if(index<0&&!['Space','KeyP'].includes(e.code)&&!(e.target===surface&&e.code==='Enter'))return;
    e.preventDefault();
    if(e.repeat)return;
    if(index<0)toggle();else move(index===0?-1:1);
  });
}
