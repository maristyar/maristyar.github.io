'use strict';
// Capture one dominant-axis swipe per pointer. A small movement still counts as a tap.
function bindSwipe(surface, horizontal, swipe, tap){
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
