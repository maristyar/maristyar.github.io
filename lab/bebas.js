'use strict';
// Keep free exploration separate from the saved challenge sequence.
const freeStudy=(()=>{
  const choice=new URLSearchParams(location.search).get('mode');
  const free=choice==='bebas';
  const modes=document.createElement('nav');
  modes.className='experiment-modes';
  modes.setAttribute('aria-label','Mode eksperimen');
  for(const [mode,name] of [['tantangan','Tantangan'],['bebas','Eksplorasi']]){
    const active=(mode==='bebas')===free;
    const tab=document.createElement(active?'span':'a');
    tab.textContent=name;
    if(active)tab.setAttribute('aria-current','page');
    else{
      tab.className='study-toggle';
      tab.href='?mode='+mode
    }
    modes.append(tab)
  }
  document.querySelector('.tuning').prepend(modes);
  if(free){
    document.body.classList.add('free-study');
    document.getElementById('reset-all').hidden=true;
    const reset=document.getElementById('reset');
    reset.title='Ulangi eksplorasi';
    reset.setAttribute('aria-label',reset.title);
  }
  return free;
})();
