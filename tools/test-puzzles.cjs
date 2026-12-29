const assert=require('node:assert/strict');
const Circuit=require('../lab/the-logic-factory/circuit.js');
const Power=require('../lab/the-power-of-two/engine.js');
let last=0;
for(let n=0;n<42;n++){
 const s=Circuit.make(n);
 const solution=Circuit.solve(s,s.initial);
 assert.ok(solution.cost>=last&&solution.cost>0&&Number.isFinite(solution.cost));
 assert.deepEqual(Circuit.read(s,solution.answer),s.target);
 if(n===17||n===41)for(const [i,bits] of s.inputs.entries()){
  const sum=[...bits].reduce((total,v)=>total+Number(v),0);
  assert.equal(s.target[i],String(sum%2)+Math.floor(sum/2));
 }
 // Independent breadth-first traversal verifies the displayed par.
 const seen=new Set(),queue=[[s.initial,0]];
 let minimum;
 for(const [config,d] of queue){
  const id=config.join('/');
  if(seen.has(id))continue;
  seen.add(id);
  if(Circuit.read(s,config).join()===s.target.join()){minimum=d;break}
  s.menus.forEach((menu,i)=>{
   for(const gate of menu){
    if(config[i]===gate)continue;
    const next=config.slice();next[i]=gate;queue.push([next,d+1]);
   }
  });
 }
 assert.equal(minimum,solution.cost);
 last=minimum;
}
console.log('42 levels, shortest paths and both adders verified');
const row=(tiles,lock=-1,d=0)=>Power.slide([...tiles,...Array(20).fill(0)],lock,d).cells.slice(0,5);
assert.deepEqual(row([2,2,4,4,4]),[4,8,4,0,0]);
assert.deepEqual(row([0,2,2,2,2],2),[2,0,2,4,0]);
assert.deepEqual(row([2,2,2,2,2],-1,2),[0,0,2,4,4]);
const full={cells:Array.from({length:25},(_,i)=>i%2?2:4),lock:-1};
assert.equal(Power.canMove(full),false);
let seed=41;
const random=()=>(seed=seed*16807%2147483647)/2147483647;
let state=Power.fresh(random);
const sum=s=>s.cells.reduce((a,b)=>a+b);
for(let t=0;t<2000;t++){
 if(state.over)state=Power.fresh(random);
 const legal=[0,1,2,3].map(i=>Power.move(state,i,random)).filter(Boolean);
 assert.ok(legal.length);
 const {state:next}=legal[Math.floor(random()*legal.length)];
 assert.equal(sum(next),sum(state)+state.next);
 if(state.lock!==-1)assert.equal(next.cells[state.lock],state.cells[state.lock]);
 if(next.turn%4>=2)assert.equal(next.lock,-1);
 assert.ok(next.score>=state.score);
 state=next;
}
console.log('2,000 moves, locks, merges, game over and conservation verified');
