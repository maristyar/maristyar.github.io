'use strict';
const Power=(()=>{
 const size=5,dirs=['left','up','right','down'];
 function slide(board,locked,dir){
  const cells=board.slice(),merges=[],travel=[];
  let gain=0;
  for(let lane=0;lane<size;lane++){
   const indices=Array.from({length:size},(_,i)=>dir%2?lane+i*size:lane*size+i);
   if(dir>=2)indices.reverse();
   let target=0,last=-1;
   indices.forEach((source,i)=>{
    if(source===locked){target=i+1;last=-1;return}
    const value=board[source];
    if(!value)return;
    cells[source]=0;
    const join=last!==-1&&cells[last]===value;
    const to=join?last:indices[target++];
    cells[to]=join?value*2:value;
    if(join){gain+=2*value;merges.push(to)}
    last=join?-1:to;
    if(to!==source)travel.push([source,to]);
   });
  }
  return {cells,gain,merges,travel};
 }
 const canMove=s=>dirs.some((_,d)=>slide(s.cells,s.lock,d).travel.length);
 function spawn(s,random){
  const slots=s.cells.flatMap((v,i)=>v?[]:[i]);
  const index=slots[Math.floor(random()*slots.length)];
  s.cells[index]=s.next;
  s.next=random()<.83?2:4;
  return index;
 }
 function fresh(random=Math.random){
  const s={cells:Array(25).fill(0),score:0,turn:0,next:2,lock:-1,over:false};
  spawn(s,random);spawn(s,random);spawn(s,random);
  return s;
 }
 function move(state,dir,random=Math.random){
  const {cells,gain,merges,travel}=slide(state.cells,state.lock,dir);
  if(!travel.length)return null;
  const s={...state,cells,turn:state.turn+1,score:state.score+gain};
  if(s.turn%4===2)s.lock=-1;
  const added=spawn(s,random);
  if(s.turn%4===0)s.lock=added;
  if(!canMove(s)){s.lock=-1;s.over=!canMove(s)}
  return {state:s,merges,travel,added};
 }
 return {fresh,move,slide,canMove,dirs};
})();
if(typeof module!=='undefined')module.exports=Power;
