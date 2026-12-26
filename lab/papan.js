'use strict';
(()=>{
const el=id=>document.getElementById(id);
let layered=false,rotating=false;
const oldest=s=>rotating&&s.order.length===6?s.order[0]:-1;
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const codes=' SML';
const sizes=['','Kecil','Sedang','Besar'];
const top=stack=>stack.at(-1)||0;
const mark=p=>p>0?'X':'O';
const owner=stack=>Math.sign(top(stack));
let state,selected,outcome,timer,positions,computer=true,level=1;
const buttons=Array.from({length:9},(_,i)=>{
  const button=document.createElement('button');
  button.onclick=()=>tap(i);
  el('tiles').append(button);
  return button;
});
const reserves=sizes.slice(1).map((label,i)=>{
  const button=document.createElement('button');
  button.onclick=()=>{if(!locked()&&stock(state)[i+1])choose(-i-1)};
  el('stock').append(button);
  return button;
});

// Signed sizes encode the side. Negative move origins denote the reserve.
const stock=s=>s.bag[s.turn===1?0:1];
function moves(s){
  const result=[];
  const sources=layered?[-1,-2,-3]:[oldest(s)];
  if(layered)s.cells.forEach((cell,i)=>{
    if(owner(cell)===s.turn&&Math.abs(top(cell))<3)sources.push(i);
  });
  for(const from of sources){
    const size=from<0?-from:Math.abs(top(s.cells[from]));
    if(from<0&&!stock(s)[size])continue;
    s.cells.forEach((cell,to)=>{
      if(Math.abs(top(cell))<size)result.push({from,to,size});
    });
  }
  return result;
}
function play(s,{from,to,size}){
  const next={cells:s.cells.map(c=>c.slice()),bag:s.bag.map(b=>b.slice()),turn:s.turn,ply:s.ply+1};
  // With alternating turns, the oldest of six belongs to the next player.
  if(rotating)next.order=[...s.order.slice(from<0?0:1),to];
  if(from<0)stock(next)[size]--;
  else next.cells[from].pop();
  next.cells[to].push(s.turn*size);
  next.turn*=-1;
  return next;
}
function winner(s){
  // A line exposed for the opponent takes priority.
  for(const p of [s.turn,-s.turn]){
    const line=lines.find(row=>row.every(i=>owner(s.cells[i])===p));
    if(line)return {p,line};
  }
}
function estimate(s){
  let score=-owner(s.cells[4])*3;
  for(const row of lines){
    let x=0,o=0;
    for(const i of row){
      const p=owner(s.cells[i]);
      if(p>0)x++;
      if(p<0)o++;
    }
    if(!x)score+=o===2?18:o;
    if(!o)score-=x===2?18:x;
  }
  return score;
}
const key=s=>s.turn+'|'+s.cells.map(c=>c.join(',')).join('/')+(rotating?'|'+s.order.join(','):'');
function search(s,depth,alpha,beta){
  const won=winner(s);
  if(won)return -won.p*(1000-s.ply);
  if(s.ply>=60||positions.get(key(s))===2)return 0;
  const options=moves(s);
  if(!options.length)return 0;
  if(!depth)return estimate(s);
  const maximize=s.turn===-1;
  let best=maximize?-Infinity:Infinity;
  for(const move of options){
    const value=search(play(s,move),depth-1,alpha,beta);
    if(maximize){best=Math.max(best,value);alpha=Math.max(alpha,best)}
    else {best=Math.min(best,value);beta=Math.min(beta,best)}
    if(beta<=alpha)break;
  }
  return best;
}
const sample=list=>list[Math.floor(Math.random()*list.length)];
function reply(){
  const options=moves(state);
  if(level===0)return sample(options);
  const depth=level===1?1:layered?3:8;
  let best=-Infinity,choices=[];
  for(const move of options){
    const score=search(play(state,move),depth,-Infinity,Infinity);
    if(score>best){best=score;choices=[]}
    if(score===best)choices.push(move);
  }
  return sample(choices);
}
function locked(){return outcome||(computer&&state.turn===-1)}
function choose(from){
  selected=selected===from?null:from;
  render();
}
function tap(i){
  if(locked())return;
  const move=moves(state).find(m=>m.from===selected&&m.to===i);
  if(move)return commit(move);
  const cell=state.cells[i];
  if(layered&&owner(cell)===state.turn&&Math.abs(top(cell))<3)choose(i);
}
function commit(move){
  state=play(state,move);
  const id=key(state);
  positions.set(id,(positions.get(id)||0)+1);
  outcome=winner(state);
  if(!outcome&&(positions.get(id)>=3||state.ply>=60||!moves(state).length))outcome={p:0};
  selected=layered?null:oldest(state);
  render();
  if(outcome){
    el('finish').innerHTML=state.cells.map((cell,i)=>{
      const sign=owner(cell);
      const piece=sign?'<span class="piece '+mark(sign)+'"></span>':'';
      return '<span class="'+(outcome.line?.includes(i)?'aligned':'')+'">'+piece+'</span>';
    }).join('');
    el('verdict').textContent=el('message').textContent;
    const step=outcome.line?outcome.line[1]-outcome.line[0]:0;
    const detail=step?(step===1?'Garis mendatar':step===3?'Garis vertikal':'Garis diagonal'):
      positions.get(id)>=3?'Posisi berulang':state.ply>=60?'Batas langkah':'Tidak ada langkah tersisa';
    el('summary').textContent=detail+' dalam '+state.ply+' langkah';
    const show=()=>{if(outcome)el('result').showModal()};
    if(el('theory').open)el('theory').addEventListener('close',show,{once:true});
    else show();
  }
  if(!outcome&&computer&&state.turn===-1)timer=setTimeout(()=>commit(reply()),360);
}
function render(){
  const p=state.turn;
  const name=n=>computer?(n===1?'Anda':'COM'):'Pemain '+mark(n);
  el('message').textContent=outcome?(outcome.p?name(outcome.p)+' menang':'Seri'):
    computer?(p===1?'Giliran Anda (X)':'COM berpikir…'):'Giliran '+mark(p);
  el('again').textContent=outcome?'Main lagi':'Ulangi';
  const options=locked()?[]:moves(state);
  const shifting=rotating&&selected>=0&&!locked();
  buttons.forEach((btn,i)=>{
    const stack=state.cells[i],value=top(stack);
    const valid=options.some(m=>m.from===selected&&m.to===i);
    const movable=layered&&options.some(m=>m.from===i);
    btn.className=[(layered||shifting)&&selected===i?'chosen':'',outcome?.line?.includes(i)?'won':'',(layered||shifting)&&valid?'legal':''].join(' ');
    btn.setAttribute('aria-disabled',String(!valid&&!movable&&(!layered||selected!==i)));
    btn.setAttribute('aria-label','Baris '+(1+Math.floor(i/3))+', kolom '+(i%3+1)+', '+(value?
      stack.slice().reverse().map(v=>mark(v)+(layered?' '+sizes[Math.abs(v)]:'')).join(' menutupi '):'kosong')+(shifting&&selected===i?', bidak tertua':'')+(valid?', tujuan':''));
    const token=value?'<span class="piece '+mark(value)+(layered?' disk size'+Math.abs(value):'')+'"></span>':'';
    const label=layered&&value?'<small>'+codes[Math.abs(value)]+'</small>':'';
    if(btn.innerHTML!==token+label)btn.innerHTML=token+label;
  });
  if(rotating){
    el('guide').textContent=outcome?'Babak selesai.':locked()?'Menunggu langkah COM.':
      shifting?'Ketuk petak bertitik untuk memindahkan bidak tertua yang ditandai.':'Ketuk petak kosong untuk memasang bidak.';
  }
  if(!layered)return;
  el('stock').dataset.side=mark(p);
  reserves.forEach((btn,i)=>{
    const count=stock(state)[i+1];
    btn.disabled=!!locked()||!count;
    btn.setAttribute('aria-pressed',String(selected===-i-1));
    btn.setAttribute('aria-label',sizes[i+1]+' '+codes[i+1]+', sisa '+count);
    btn.innerHTML='<i>'+codes[i+1]+'</i> ×'+count;
  });
  el('guide').textContent=outcome?'Babak selesai.':locked()?'Menunggu langkah COM.':
    selected===null?'Pilih ukuran atau bidak Anda di papan.':'Ketuk petak bertitik atau ketuk pilihan lagi untuk membatalkan.';
}
function reset(){
  clearTimeout(timer);
  const bag=layered?[0,3,2,1]:[0,rotating?3:5];
  state={order:[],cells:Array.from({length:9},()=>[]),turn:1,bag:[bag.slice(),bag.slice()],ply:0};
  positions=new Map([[key(state),1]]);
  selected=layered?null:oldest(state);
  outcome=null;
  render();
}
document.querySelectorAll('.side .switch').forEach(group=>{
  [...group.children].forEach((btn,i)=>btn.onclick=()=>{
    if(btn.getAttribute('aria-pressed')==='true')return;
    for(const b of group.children)b.setAttribute('aria-pressed',String(b===btn));
    if(group.id==='difficulty')level=i;
    else {computer=i===0;el('difficulty').hidden=!computer}
    reset();
  });
});
el('concept').onclick=()=>el('theory').showModal();
el('replay').onclick=reset;
el('again').onclick=reset;
const variants=[...el('variants').children];
function selectVariant(){
  const selected=variants.find(b=>b.dataset.variant===location.hash.slice(1))||variants[0];
  const mode=selected.dataset.variant;
  layered=mode==='stack';rotating=mode==='shifting';
  document.querySelector('.match').dataset.game=mode;
  for(const b of variants)b.setAttribute('aria-pressed',String(b===selected));
  for(const panel of document.querySelectorAll('[data-rules]'))panel.hidden=panel.dataset.rules!==mode;
  el('aim').textContent=layered?'Tutup bidak kecil dan susun tiga segaris.':rotating?'Setelah tiga bidak, pindahkan yang tertua.':'Susun tiga tanda segaris sebelum lawan.';
  el('stock').hidden=!layered;el('guide').hidden=!layered&&!rotating;
  if(el('result').open)el('result').close();
  reset();
}
for(const b of variants)b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true')return;
  history.replaceState(null,'','#'+b.dataset.variant);
  selectVariant();
};
window.addEventListener('hashchange',selectVariant);
selectVariant();
})();
