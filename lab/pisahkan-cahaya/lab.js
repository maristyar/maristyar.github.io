'use strict';
// L0 in micrometres, from the 2D sweep in the diplexer article.
const samples=[[903,705],[1003,768],[1115,838],[1256,922],[1421,1016],[1573,1107],[1764,1210],[1931,1303],[2237,1463],[2465,1592],[2783,1746],[3049,1879],[3520,2105]];
// Number of slots, length per segment, minimum delivered power (%), available gap indices.
const challenges=[
  [1,4070,90,[4,7]],
  [2,1890,93,[3,11]],
  [3,1130,95,[3,12]],
  [3,1040,96,[0,6,10]],
  [4,850,97,[1,3,11]],
  [4,780,98,[0,1,5,9]],
  [5,800,99,[1,3,4,12]],
  [5,930,99.5,[0,2,5,9,11]],
  [6,750,99.8,[0,1,5,6,10]],
  [6,800,99.9,[1,3,4,7,10,12]]
];
const $=id=>document.getElementById(id);
const progress=levelProgress(document.querySelector('.tuning'),'diplexer-segments');
const fmt=(v,n=2)=>v.toFixed(n).replace('.',',');
const gap=i=>fmt(2.5+i/4);
const bar=n=>Math.cos(Math.PI*n/2)**2;
let pieces,active,size,target,options,success;
function totals(parts,length){
  return [0,1].map(k=>parts.reduce((n,p)=>p===null?n:n+length/samples[p][k],0));
}
function power(parts,length){
  const [a,b]=totals(parts,length);
  return [100*bar(a),100*(1-bar(b))];
}
function button(parent,label,action){
  const el=document.createElement('button');
  el.textContent=label;
  el.onclick=action;
  $(parent).append(el);
  return el;
}
function start(){
  const index=progress.current();
  const [count,length,goal,ids]=freeStudy?[3,1130,0,[0,3,5,7,10,12]]:challenges[index];
  pieces=Array(count).fill(null);
  if(freeStudy)pieces.fill(7);else if(index===0)pieces[0]=ids[0];
  active=0;size=length;target=goal;options=ids;
  $('stage').textContent='Level '+(index+1)+' / 10';
  $('size').textContent=count+' × '+size.toLocaleString('id-ID')+' µm';
  $('mission').textContent='Target daya tiap penerima minimal '+String(goal).replace('.',',')+'%.';
  document.querySelector('.axis').textContent=count===1?'Pilih ukuran celah untuk mengubah jalur sinyal':'Ketuk segmen untuk menggantinya';
  if(freeStudy){
    $('stage').textContent='Eksplorasi';
    $('mission').textContent='Amati daya di masing-masing penerima.';
    document.querySelector('main > p').dataset.task='Pilih segmen, lalu ubah celah dan amati daya di kedua jalur.';
  }
  $('slots').replaceChildren();
  $('parts').replaceChildren();
  $('tip').hidden=true;
  $('hint').setAttribute('aria-expanded','false');
  pieces.forEach((_,i)=>{
    const slot=button('slots','+',()=>{active=i;render()});
    slot.ondragover=e=>e.preventDefault();
    slot.ondrop=e=>{
      e.preventDefault();
      const id=e.dataTransfer.getData('application/x-gap');
      if(id!==''&&ids.includes(Number(id))){active=i;place(Number(id))}
    };
  });
  ids.forEach(id=>{
    const part=button('parts',gap(id),()=>place(id));
    part.setAttribute('aria-label','Pasang celah '+gap(id)+' mikrometer');
    part.draggable=true;
    part.ondragstart=e=>e.dataTransfer.setData('application/x-gap',id);
  });
  render();
}
function place(id){
  pieces[active]=id;
  const empty=pieces.indexOf(null);
  if(empty!==-1)active=empty;
  render();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    $('board').querySelectorAll('.pulse').forEach(el=>el.animate(
      [{transform:'translateX(0px)'},{transform:'translateX(538px)'}],
      {duration:760,easing:'linear'}));
  }
}
function plot(){
  const width=480/pieces.length;
  const colors=['var(--electric)','var(--accent)'];
  let drawing='',ribbons='';
  for(let i=0;i<pieces.length;i++){
    const x=32+i*width;
    drawing+='<rect x="'+(x+2)+'" y="24" width="'+(width-4)+'" height="252" rx="9" fill="'+(i===active?'color-mix(in srgb,var(--electric) 18%,white)':'var(--paper)')+'"/>';
    if(pieces[i]===null)drawing+='<text x="'+(x+width/2)+'" y="157" text-anchor="middle" fill="var(--ink)" font-size="24">'+(i+1)+'</text>';
  }
  for(let lane=0;lane<2;lane++){
    const y=lane?220:80;
    drawing+='<rect x="8" y="'+(y-38)+'" width="520" height="76" fill="none" stroke="var(--muted)" rx="8"/>';
    for(let k=0;k<2;k++){
      const center=y+(k?17:-17);
      let n=0;
      for(let i=0;i<pieces.length;i++){
        const id=pieces[i],x=32+i*width;
        if(id===null){
          const radius=14*(lane?1-bar(n):bar(n));
          drawing+='<rect x="'+x+'" y="'+(center-radius)+'" width="'+width+'" height="'+2*radius+'" fill="'+colors[k]+'" opacity=".25"/>';
          continue;
        }
        const delta=size/samples[id][k];
        const top=[],bottom=[];
        for(let t=0;t<=100;t++){
          const a=bar(n+delta*t/100);
          const radius=14*(lane?1-a:a);
          top.push([x+width*t/100,center-radius]);
          bottom.unshift([x+width*t/100,center+radius]);
        }
        ribbons+='<polygon fill="'+colors[k]+'" points="'+top.concat(bottom).join(' ')+'"/>';
        n+=delta;
      }
      if(!lane)ribbons+='<rect x="8" y="'+(center-14)+'" width="24" height="28" fill="'+colors[k]+'"/>';
      if(k===lane){
        drawing+='<path d="M512 '+center+'H548" stroke="'+colors[k]+'" stroke-width="3" stroke-dasharray="4 4"/>';
      }
    }
    drawing+='<circle cx="552" cy="'+(y+(lane?17:-17))+'" r="7" fill="'+colors[lane]+'"/>'+
      '<text x="591" y="'+(y+(lane?24:-10))+'" text-anchor="middle" fill="var(--ink)" font-size="21">'+(lane?'1550':'1310')+'</text>';
  }
  $('board').innerHTML=drawing+ribbons+'<clipPath id="pathways">'+ribbons+'</clipPath><g clip-path="url(#pathways)"><rect class="pulse" x="-19" width="18" height="300" fill="#fff" opacity=".85"/></g>';
}
function render(){
  const ready=pieces.every(v=>v!==null);
  const values=power(pieces,size);
  success=!freeStudy&&ready&&Math.min(...values)>=target;
  [...$('slots').children].forEach((el,i)=>{
    const empty=pieces[i]===null;
    el.textContent=empty?'+':gap(pieces[i]);
    el.setAttribute('aria-pressed',i===active);
    el.setAttribute('aria-label','Posisi '+(i+1)+(empty?', kosong':', celah '+el.textContent+' mikrometer'));
  });
  [...$('parts').children].forEach((el,i)=>el.setAttribute('aria-pressed',pieces[active]===options[i]));
  values.forEach((v,i)=>{
    const output=$(i?'orange':'blue');
    output.textContent=fmt(v)+'%';
    output.classList.toggle('good',v>=target);
  });
  const [a,b]=totals(pieces,size);
  $('status').textContent=success?window.recordSolution(progress.current(),'Celah mengatur jarak transfer setiap warna.'):
    !ready?'Pilih celah untuk posisi '+(active+1)+'. Amati perubahan daya.':
    'Ganti segmen. Sinyal '+(values[0]<values[1]?'1310':'1550')+' nm paling banyak bocor ke jalur lain.';
  if(freeStudy)$('status').textContent='Ubah celah dan bandingkan kedua warna.';
  $('status').className=success?'success':'';
  $('tip').textContent='Toska '+fmt(a)+'/2, merah bata '+fmt(b)+'/3. Celah kecil memperkuat kopling.';
  if(freeStudy)$('tip').textContent='Tukar urutan segmen. Pola di sepanjang jalur berubah, tetapi daya akhirnya sama.';
  $('next').hidden=!success;
  if(success){
    progress.pass(progress.current());
    $('next').textContent=progress.complete()?'Main dari awal':'Level berikutnya';
  }
  plot();
}
function selectSegment(e){
  const rect=$('board').getBoundingClientRect();
  const i=Math.floor(((e.clientX-rect.left)*640/rect.width-32)*pieces.length/480);
  if(i<0||i>=pieces.length)return false;
  active=i;
  return true;
}
$('board').onclick=e=>{if(selectSegment(e))render()};
$('board').ondragover=e=>e.preventDefault();
$('board').ondrop=e=>{
  e.preventDefault();
  const raw=e.dataTransfer.getData('application/x-gap');
  if(raw!==''&&options.includes(Number(raw))&&selectSegment(e))place(Number(raw));
};
$('hint').onclick=()=>{
  $('tip').hidden=!$('tip').hidden;
  $('hint').setAttribute('aria-expanded',String(!$('tip').hidden));
};
$('reset').onclick=()=>window.restartLab();
$('next').onclick=()=>{
  if(success&&progress.advance()){
    start();
    $('stage').focus({preventScroll:true});
    $('stage').scrollIntoView({block:'nearest'});
  }
};
start();
