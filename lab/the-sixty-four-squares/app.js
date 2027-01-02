import {Chess,SQUARES} from './vendor/chess.js';
import {evaluate,grade,continuation,feedback,purpose} from './coach.js';
import {classroom,drills} from './training.js';
import {icon} from './pieces.js';
import {lessons,challenges,position,names,explain,side,notation} from './course.js';
import {references} from './lessons.js';
import {search,stop} from './engine.js';

const $=id=>document.getElementById(id), board=$('board'),dialog=$('theory'),content=$('content');
const other=c=>c==='w'?'b':'w';
const modes={play:'Mainkan satu partai atau pelajari langkah pertama.',study:'Pelajari satu konsep, lalu coba sendiri di papan.',puzzle:'Baca posisi dan temukan langkah terbaik.'};
const ranks=['Pemula','Dasar','Menengah','Mahir','Pakar'];
const times=[['Bebas',0,0],['Blitz 3+2',180,2],['Rapid 10+0',600,0],['Klasik 60+30',3600,30]];
const key='mr-chess-1';
const html=(tag,text,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
function button(text,fn,cls=''){
 const el=html('button',text,cls);el.onclick=fn;return el;
}
function add(text,fn,cls='option'){
 const b=button(text,fn,cls);content.append(b);return b
}
function sheet(title,...lines){
 delete dialog.dataset.panel;
 delete dialog.dataset.result;
 $('heading').textContent=title;content.replaceChildren(...lines.map(t=>html('p',t)));
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function close(){dialog.close()}
$('close').onclick=close;
const link=(name,url)=>{const a=html('a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
function guide(){
 sheet('Panduan catur','Pilih buah lalu petak tujuan, atau seret buah. Titik menandai langkah sah. Cincin menandai tangkapan.');
 for(const [name,body] of notation){
  const d=html('details','');d.append(html('summary',name),html('p',body));content.append(d)
 }
 content.append(html('h3','Bacaan dan latihan'));
 for(const ref of references){const p=html('p','');p.append(link(...ref));content.append(p)}
 content.append(html('h3','Perangkat lunak'));
 const p=html('p','');p.append(link('chess.js 1.4.0','vendor/chess-LICENSE.txt'),' dan ',link('Stockfish.js 18','vendor/stockfish-LICENSE.txt'),' (GPLv3). ',link('Kode sumber Stockfish.js','https://github.com/nmrugg/stockfish.js/tree/3f5d4d17bee569cbec41d5f6abed23717eb17c01'));
 content.append(p,html('p','Tutor membandingkan langkah dengan Stockfish. Puzzle biasa dan latihan posisi terbuka menerima alternatif yang sebanding. Soal notasi, teknik khusus dan Puzzle Rush mengikuti target latihan. Dalam tinjauan, penurunan sekitar 0,45 pion ditandai kurang tepat, 1 pion kesalahan, dan 2,5 pion blunder. Nilai analisis Stockfish adalah perkiraan dari sisi Putih. Angka positif menguntungkan Putih, angka negatif menguntungkan Hitam.','ref'));
}
$('concept').onclick=guide;
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
let config=saved.config||{ai:true,level:1,human:'w',timer:0},clock=saved.clock||{w:0,b:0},result=saved.result||'';
let play=new Chess();
try{if(saved.pgn)play.loadPgn(saved.pgn)}catch{play=new Chess();result=''}
let mode='play',g=play,flipped=config.human==='b',selected='',hint='',busy=false,serial=0,task,step=0,complete=false,demo=false;
let tick=performance.now(),running=!!play.history().length&&!result,rush=0,score=0,review=null,analysis='';
const done={study:new Set(saved.study),puzzle:new Set(saved.puzzle)};
const indices={study:saved.lesson||0,puzzle:saved.puzzleIndex||0};
let high=saved.high||0;
const learned=new Set(saved.learned),retry=new Set(saved.retry),solo=new Set(saved.solo);
const {drill,explore}=classroom({sheet,html,button,content,add,learned,persist,path});
let assisted=false;
const taskId=()=>mode+'-'+indices[mode];
function markAssisted(){
 assisted=true;retry.add(taskId());persist()
}
function path(){
 sheet('Jalur belajar','Selesai '+done.study.size+' dari '+lessons.length+' pelajaran dan '+done.puzzle.size+' dari '+challenges.length+' puzzle.');
 const first=drills.findIndex(d=>!learned.has(d[0]));
 const missed=[...retry][0];
 const jump=(kind,i)=>{if(mode!==kind)switchMode(kind);loadTask(i)};
 if(first>=0)add('Mulai gerak '+names[drills[first][0]],()=>drill(first),'solid');
 else if(missed){
  const [kind,index]=missed.split('-');
  add('Ulangi tanpa bantuan: '+(kind==='study'?lessons:challenges)[index].title,()=>jump(kind,+index),'solid')
 }else{
  const kind=lessons.some((_,i)=>!solo.has('study-'+i))?'study':'puzzle';
  const items=kind==='study'?lessons:challenges,i=items.findIndex((_,n)=>!solo.has(kind+'-'+n));
  if(i>=0)add('Lanjutkan: '+items[i].title,()=>jump(kind,i),'solid');
  else content.append(html('p','Semua latihan telah diselesaikan mandiri.'))
 }
 add('Jelajah pembukaan',()=>explore());
 content.append(html('h3','Gerak buah ('+learned.size+'/6)'),html('p','Ketuk tujuan buah yang ditandai. Selesaikan dua tantangan untuk setiap buah.','ref'));
 const tiles=html('div','','drills');
 drills.forEach(([type],i)=>{
  const b=button(names[type],()=>drill(i));
  b.insertAdjacentHTML('afterbegin',icon(type,'w'));
  b.setAttribute('aria-label',names[type]);
  if(learned.has(type)){b.classList.add('passed');b.append(' \u2713')}
  tiles.append(b)
 });
 content.append(tiles,html('h3','Penguasaan materi'),html('p','Mandiri berarti selesai tanpa petunjuk, peragaan, atau salah langkah. Ulangi soal berbantuan untuk mengujinya lagi. Progres lama tetap tercatat sebagai selesai.','ref'));
 for(const [kind,items] of [['study',lessons],['puzzle',challenges]]){
  content.append(html('h3',kind==='study'?'Belajar':'Puzzle'));
  for(const group of new Set(items.map(t=>t.group))){
   const ids=items.map((t,i)=>t.group===group?i:-1).filter(i=>i>=0);
   const independent=i=>solo.has(kind+'-'+i)&&!retry.has(kind+'-'+i);
   const count=ids.filter(independent).length;
   const next=ids.find(i=>retry.has(kind+'-'+i))??ids.find(i=>!independent(i))??ids[0];
   const b=add(group,()=>jump(kind,next));
   b.append(html('span',count+'/'+ids.length+' mandiri','ref'));
   const bar=html('progress','');bar.max=ids.length;bar.value=count;bar.setAttribute('aria-label',group);content.append(bar)
  }
 }
}
const list=()=>mode==='study'?lessons:challenges;
const elapsed=()=>Math.max(0,Math.ceil((rush-performance.now())/1000));
const timed=()=>mode==='play'&&config.timer>0&&!result&&!review;
const current=()=>review||g;
function persist(){
 try{localStorage.setItem(key,JSON.stringify({pgn:play.pgn(),result,config,clock,study:[...done.study],puzzle:[...done.puzzle],lesson:indices.study,puzzleIndex:indices.puzzle,high,learned:[...learned],retry:[...retry],solo:[...solo]}))}catch{}
}
function cancel(){
 serial++;stop();busy=false;demo=false;selected=hint='';analysis='';
}
function coords(i){return SQUARES[flipped?63-i:i]}
const cells=SQUARES.map((_,i)=>{
 const b=button('',()=>activate(coords(i)));
 board.append(b);return b;
});
let drag=null,skipClick=false;
board.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button');
 if(!b||e.button!==0||!e.isPrimary)return;
 skipClick=false;
 const sq=b.dataset.square;
 if(!interactive()||g.get(sq)?.color!==g.turn())return;
 drag={sq,x:e.clientX,y:e.clientY,b,id:e.pointerId};
 b.setPointerCapture(e.pointerId);
});
board.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moving&&Math.hypot(dx,dy)<7)return;
 if(!drag.moving){drag.moving=true;selected=drag.sq;draw()}
 const svg=drag.b.querySelector('svg');
 if(svg){svg.style.transform='translate('+dx+'px,'+dy+'px)';svg.style.zIndex=1}
});
board.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(!d.moving)return;
 skipClick=true;
 const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('#board button')?.dataset.square;
 draw();if(to&&to!==d.sq)choose(to);
});
board.addEventListener('pointercancel',()=>{drag=null;draw()});
board.addEventListener('click',e=>{if(skipClick&&e.detail){skipClick=false;e.stopPropagation()}},true);
function draw(move){
 const game=current(),last=game.history({verbose:true}).at(-1);
 const options=selected?game.moves({square:selected,verbose:true}):[];
 cells.forEach((b,i)=>{
  const sq=coords(i),p=game.get(sq),x=i%8,y=i>>3;
  b.dataset.square=sq;
  b.className=[(x+y)%2?'dark':'',sq===selected?'selected':'',options.some(m=>m.to===sq)?'legal':'',last&&[last.from,last.to].includes(sq)?'last':'',hint.includes(sq)?'hint':'',p?.type==='k'&&p.color===game.turn()&&game.inCheck()?'danger':''].join(' ');
  b.setAttribute('aria-label',sq+(p?' '+names[p.type]+' '+side(p.color):' kosong'));
  b.innerHTML=(p?icon(p.type,p.color):'')+(!x?'<small aria-hidden="true" class="rank" data-coordinate="'+sq[1]+'"></small>':'')+(y===7?'<small aria-hidden="true" class="file" data-coordinate="'+sq[0]+'"></small>':'');
  if(move?.to===sq&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const from=cells[flipped?63-SQUARES.indexOf(move.from):SQUARES.indexOf(move.from)];
   const box=b.getBoundingClientRect(),a=from.getBoundingClientRect();
   b.querySelector('svg')?.animate([{transform:'translate('+(a.x-box.x)+'px,'+(a.y-box.y)+'px)'},{transform:'none'}],{duration:155,easing:'ease-out'})
  }
 });
}
function interactive(){return !busy&&!review&&!dialog.open&&(mode==='play'?!result&&(!config.ai||g.turn()===config.human):!complete)}
function activate(sq){if(interactive())choose(sq)}
function choose(sq){
 if(!interactive())return;
 if(g.get(sq)?.color===g.turn()){
  selected=selected===sq?'':sq;draw();return
 }
 if(!selected)return;
 const possible=g.moves({square:selected,verbose:true}).filter(m=>m.to===sq);
 if(!possible.length){$('note').textContent=g.inCheck()?'Raja sedang skak. Lindungi raja dahulu.':'Pilih salah satu petak bertanda.';return}
 if(possible.length===1){submit(possible[0]);return}
 sheet('Promosi pion','Pilih pengganti pion di '+sq+'.');
 const group=html('div','','pieces');content.append(group);
 for(const m of possible){
  const b=button(names[m.promotion],()=>{close();submit(m)});
  b.insertAdjacentHTML('afterbegin',icon(m.promotion,m.color));group.append(b)
 }
}
function render(message='',move){
 draw(move);
 const game=current(),live=mode==='play';
 for(const [id,col] of [['top',flipped?'w':'b'],['bottom',flipped?'b':'w']]){
  const bar=$(id),active=game.turn()===col&&!resultForMode();
  bar.classList.toggle('active',active);
  const name=side(col)+(live&&config.ai?(config.human===col?' (Anda)':' (COM)'):'');
  bar.innerHTML=icon('p',col);
  bar.append(html('span',name));
  if(active){
   const mark=html('span','','turn-mark');
   mark.setAttribute('role','img');
   mark.setAttribute('aria-label','Giliran '+name);
   mark.dataset.tooltip='Giliran '+name;
   bar.append(mark)
  }
  bar.dataset.side=col;
  bar.append(html('time',''));
 }
 updateTimers();
 for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.mode===mode);
 $('intro').textContent=modes[mode];
 const trail=$('trail'),actions=$('actions');
 trail.replaceChildren();actions.replaceChildren();
 const tool=(text,fn,primary=false)=>{
  const b=button(text,fn,primary?'solid':'');actions.append(b);return b
 };
 const turn=side(game.turn())+(game.inCheck()?' dalam skak.':' melangkah.');
 $('prevTask').hidden=$('nextTask').hidden=live||!!rush;
 if(live){
  $('pickerLabel').textContent=review?'Analisis semua langkah':(config.ai?'vs COM, '+ranks[config.level]:'Dua pemain')+' / '+times[config.timer][0];
  const history=play.history({verbose:true});
  if(!history.length)trail.textContent='Pilih buah untuk melihat langkah sah.';
  history.forEach((m,i)=>{
   if(m.color==='w'||!i)trail.append(html('span',m.before.split(' ')[5]+(m.color==='w'?'.':'...')));
   const b=button(m.san,()=>{if(result)inspect(i+1);else $('note').textContent=m.san+' berarti '+explain(m)+'.'});
   if(review&&review.history().length===i+1)b.setAttribute('aria-current','step');
   trail.append(b)
  });
  trail.scrollLeft=trail.scrollWidth;
  if(review){
   const i=review.history().length;
   const active=trail.querySelector('[aria-current]');if(active)trail.scrollLeft=active.offsetLeft-trail.offsetLeft-trail.clientWidth/2;
   else trail.scrollLeft=0;
   tool('Kembali',()=>inspect(i-1)).disabled=!i;
   tool('Berikut',()=>inspect(i+1)).disabled=i===history.length;
   tool('Selesai',()=>{cancel();review=null;render()},true);
  }else{
   if(!result)tool('Urungkan',undo).disabled=history.length<((config.ai&&config.human==='b')?2:1);
   else tool('Tinjau',()=>inspect(0)).disabled=!history.length;
   tool('Menu',menu);
   tool('Partai baru',settings,true);
  }
  $('note').textContent=message||(review?analysis:result||(busy?'Komputer berpikir…':turn));
 }else{
  const idx=indices[mode],study=mode==='study';
  const label=study?'Pelajaran':'Puzzle';
  $('prevTask').disabled=idx===0;
  $('nextTask').disabled=idx===list().length-1;
  $('prevTask').ariaLabel=label+' sebelumnya';
  $('nextTask').ariaLabel=label+' berikutnya';
  $('pickerLabel').textContent=rush?'Puzzle Rush / '+score+' benar':(idx+1)+' / '+list().length+'   '+(study?task.title:task.group);
  trail.textContent=demo?'Demonstrasi':complete?'Latihan selesai':(study?task.group:side(g.turn()))+'  /  Langkah '+(Math.floor(step/2)+1)+' dari '+Math.ceil(task.line.length/2);
  if(!rush&&!demo&&!busy)trail.append(button('Jalur belajar',path,'path'));
  if(complete&&rush){
   trail.textContent='Tepat!';
  }else if(busy&&!demo&&!rush){
   tool('Ulangi',()=>loadTask(idx));
  }else if(complete){
   tool('Ulangi',()=>loadTask(idx));tool('Pembahasan',lessonInfo);tool(idx===list().length-1?'Dari awal':'Berikutnya',nextTask,true)
  }else if(demo){
   tool('Coba sendiri',()=>{loadTask(idx);assisted=true},true)
  }else if(rush){
   tool('Lewati',nextTask);tool('Akhiri',endRush)
  }else{
   tool('Petunjuk',clue);tool(study?'Peragaan':'Solusi',demonstrate);tool(study?'Materi':'Puzzle Rush',study?lessonInfo:startRush,true);
  }
  $('note').textContent=message||(study?instruction():task.body)
 }
}
function instruction(){
 const m=expected();
 if(indices.study<8)return m.san+' berarti '+explain(m)+'. Coba di papan.';
 return task.body.split('. ')[0].replace(/\.$/,'')+'.';
}
function updateTimers(){
 for(const id of ['top','bottom']){
  const el=$(id),col=el.dataset.side;if(!col)continue;
  const seconds=Math.ceil(clock[col]);
  const value=timed()?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):rush&&id==='bottom'?elapsed()+' dtk':'';
  const time=el.querySelector('time');
  if(time.textContent!==value)time.textContent=value;
 }
}
function resultForMode(){return mode==='play'?result:complete}
function fingerprint(fen){return fen.split(' ').slice(0,4).join(' ')}
function occurrences(game){
 const h=game.history({verbose:true});
 return 1+h.filter(m=>fingerprint(m.before)===fingerprint(game.fen())).length
}
const count50=game=>Number(game.fen().split(' ')[4]);
function endReason(){
 if(play.isCheckmate())return side(other(play.turn()))+' menang dengan skakmat.';
 if(play.isStalemate())return 'Remis karena pat.';
 if(play.isInsufficientMaterial())return 'Remis karena materi tidak cukup.';
 if(count50(play)>=150)return 'Remis setelah 75 langkah.';
 if(occurrences(play)>=5)return 'Remis karena posisi berulang lima kali.';
 return ''
}
function finish(reason){
 cancel();running=false;result=reason;
 play.setHeader('Result',reason.startsWith('Putih')?'1-0':reason.startsWith('Hitam')?'0-1':'1/2-1/2');
 persist();render();sheet('Partai selesai',reason);
 dialog.dataset.result='finish';
 add('Tinjau partai',()=>{close();inspect(play.history().length)},'outline');
 if(play.history().length)add('Analisis semua langkah',report);
 add('Partai baru',settings,'solid')
}
function charge(){
 const now=performance.now();
 if(running&&timed()){
  const col=play.turn();clock[col]=Math.max(0,clock[col]-(now-tick)/1000);
  if(!clock[col]){
   const foe=other(col),pieces=play.board().flat().filter(p=>p&&p.color===foe&&p.type!=='k');
   finish(!pieces.length?'Remis, lawan hanya memiliki raja.':side(foe)+' menang karena waktu habis.');
   return false
  }
 }
 tick=now;return true
}
setInterval(()=>{
 if(rush&&!elapsed()){endRush();return}
 if(running&&timed())charge();
 if(timed()||rush)updateTimers();
},200);
function submit(m){
 if(!interactive())return;
 selected=hint='';
 if(mode!=='play'){practice(m);return}
 if(!charge())return;
 running=true;
 const move=play.move(m);
 clock[move.color]+=times[config.timer][2];
 const reason=endReason();if(reason){finish(reason);return}
 persist();render(move.san+' berarti '+explain(move)+'. '+side(play.turn())+' melangkah.',move);
 computer()
}
function enginePosition(game){
 const h=game.history({verbose:true});
 return 'fen '+(h[0]?.before||game.fen())+(h.length?' moves '+h.map(m=>m.lan).join(' '):'')
}
async function computer(){
 if(!config.ai||mode!=='play'||result||config.human===play.turn()||review||busy)return;
 const id=++serial;busy=true;running=true;tick=performance.now();
 $('note').textContent='Komputer berpikir…';
 const [data]=await Promise.all([search(enginePosition(play),config.level),new Promise(r=>setTimeout(r,330))]);
 if(id!==serial||!charge())return;
 busy=false;
 const moves=play.moves({verbose:true});
 const best=moves.find(m=>m.lan===data?.uci);
 if(!best){
  running=false;render('Mesin belum tersedia. Periksa koneksi lalu coba lagi.');
  $('actions').prepend(button('Coba lagi',computer));return
 }
 const m=play.move(best);clock[m.color]+=times[config.timer][2];
 const reason=endReason();if(reason){finish(reason);return}
 persist();render('COM '+m.san+', '+explain(m)+'. '+(play.inCheck()?'Skak!':'Giliran Anda.'),m)
}
function undo(){
 if(!play.history().length||result||!charge())return;
 const revert=()=>{const m=play.undo();if(m)clock[m.color]=Math.max(0,clock[m.color]-times[config.timer][2])};
 cancel();revert();if(config.ai&&play.turn()!==config.human)revert();
 running=!!play.history().length;tick=performance.now();persist();render();computer()
}
function settings(){
 const draft={...config};
 sheet('Partai baru',play.history().length&&!result?'Memulai partai baru menggantikan partai yang tersimpan.':'Pilih lawan dan waktu bermain.');
 dialog.dataset.panel='settings';
 if(!play.history().length||result)content.firstChild.classList.add('intro');
 function choice(label,field,items){
  const head=html('h3',label),row=html('div','','seg');
  content.append(head,row);
  const paint=()=>row.replaceChildren(...items.map(([value,text])=>{
   const b=button(text,()=>{draft[field]=value;paint();toggle()});
   b.setAttribute('aria-pressed',draft[field]===value);return b
  }));
  paint();return [head,row]
 }
 choice('Lawan','ai',[[true,'Komputer'],[false,'Dua pemain']]);
 const ai=[...choice('Tingkat komputer','level',ranks.map((n,i)=>[i,(i+1)+''])),html('p','','ref')];
 content.append(ai.at(-1));
 ai.push(...choice('Warna Anda','human',[['w','Putih'],['b','Hitam'],['?','Acak']]));
 const toggle=()=>{ai.forEach(el=>el.hidden=!draft.ai);ai[2].textContent=ranks[draft.level]+' / Stockfish 18'};
 toggle();choice('Waktu per pemain','timer',times.map(([label],i)=>[i,label]));
 add('Mulai partai',()=>{
  close();cancel();
  if(!draft.ai)draft.human='w';
  if(draft.human==='?')draft.human=Math.random()<.5?'w':'b';
  config=draft;flipped=config.human==='b';review=null;play=g=new Chess();result='';
  clock={w:times[config.timer][1],b:times[config.timer][1]};running=false;
  play.setHeader('White',config.ai&&config.human==='b'?'Stockfish':'Putih');
  play.setHeader('Black',config.ai&&config.human==='w'?'Stockfish':'Hitam');
  persist();render();computer()
 },'solid')
}
function menu(){
 sheet('Menu partai');
 dialog.dataset.panel='menu';
 if(result&&play.history().length)add('Analisis semua langkah',report);
 add('Balik papan',()=>{flipped=!flipped;close();draw();render()});
 add('Impor atau ekspor PGN',pgn);
 add('Panduan notasi',guide);
 if(!result){
  if(!config.ai)add('Sepakati remis',()=>{sheet('Remis','Apakah kedua pemain setuju?');add('Ya, akhiri partai',()=>finish('Remis atas kesepakatan.'),'solid')});
  add('Klaim remis',claim);
  add('Menyerah',()=>{
   const loser=config.ai?config.human:play.turn();
   sheet('Menyerah',side(loser)+' akan mengakhiri partai ini.');
   add('Konfirmasi',()=>finish(side(other(loser))+' menang. '+side(loser)+' menyerah.'),'solid')
  })
 }
}
function claim(){
 const reason=()=>play.isThreefoldRepetition()?'Remis karena posisi berulang tiga kali.':count50(play)>=100?'Remis setelah 50 langkah.':'';
 if(config.ai&&play.turn()!==config.human){sheet('Klaim remis','Tunggu giliran Anda.');return}
 if(reason()){finish(reason());return}
 sheet('Klaim remis','Klaim memerlukan tiga pengulangan posisi atau 50 langkah tanpa tangkapan dan gerak pion. Jika langkah berikut memenuhi syarat, pilih langkah tersebut.');
 for(const m of play.moves({verbose:true})){
  play.move(m);const r=reason();play.undo();
  if(r)add(m.san,()=>finish(r))
 }
}
function pgn(){
 sheet('Catatan PGN','Salin partai ini atau tempel PGN lain untuk mengganti partai tersimpan. Impor memuat jalur utama untuk dua pemain.');
 const box=html('textarea','');box.rows=7;box.value=play.pgn();box.setAttribute('aria-label','PGN');content.append(box);
 const note=html('p','','ref');content.append(note);
 const file=html('input','');file.type='file';file.accept='.pgn,.txt';file.hidden=true;
 file.onchange=async()=>{
  const entry=file.files[0];if(!entry)return;
  if(entry.size>100000){note.textContent='Ukuran maksimum 100 KB.';return}
  box.value=await entry.text();note.textContent='Tekan Impor PGN untuk memuat partai.'
 };
 content.append(file);
 add('Pilih file',()=>file.click(),'outline');
 add('Unduh PGN',()=>{
  const blob=URL.createObjectURL(new Blob([play.pgn()],{type:'application/x-chess-pgn'}));
  const a=document.createElement('a');a.href=blob;a.download='partai.pgn';a.click();
  setTimeout(()=>URL.revokeObjectURL(blob),1000)
 },'outline');
 add('Salin PGN',async()=>{box.select();try{await navigator.clipboard.writeText(box.value);note.textContent='PGN tersalin.'}catch{note.textContent='Salin teks yang dipilih.'}},'outline');
 add('Impor PGN',()=>{
  const next=new Chess();
  try{
   if(!box.value.trim()||box.value.length>100000)throw Error();
   next.loadPgn(box.value.trim());
   if(!next.history().length&&!next.getHeaders().FEN)throw Error();
   const start=new Chess(next.history({verbose:true})[0]?.before||next.fen());
   const opponent=other(start.turn());
   if(start.isAttacked(start.findPiece({type:'k',color:opponent})[0],start.turn()))throw Error()
  }catch{note.textContent='PGN tidak valid. Periksa nomor dan notasi langkah.';return}
  cancel();close();play=g=next;config={...config,ai:false,human:'w',timer:0};flipped=running=false;review=null;
  result=endReason()||({'1-0':'Putih menang.','0-1':'Hitam menang.','1/2-1/2':'Remis.'}[play.getHeaders().Result]||'');
  persist();render()
 },'solid')
}
async function inspect(n){
 cancel();const id=serial,h=play.history({verbose:true});
 review=new Chess(h[0]?.before||play.fen());
 for(const m of h.slice(0,n))review.move(m);
 const last=h[n-1],label=last?last.san+' / ':'Posisi awal. ';
 analysis=label+'Menganalisis.';render();
 const board=review;
 let before;
 if(last){
  const previous=new Chess(h[0].before);
  for(const m of h.slice(0,n-1))previous.move(m);
  before=await evaluate(previous,enginePosition(previous));
  if(id!==serial)return
 }
 const after=await evaluate(board,enginePosition(board));
 if(id!==serial)return;
 if(!after){analysis='Analisis tidak tersedia.';render();return}
 const value=after.mate!=null?'': ' Nilai Putih '+(after.cp*(board.turn()==='w'?1:-1)/100).toFixed(2).replace('.',',')+'.';
 const advice=after.best?'Saran '+after.best.san+'.'+value:result;
 analysis=label+(last?grade(before,after,last)+'. '+(before?.best&&before.best.lan!==last.lan?'Lebih kuat '+before.best.san+'. ':''):'')+advice;
 render()
}
async function report(){
 cancel();const id=serial,h=play.history({verbose:true});
 sheet('Tinjauan partai','Perkiraan Stockfish dari sisi pemain yang melangkah. Ketuk langkah untuk melihat posisi di papan.');
 const status=html('p','Menilai langkah...');content.append(status);
 const game=new Chess(h[0].before);
 const current=()=>id===serial&&dialog.open&&status.isConnected;
 let before=await evaluate(game,enginePosition(game));
 const counts={};
 for(const [i,m] of h.entries()){
  if(!current())return;
  game.move(m);
  const after=await evaluate(game,enginePosition(game));
  if(!current())return;
  if(!before||!after){status.textContent='Mesin belum tersedia. Tutup dan coba lagi.';return}
  const rating=grade(before,after,m);
  counts[rating]=(counts[rating]||0)+1;
  const row=add(m.before.split(' ')[5]+(m.color==='w'?'. ':'... ')+m.san+' / '+rating,()=>{close();inspect(i+1)},'review-row');
  const alternative=before.best&&before.best.lan!==m.lan?'Pilihan mesin '+before.best.san+'. ':'';
  const why=rating==='Terbaik'||rating==='Baik'?purpose(game,m):'';
  row.append(html('span',alternative+(why||feedback(m,before,after)),'ref'));
  status.textContent=(i+1)+'/'+h.length+' langkah. '+Object.entries(counts).map(([k,v])=>k+' '+v).join(', ')+'.';
  before=after
 }
}
function loadTask(index){
 cancel();close();complete=false;assisted=false;step=0;indices[mode]=index;
 task=list()[index];g=position(task.setup);flipped=g.turn()==='b';render();persist();
}
function nextTask(){
 const n=list().length,i=indices[mode];
 loadTask(rush?(i+1+Math.floor(Math.random()*(n-1)))%n:(i+1)%n)
}
function library(){
 if(rush){endRush();return}
 const study=mode==='study';
 sheet(study?'Pilih pelajaran':'Pilih puzzle');
 dialog.dataset.panel='library';
 const progress=add('Jalur belajar',path,'progress-link');
 progress.append(html('small',done[mode].size+' dari '+list().length+' selesai'));
 let group;
 list().forEach((item,i)=>{
  if(!group||group.firstChild.textContent!==item.group){
   group=html('details','');group.setAttribute('name','chess-section');group.append(html('summary',item.group));content.append(group)
  }
  const b=button('',()=>loadTask(i),'entry');
  b.append(html('span',study?String(i+1):'Puzzle '+(i+1),'number'));
  b.append(html(study?'span':'small',study?item.title:side(position(item.setup).turn())+' melangkah'));
  if(done[mode].has(i))b.append(html('small','Selesai','passed'));
  if(i===indices[mode]){b.setAttribute('aria-current','true');group.open=true}
  group.append(b)
 });
 if(study)add('Cara membaca notasi',guide,'outline');
 const selected=content.querySelector('[aria-current]');
 if(selected.getBoundingClientRect().bottom>dialog.getBoundingClientRect().bottom-16)
  selected.scrollIntoView({block:'center'})
}
function lessonInfo(){
 if(!complete)markAssisted();
 sheet(task.title,task.body);
 if(task.alternative)content.append(html('p','Anda memilih variasi lain. Urutan di bawah mengikuti langkah Anda.','ref'));
 if(mode==='study'){
  const tips=[
   'Baca dari kiri. Huruf besar menyatakan jenis buah, huruf kecil dan angka terakhir menyatakan petak tujuan. Cari buah yang dapat mencapai petak itu tanpa membuka skak pada raja sendiri.',
   'Uji tiga pertahanan lawan. Bisakah rajanya lari, menangkap penyerang, atau menutup garis serang? Mat hanya terjadi jika ketiganya gagal.',
   'Sebelum menghafal urutan, lihat petak pusat yang dikuasai, buah yang belum berkembang, dan apakah raja sudah aman.',
   'Hitung penyerang dan pembela sebelum bertukar. Cari buah yang tak dapat bergerak karena harus menjaga raja atau sasaran lain.',
   'Bandingkan petak yang dikuasai sebelum dan sesudah langkah. Pertimbangkan buah terburuk Anda dan cara memperbaiki posisinya.',
   'Hitung jarak raja dalam langkah, termasuk langkah diagonal. Periksa giliran, ancaman promosi, dan kemungkinan pat sebelum menukar buah.',
   'Susun dua atau tiga calon langkah. Untuk tiap calon, cari balasan paling kuat bagi lawan sebelum memilih. Urutan di bawah adalah satu variasi latihan.'
  ];
  content.append(html('p',tips[[8,14,20,30,38,48,56].findIndex(n=>indices.study<n)]))
 }
 content.append(html('h3','Urutan langkah'));
 const pos=position(task.setup);
 task.line.forEach(s=>{
  const m=pos.move(s);
  content.append(html('p',side(m.color)+'  '+m.san+' — '+explain(m)+'. '+purpose(pos,m)))
 });
 if(task.ref){
  content.append(html('h3','Bacaan terkait'),link(...task.ref));
 }else content.append(html('p','Variasi latihan Stockfish 18. Posisi dapat memiliki kelanjutan lain.','ref'));
 add(complete?'Lanjutkan':'Coba di papan',()=>{close();if(complete)nextTask()},'solid')
}
function expected(){
 const temp=new Chess(g.fen());return temp.move(task.line[step])
}
function clue(){
 markAssisted();
 const m=expected();
 hint=hint===m.from?m.lan.slice(0,4):m.from;
 render(hint.length===2?'Perhatikan '+names[m.piece]+' di '+m.from+'. Ketuk petunjuk lagi untuk melihat tujuan.':m.san+' berarti '+explain(m)+'.')
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function demonstrate(){
 loadTask(indices[mode]);markAssisted();busy=demo=true;
 const id=serial;render('Perhatikan petak asal dan tujuan.');
 for(const san of task.line){
  await sleep(900);if(id!==serial)return;
  const m=g.move(san);render(side(m.color)+'  '+m.san+', '+explain(m)+'.',m)
 }
 await sleep(1500);if(id===serial){loadTask(indices[mode]);assisted=true}
}
// Fixed notation and technique drills require a specific move. Open positions
// accept close alternatives, continuing along a legal engine line when needed.
async function tutor(m,goal){
 const id=serial,remaining=task.line.length-step-1;
 busy=true;render('Membandingkan '+m.san+' dengan pilihan lain...');
 const before=await evaluate(g,enginePosition(g));
 if(id!==serial)return;
 const temp=new Chess(g.fen());temp.move(m);
 const after=await evaluate(temp,enginePosition(temp));
 if(id!==serial)return;
 const mateTask=mode==='puzzle'&&indices.puzzle<55;
 const flexible=mode==='puzzle'||(indices.study>=30&&indices.study<=43)||indices.study===52;
 const line=continuation(temp.fen(),after?.line,remaining);
 const forced=after?.mate<0&&-after.mate*2<=remaining&&line.at(-1)?.san.endsWith('#');
 let closeEnough=before&&after&&(before.best?.lan===m.lan||before.cp+after.cp<=30);
 if(flexible&&!mateTask&&!closeEnough&&after&&before){
  const model=new Chess(g.fen());model.move(goal);
  const target=await evaluate(model,enginePosition(model));
  if(id!==serial)return;
  closeEnough=target&&after.cp<=target.cp+30
 }
 busy=false;
 const fits=mateTask?forced:closeEnough&&(line.length===remaining||line.at(-1)?.san.endsWith('#'));
 if(flexible&&fits&&line.length%2===0){
  task={...task,line:[...task.line.slice(0,step),m.lan,...line.map(r=>r.lan)],alternative:true};
  return true
 }
 markAssisted();
 const message=feedback(m,before,after);
 const reason=!flexible?'Latihan ini meminta '+goal.san+'.':mateTask?'Cari mat dalam '+(remaining/2+1)+'.':before?.best?'Coba '+before.best.san+'.':'Coba jalur contoh.';
 render(m.san+' sah. '+message+' '+reason);
 return false
}
async function practice(m){
 const goal=expected();
 const altMate=m.san.endsWith('#')&&(mode==='puzzle'||task.line.at(-1).endsWith('#'));
 if(m.lan!==goal.lan&&!altMate){
  if(rush){markAssisted();render('Coba langkah lain.');return}
  const token=serial;
  if(!await tutor(m,goal)||token!==serial)return
 }
 const move=g.move(m);step++;
 if(altMate&&m.lan!==goal.lan)task={...task,line:[...task.line.slice(0,step-1),m.lan],alternative:true};
 if(step===task.line.length||altMate){
  complete=true;done[mode].add(indices[mode]);
  if(!assisted){solo.add(taskId());retry.delete(taskId())}
  if(rush){score++;high=Math.max(score,high)}
  const why=purpose(g,move);
  persist();render((task.alternative?'Tepat! Alternatif diterima. ':'Tepat! ')+m.san+'. '+(why||explain(m)+'.'),move);
  if(rush){const id=serial;await sleep(280);if(id===serial&&rush)nextTask()}
  else{
   sheet((mode==='study'?'Pelajaran ':'Puzzle ')+(indices[mode]+1)+' selesai',$('note').textContent);
   dialog.dataset.result='win';
   add(indices[mode]===list().length-1?'Dari awal':'Berikutnya',nextTask,'solid');
   add('Pembahasan',lessonInfo);
  }
  return
 }
 busy=true;const id=serial;
 render('Tepat. '+(purpose(g,move)||'Perhatikan balasan lawan.'),move);
 await sleep(550);if(id!==serial)return;
 const reply=g.move(task.line[step++]);busy=false;
 render('Lawan '+reply.san+', '+explain(reply)+'. Giliran Anda.',reply)
}
function startRush(){
 sheet('Puzzle Rush','Selesaikan sebanyak mungkin posisi dalam 3 menit. Anda boleh melewati soal. Rekor Anda '+high+'.');
 add('Mulai',()=>{score=0;rush=performance.now()+180000;loadTask(Math.floor(Math.random()*20))},'solid')
}
function endRush(){
 rush=0;loadTask(indices.puzzle);sheet('Puzzle Rush selesai',score+' puzzle terpecahkan. Rekor Anda '+high+'.');
 dialog.dataset.result='finish';
 add('Main lagi',startRush,'solid')
}
function switchMode(next){
 if(next===mode)return;
 if(rush){
  endRush();
  add('Pindah mode',()=>switchMode(next),'outline');
  return;
 }
 charge();running=false;cancel();review=null;mode=next;close();
 if(next==='play'){g=play;flipped=config.human==='b';running=!!play.history().length&&!result;tick=performance.now();render();computer()}
 else loadTask(indices[next])
}
$('picker').onclick=()=>review?report():mode==='play'?settings():library();
$('prevTask').onclick=()=>loadTask(indices[mode]-1);
$('nextTask').onclick=nextTask;
for(const b of $('modes').children)b.onclick=()=>switchMode(b.dataset.mode);
window.addEventListener('pagehide',()=>{charge();persist()});
render();computer();
