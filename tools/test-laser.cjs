const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const optics=require('../lab/the-laser-labyrinth/optics.js');
// Independent screen-coordinate walk. Do not reuse the game's trace or direction tables.
function valid(b){
 const beams=[[b.source,5,0,-1,0]],seen=new Set(),goals=new Set();
 let tower=false;
 while(beams.length){
  const [x,y,u,v,c]=beams.pop(),key=[x,y,u,v,c].join();
  if(seen.has(key))continue;
  seen.add(key);
  if(x===b.target&&y===-1&&u===0&&(!b.color||c===b.color))tower=true;
  if(x<0||x>3||y<0||y>5)continue;
  const p=(5-y)*4+x,t=b.tiles.get(p),g=b.goals.get(p);
  if(g&&(!g.color||g.color===c))goals.add(p);
  if(g?.stop)continue;
  const straight=col=>beams.push([x+u,y+v,u,v,col]);
  const a=t?.states[t.index];
  if(a==null){straight(c);continue}
  if(t.kind==='filter'){if(a===c)straight(c);continue}
  if(t.kind==='split')straight(c);
  if(t.kind==='prism'){if(c!==2)straight(1);if(c===1)continue}
  const angle=a*Math.PI/4-Math.PI-Math.atan2(v,u);
  const dx=Math.round(Math.cos(angle)),dy=Math.round(Math.sin(angle));
  beams.push([x+dx,y+dy,dx,dy,t.kind==='prism'?2:c])
 }
 return tower&&goals.size===b.goals.size
}
function verify(b){
 assert(b&&!valid(b));
 const {cost,plan}=optics.solve(b);
 assert.equal(cost,b.par);assert.equal(cost,plan.length);
 for(const p of plan){
  const t=b.tiles.get(p);
  assert(t.states.length>1);
  t.index=(t.index+1)%t.states.length
 }
 assert(valid(b));return plan
}
const plans=Array.from({length:42},(_,i)=>verify(optics.create(i)));
for(let i=0;i<500;i++)verify(optics.create(6+i%36,i*149));
console.log('42 levels and 500 Endless boards verified independently.');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500);
  await p.goto((process.env.SITE_URL||'http://localhost:8080/mr/')+'lab/the-laser-labyrinth/');
  const go='#outcome [value=continue]';
  for(const [i,plan] of plans.entries()){
   assert.equal(await p.innerText('#stage'),'Level '+(i+1)+' / 42');
   if(i===6){
    await p.reload();
    await p.click('#arena .glass');await p.click('#undo');
    assert.equal(await p.evaluate(()=>moves),0);
    await p.evaluate(()=>{for(let i=0;i<6;i++)$('arena').querySelector('.glass').click()});
    assert(await p.evaluate(()=>moves>board.par&&!solved));
    await p.click('#stage');await p.click('[data-mode=endless]');
    for(let n=0;n<4;n++){
     assert.equal(await p.innerText('#stage'),'Endless '+(n+1));
     assert(await p.evaluate(()=>{
      $('hint').click();
      for(let k=0;k<30&&!solved;k++)document.querySelector('.advice').click();
      return solved&&progress.current()===6
     }));
     await p.click(go)
    }
    await p.click('#stage');await p.click('[data-mode=campaign]');
    assert.equal(await p.evaluate(()=>moves),6)
   }
   for(const pos of plan){
    const xy=await p.evaluate(p=>{
     const r=board.tiles.get(p).btn.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]
    },pos);
    await p.mouse.click(...xy)
   }
   assert(await p.evaluate(()=>solved&&$('outcome').open),'Not solved '+(i+1));
   await p.click(go)
  }
  for(let i=0;i<42;i++){
   const count=await p.evaluate(()=>{
    $('hint').click();
    while(!solved&&moves<25){
     const b=document.querySelector('#arena .advice');if(!b)return -1;b.click()
    }
    const n=moves;$('outcome').querySelector('[value=continue]').click();return n
   });
   assert.equal(count,plans[i].length,'Hints level '+(i+1))
  }
  assert.deepEqual(errors,[]);
  console.log('All levels passed by coordinate clicks and hints. Undo, over-target, reload and mode switching OK.')
 }finally{await browser.close()}
})();
