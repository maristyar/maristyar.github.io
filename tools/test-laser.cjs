const fs=require('node:fs'),assert=require('node:assert/strict');
const raw=fs.readFileSync('lab/cermin/lab.js','utf8');
const puzzles=JSON.parse(raw.split('const puzzles=')[1].split(';')[0]);
// Independently simulate each configuration in screen coordinates, starting upward.
function solve([source,target,mirrors,crystals=[],budget],level){
 const board=new Int8Array(24).fill(-1);
 mirrors.forEach(([y,x],i)=>{assert.equal(board[(5-y)*4+x],-1);board[(5-y)*4+x]=i});
 const required=crystals.reduce((v,c)=>v|1<<(20-(c&~3)+(c%4)),0);
 let best=Infinity,winner,valid=0;
 for(let mask=0;mask<2**mirrors.length;mask++){
  let r=5,c=source,d=0,lit=0;
  while(r>=0&&r<6&&c>=0&&c<4){
   const pos=4*r+c,i=board[pos];
   lit|=1<<pos;
   if(i>=0)d^=(mirrors[i][2]^((mask>>i)&1))?1:3;
   if(d===0)r--;else if(d===1)c++;else if(d===2)r++;else c--;
  }
  if(r!==-1||c!==target||(lit&required)!==required)continue;
  let count=0;
  for(let bits=mask;bits;bits&=bits-1)count++;
  if(count>(budget??(level<=5?Infinity:level)))continue;
  valid++;
  if(count<best){best=count;winner=mask}
 }
 assert(valid&&best>0,'Invalid level '+level);
 const flips=mirrors.flatMap((m,i)=>winner&(1<<i)?[i]:[]);
 if(level===4)console.log('Level 4',valid,'solutions, shortest [row,column]',flips.map(i=>[6-mirrors[i][0],1+mirrors[i][1]]));
 return flips;
}
assert.equal(puzzles.length,42);
const plans=puzzles.map((p,i)=>solve(p,i+1));
console.log('Minimum turns:',plans.map(p=>p.length).join(' '));

const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(3500);
 await p.goto((process.env.SITE_URL||'http://localhost:8080/mr/')+'lab/cermin/');
 const go='#outcome [value="continue"]';
 for(const [i,plan] of plans.entries()){
  assert.equal(await p.innerText('#stage'),'Level '+(i+1)+' / 42');
  if(i===10)await p.reload();
  if(i===5){
   await p.evaluate(()=>{for(let n=0;n<6;n++)mirrors[0].btn.click()});
   assert.equal(await p.innerText('#outcome-title'),'Putaran habis');
   await p.click(go);
   assert.equal(await p.evaluate(()=>moves),0);
  }
  for(const j of plan){
   const point=await p.locator('#arena button').nth(j).boundingBox();
   await p.mouse.click(point.x+point.width/2,point.y+point.height/2);
  }
  assert(await p.evaluate(()=>solved&&$('outcome').open),'Not solved '+(i+1));
  await p.click(go);
 }
 assert.equal(await p.evaluate(()=>level),0);
 for(let i=0;i<42;i++){
   const count=await p.evaluate(()=>{
     $('hint').click();
     while(!solved&&moves<20){
       const btn=document.querySelector('#arena .advice');
       if(!btn||btn.getAttribute('aria-disabled')==='true')break;
       btn.click();
     }
     if(!solved)return -1;
     const n=moves;
     $('outcome').querySelector('[value="continue"]').click();
     return n;
   });
   assert.equal(count,plans[i].length,'Hints level '+(i+1));
 }
 assert.deepEqual(errors,[]);
 console.log('42 levels solved by coordinate clicks and again by hints.');
 }finally{await browser.close()}
})();