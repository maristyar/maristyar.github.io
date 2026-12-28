'use strict';
// Each socket takes two labelled inputs or upstream gate indices. Coordinates are PCB units.
const Circuit=(()=>{
 const gates={
  AND:(a,b)=>a&b, OR:(a,b)=>a|b, XOR:(a,b)=>a^b,
  NAND:(a,b)=>1-(a&b), NOR:(a,b)=>1-(a|b), XNOR:(a,b)=>1-(a^b)
 };
 const names=Object.keys(gates);
 const boards=[
  [['A','B',180,158]],
  [['A','B',125,87],[0,'C',235,228]],
  [['A','B',95,87],['B','C',265,87],[0,1,180,228]],
  [['A','B',105,64],[0,'C',180,157],[1,'A',255,250]],
  [['A','B',89,64],['B','C',271,64],[0,1,180,157],[2,'C',205,250]],
  [['A','B',95,158],['A','B',265,158]],
  [['A','B',125,64],['A','B',260,64],[0,'C',90,157],[0,'C',210,157],[3,1,235,250]]
 ];
 const outputs=[[0],[1],[2],[2],[3],[0,1],[2,4]];
 function evaluate(board,config,bits){
  const values={A:+bits[0],B:+bits[1],C:+bits[2]};
  board.forEach(([a,b],i)=>values[i]=gates[config[i]](values[a],values[b]));
  return values;
 }
 function read(stage,config){
  return stage.inputs.map(bits=>{
   const v=evaluate(stage.board,config,bits);
   return stage.outputs.map(i=>v[i]).join('');
  });
 }
 function solve(stage,current){
  let best=Infinity,answer;
  const trial=[];
  function visit(i,cost){
   if(cost>=best)return;
   if(i===current.length){
    if(read(stage,trial).every((v,j)=>v===stage.target[j])){best=cost;answer=trial.slice()}
    return;
   }
   const menu=stage.menus[i],offset=menu.indexOf(current[i]);
   for(let j=0;j<menu.length;j++){
    trial[i]=menu[(j+offset)%menu.length];visit(i+1,cost+Number(j!==0));
   }
  }
  visit(0,0);
  return {cost:best,answer};
 }
 function make(n){
  const group=[0,1,5,2,3,4,6][Math.floor(n/6)],i=n%6,board=boards[group],count=[2,3,3,3,3,2,3][group];
  const stage={board,outputs:outputs[group],inputs:Array.from({length:2**count},(_,k)=>k.toString(2).padStart(count,'0'))};
  const goal=board.map((_,j)=>names[(i+j*2+group)%6]);
  if(n===11)goal[1]='AND';
  if(group===5)goal.splice(0,2,...['AND XOR','OR AND','XNOR NAND','XOR NOR','NAND XOR','XOR AND'][i].split(' '));
  if(group===6)goal.splice(0,5,...['OR AND XOR AND OR','XOR AND OR AND XOR','XOR OR XOR AND NOR','XNOR NAND AND XOR OR','XOR AND XNOR AND OR','XOR AND XOR AND OR'][i].split(' '));
  const width=[2+Math.floor(i/2),3,4,5,5,3+Math.floor(i/2),5+Math.floor(i/3)][group];
  stage.menus=goal.map((name,j)=>[name,...Array.from({length:width-1},(_,k)=>names[(names.indexOf(name)+1+k)%6])].sort((a,b)=>names.indexOf(a)-names.indexOf(b)));
  stage.target=read(stage,goal);
  // Socket indices chosen by shortest solution distance. Verified by tools/test-puzzles.cjs.
  const starts='1 1 2 2 3 2 11 20 11 02 01 21 21 12 12 13 14 42 132 313 312 223 111 131 333 110 213 221 341 022 0110 0010 4301 2402 0000 0410 01011 00110 01223 00110 35441 42000'.split(' ');
  stage.initial=stage.menus.map((menu,j)=>menu[+starts[n][j]]);
  stage.par=solve(stage,stage.initial).cost;
  return stage;
 }
 return {make,read,solve,evaluate};
})();
if(typeof module!=='undefined')module.exports=Circuit;
