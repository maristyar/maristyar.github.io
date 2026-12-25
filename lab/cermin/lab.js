'use strict';
// Each turn lies on a 90-unit grid. 1 is a backslash mirror.
const puzzles=[
  [2,0,[[1,2,1],[1,0,0],[4,2,0]]],
  [1,0,[[1,1,0],[1,3,1],[4,3,1],[4,0,0],[3,2,0],[5,2,1]]],
  [3,2,[[2,3,1],[2,1,1],[0,1,1],[0,0,0],[4,0,0],[4,2,0],[5,3,1],[3,1,0]]],
  [2, 0, [[5, 1, 0], [5, 0, 1], [2, 3, 1], [5, 2, 1], [4, 0, 0], [3, 0, 1], [4, 2, 0], [5, 3, 0], [3, 1, 1], [3, 2, 1], [4, 1, 0], [2, 1, 1]]],
  [2, 3, [[5, 1, 0], [1, 1, 1], [0, 0, 0], [1, 0, 0], [5, 2, 0], [3, 1, 1], [2, 1, 1], [3, 3, 1], [5, 0, 1], [2, 0, 1], [1, 2, 1], [0, 1, 0]]],
  [3, 0, [[2, 1, 1], [1, 0, 1], [0, 1, 1], [0, 0, 0], [2, 0, 0], [3, 0, 0], [4, 2, 1], [4, 3, 0], [5, 2, 0], [1, 2, 1], [0, 3, 1], [4, 0, 0]]],
  [2, 3, [[5, 3, 0], [2, 2, 1], [4, 0, 0], [0, 1, 1], [5, 1, 0], [5, 0, 0], [2, 3, 1], [1, 0, 1], [1, 1, 0], [1, 2, 1], [5, 2, 1], [0, 3, 0]]],
  [2, 2, [[0, 1, 1], [3, 1, 1], [5, 1, 0], [3, 2, 1], [1, 1, 1], [3, 3, 0], [4, 0, 0], [5, 2, 0], [5, 3, 1], [1, 0, 0], [4, 2, 1], [0, 2, 1]]],
  [2, 1, [[4, 2, 1], [4, 1, 0], [3, 2, 0], [2, 2, 1], [0, 0, 0], [1, 0, 0], [2, 0, 1], [3, 0, 0], [3, 1, 0], [5, 1, 1], [5, 3, 1], [3, 3, 0]]],
  [0, 1, [[0, 0, 0], [2, 0, 0], [0, 2, 0], [4, 3, 1], [2, 2, 1], [1, 0, 1], [5, 1, 0], [3, 0, 1], [3, 3, 1], [4, 0, 0], [1, 3, 0], [5, 3, 1]]]
];
const X=x=>135+90*x,Y=y=>45+90*y;
let mirrors,source,target;
function begin(){
  [source,target]=puzzles[level];
  $('arena').querySelectorAll('button').forEach(b=>b.remove());
  mirrors=puzzles[level][2].map(([x,y,back],i)=>{
    const btn=document.createElement('button');
    btn.style.left=100*X(x)/svg.viewBox.baseVal.width+'%';btn.style.top=Y(y)/3.6+'%';
    btn.innerHTML='<span>'+(i+1)+'</span>';
    $('arena').append(btn);
    const m={x,y,back,btn};
    btn.onclick=()=>{m.back^=1;moves++;draw()};
    return m;
  });
  draw();
}
function draw(){
  let x=-1,y=source,dx=1,dy=0;
  const route=[[X(-1),Y(y)]],hits=[];
  for(let n=0;n<110;n++){
    x+=dx;y+=dy;
    if(x<0||x>5||y<0||y>3)break;
    const m=mirrors.find(v=>v.x===x&&v.y===y);
    if(m){
      hits.push(m);route.push([X(x),Y(y)]);
      [dx,dy]=m.back?[dy,dx]:[-dy,-dx];
    }
  }
  route.push([X(x),Math.max(0,Math.min(360,Y(y)))]);
  const win=x===6&&y===target;
  // Find the smallest set of flips reaching the detector.
  const hint=$('tip').hidden?-1:solution();
  mirrors.forEach((m,i)=>{
    m.btn.className=[m.back?'back':'',hits.includes(m)?'lit':'',!$('tip').hidden&&i===hint?'advice':''].join(' ');
    m.btn.setAttribute('aria-label','Cermin '+(i+1)+', kolom '+(m.x+1)+', baris '+(m.y+1)+', miring ke '+(m.back?'kanan bawah':'kanan atas')+(hits.includes(m)?', terkena sinar':''));
  });
  svg.setAttribute('aria-label','Sinar dari kiri baris '+(source+1)+', detektor kanan baris '+(target+1)+'. Cermin yang dilalui: '+(hits.map(m=>mirrors.indexOf(m)+1).join(', ')||'tidak ada'));
  const mounts=mirrors.map(m=>`<g transform="translate(${X(m.x)} ${Y(m.y)})">
    <circle cy="3" r="26" fill="#0c2735"/>
    <circle r="25" fill="#275060" stroke="#64838e" stroke-width="2"/></g>`).join('');
  svg.innerHTML=instrumentDefs+`
    <rect width="720" height="360" fill="#153645"/>
    <defs><pattern id="bench" width="90" height="90" patternUnits="userSpaceOnUse">
      <path d="M90 0H0V90" fill="none" stroke="#afcfda" stroke-width="2" opacity=".16"/>
    </pattern></defs><rect width="720" height="360" fill="url(#bench)"/>`+mounts+
    line(route,'#46d6c6',7)+line(route,'#dbfffa',2)+
    `<g transform="translate(44 ${Y(source)})">
      <rect x="-32" y="-14" width="58" height="32" rx="5" fill="#051f2b"/>
      <rect x="-30" y="-17" width="46" height="32" rx="5" fill="url(#alloy)"/>
      <rect x="12" y="-12" width="16" height="24" rx="3" fill="#52cabb"/>
      <rect x="25" y="-8" width="5" height="16" rx="2" fill="white"/></g>
    <g transform="translate(675 ${Y(target)})">
      <circle r="23" fill="#102a36" stroke="#b1c7cd" stroke-width="3"/>
      <circle r="15" fill="${win?'#74e5cc':'url(#bead)'}"/></g>`;
  $('tip').textContent=win?'Coba ulangi dengan lebih sedikit putaran.':'Putar cermin '+(hint+1)+' yang ditandai garis putus-putus.';
  const limit=level+1;
  const efficient=level<5||moves<=limit;
  if(!efficient)$('tip').textContent='Ulangi level. Susun jalur dari detektor ke sumber sebelum memutar cermin.';
  result(level<5?moves:moves+' / '+limit,hits.length,!efficient?'Batas putaran terlewati. Tekan Ulangi.':win?hits.length+' pantulan. Sudut datang sama dengan sudut pantul.':level<5?'Putar cermin agar sinar mencapai lingkaran merah bata di kanan.':'Capai detektor dalam '+limit+' putaran. Rencanakan dari kedua ujung.',win&&efficient);
}
function solution(){
  let best=Infinity,index=-1;
  for(let mask=0;mask<2**mirrors.length;mask++){
    const count=mask.toString(2).split('1').length-1;
    if(count>=best)continue;
    let x=-1,y=source,dx=1,dy=0;
    for(let j=0;j<110;j++){
      x+=dx;y+=dy;
      if(x<0||x>5||y<0||y>3)break;
      const i=mirrors.findIndex(m=>m.x===x&&m.y===y);
      if(i>=0)[dx,dy]=(mirrors[i].back^((mask>>i)&1))?[dy,dx]:[-dy,-dx];
    }
    if(x===6&&y===target){best=count;index=mirrors.findIndex((m,i)=>mask&(1<<i))}
  }
  return index;
}
start();
