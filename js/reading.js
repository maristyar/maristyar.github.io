// Shared reading tools. Keep fragment links usable with or without clipboard access.
(()=>{
const $=s=>document.querySelector(s), article=$('article'), heading=$('h1').textContent.trim().replace(/\.$/,'');
const year=$('.byline').textContent.match(/20\d\d/)[0];
const readable=article.cloneNode(true);
readable.querySelectorAll('pre,math,svg,.experiment').forEach(el=>el.remove());
const words=readable.textContent.trim().split(/\s+/).length;
const source=$('link[rel=canonical]').href;
const actions=document.createElement('div');
actions.className='reading-actions';
actions.innerHTML='<span>'+Math.max(1,Math.ceil(words/200))+' menit baca</span><button id="cite">Salin sitasi</button><button id="focus-mode" aria-pressed="false">Mode fokus</button>';
$('.byline').after(actions);
async function copy(button,text){
 try{
   await navigator.clipboard.writeText(text);
   const prev=button.textContent;
   button.textContent='Tersalin';
   button.disabled=true;
   setTimeout(()=>{button.textContent=prev;button.disabled=false},1400);
 }catch{window.prompt('Salin teks berikut',text)}
}
$('#cite').onclick=e=>copy(e.currentTarget,'Rahmadiansyah, M. ('+year+'). '+heading+'. '+source);
const focus=$('#focus-mode');
function toggle(){
 const marker=document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('article p,article h2,article h3,article figure,article .experiment');
 const before=marker?.getBoundingClientRect().top;
 const on=document.body.classList.toggle('focus-reading');
 if(marker)window.scrollBy({top:marker.getBoundingClientRect().top-before,behavior:'instant'});
 focus.setAttribute('aria-pressed',on);
 focus.textContent=on?'Keluar dari fokus':'Mode fokus';
 exit.hidden=!on;
 if(!on)focus.focus({preventScroll:true});
}
const exit=document.createElement('button');
exit.textContent='Keluar dari fokus';exit.hidden=true;exit.onclick=toggle;
$('.reading-title').append(exit);
focus.onclick=toggle;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!exit.hidden&&!document.querySelector('dialog[open]'))toggle()});
const meter=document.createElement('progress');
meter.className='reading-progress';meter.max=1;meter.setAttribute('aria-label','Progres membaca');
$('aside').prepend(meter);
const topMeter=meter.cloneNode();$('.reading-title').append(topMeter);
function update(){
 const r=article.getBoundingClientRect();
 meter.value=topMeter.value=Math.min(1,Math.max(0,(innerHeight-r.top)/r.height));
}
window.addEventListener('scroll',update,{passive:true});
new ResizeObserver(update).observe(article);update();
for(const item of article.querySelectorAll('figure,table,.formula')){
 const el=item.querySelector(':scope > figcaption strong,:scope > caption strong,:scope > .equation-number');
 if(!el||!item.id)continue;
 const a=document.createElement('a');
 a.href='#'+item.id;a.className='ref-link';
 a.textContent=el.textContent;
 a.setAttribute('aria-label','Tautan ke '+(item.getAttribute('aria-label')||el.textContent));
 el.removeAttribute('aria-hidden');el.replaceChildren(a);
}
const existing=location.hash.slice(1);
if(existing)window.addEventListener('load',()=>{
 const target=document.getElementById(existing);
 if(target&&location.hash==='#'+existing)document.fonts.ready.then(()=>target.scrollIntoView({behavior:'instant'}));
},{once:true});
})();
