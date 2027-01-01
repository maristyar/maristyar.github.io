// Shared reading tools. Keep fragment links usable with or without clipboard access.
(()=>{
const $=s=>document.querySelector(s), article=$('article');
const readable=article.cloneNode(true);
readable.querySelectorAll('pre,math,svg,.experiment').forEach(el=>el.remove());
const words=readable.textContent.trim().split(/\s+/).length;
const actions=document.createElement('div');
actions.className='reading-actions';
const duration=document.createElement('span');
duration.textContent=Math.max(1,Math.ceil(words/200))+' menit baca';
$('.byline').append(duration);
actions.innerHTML='<button id="cite">Sitasi</button><button id="focus-mode" aria-pressed="false">Mode fokus</button>';
$('.byline').after(actions);
const size=document.createElement('div');
size.className='text-size';
size.setAttribute('role','group');
size.setAttribute('aria-label','Ukuran teks');
size.innerHTML='<button aria-label="A- Perkecil teks">A−</button><button aria-label="Ukuran teks awal">100%</button><button aria-label="A+ Perbesar teks">A+</button>';
actions.append(size);
let scale=100;
try{scale=Number(localStorage.getItem('mr-font'))||100}catch{}
function resizeText(value){
 scale=Math.min(130,Math.max(90,value));
 article.style.setProperty('--read-scale',scale/100);
 document.dispatchEvent(new Event('reading-size'));
 size.children[0].disabled=scale<=90;
 size.children[1].textContent=scale+'%';
 size.children[1].setAttribute('aria-label',scale+'%, kembalikan ukuran teks ke 100%');
 size.children[2].disabled=scale>=130;
}
resizeText(scale);
[...size.children].forEach((button,i)=>button.onclick=()=>{
 resizeText(i===1?100:scale+(i-1)*10);
 try{localStorage.setItem('mr-font',scale)}catch{}
});
const files=article.querySelector('.repeat');
if(files){
 files.id='data-kode';
 const download=document.createElement('a');
 download.href='#data-kode';download.textContent='Data dan kode';
 download.onclick=()=>{files.open=true};
 if(location.hash===download.hash)files.open=true;
 window.addEventListener('hashchange',()=>{
   if(location.hash===download.hash)files.open=true;
 });
 actions.insertBefore(download,size);
}
const typeToggle=document.createElement('button');
typeToggle.className='type-toggle';
typeToggle.textContent='Aa';
typeToggle.setAttribute('aria-label','Ukuran teks');
size.id='text-size';
typeToggle.setAttribute('aria-controls',size.id);
typeToggle.setAttribute('aria-expanded','false');
function showSize(open){
 typeToggle.setAttribute('aria-expanded',String(open));
 typeToggle.setAttribute('aria-label',open?'Tutup pengaturan ukuran teks':'Ukuran teks');
 typeToggle.textContent=open?'×':'Aa';
}
typeToggle.onclick=()=>showSize(typeToggle.getAttribute('aria-expanded')!=='true');
actions.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&typeToggle.getAttribute('aria-expanded')==='true'){
  e.stopPropagation();
  showSize(false);
  typeToggle.focus();
 }
});
size.before(typeToggle);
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
// Save a block and an offset within it so text resizing doesn't lose the paragraph.
const bookmarkKey='mr:reading:'+location.pathname.replace(/index\.html$/, '');
const revision=$('.byline time')?.dateTime;
const blocks=[...article.children].filter(node=>!node.matches('script,style'));
const readingLine=()=>$('.reading-title').offsetHeight+(innerWidth<=820 ? $('aside').offsetHeight : 0)+20;
const resume=document.createElement('button');
resume.className='resume-reading';
resume.textContent='Lanjutkan membaca';
let saved,saveTimer,hasScrolled=false;
try {
  // Move the previous reading position once, without keeping two copies.
  const previousKey=bookmarkKey.replace('/article/', '/artikel/')
    .replace('/diplexer-3d/', '/diplexer-directional-coupler/').replace('/plts-terapung/', '/floating-pv/');
  const previous=localStorage.getItem(previousKey);
  if(previousKey!==bookmarkKey && previous!==null){
    if(localStorage.getItem(bookmarkKey)===null)localStorage.setItem(bookmarkKey,previous);
    localStorage.removeItem(previousKey);
  }
  saved=JSON.parse(localStorage.getItem(bookmarkKey));
} catch {}
if (!location.hash && saved?.revision===revision && blocks[saved?.index]) {
  resume.onclick=()=>{
    resume.remove();
    const block=blocks[saved.index];
    const rect=block.getBoundingClientRect();
    scrollBy({top:rect.top+rect.height*saved.fraction-readingLine(),behavior:'instant'});
    if(!block.hasAttribute('tabindex'))block.setAttribute('tabindex','-1');
    block.focus({preventScroll:true});
  };
  actions.append(resume);
}
function savePosition(){
  clearTimeout(saveTimer);
  if(!hasScrolled)return;
  const line=readingLine();
  const rect=article.getBoundingClientRect();
  try {
    if(rect.bottom<=innerHeight+8){
      localStorage.removeItem(bookmarkKey);
      resume.remove();
      return;
    }
    if(rect.top>line || scrollY<innerHeight/2)return;
    const index=blocks.findLastIndex(node=>node.offsetHeight && node.getBoundingClientRect().top<=line);
    if(index<0)return;
    const r=blocks[index].getBoundingClientRect();
    const fraction=Math.min(1,(line-r.top)/r.height);
    localStorage.setItem(bookmarkKey,JSON.stringify({revision,index,fraction}));
  } catch { /* Reading also works without local storage. */ }
}
window.addEventListener('scroll',()=>{
  update();
  hasScrolled=true;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(savePosition,350);
},{passive:true});
window.addEventListener('pagehide',savePosition);
document.addEventListener('visibilitychange',()=>{if(document.hidden)savePosition()});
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
