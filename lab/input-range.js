'use strict';
let activeRange;
function hideRange(){
 if(!activeRange)return;
 activeRange.hidden=true;
 activeRange=null;
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.range-info'))hideRange()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideRange()});
function showInputRange(input,unit){
 const format=value=>Number(value).toLocaleString('id-ID',{maximumFractionDigits:4}).replace('-', '\u2212');
 const id=input.id+'Bounds';
 let hint=document.getElementById(id);
 if(!hint){
  hint=document.createElement('small');
  hint.className='input-range';
  hint.id=id;
  if(!input.hasAttribute('aria-label'))input.setAttribute('aria-label',input.labels[0].textContent.trim());
  input.setAttribute('aria-describedby',id);
  const button=document.createElement('button');
  button.type='button';
  button.className='range-info';
  button.setAttribute('aria-label','Batas nilai '+input.getAttribute('aria-label'));
  button.setAttribute('aria-describedby',id);
  hint.hidden=true;
  hint.setAttribute('role','tooltip');
  input.labels[0].after(button,hint);
  const show=()=>{
   hideRange();
   activeRange=hint;
   hint.hidden=false;
  };
  button.onpointerenter=e=>{if(e.pointerType==='mouse')show()};
  button.onpointerleave=e=>{if(e.pointerType==='mouse'&&!button.matches(':focus-visible'))hideRange()};
  button.onfocus=()=>{if(button.matches(':focus-visible'))show()};
  button.onblur=hideRange;
  button.onclick=e=>{if(activeRange===hint&&e.pointerType==='touch')hideRange();else show()};
 }
 const min=Number(input.min),max=Number(input.max);
 const suffix=unit==='°'?unit:unit?' '+unit:'';
 if(input.readOnly||min===-max){
  hint.textContent=(input.readOnly?'Tetap '+format(input.value):'±'+format(max))+suffix;
 }else{
  hint.textContent=format(min)+' – '+format(max)+suffix;
 }

}
