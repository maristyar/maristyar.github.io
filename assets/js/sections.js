// The English catalogue is a single document. Anchors work without JavaScript.
const bar=document.querySelector('.catalog-tools');
const nav=[...bar.querySelectorAll('.filters a')];
const targets=nav.map(a=>document.getElementById(a.hash.slice(1)));
const filters=bar.querySelector('.filters');
const picker=bar.querySelector('.section-picker');
const sheet=document.querySelector('#sections');
const mobile=matchMedia('(max-width:760px)');
function arrangeSections(){
 if(sheet.open)sheet.close();
 const list=mobile.matches?sheet.querySelector('#categories'):filters;
 list.append(...nav);
 filters.hidden=mobile.matches;
 picker.hidden=!mobile.matches;
 markSection();
}
picker.onclick=()=>{
 sheet.showModal();
 (previous||nav[0]).focus();
};
sheet.onclick=event=>{
 if(event.target.closest('a,button')||event.target===sheet&&event.clientY<sheet.getBoundingClientRect().top)sheet.close();
};
let previous;
function markSection(){
 const line=bar.getBoundingClientRect().bottom+36;
 const index=targets.findLastIndex(section=>section.getBoundingClientRect().top<=line);
 const current=nav[index];
 if(previous===current)return;
 previous?.removeAttribute('aria-current');
 current?.setAttribute('aria-current','location');
 picker.querySelector('span').textContent=current?.textContent||'Sections';
 previous=current;
}
addEventListener('scroll',markSection,{passive:true});
addEventListener('resize',markSection);
document.fonts.ready.then(markSection);
mobile.addEventListener('change',arrangeSections);
arrangeSections();
