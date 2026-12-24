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
const X=x=>75+90*x,Y=y=>45+90*y;
let mirrors,source,target;
function begin(){
  [source,target]=puzzles[level];
  $('arena').querySelectorAll('button').forEach(b=>b.remove());
  mirrors=puzzles[level][2].map(([x,y,back],i)=>{
    const btn=document.createElement('button');
    btn.style.left=X(x)/6+'%';btn.style.top=Y(y)/3.6+'%';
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
  const route=[[12,Y(y)]],hits=[];
  for(let n=0;n<110;n++){
    x+=dx;y+=dy;
    if(x<0||x>5||y<0||y>3)break;
    const m=mirrors.find(v=>v.x===x&&v.y===y);
    if(m){
      hits.push(m);route.push([X(x),Y(y)]);
      [dx,dy]=m.back?[dy,dx]:[-dy,-dx];
    }
  }
  route.push([Math.max(0,Math.min(588,X(x))),Math.max(0,Math.min(360,Y(y)))]);
  const win=x===6&&y===target;
  // Find the smallest set of flips reaching the detector.
  const hint=$('tip').hidden?-1:solution();
  mirrors.forEach((m,i)=>{
    m.btn.className=[m.back?'back':'',hits.includes(m)?'lit':'',!$('tip').hidden&&i===hint?'advice':''].join(' ');
    m.btn.setAttribute('aria-label','Cermin '+(i+1)+', kolom '+(m.x+1)+', baris '+(m.y+1)+', miring ke '+(m.back?'kanan bawah':'kanan atas')+(hits.includes(m)?', terkena sinar':''));
  });
  svg.setAttribute('aria-label','Sinar dari kiri baris '+(source+1)+', detektor kanan baris '+(target+1)+'. Cermin yang dilalui: '+(hits.map(m=>mirrors.indexOf(m)+1).join(', ')||'tidak ada'));
  svg.innerHTML='<g transform="translate(30 0)">'+grid(90)+'</g>'+
    line(route,'var(--electric)',13)+line(route,'white',4)+
    '<rect x="3" y="'+(Y(source)-18)+'" width="19" height="36" rx="6" fill="var(--electric)"/>'+
    '<circle cx="582" cy="'+Y(target)+'" r="15" fill="'+(win?'var(--accent)':'white')+'" stroke="var(--accent)" stroke-width="5"/><circle cx="582" cy="'+Y(target)+'" r="5" fill="var(--ink)"/>';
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