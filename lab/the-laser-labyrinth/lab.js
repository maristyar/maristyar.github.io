'use strict';
const X=y=>64+104*y, Y=x=>612-86*x;
const point=p=>[X(p%4),Y(p>>2)];
const outcome=$('outcome'),selector=$('mode-picker');
const chapters=['Ketuk cermin untuk memantulkan sinar ke mercusuar.','Ketuk cincin toska sampai kosong agar sinar lewat.','Cermin emas membelokkan sinar secara diagonal. Gembok menandai cermin tetap.','Panah bercabang membagi sinar. Nyalakan pelampung juga.','Prisma meneruskan merah ke menara dan membelokkan biru ke pelampung.','Samakan warna filter bundar dengan sinar yang melaluinya.','Nyalakan semua pelampung dan kirim merah ke mercusuar.'];
const names={mirror:'Cermin',angle:'Cermin diagonal',lock:'Cermin tetap',glass:'Kaca tiga posisi',split:'Pembagi',prism:'Prisma',filter:'Filter'};
// The board and the concept sheet share the same silhouettes.
const mounts={
 mirror:'<rect x="16" y="17" width="48" height="49" rx="6" fill="#794524"/><rect x="16" y="14" width="48" height="48" rx="6" fill="#bc7943"/><path d="M17 25H63M17 38H63M17 51H63" stroke="#66361f"/><path d="M20 17H60M18 28H62M18 41H62M18 54H62" stroke="#eeb476" stroke-width="2"/>',
 glass:'<circle cx="40" cy="40" r="30" fill="#174958" fill-opacity=".25" stroke="#102d3c" stroke-width="9"/><circle cx="40" cy="40" r="30" fill="none" stroke="#8dfff1" stroke-width="5"/><path d="M22 34Q24 25 34 22" fill="none" stroke="white"/>',
 angle:'<path d="M40 4 76 40 40 76 4 40Z" fill="#7e471a"/><path d="M40 9 71 40 40 71 9 40Z" fill="#493729" stroke="#ffce58" stroke-width="4"/>',
 lock:'<rect x="12" y="12" width="56" height="56" rx="5" fill="#485e6d" stroke="#112f3e" stroke-width="5"/><path d="M15 65V15H65" fill="none" stroke="#a9bdc4"/><path d="M20 20h1M60 60h1M20 60h1M60 20h1" stroke="#182d35" stroke-width="6"/>',
 split:'<path d="M25 9H55L72 40 55 71H25L8 40Z" fill="#103e51" stroke="#b9f4f5" stroke-width="4"/><g class="port" fill="white" stroke="none"><path d="M35 64V31H25L40 15 55 31H45V36H57V28L72 41 57 54V46H45V64Z"/></g>',
 prism:'<g class="port"><path d="M39 6 74 67H5Z" fill="#e4fdff" stroke="#113847" stroke-width="6"/><path d="M39 6 74 67H5Z" fill="#c0f5ff" stroke="white"/><path d="M39 11 38 46 10 64Z" fill="#faffff" stroke="none"/><path d="M38 46 39 11 69 64Z" fill="#41aaff" stroke="none"/><path d="M10 64 38 46 69 64Z" fill="#ff7150" stroke="none"/><path d="M20 47 56 47" stroke="#ffc359" stroke-width="5"/></g>',
 filter:'<rect x="16" y="7" width="48" height="66" rx="11" fill="#132f42" stroke="#b6ccd1"/><circle cx="40" cy="40" r="20" fill="var(--color,#46aaff)" stroke="white"/><path d="M30 35Q33 29 39 29" fill="none" stroke="white" stroke-width="4"/><path d="M34 14H46M34 66H46" stroke="#9abcc4"/>'
};
function artwork(kind){
 const blade=['mirror','angle','glass','lock'].includes(kind)?`<g class="blade">
 <rect x="5" y="33" width="70" height="15" rx="3" fill="${kind==='angle'?'#ffb127':'#a9c9da'}"/>
 <path d="M9 37H71" stroke="#fff" stroke-width="4"/><path d="M10 45H70" stroke="#172f40" stroke-width="2"/>
 </g>`:'';
 const padlock=kind==='lock'?'<path d="M53 21V14a8 8 0 0 1 16 0V21" stroke="#132c3b" stroke-width="10" fill="none"/><path d="M53 21V14a8 8 0 0 1 16 0V21" stroke="#ffe4a1" stroke-width="5" fill="none"/><rect x="47" y="18" width="28" height="22" rx="4" fill="#ffcf6b"/><path d="M61 26V32" stroke-width="5"/>':'';
 return '<svg class="optic" viewBox="0 0 80 80" aria-hidden="true" stroke="#132e3c" stroke-linecap="round" stroke-linejoin="round" stroke-width="3">'+mounts[kind]+blade+padlock+'</svg>'
}
const labels={mirror:'Rakit kayu, pantulan siku-siku.',glass:'Cincin toska, sinar lewat saat kosong.',angle:'Belah ketupat emas, jalur diagonal.',lock:'Pelat bergembok, posisi tetap.',split:'Panah bercabang, dua jalur sinar.',prism:'Segitiga, pemisah merah dan biru.',filter:'Lensa bundar, hanya warna senada.'};
$('legend').innerHTML=Object.keys(mounts).map(k=>'<div>'+artwork(k)+'<span><strong>'+names[k]+'</strong>'+labels[k]+'</span></div>').join('');
const colors=['#39fce2','#ff6041','#46aaff'];
let board,mirrors,undoStack,assisted,round=1,difficulty=6,seed,classic,randomBoard;
const endless=()=>document.body.classList.contains('free-study');
const nextLevel=$('next').onclick,resetLevel=window.restartLab;
const saveBoard=()=>({board,undoStack,assisted,moves,solved});
function restore(saved){
 if(!saved){start();return}
 ({board,undoStack,assisted,moves,solved}=saved);
 $('tip').hidden=true;$('hint').setAttribute('aria-expanded','false');
 mount()
}
$('stage').onclick=()=>{
 for(const b of selector.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(endless()===(b.dataset.mode==='endless')));
 selector.showModal()
};
selector.querySelector('header button').onclick=()=>selector.close();
for(const b of selector.querySelectorAll('[data-mode]'))b.onclick=()=>{
 selector.close();
 if(endless()===(b.dataset.mode==='endless'))return;
 if(endless())randomBoard=saveBoard();else classic=saveBoard();
 document.body.classList.toggle('free-study');
 restore(endless()?randomBoard:classic)
};
window.restartLab=first=>{
 if(!endless()){resetLevel(first);draw();return}
 start()
};
$('next').onclick=()=>{
 if(!endless()){nextLevel();return}
 if(!solved)return;
 difficulty=Math.max(6,Math.min(41,difficulty+(assisted||moves>board.par+3?-2:moves<=board.par+1?3:1)));
 round++;seed=undefined;start()
};
outcome.querySelector('[value="continue"]').onclick=e=>{
 e.preventDefault();outcome.close();$('next').click()
};
$('undo').onclick=()=>{
 if(solved||!undoStack.length)return;
 const t=board.tiles.get(undoStack.pop());
 t.index=(t.index+t.states.length-1)%t.states.length;
 moves--;draw()
};
function begin(){
 if(endless()&&seed===undefined)seed=Math.floor(Math.random()*4294967296);
 board=endless()?Optics.create(difficulty,seed):Optics.create(level);
 undoStack=[];assisted=false;
 mount()
}
function mount(){
 const {source,target}=board;
 $('stage').textContent=endless()?'Endless '+round:'Level '+(level+1)+' / 42';
 $('arena').querySelectorAll('button').forEach(b=>b.remove());
  svg.innerHTML=`
    <defs>
      <linearGradient id="alloy" x2=".3" y2="1"><stop stop-color="#fff"/><stop offset=".35" stop-color="#bcd8df"/><stop offset=".6" stop-color="#71949f"/><stop offset="1" stop-color="#244856"/></linearGradient>
      <linearGradient id="tower"><stop stop-color="#ffdfaf"/><stop offset=".42" stop-color="#fff4da"/><stop offset="1" stop-color="#9babb0"/></linearGradient>
      <linearGradient id="paint"><stop stop-color="#9d3327"/><stop offset=".44" stop-color="#ef6040"/><stop offset="1" stop-color="#8f2921"/></linearGradient>
      <pattern id="deck" width="62" height="12" patternUnits="userSpaceOnUse">
        <rect width="62" height="12" fill="#744530"/><path d="M0 0h61v10H0Z" fill="#be8456"/>
        <path d="M0 1h61" stroke="#f4bd7b"/><path d="M5 4h18m10 3h23" stroke="#875334" opacity=".6"/>
      </pattern>
      <pattern id="cells" width="104" height="86" x="12" y="139" patternUnits="userSpaceOnUse">
        <path d="M0 86V0H104" fill="none" stroke="#ccf6ef" stroke-opacity=".65" stroke-width="3"/>
      </pattern>
    </defs>
    <rect x="12" y="139" width="416" height="516" fill="#052e45" opacity=".26"/>
    <rect x="12" y="139" width="416" height="516" fill="url(#cells)" stroke="#b9ede9aa" stroke-width="1.5" rx="9"/>
    <g id="beam"></g><g id="crystals"></g>
    <g id="lighthouse" transform="translate(${X(target)} 96)">
      <path d="M-59 17l8-15 18-3 10-12 44 3 9 8 18 2 10 17Z" fill="#223f49"/>
      <path d="M-59 17l8-15 18-3 10-12 44 3 9 8 18 2-28 7-57-2Z" fill="#627052"/>
      <path d="M-51 2l18-3-9 8-17 10ZM28 1l20 1-12 7Z" fill="#ba8660"/>
      <path d="M-58 19h38m42 0h37m-94 6h15m48 1h16" stroke="#bce9d9" stroke-width="2"/>
      <path d="M-39 1v-17h23V1Z" fill="#ffe4bc"/><path d="M-43-14l10-11h17l5 11Z" fill="#b44430"/>
      <path d="M-34-9h6v7h-6Z" fill="#33404b"/>
      <path d="M-12-49h24L21 4h-42Z" fill="url(#tower)"/>
      <path d="M-14-37h28l3 16h-34Z" fill="url(#paint)"/>
      <path d="M-3-34h6v9h-6ZM-18-52h36v6h-36Z" fill="#213846"/>
      <path d="M-17-52v-7h34v7M0-69v-13" fill="none" stroke="#273745" stroke-width="2"/>
      <path d="M-10-67h20v15h-20Z" fill="#ffdf82" stroke="#273745" stroke-width="3"/>
      <path d="M-14-67 0-77l14 10Z" fill="url(#paint)" stroke="#512c27" stroke-width="1.5"/>
      <path d="M-19 1h38v14h-38Z" fill="#233843"/>
      <rect x="-14" y="-10" width="28" height="24" rx="4" fill="#182e3b" stroke="#ffcf89" stroke-width="3"/>
      <rect id="receiver" x="-10" y="-6" width="20" height="16" rx="2" fill="#fc5533"/>
    </g>
    <g id="pier" transform="translate(${X(source)} 703)">
      <path d="M-45-11h90v68h-90Z" fill="#0d3341" opacity=".6"/>
      <path d="M-36-15h72v72h-72Z" fill="url(#deck)" stroke="#543126" stroke-width="3"/>
      <path d="M-26-10v64M26-10v64" stroke="#482d24" stroke-width="2" stroke-dasharray="2 10"/>
      <g fill="#795035" stroke="#e5ac6b" stroke-width="3">
        <circle cx="-36" cy="-12" r="7"/><circle cx="36" cy="-12" r="7"/>
        <circle cx="-36" cy="34" r="7"/><circle cx="36" cy="34" r="7"/>
      </g>
      <rect x="-18" y="-14" width="36" height="43" rx="6" fill="#15313d"/>
      <rect x="-14" y="-24" width="28" height="44" rx="4" fill="url(#alloy)"/>
      <path d="M-14-27h28v10h-28ZM-16 6h32v10h-32Z" fill="#18323c"/>
      <path d="M-11-31h22" stroke="#a5fff0" stroke-width="7" stroke-linecap="round"/>
      <path d="M-6-7H6M-6-1H6" stroke="#24414e" stroke-width="3"/>
    </g>`;
  mirrors=[...board.tiles.values()];
  for(const t of mirrors){
    const btn=t.btn=document.createElement('button');
    const [x,y]=point(t.p);
    btn.style.left=100*x/440+'%';btn.style.top=100*y/756+'%';
    btn.innerHTML=artwork(t.kind);
    btn.disabled=t.kind==='lock';
    btn.onclick=()=>{
      if(solved||btn.disabled)return;
      t.index=(t.index+1)%t.states.length;undoStack.push(t.p);moves++;draw()
    };
    $('arena').append(btn)
  }
  draw()
}
function solution(){
 const p=Optics.solve(board).plan[0];
 return mirrors.findIndex(t=>t.p===p)
}
function draw(){
 const {segments,lit,hits,win,reached}=Optics.trace(board);
 const showHint=!$('tip').hidden&&!win;
 const hint=showHint?solution():-1;
 if(showHint)assisted=true;
 mirrors.forEach((t,i)=>{
  const a=t.states[t.index],filter=t.kind==='filter';
  t.btn.className=[t.kind,a===null?'clear':'',hits.has(t.p)?'lit':'',i===hint?'advice':''].join(' ');
  t.btn.style.setProperty('--tilt',(a*22.5-90)+'deg');
  t.btn.style.setProperty('--side',a===6?-1:1);
  t.btn.style.setProperty('--color',filter?colors[a]:'');
  const where='baris '+(6-(t.p>>2))+', kolom '+(t.p%4+1);
  const state=filter?(a===1?'merah':'biru'):a===null?'transparan':'sudut '+(a*22.5-90)+' derajat';
  t.btn.setAttribute('aria-disabled',String(win||t.btn.disabled));
  t.btn.setAttribute('aria-label',names[t.kind]+', '+where+', '+state+(hits.has(t.p)?', terkena sinar':'')+(i===hint?', putar berikutnya':''));
  t.btn.dataset.tooltip=names[t.kind]+' / '+state;
  if(i===hint)$('tip').textContent='Ketuk '+names[t.kind].toLowerCase()+' di '+where+'.'
 });
 const paths=[[[X(board.source),672],point(board.source),0]];
 for(const [p,d,next,color] of segments){
  const [x,y]=point(p);
  const end=next>=0?point(next):d===0&&p===20+board.target?[x,96]:[x+Optics.dx[d]*58,y-Optics.dy[d]*48];
  paths.push([[x,y],end,color])
 }
 $('beam').innerHTML=paths.map(([a,b,c])=>line([a,b],'#03233488',12)+line([a,b],colors[c],8)+line([a,b],'#ffffffdd',2)).join('');
 $('crystals').innerHTML=[...board.goals].map(([p,g])=>{
  const on=lit.has(p),color=g.color?colors[g.color]:on?'#39fce2':'#ffbf52';
  return '<g transform="translate('+point(p)+')">'+(g.stop?
   '<circle r="27" fill="#113040" stroke="#f5e1bd" stroke-width="5"/><circle r="19" fill="'+color+'" stroke="#163544" stroke-width="4"/><circle r="9" fill="'+(on?'white':'#122838')+'"/>':
   '<path d="M0-21 16 0 0 21-16 0Z" fill="'+color+'" stroke="#193044" stroke-width="3"/><path d="M0-18 0 6-13 0Z" fill="#fff9"/>')+
   (on?'<circle r="32" fill="none" stroke="#79ffda" stroke-width="4"/>':'')+'</g>'
 }).join('');
 $('receiver').setAttribute('fill',reached?'#4affc2':'#fc5533');
 svg.setAttribute('aria-label','Laser kolom '+(board.source+1)+', mercusuar kolom '+(board.target+1)+'. Sasaran aktif '+lit.size+' dari '+board.goals.size);
 $('undo').disabled=!moves||win;
 $('hint').textContent=showHint?'Tutup petunjuk':'Petunjuk';
 $('arena').classList.toggle('won',win);
 const extra=[...board.goals.values()].some(g=>!g.stop)?' Nyalakan juga kristal emas.':'';
 const message=chapters[board.chapter]+extra;
 $('left').textContent=moves+' / '+board.par;
 $('right').textContent=(lit.size+Number(reached))+' / '+(board.goals.size+1);
 $('status').textContent=win?'Semua sasaran menyala.':message;
 $('status').classList.toggle('success',win);
 $('next').hidden=!win;
 $('next').textContent=endless()?'Papan berikutnya':level===41?'Kembali ke level 1':'Level berikutnya';
 if(win&&!solved){
  if(!endless()){progress.pass(level);window.recordSolution(level,message)}
  $('outcome-title').textContent=endless()?'Papan '+round+' selesai':progress.complete()?'Semua level tuntas!':'Level '+(level+1)+' selesai';
  $('outcome-info').textContent=moves+' putaran. '+(moves===board.par?'Target terbaik tercapai!':'Target efisiensi '+board.par+' putaran.');
  outcome.querySelector('[value="continue"]').textContent=$('next').textContent;
  outcome.showModal()
 }
 solved=win
}
start();
