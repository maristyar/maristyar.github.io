'use strict';
// The only route to the next challenge is a win on the current one.
function levelProgress(host,key){
  const total=Number(host.dataset.levels)||10;
  const storage='mr-sequence-v2-'+key;
  let count=0;
  try{
    const saved=localStorage.getItem(storage);
    if(saved===null){
      const previous=new Set(JSON.parse(localStorage.getItem('mr-lab-1-'+key)||'[]'));
      while(count<total&&previous.has(count))count++;
    }else if(/^\d+$/.test(saved)&&Number(saved)<=total)count=Number(saved);
  }catch{}
  let index=Math.min(total-1,count);
  // Progress stays at the last unlocked level until a win.
  const bar=host.querySelector('progress.levels');
  const meter=bar||document.createElement('div');
  meter.className='levels';
  host.prepend(meter);
  function paint(){
    if(bar){
      bar.max=total;
      bar.value=count;
      bar.setAttribute('aria-valuetext',count+' dari '+total+' level selesai');
      return;
    }
    meter.replaceChildren();
    meter.setAttribute('role','img');
    meter.setAttribute('aria-label',count+' dari '+total+' level selesai');
    for(let n=0;n<total;n++){
      const mark=document.createElement('i');
      mark.className=n<count?'won':n===index?'now':'';
      meter.append(mark);
    }
  }
  function save(){
    try{localStorage.setItem(storage,String(count))}catch{}
    paint();
  }
  paint();
  return {
    total,
    current:()=>index,
    restart(first=false){
      if(first)index=0;
      count=index;
      save();
    },
    complete:()=>count===total,
    pass(i){
      if(i!==index||index!==count)return;
      count++;
      save();
    },
    advance(){
      if(count!==index+1)return false;
      if(count===total)count=0;
      index=count;
      save();
      return true;
    }
  };
}
