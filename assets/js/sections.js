// The English catalogue is a single document. Anchors work without JavaScript.
const bar=document.querySelector('.catalog-tools');
const nav=[...bar.querySelectorAll('.filters a')];
const targets=nav.map(a=>document.getElementById(a.hash.slice(1)));
let previous;
function markSection(){
 const line=bar.getBoundingClientRect().bottom+36;
 const index=targets.findLastIndex(section=>section.getBoundingClientRect().top<=line);
 const current=nav[index];
 if(previous===current)return;
 previous?.removeAttribute('aria-current');
 current?.setAttribute('aria-current','location');
 previous=current;
}
addEventListener('scroll',markSection,{passive:true});
addEventListener('resize',markSection);
document.fonts.ready.then(markSection);
markSection();
