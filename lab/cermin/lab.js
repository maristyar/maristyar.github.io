'use strict';
// Source, receiver, mirrors [row from bottom, column, tilt], optional crystal cells and turn limit.
const puzzles=[
  [2,0,[[1,2,1],[1,0,0],[4,2,0]]],
  [1,0,[[1,1,0],[1,3,1],[4,3,1],[4,0,0],[3,2,0],[5,2,1]]],
  [3,2,[[2,3,1],[2,1,1],[0,1,1],[0,0,0],[4,0,0],[4,2,0],[5,3,1],[3,1,0]]],
  [0,1,[[1,0,0],[1,3,0],[4,3,1],[4,1,1],[0,2,0],[2,2,1],[3,1,0],[5,3,1],[3,0,1]]],
  [2, 3, [[5, 1, 0], [1, 1, 1], [0, 0, 0], [1, 0, 0], [5, 2, 0], [3, 1, 1], [2, 1, 1], [3, 3, 1], [5, 0, 1], [2, 0, 1], [1, 2, 1], [0, 1, 0]]],
  [3, 0, [[2, 1, 1], [1, 0, 1], [0, 1, 1], [0, 0, 0], [2, 0, 0], [3, 0, 0], [4, 2, 1], [4, 3, 0], [5, 2, 0], [1, 2, 1], [0, 3, 1], [4, 0, 0]]],
  [2, 3, [[5, 3, 0], [2, 2, 1], [4, 0, 0], [0, 1, 1], [5, 1, 0], [5, 0, 0], [2, 3, 1], [1, 0, 1], [1, 1, 0], [1, 2, 1], [5, 2, 1], [0, 3, 0]]],
  [2, 2, [[0, 1, 1], [3, 1, 1], [5, 1, 0], [3, 2, 1], [1, 1, 1], [3, 3, 0], [4, 0, 0], [5, 2, 0], [5, 3, 1], [1, 0, 0], [4, 2, 1], [0, 2, 1]]],
  [2, 1, [[4, 2, 1], [4, 1, 0], [3, 2, 0], [2, 2, 1], [0, 0, 0], [1, 0, 0], [2, 0, 1], [3, 0, 0], [3, 1, 0], [5, 1, 1], [5, 3, 1], [3, 3, 0]]],
  [0, 1, [[0, 0, 0], [2, 0, 0], [0, 2, 0], [4, 3, 1], [2, 2, 1], [1, 0, 1], [5, 1, 0], [3, 0, 1], [3, 3, 1], [4, 0, 0], [1, 3, 0], [5, 3, 1]]],
  [2,0,[[0,0,1],[0,3,0],[1,1,1],[2,1,1],[2,2,1],[3,0,0],[3,1,1],[4,1,1],[4,2,1],[4,3,1],[5,0,1],[5,2,1]],[7],10],
  [1,0,[[0,0,1],[0,1,1],[0,2,0],[0,3,1],[1,1,1],[1,3,1],[2,2,0],[2,3,0],[4,0,0],[4,3,1],[5,0,1],[5,1,1]],[4],10],
  [3,0,[[0,0,0],[0,1,1],[0,2,0],[1,2,0],[1,3,1],[2,0,1],[2,1,1],[3,3,1],[4,0,0],[4,1,0],[5,0,1],[5,1,1],[5,3,0]],[12],10],
  [1,1,[[0,0,1],[0,1,0],[0,2,1],[0,3,0],[1,0,0],[1,2,1],[2,0,1],[2,3,1],[3,0,1],[3,2,0],[4,3,1],[5,1,1],[5,2,1]],[5],10],
  [3,3,[[0,1,1],[0,3,1],[1,0,1],[1,1,1],[1,2,0],[3,2,0],[3,3,0],[4,2,0],[4,3,1],[5,0,0],[5,1,1],[5,2,0],[5,3,1]],[16],11],
  [0,2,[[0,1,0],[0,2,0],[0,3,0],[1,1,0],[1,3,0],[2,1,1],[2,3,1],[3,2,0],[3,3,0],[4,1,0],[4,2,0],[5,0,0],[5,3,1]],[13],11],
  [0,0,[[0,2,0],[1,0,0],[1,3,0],[2,0,1],[2,1,1],[2,2,1],[2,3,1],[3,0,0],[3,3,0],[4,0,0],[4,2,0],[4,3,1],[5,0,1],[5,1,1]],[14],11],
  [3,1,[[0,0,0],[1,0,1],[1,1,0],[1,2,1],[1,3,1],[2,1,0],[2,2,1],[2,3,0],[3,0,0],[3,1,0],[4,0,1],[4,1,0],[5,0,0],[5,1,0]],[3],11],
  [1,3,[[0,1,0],[0,3,0],[1,0,1],[1,1,1],[1,3,1],[2,0,0],[2,2,1],[2,3,0],[3,0,1],[3,3,1],[4,1,0],[4,2,1],[5,0,0],[5,3,0]],[16,22],12],
  [0,1,[[0,0,0],[0,1,0],[0,3,0],[1,0,1],[1,1,1],[1,3,0],[2,1,0],[2,2,0],[3,0,0],[3,2,0],[4,1,1],[4,2,0],[5,2,0],[5,3,1]],[6,8],12],
  [0,2,[[0,1,1],[0,2,0],[1,0,0],[1,1,1],[1,2,0],[1,3,0],[2,0,1],[2,3,1],[3,1,1],[3,3,1],[4,0,0],[4,1,1],[4,2,0],[4,3,1],[5,3,0]],[12,22],12],
  [3,0,[[0,0,1],[0,1,1],[0,2,1],[0,3,1],[1,0,0],[1,2,1],[2,0,1],[2,1,0],[2,3,0],[3,1,0],[3,2,0],[4,1,0],[5,1,0],[5,2,0],[5,3,1]],[15,19],12],
  [3,3,[[0,0,1],[0,2,1],[0,3,1],[1,1,1],[1,2,1],[1,3,0],[2,0,1],[2,2,1],[3,0,0],[3,1,1],[3,2,1],[3,3,1],[4,0,0],[4,2,0],[4,3,0]],[9,11],13],
  [0,1,[[0,1,1],[0,3,0],[1,0,0],[1,1,1],[1,2,0],[2,1,1],[2,2,0],[3,0,1],[3,1,1],[3,2,0],[3,3,0],[4,0,0],[4,2,0],[5,1,1],[5,2,1]],[17,11],13],
  [3,2,[[0,0,0],[0,1,1],[0,2,0],[1,0,1],[1,1,1],[1,2,0],[1,3,1],[2,0,0],[2,1,0],[2,3,0],[3,0,1],[4,0,1],[4,3,1],[5,0,0],[5,1,1],[5,3,1]],[22,17],13],
  [1,0,[[0,0,1],[0,1,1],[0,2,0],[0,3,0],[1,0,0],[1,2,1],[2,2,1],[2,3,1],[3,1,1],[3,2,1],[3,3,0],[4,1,0],[4,2,0],[5,0,1],[5,2,1],[5,3,1]],[5,21],13],
  [1,1,[[0,1,0],[0,2,0],[0,3,1],[1,1,1],[1,3,0],[2,0,1],[2,1,1],[2,2,0],[2,3,1],[3,1,1],[3,2,0],[3,3,0],[4,2,0],[4,3,0],[5,0,0],[5,3,1]],[21,6,22],14],
  [3,2,[[0,2,1],[0,3,1],[1,2,0],[1,3,0],[2,0,1],[2,1,1],[2,2,1],[2,3,1],[3,2,0],[3,3,0],[4,0,0],[4,1,0],[4,2,0],[5,1,1],[5,2,0],[5,3,1]],[13,12,19],14],
  [2,2,[[0,0,1],[0,1,1],[0,2,1],[1,2,1],[1,3,0],[2,0,1],[2,1,0],[2,3,1],[3,0,1],[3,1,0],[3,2,0],[3,3,0],[4,0,0],[4,2,0],[5,0,0],[5,1,0],[5,3,1]],[19,17,10],14],
  [0,1,[[0,0,0],[0,1,0],[0,2,1],[0,3,0],[1,1,0],[1,3,0],[2,0,0],[2,1,1],[2,2,1],[3,0,1],[3,2,0],[4,0,0],[4,1,0],[4,2,0],[4,3,0],[5,1,1],[5,3,1]],[13,6,22],14],
  [3,2,[[0,0,1],[0,1,0],[0,2,1],[0,3,1],[1,0,0],[1,2,1],[2,1,0],[2,2,0],[3,0,0],[3,1,0],[3,2,0],[3,3,0],[4,0,0],[4,2,0],[5,0,1],[5,1,0],[5,3,1]],[5,19,17],15],
  [1,1,[[0,1,0],[0,2,0],[1,0,1],[1,2,1],[2,0,0],[2,1,0],[2,2,1],[2,3,1],[3,0,1],[3,2,1],[4,0,0],[4,1,1],[4,2,1],[4,3,1],[5,1,1],[5,2,1],[5,3,0]],[5,15,13],15],
  [2,0,[[0,0,1],[0,1,0],[0,2,0],[0,3,0],[1,1,0],[1,2,0],[2,0,0],[2,1,0],[3,0,1],[3,1,0],[3,3,1],[4,0,0],[4,2,1],[4,3,0],[5,0,1],[5,1,1],[5,2,1],[5,3,1]],[11,10,17],15],
  [2,1,[[0,1,0],[0,2,0],[0,3,0],[1,1,1],[1,2,1],[2,0,0],[2,1,0],[2,3,1],[3,0,1],[3,1,0],[3,2,0],[3,3,0],[4,1,0],[4,2,0],[5,0,0],[5,1,0],[5,2,0],[5,3,1]],[19,10,7],15],
  [2,1,[[0,1,0],[0,2,0],[0,3,0],[1,0,1],[1,2,0],[2,0,0],[2,2,0],[2,3,1],[3,0,1],[3,1,0],[3,2,0],[3,3,0],[4,2,1],[4,3,1],[5,0,0],[5,1,0],[5,2,1],[5,3,1]],[17,7,5,9],16],
  [3,3,[[0,0,1],[0,1,0],[0,2,1],[0,3,1],[1,1,0],[1,2,1],[1,3,0],[2,0,0],[2,2,1],[3,0,1],[3,3,1],[4,1,1],[4,2,0],[4,3,1],[5,0,0],[5,1,1],[5,2,1],[5,3,0]],[16,9,4,11],16],
  [2,2,[[0,0,1],[0,3,0],[1,0,0],[1,1,0],[1,2,0],[1,3,1],[2,0,1],[2,1,1],[2,2,0],[2,3,0],[3,1,1],[3,2,0],[3,3,1],[4,2,0],[4,3,0],[5,0,0],[5,1,1],[5,2,1],[5,3,1]],[1,17,16,2],16],
  [1,0,[[0,0,1],[0,1,0],[0,2,0],[1,0,1],[1,1,0],[1,2,0],[1,3,0],[2,1,0],[2,2,0],[3,1,1],[3,2,0],[3,3,0],[4,0,0],[4,1,0],[4,3,0],[5,0,1],[5,1,1],[5,2,0],[5,3,1]],[11,12,8,18],16],
  [0,3,[[0,0,0],[0,1,0],[0,3,1],[1,0,1],[1,1,1],[1,2,1],[1,3,0],[2,1,1],[2,2,1],[3,0,0],[3,1,0],[3,2,0],[4,0,1],[4,2,0],[4,3,1],[5,0,0],[5,1,1],[5,2,0],[5,3,0]],[15,17,11,8],17],
  [3,0,[[0,0,1],[0,1,0],[0,2,1],[0,3,1],[1,0,1],[1,1,0],[1,2,0],[1,3,0],[2,1,0],[2,2,0],[3,0,0],[3,2,0],[3,3,1],[4,0,1],[4,1,0],[4,2,0],[4,3,0],[5,1,0],[5,3,1]],[11,20,13,8],17],
  [2,1,[[0,0,1],[0,1,0],[0,2,0],[0,3,0],[1,2,1],[1,3,1],[2,0,0],[2,1,0],[2,2,1],[2,3,0],[3,0,1],[3,1,0],[3,2,1],[4,0,1],[4,1,0],[4,2,1],[4,3,0],[5,0,0],[5,2,1],[5,3,1]],[21,15,5,4],17],
  [0,0,[[0,0,0],[0,2,0],[0,3,1],[1,0,0],[1,1,1],[1,2,1],[1,3,1],[2,0,1],[2,1,1],[2,2,1],[2,3,0],[3,1,1],[3,2,1],[4,0,0],[4,1,1],[4,2,0],[5,0,1],[5,1,1],[5,2,0],[5,3,1]],[12,1,19,15],17]
];
// Rotate the original six-by-four puzzles a quarter turn counterclockwise.
const X=y=>64+104*y, Y=x=>612-86*x;
let mirrors,source,target,crystals,limit;
const outcome=$('outcome');
outcome.querySelector('[value="continue"]').onclick=e=>{
  e.preventDefault();
  outcome.close();
  $(solved?'next':'reset').click();
};
function notifyResult(win,hits){
  $('outcome-title').textContent=win?(progress.complete()?'Semua level tuntas!':'Level '+(level+1)+' selesai'):'Putaran habis';
  $('outcome-info').textContent=win?moves+' putaran dan '+hits+' pantulan.': 'Coba susun jalur dari sensor merah menuju laser.';
  outcome.querySelector('[value="continue"]').textContent=win?$('next').textContent:'Coba lagi';
  outcome.showModal();
}
function begin(){
  [source,target, ,crystals=[],limit=level+1]=puzzles[level];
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
  mirrors=puzzles[level][2].map(([x,y,back],i)=>{
    const btn=document.createElement('button');
    btn.style.left=100*X(y)/440+'%';
    btn.style.top=100*Y(x)/756+'%';
    btn.innerHTML='<span></span>';
    $('arena').append(btn);
    const m={x,y,back,btn};
    btn.onclick=()=>{if(solved||level>=5&&moves>=limit)return;m.back^=1;moves++;draw()};
    return m;
  });
  draw();
}
function trace(mask=0,decided=-1){
  let litCells=0;
  let x=-1,y=source,dx=1,dy=0;
  const route=[[X(y),672]],hits=[];
  for(;;){
    x+=dx;y+=dy;
    if(x<0||x>5||y<0||y>3)break;
    litCells|=1<<(x*4+y);
    const i=mirrors.findIndex(v=>v.x===x&&v.y===y);
    if(i<0)continue;
    if(!(decided&(1<<i)))return {branch:i};
    hits.push(i);route.push([X(y),Y(x)]);
    [dx,dy]=(mirrors[i].back^((mask>>i)&1))?[dy,dx]:[-dy,-dx];
  }
  const reached=x===6&&y===target;
  const lit=crystals.filter(c=>litCells&(1<<c));
  const win=reached&&lit.length===crystals.length;
  route.push([Math.max(0,Math.min(440,X(y))),reached?96:x===6?0:x<0?756:Y(x)]);
  return {route,hits,win,lit};
}
function draw(){
  const {route,hits,win,lit}=trace();
  const wasDone=solved||$('arena').classList.contains('stuck');
  const stuck=level>=5&&moves>=limit&&!win;
  const hint=$('tip').hidden||win||stuck?-1:solution(level<5?Infinity:limit-moves);
  mirrors.forEach((m,i)=>{
    const lit=hits.includes(i);
    m.btn.className=[m.back?'back':'',lit?'lit':'',i===hint?'advice':''].join(' ');
    m.btn.setAttribute('aria-disabled',String(win||stuck));
    m.btn.setAttribute('aria-label','Cermin '+(i+1)+', kolom '+(m.y+1)+', baris '+(6-m.x)+', miring ke '+(m.back?'kanan atas':'kanan bawah')+(lit?', terkena sinar':'')+(i===hint?', putar berikutnya':''));
  });
  svg.setAttribute('aria-label','Laser bawah kolom '+(source+1)+', penerima atas kolom '+(target+1)+'. Cermin yang dilalui: '+hits.map(i=>i+1).join(', '));
  $('beam').innerHTML=line(route,'#00263755',13)+line(route,'#07bdb8',8)+line(route,'#90fff1',5)+line(route,'white',2)+line(route,'white',4,'12 130');
  $('crystals').innerHTML=crystals.map(c=>`<g transform="translate(${X(c%4)} ${Y(c>>2)})">
    <path d="M0-21 16 0 0 21-16 0Z" fill="${lit.includes(c)?'#30e0ca':'#ffc04a'}" stroke="#193044" stroke-width="3"/>
    <path d="M0-18 0 6-13 0Z" fill="#fff9"/><path d="M0 6 13 0 0 18Z" fill="#08243255"/>
  </g>`).join('');
  if(crystals.length)svg.setAttribute('aria-label',svg.getAttribute('aria-label')+'. Kristal menyala '+lit.length+' dari '+crystals.length);
  $('receiver').setAttribute('fill',win?'#4affc2':'#fc5533');
  $('tip').textContent=hint<0?'Sisa putaran tidak cukup. Ulangi level ini.':'Putar cermin bertanda di baris '+(6-mirrors[hint].x)+', kolom '+(mirrors[hint].y+1)+'.';
  $('arena').classList.toggle('won',win);
  $('arena').classList.toggle('stuck',stuck);
  result(level<5?moves:moves+' / '+limit,hits.length,stuck?'Putaran habis. Ulangi level ini.':win?'Mercusuar menerima sinyal.':level<5?'Ketuk cermin untuk memutarnya 90°.':crystals.length?'Nyalakan kristal ('+lit.length+'/'+crystals.length+'), lalu capai mercusuar.':'Capai sensor merah dalam '+limit+' putaran.',win);
  if(!wasDone&&(win||stuck))notifyResult(win,hits.length);
}
// Only branch on mirrors that the ray actually reaches.
function solution(budget=Infinity){
  let best=budget+1,index=-1;
  function visit(mask,decided,cost,first){
    if(cost>=best)return;
    const {win,branch}=trace(mask,decided);
    if(win){best=cost;index=first;return}
    if(branch===undefined)return;
    const bit=1<<branch;
    visit(mask,decided|bit,cost,first);
    visit(mask|bit,decided|bit,cost+1,first<0?branch:first);
  }
  visit(0,0,0,-1);
  return index;
}
start();
