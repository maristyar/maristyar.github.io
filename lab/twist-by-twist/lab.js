'use strict';
const el=id=>document.getElementById(id),regularView=cubeView(el('cube')),flatView=cubeView(el('flatCube'),placeArrows);
let view;
const display=m=>m.replace("'","′");
const examples={2:"L2 R2 F' B2 R F' D B' F B' D B'",3:"R2 D U R' F' L' U2 R F2 U2 R F2 L F2 D2 B' F B' D2 L2"};
let ivyPuzzle,pyramidPuzzle,variant,model,plan,index=0,base=[],manual=false,historyMoves=[],labels=false,playing=false,rate=1,request,timer;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function current(){return plan.states[index]}
const compact=matchMedia('(max-width: 820px), (orientation: portrait), (max-height: 550px)');
compact.onchange=()=>{stop();render()};
let chapter;
function startChapter(c=plan.steps[0]?.chapter||plan.chapters.at(-1)){
  chapter=c;index=c.start;
}
function render(){
  const {steps,chapters}=plan,{start,end,groups}=chapter;
  const done=index===end,finished=done&&index===steps.length;
  const step=done?null:steps[index],group=step?.group;
  view.draw(model,current(),null,0,labels);
  el('cube').dataset.solved=String(current().every((v,i)=>v===i));
  el('learn').setAttribute('aria-pressed',!manual);
  el('practice').setAttribute('aria-pressed',manual);
  el('tutorial').inert=manual;el('sandbox').inert=!manual;
  el('undo').disabled=!historyMoves.length;
  el('manualInfo').textContent=el('cube').dataset.solved==='true'?'Kubus selesai! Pilih gerakan untuk berlatih lagi.':'Putar satu sisi. Tanda ′ membalik arah putaran.';
  if(model.ivy)el('manualInfo').textContent=el('cube').dataset.solved==='true'?'Semua daun sudah cocok!':'Pilih sudut A, B, C atau D. Tanda ′ membalik arah.';
  if(model.pyramid)el('manualInfo').textContent=el('cube').dataset.solved==='true'?'Keempat sisi sudah rapi!':'U atas, L kiri, R kanan, B belakang.';
  const number=chapters.indexOf(chapter)+1;
  const progress='Tahap '+number+' dari '+chapters.length;
  el('stage').setAttribute('aria-label',progress+', '+chapter.title+'. Pilih tahap');
  el('stage').textContent=compact.matches?number+'. '+chapter.title:progress;
  el('target').textContent=compact.matches?'Target':'Lihat target';
  el('target').hidden=!steps.length;
  el('goal').textContent=finished?(model.pyramid?'Pyraminx selesai!':'Kubus selesai!'):chapter.title;
  el('tip').textContent=finished?'Semua sisi sudah sewarna. Ulangi tahap ini atau pilih Acak untuk latihan baru.':chapter.tip;
  el('timeline').max=end-start;el('timeline').value=index-start;
  el('timeline').disabled=!steps.length;
  el('prev').disabled=index===start;el('forward').disabled=done;
  el('auto').textContent=playing?'Jeda':finished?'Acak lagi':done?'Tahap berikutnya':'Putar otomatis';
  el('formula').hidden=!steps.length;
  el('formula').textContent=compact.matches?(done?'Ulangi':'Rumus'):done?'Ulangi tahap':groups.length===1?'Lihat rumus  ›':'Rumus '+(groups.indexOf(group)+1)+' dari '+groups.length+'  ›';
  el('formula').setAttribute('aria-haspopup',done?'false':'dialog');
  if(model.flat)flatRender(el('cube').dataset.solved==='true');
  const strip=document.querySelector('.strip');
  strip.replaceChildren();
  if(done){
    strip.textContent=model.flat?'Berhasil!':finished?'Semua tahap selesai':'Tahap selesai';
    el('instruction').textContent=finished?'': 'Berikutnya — '+steps[index].chapter.title;
    el('rate').style.visibility='hidden';
    return;
  }
  el('rate').style.visibility='';
  const count=compact.matches?5:7;
  const offset=Math.max(0,Math.min(group.seq.length-count,index-group.start-2));
  group.seq.slice(offset,offset+count).forEach((m,j)=>{
    const pos=group.start+offset+j,b=document.createElement('button');
    b.textContent=display(m);b.setAttribute('aria-label','Gerakan '+(pos-start+1)+' '+display(m));
    if(pos===index)b.setAttribute('aria-current','step');
    if(pos<index)b.className='done';
    b.onclick=()=>seek(pos);
    strip.append(b);
  });
  const m=step.m;
  if(model.ivy){
    el('instruction').textContent=(index-start+1)+'/'+(end-start)+'   '+ivyMove(m);
    return;
  }
  if(model.pyramid){
    el('instruction').textContent=(index-start+1)+'/'+(end-start)+'   '+pyramidMove(m);
    return;
  }
  el('instruction').textContent=(index-start+1)+'/'+(end-start)+'   '+(model.flat?'Balik '+flatSides[m[0]]:faceName[m[0]])+' '+(m[1]==='2'?'180°':m[1]==="'"?'90° berlawanan arah jam':'90° searah jarum jam');
}
function ivyMove(m){
  return 'Sudut '+m[0]+(m.endsWith("'")?' ↺':' ↻')+' 120°';
}
function pyramidMove(m){
  return (isTip(m)?'Ujung ':'Lapisan ')+pyramidNames[m[0].toUpperCase()]+(m.endsWith("'")?' ↺':' ↻')+' 120°';
}
const reasons={
  'Sisi hijau':'Setiap gerakan membalik tiga kotak. U2 untuk atas, D2 bawah, L2 kiri, dan R2 kanan. Perhatikan sudut yang ikut berubah saat dua sisi bertemu.',
  'Salib putih':'Satu rusuk punya dua warna. Sejajarkan warna samping dengan pusatnya agar salib putih juga cocok di keempat sisi.',
  'Lapisan putih':'Putar lapisan atas untuk mencari tempat sudut putih. Rangkaian pendek membuka tempat itu, menyisipkan sudut, lalu mengembalikan sisi yang dibuka.',
  'Lapisan tengah':'Rusuk tanpa kuning masuk ke kiri atau kanan. Bagian akhir rumus mengembalikan sudut putih yang sempat bergeser.',
  'Salib kuning':'Rumus membalik arah rusuk atas sambil menjaga dua lapisan bawah. Abaikan sudut saat memeriksa pola kuning.',
  'Sisi kuning':'Rumus memutar sudut agar kuning menghadap atas. Warna samping akan dirapikan setelah seluruh sisi atas kuning.',
  'Posisi sudut':'Cocokkan dua warna samping tiap sudut dengan lapisan bawah. Rumus pertukaran memindahkan sudut tanpa membalik sisi kuning.',
  'Rusuk terakhir':'Rumus menggeser tiga rusuk atas dalam satu siklus. Sudut kembali ke tempat semula setelah satu rangkaian lengkap.'
};
el('formula').onclick=()=>{
  stop();
  if(index===chapter.end){seek(chapter.start);return}
  el('patternTitle').textContent=chapter.title;
  el('why').textContent=chapter.why||reasons[chapter.title];
  el('groups').replaceChildren();
  chapter.groups.forEach(({seq,start},i)=>{
    const b=document.createElement('button');
    const label=document.createElement('small');
    label.textContent='Rumus '+(i+1)+(seq.length===1?' — Atur posisi':'');
    b.append(label,seq.map(display).join(' '));
    b.setAttribute('aria-pressed',start===plan.steps[index].group.start);
    b.onclick=()=>{el('patterns').close();seek(start)};
    el('groups').append(b);
  });
  el('patterns').showModal();
};
function stop(){
  cancelAnimationFrame(request);clearTimeout(timer);playing=false;request=null;
  if(index<chapter.end)el('auto').textContent='Putar otomatis';
  view.draw(model,current(),null,0,labels);
}
function seek(pos){stop();index=pos;render()}
function stageResult(){
  if(index!==chapter.end||document.querySelector('dialog[open]'))return;
  const last=index===plan.steps.length;
  const title=model.flat?flatStage()+' selesai':last?'Semua tahap selesai':'Tahap '+(plan.chapters.indexOf(chapter)+1)+' selesai';
  const detail=last?'Semua warna sudah cocok.':'Berikutnya, '+plan.steps[index].chapter.title+'.';
  gameResult(title,detail,el('auto').textContent,()=>el('auto').click(),'win');
}
function animate(m,finish){
  const start=performance.now(),duration=(m[1]==='2'?800:580)/rate;
  function frame(now){
    const t=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/duration));
    if(t===1){request=null;finish();return}
    view.draw(model,current(),m,t*t*(3-2*t),labels,m[0]);
    request=requestAnimationFrame(frame);
  }
  request=requestAnimationFrame(frame);
}
function advance(dir){
  if(request||index+dir<chapter.start||index+dir>chapter.end)return;
  const step=plan.steps[dir===1?index:index-1];
  if(!step)return;
  animate(dir===1?step.m:inverse(step.m),()=>{
    index+=dir;
    if(index===chapter.end)playing=false;
    render();
    if(dir===1)stageResult();
    if(playing)timer=setTimeout(()=>advance(1),(reduced.matches?950:480)/rate);
  });
}
function setup(n,shuffle=false,level=0){
  if(model)stop();
  variant=n;
  const ivy=n===4,flat=n===1,pyramid=n===5;
  el('regular').classList.toggle('ivy',ivy);
  el('flatCube').setAttribute('aria-label',el('flatTitle').textContent+'. Seret untuk melihat sisi lain.');
  el('cube').setAttribute('aria-label',(ivy?'Ivy Cube':pyramid?'Pyraminx':'Kubus')+' 3D. Seret atau gunakan tombol panah untuk melihat sisi lain.');
  el('layers').hidden=!pyramid;
  flatHint=null;
  if(flat)flatLevel=shuffle?null:level;
  view=flat?flatView:regularView;
  el('regular').classList.toggle('flat',flat);
  el('board').hidden=!flat;el('cube').hidden=flat;
  el('home').classList.remove('away');
  el('flatOptions').hidden=!flat;
  el('concept').setAttribute('aria-controls',flat?'flatHelp':ivy?'ivyHelp':pyramid?'pyramidHelp':'theory');
  el('solve').textContent='Lihat solusi';
  el('hint').hidden=!flat;
  el('solve').hidden=false;
  el('task').textContent='Putar sendiri';
  model=ivy?(ivyPuzzle??=ivyModel()):pyramid?(pyramidPuzzle??=pyramidModel()):cubeModel(flat?3:n,flat);
  base=shuffle?model.scramble():ivy?['A','B']:pyramid?["U","L","r","u"]:flat?[...flatLevels[level]].map(f=>f+'2'):examples[n].split(' ');
  buildTurns(flat);
  plan=model.solve(model.apply(model.home,base));startChapter();historyMoves=[];
  document.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.size===n));
  view.reset(false,false,model.pyramid);render();
}
function changeMode(practice){
  stop();
  if(manual&&!practice&&historyMoves.length){
    base=base.concat(plan.steps.slice(0,index).map(s=>s.m),historyMoves);
    plan=model.solve(current());startChapter();historyMoves=[];
  }
  manual=practice;flatHint=null;render();
}
function turn(m,undo=false){
  if(request||!m)return;
  flatHint=null;
  animate(m,()=>{
    if(undo)historyMoves.pop();else historyMoves.push(m);
    plan.states[index]=model.step(current(),m);
    render();
    if(el('cube').dataset.solved==='true'){
      gameResult(model.flat?flatStage()+' selesai':'Puzzle selesai',historyMoves.length+' putaran. Semua warna sudah cocok.',
        model.flat?el('solve').textContent:'Acak lagi',model.flat?flatNext:()=>setup(variant,true),'win');
    }
  });
}
function buildTurns(flat,tips=true){
  if(model.pyramid){
    [...el('layers').children].forEach((b,i)=>{
      b.setAttribute('aria-pressed',tips===(i===0));
      b.onclick=()=>buildTurns(false,i===0);
    });
  }
  const faces=model.ivy?'ABCD':model.pyramid?(tips?'ulrb':'ULRB'):flat?'LUDR':'RLUDFB';
  el('turns').replaceChildren();
  for(const suffix of flat?['2']:['',"'"])for(const f of faces){
    const b=document.createElement('button'),m=f+suffix;
    b.textContent=display(m);b.onclick=()=>turn(m);
    b.dataset.tooltip=model.ivy?ivyMove(m):model.pyramid?pyramidMove(m):flat?'Balik '+flatSides[f]:faceName[f]+(suffix?' berlawanan arah jam':' searah jarum jam');
    el('turns').append(b);
  }
}
el('learn').onclick=()=>changeMode(false);
el('practice').onclick=()=>changeMode(true);
el('solve').onclick=()=>model.flat&&!model.solution(current()).length?flatNext():changeMode(false);
el('undo').onclick=()=>{if(historyMoves.length)turn(inverse(historyMoves.at(-1)),true)};
el('mix').onclick=()=>setup(variant,true);
el('home').onclick=()=>view.reset(false,false,model.pyramid);
el('home').onpointerup=e=>{if(e.pointerType==='touch')view.reset(false,false,model.pyramid)};
el('letters').onclick=()=>{stop();labels=!labels;el('letters').setAttribute('aria-pressed',labels);render()};
el('rate').onclick=()=>{rate=rate===1?2:rate===2?.5:1;el('rate').textContent=String(rate).replace('.',',')+'×';el('rate').setAttribute('aria-label',el('rate').textContent+' Kecepatan animasi')};
el('auto').onclick=()=>{
  if(playing){stop();render();return}
  if(request)return;
  if(index===plan.steps.length){if(model.flat)flatNext();else setup(variant,true);return}
  if(index===chapter.end){startChapter(plan.steps[index].chapter);render();return}
  playing=true;render();advance(1);
};
el('prev').onclick=()=>{if(playing)stop();advance(-1)};
el('forward').onclick=()=>{if(playing)stop();advance(1)};
el('timeline').oninput=e=>seek(chapter.start+Number(e.target.value));
el('timeline').onchange=stageResult;
const sample=cubeView(el('sample'));
el('target').onclick=()=>{
  stop();

  el('targetName').textContent=chapter.title;
  el('check').textContent=chapter.tip;
  el('example').showModal();
  sample.reset(!model.ivy&&!model.pyramid&&!model.flat&&chapter.end<=plan.chapters[model.size===3?1:0].end,model.flat,model.pyramid);
  sample.draw(model,plan.states[chapter.end],null,0,labels);
};
el('stage').onclick=()=>{
  if(model.flat)return showLevels();
  el('stepTitle').textContent='Pilih tahap';
  stop();
  el('list').replaceChildren();
  for(const [i,c] of plan.chapters.entries()){
    const b=document.createElement('button');
    const num=document.createElement('span');
    num.textContent=String(i+1).padStart(2,'0');
    b.append(num,c.title);
    if(c.start===c.end){
      const status=document.createElement('small');
      status.textContent='Sesuai';
      b.append(status);
    }
    b.disabled=c.start===c.end;
    b.setAttribute('aria-pressed',chapter===c);
    b.onclick=()=>{el('stages').close();chapter=c;seek(c.start)};
    el('list').append(b);
  }
  el('stages').showModal();
};
el('concept').onclick=()=>{

  stop();
  const seq=manual?base.concat(plan.steps.slice(0,index).map(s=>s.m),historyMoves):base;
  if(model.ivy){el('ivySequence').textContent=seq.map(display).join(' ');el('ivyHelp').showModal();el('ivyHelp').scrollTop=0;return}
  if(model.pyramid){el('pyramidSequence').textContent=seq.map(display).join(' ');el('pyramidHelp').showModal();el('pyramidHelp').scrollTop=0;return}
  if(model.flat){el('flatSequence').textContent=seq.map(display).join(' ');el('flatHelp').showModal();el('flatHelp').scrollTop=0;return}
  el('sequence').textContent=seq.map(display).join(' ');
  el('theory').showModal();el('theory').scrollTop=0;
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
bindFlatControls();
document.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{
  if(b.getAttribute('aria-pressed')!=='true'){manual=false;setup(+b.dataset.size)}
});
setup(1);
