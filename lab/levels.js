'use strict';
// The only route to the next challenge is a win on the current one.
function levelProgress(host,key){
  const storage='mr-sequence-v2-'+key;
  let count=0;
  try{
    const saved=localStorage.getItem(storage);
    if(saved===null){
      const previous=new Set(JSON.parse(localStorage.getItem('mr-lab-1-'+key)||'[]'));
      while(count<10&&previous.has(count))count++;
    }else if(/^(10|[0-9])$/.test(saved))count=Number(saved);
  }catch{}
  let index=Math.min(9,count);
  // Progress stays at the last unlocked level until a win.
  const meter=document.createElement('div');
  meter.className='levels';
  host.prepend(meter);
  function paint(){
    meter.replaceChildren();
    meter.setAttribute('role','img');
    meter.setAttribute('aria-label',count+' dari 10 level selesai');
    for(let n=0;n<10;n++){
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
    current:()=>index,
    restart(first=false){
      if(first)index=0;
      count=index;
      save();
    },
    complete:()=>count===10,
    pass(i){
      if(i!==index||index!==count)return;
      count++;
      save();
    },
    advance(){
      if(count!==index+1)return false;
      if(count===10)count=0;
      index=count;
      save();
      return true;
    }
  };
}