'use strict';
// Keep free exploration separate from the saved challenge sequence.
const freeStudy=(()=>{
  const choice=new URLSearchParams(location.search).get('mode');
  const wave=location.pathname.includes('/gelombang/');
  const free=choice==='bebas'||(!wave&&choice!=='tantangan');
  const caption=document.querySelector('figcaption');
  const switcher=document.createElement('a');
  switcher.href=free?'?mode=tantangan':'?mode=bebas';
  switcher.textContent=free?'Tantangan':'Eksplorasi';
  switcher.className='study-toggle';
  if(caption.firstChild.nodeType===Node.TEXT_NODE)caption.firstChild.remove();
  caption.append(switcher);
  if(free){
    document.body.classList.add('free-study');
    document.getElementById('reset-all').hidden=true;
    const reset=document.getElementById('reset');
    reset.title='Ulangi eksplorasi';
    reset.setAttribute('aria-label',reset.title);
  }
  return free;
})();
