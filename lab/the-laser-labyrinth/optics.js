'use strict';
// Grid coordinates run from the pier upwards. Directions are clockwise eighth turns.
const Optics=(()=>{
 const dx=[0,1,1,1,0,-1,-1,-1],dy=[1,1,0,-1,-1,-1,0,1];
 function step(p,d){
  const x=p%4+dx[d],y=(p>>2)+dy[d];
  return x<0||x>=4||y<0||y>=6?-1:x+y*4
 }
 function trace(board,search=false){
  const {source,target,tiles,goals}=board;
  const queue=[[source,0,0]],seen=new Set(),lit=new Set(),hits=new Set(),segments=[];
  let reached=false;
  while(queue.length){
   let [p,d,color]=queue.pop();
   const key=p*32+d*4+color;
   if(seen.has(key))continue;
   seen.add(key);
   const goal=goals.get(p);
   if(goal){
    if(!goal.color||goal.color===color)lit.add(p);
    if(goal.stop)continue
   }
   const tile=tiles.get(p);
   const emit=(dir,c)=>{
    const next=step(p,dir);
    if(next===-1&&dir===0&&p===20+target&&(!board.color||board.color===c))reached=true;
    if(!search)segments.push([p,dir,next,c]);
    if(next!==-1)queue.push([next,dir,c])
   };
   if(!tile){emit(d,color);continue}
   if(search&&!tile.decided)return {branch:tile};
   hits.add(p);
   const a=tile.states[tile.index];
   if(tile.kind==='filter'){if(color===a)emit(d,color);continue}
   if(a===null){emit(d,color);continue}
   const reflected=(a-d+8)%8;
   if(tile.kind==='split')emit(d,color);
   if(tile.kind==='prism'){
    if(color!==2)emit(d,1);
    if(color!==1)emit(reflected,2)
   }else emit(reflected,color)
  }
  return {segments,lit,hits,reached,win:reached&&lit.size===goals.size}
 }
 // Decide each encountered component once, even if several beams reach it.
 function solve(board){
  let best=Infinity,plan=[];
  const path=[];
  function visit(cost){
   if(cost>=best)return;
   const {branch:t,win}=trace(board,true);
   if(win){best=cost;plan=path.slice();return}
   if(!t)return;
   const initial=t.index;
   t.decided=true;
   for(let n=0;n<t.states.length&&cost+n<best;n++){
    t.index=(initial+n)%t.states.length;
    for(let j=0;j<n;j++)path.push(t.p);
    visit(cost+n);
    path.length-=n
   }
   t.decided=false;t.index=initial
  }
  visit(0);
  return {cost:best,plan}
 }
 function generate(level,seed){
  const chapter=Math.floor(level/6),rank=level%6;
  let state=seed>>>0;
  const rand=n=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
  const pick=a=>a[rand(a.length)];
  const diagonal=chapter===2||chapter===6;
  const count=chapter===0?1+Math.floor(rank/2):2+Math.floor(rank/2);
  for(let attempt=0;attempt<1500;attempt++){
   const source=rand(4),route=[],tiles=new Map(),goals=new Map();
   const rows=new Set();
   while(rows.size<count)rows.add(rand(6));
   let p=source,d=0;
   function travel(out){
    route.push({p,d,out});d=out;p=step(p,d)
   }
   const diagRow=diagonal?rand(5):-1;
   for(let y=0;y<6;y++){
    if(rows.has(y)){
     const col=pick([0,1,2,3].filter(c=>c!==p%4));
     while(p%4!==col)travel(col>p%4?2:6)
    }
    travel(y===diagRow?(p%4===0?1:p%4===3?7:pick([1,7])):0)
   }
   const target=route.at(-1).p%4,occupied=new Set(route.map(v=>v.p));
   const put=(p,kind,states)=>tiles.set(p,{p,kind,states,index:0,decided:states.length===1});
   const free=()=>route.filter(v=>!tiles.has(v.p)&&!goals.has(v.p));
   // A perpendicular port must have its own clear path to a buoy.
   function port(kind,min,length){
    const options=[];
    for(const v of free()){
     if(v.d!==0||v.out!==0||v.p<min)continue;
     for(const side of [2,6]){
      let q=v.p;const cells=[];
      while((q=step(q,side))>=0&&!occupied.has(q))cells.push(q);
      if(cells.length>=length)options.push([v.p,side,cells])
     }
    }
    if(!options.length)return -1;
    const [pos,side,cells]=pick(options);
    put(pos,kind,[side,8-side]);
    const n=length+rand(cells.length-length+1);
    for(const c of cells.slice(0,n))occupied.add(c);
    goals.set(cells[n-1],{stop:true,color:kind==='prism'?2:0});
    if(length>1)put(cells[0],'filter',[2,1]);
    return pos
   }
   let split=-1,prism=-1;
   if(chapter===3||chapter===6){
    split=port('split',0,1);if(split<0)continue
   }
   if(chapter>=4){
    prism=port('prism',split+1,chapter>=5?2:1);if(prism<0)continue
   }
   const straights=()=>free().filter(v=>v.d===v.out);
   if(chapter>=5){
    const red=pick(straights().filter(v=>v.p>prism));
    if(!red)continue;
    put(red.p,'filter',[1,2])
   }
   if(chapter>=1){
    const glass=pick(straights());
    if(!glass)continue;
    put(glass.p,'glass',[null,2,6])
   }
   const bends=free().filter(v=>v.d!==v.out);
   const fixed=diagonal?pick(bends.filter(v=>!(v.d%2||v.out%2))):null;
   if(diagonal&&!fixed)continue;
   for(const v of bends){
    const a=(v.d+v.out)%8;
    if(v===fixed)put(v.p,'lock',[a]);
    else if(a%2)put(v.p,'angle',[a,(a+4)%8]);
    else put(v.p,'mirror',[a,(a+4)%8])
   }
   if(chapter>=1&&rank>=2){
    const crystal=pick(straights());
    if(crystal)goals.set(crystal.p,{color:0})
   }
   const board={source,target,tiles,goals,color:prism>=0?1:0,chapter};
   if(!trace(board).win)continue;
   const adjustable=[...tiles.values()].filter(t=>!t.decided);
   const wanted=chapter===0?rank+1:Math.min(adjustable.length,chapter+2+rank);
   adjustable.sort((a,b)=>Number(a.kind==='mirror')-Number(b.kind==='mirror'));
   const pool=adjustable.filter(t=>t.kind==='mirror');
   for(const t of adjustable.filter(t=>t.kind!=='mirror'))t.index=1;
   for(let n=adjustable.length-pool.length;n<wanted&&pool.length;n++)pool.splice(rand(pool.length),1)[0].index=1;
   // Spare mirrors create alternative paths without obstructing the constructed one.
   const empty=Array.from({length:24},(_,i)=>i).filter(i=>!occupied.has(i));
   const spare=level<2?0:Math.min(4,1+Math.floor(level/12));
   for(let i=0;i<spare&&empty.length;i++){
    const cell=empty.splice(rand(empty.length),1)[0];
    put(cell,'mirror',rand(2)?[2,6]:[6,2])
   }
   const {cost}=solve(board);
   if(!Number.isFinite(cost)||cost<Math.min(wanted,chapter+1+Math.floor(rank/2))||cost>22)continue;
   if(chapter===0&&cost!==wanted)continue;
   board.par=cost;return board
  }
  return null
 }
 function create(level,seed=5901+level*997){
  return generate(level,seed)||generate(level,5901+level*997)
 }
 return {trace,solve,create,dx,dy}
})();
if(typeof module!=='undefined')module.exports=Optics;
