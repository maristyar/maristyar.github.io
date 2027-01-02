'use strict';
const key='mr-logic-2',record=loadPuzzle(key,{done:loadPuzzle('mr-logic-1',{}).done||0,best:[]});
const meaning={AND:'Keduanya 1',OR:'Minimal satu 1',XOR:'Nilai berbeda',NAND:'Minimal satu 0',NOR:'Keduanya 0',XNOR:'Nilai sama'};
let tested=false;
function pickGate(i){
 if(won)return;
 const input=stage.inputs[selected],values=Circuit.evaluate(stage.board,config,input);
 const [a,b]=stage.board[i];
 const options=stage.menus[i].map(name=>{
  const trial=config.slice();trial[i]=name;
  const output=Circuit.evaluate(stage.board,trial,input)[i];
  return [name,()=>{
   historyOfMoves.push([i,config[i]]);
   config[i]=name;tested=false;draw();
  },config[i]===name,output];
 });
 showPopup('Pilih gerbang','Masukan '+values[a]+' dan '+values[b]+'. Angka di kanan adalah keluaran.',options);
 const list=popup.querySelector('div');list.className='gate-list';
 [...list.children].forEach((button,j)=>{
  const [name,,active,out]=options[j];
  button.innerHTML='<b>'+name+'</b><span>'+meaning[name]+'</span><strong>→ '+out+'</strong>';
  button.disabled=active;
 });
}
const board=el('circuit'),wires=board.querySelector('svg'),truth=el('truth');
let index,stage,config,selected,historyOfMoves,won;
function start(n){
 index=n;stage=Circuit.make(n);tested=false;
 config=stage.initial.slice();historyOfMoves=[];won=false;
 selected=Circuit.read(stage,config).findIndex((v,i)=>v!==stage.target[i]);
 el('stage').firstChild.nodeValue='Level '+(n+1)+' / 42 ';
 board.querySelectorAll('button').forEach(b=>b.remove());
 stage.board.forEach(([a,b,x,y],i)=>{
  const button=document.createElement('button');
  button.className='chip';button.style.left=x/3.6+'%';button.style.top=y/3.15+'%';
  button.onclick=()=>pickGate(i);
  board.append(button);
 });
 truth.replaceChildren();truth.style.setProperty('--count',stage.inputs.length);
 truth.innerHTML='<div><span>'+('ABC'.slice(0,stage.inputs[0].length))+'</span><span>Hasil</span><span>Target</span></div>';
 stage.inputs.forEach((bits,i)=>{
  const button=document.createElement('button');
  button.innerHTML='<span>'+bits+'</span> <span></span> <span>'+stage.target[i]+'</span>';
  button.onclick=()=>{selected=i;draw()};
  truth.append(button);
 });
 draw();
}
function draw(){
 const results=Circuit.read(stage,config);
 const match=results.filter((v,i)=>v===stage.target[i]).length;
 const values=Circuit.evaluate(stage.board,config,stage.inputs[selected]);
 let paths='',pads='';
 // Draw each contact on its wire's centerline in the SVG's coordinate system.
 const pin=(x,y)=>{pads+='<rect class="pin" x="'+(x-4)+'" y="'+(y-5)+'" width="8" height="10" rx="1.4"/>'};

 const outputY=Math.min(292,Math.max(...stage.outputs.map(i=>stage.board[i][3]))+45);
 const link=(d,value)=>{paths+='<path d="'+d+'" class="wire '+(value?'hot':'')+'"/>'};
 stage.board.forEach(([a,b,x,y],i)=>{
  [a,b].forEach((source,j)=>{
   const dx=x+(j?25:-25);
   pin(dx,y-23);
   if(typeof source==='string'){
    link('M'+dx+' '+(y-36)+'V'+(y-18),values[source]);
    pads+='<g transform="translate('+dx+' '+(y-42)+')"><rect x="-19" y="-11" width="38" height="21" rx="5" fill="#113c3a"/><text fill="'+(values[source]?'#96ffcf':'#c4d8cd')+'">'+source+' '+values[source]+'</text></g>';
   }else{
    const [,,sx,sy]=stage.board[source];
    const branch=stage.board.filter(row=>row.slice(0,2).includes(source)).length>1;
    const via=branch?sy+34:(sy+y)/2;
    if(branch&&dx<sx)pads+='<circle cx="'+sx+'" cy="'+via+'" r="4.2" fill="'+(values[source]?'#7ef0c1':'#bf9868')+'"/>';
    link('M'+sx+' '+(sy+18)+'V'+via+'H'+dx+'V'+(y-18),values[source]);
   }
  });
  pin(x,y+23);
  const out=stage.outputs.indexOf(i);
  if(out!==-1){
   link('M'+x+' '+(y+15)+'V'+outputY,values[i]);
   pads+='<circle cx="'+x+'" cy="'+outputY+'" r="12" stroke="#c9ac78" stroke-width="2" fill="'+(values[i]?'#86ffd2':'#163c38')+'"/><text x="'+x+'" y="'+outputY+'" fill="'+(values[i]?'#163c38':'white')+'">'+values[i]+'</text>';
  }
  const chip=board.querySelectorAll('button')[i];
  chip.innerHTML='<span>'+config[i]+'</span> <b>'+values[i]+'</b>';
  chip.setAttribute('aria-label',config[i]+' '+values[i]+', chip '+(i+1)+', ganti gerbang');
  chip.classList.toggle('live',!!values[i]);chip.classList.remove('advice');
 });
 const stamp=index<6?'<text x="180" y="39" class="stamp">LOGIC  /  0'+(index+1)+'</text>':'';
 wires.innerHTML=stamp+paths+pads;
 const count=historyOfMoves.length;
 el('moves').textContent=count+' / '+stage.par;
 el('match').textContent=(tested?match:'–')+' / '+results.length;
 el('undo').disabled=!count;
 results.forEach((result,i)=>{
  const b=truth.children[i+1];
  b.children[1].textContent=result;
  b.setAttribute('aria-pressed',selected===i);
  b.classList.toggle('hit',tested&&result===stage.target[i]);
  b.classList.toggle('miss',tested&&result!==stage.target[i]);
  b.setAttribute('aria-label',[stage.inputs[i],result,stage.target[i]].join(' '));
  b.setAttribute('aria-description','Masukan '+stage.inputs[i]+', hasil '+result+', target '+stage.target[i]);
 });
 el('message').textContent=tested?(match===results.length?'Semua keluaran cocok.':'Periksa masukan '+stage.inputs[results.findIndex((v,i)=>v!==stage.target[i])]+'. Keluaran berbeda dari target.'):index===41?'Full adder. Kiri jumlah, kanan carry.':index===17?'Half adder. Kiri jumlah, kanan carry.':'Pilih chip, lalu uji rangkaian. Angka di chip mengikuti kolom terpilih.';
 if(tested&&match===results.length&&!won){
  won=true;record.done=Math.max(record.done,index+1);record.best[index]=Math.min(count,record.best[index]??Infinity);
  savePuzzle(key,record);
  showPopup(index===41?'42 level tuntas':'Level '+(index+1)+' selesai',count+' perubahan. Minimum '+stage.par+'. Terbaik Anda '+record.best[index]+'.',
    [[index===41?'Pilih level':'Level berikutnya',()=>index===41?choose():start(index+1)],['Main lagi',()=>start(index)]],false,'win');
 }
 el('test').textContent=won?'Lanjut':'Uji';
 el('hint').disabled=won;
}
function choose(){
 showPopup('Pilih level',record.done+' dari 42 selesai',Array.from({length:42},(_,i)=>[String(i+1),i<=record.done?()=>start(i):null,i===index]),true);
}
el('stage').onclick=choose;
el('undo').onclick=()=>{
 if(!historyOfMoves.length)return;
 const [i,gate]=historyOfMoves.pop();config[i]=gate;won=tested=false;draw();
};
el('test').onclick=()=>{
 if(won)return index===41?choose():start(index+1);
 tested=true;draw();
};
el('hint').onclick=()=>{
 const {answer}=Circuit.solve(stage,config);
 const i=answer.findIndex((v,j)=>config[j]!==v);
 if(i<0){el('message').textContent='Tekan Uji untuk memeriksa rangkaian.';return}
 board.querySelectorAll('button')[i].classList.add('advice');
 el('message').textContent='Chip bertanda harus bernilai 1 bila '+meaning[answer[i]].toLowerCase()+'.';
};
el('restart').onclick=()=>start(index);
start(Math.min(41,record.done));
