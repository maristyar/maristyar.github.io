'use strict';
const el=id=>document.getElementById(id),popup=el('popup');
el('concept').onclick=()=>el('theory').showModal();
function loadPuzzle(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function savePuzzle(key,value){
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
function showPopup(title,body,options,levels=false,result=''){
 if(result)popup.dataset.result=result;
 else delete popup.dataset.result;
 el('heading').textContent=title;
 popup.querySelector('p').textContent=body;
 const actions=popup.querySelector('div');
 actions.replaceChildren();
 actions.className=levels?'levelList':'';
 for(const [name,action,selected] of options){
  const b=document.createElement('button');
  b.textContent=name;b.disabled=!action;
  if(selected)b.setAttribute('aria-current','step');
  b.onclick=()=>{popup.close();action()};
  actions.append(b);
 }
 popup.showModal();
 popup.scrollTop=0;
}
for(const dialog of document.querySelectorAll('dialog'))dialog.onclick=e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
};
