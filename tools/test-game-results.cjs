const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=process.env.SITE_URL||'http://localhost:8080/mr/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:320,height:568},serviceWorkers:'block',reducedMotion:'reduce'});
  const go=name=>p.goto(root+'lab/'+name+'/');
  const result=p.locator('dialog[data-result][open]');
  const check=async()=>{
   await result.waitFor({timeout:5000});
   assert.ok(await result.evaluate(d=>{
    const r=d.getBoundingClientRect();
    return d.matches(':modal')&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&d.scrollWidth<=d.clientWidth;
   }),'Result must fit the viewport');
  };
  // Expose the simulation only in this isolated browser, without a production cheat mode.
  await p.route('**/chasing-the-light/lab.js*',async route=>{
   const response=await route.fetch();
   const body=(await response.text()).replace('function loop(now)',`
    window.flightTest=()=>{
     const speeds=[];
     reset();rows=[];next=Infinity;
     for(let n=0;n<=20;n++){
      power=100;
      while(distance<n*100+40)advance(1/60);
      speeds.push(speed);
     }
     reset();power=50;rows=[];
     for(const z of [10,20,30]){
      barrier(z,-1);maneuver=-1;distance=z;contacts(z-1,0);
     }
     const bonus=power;
     damage(5,'test');
     const broken=streak;
     reset();
     return {speeds,bonus,broken,speed};
    };
    function loop(now)`);
   await route.fulfill({response,body});
  });
  await go('chasing-the-light');
  const {speeds,bonus,broken,speed}=await p.evaluate(()=>flightTest());
  assert.deepEqual(speeds.slice(0,6),[10,13,16,19,22,25]);
  assert.ok(speeds.every((v,i)=>!i||v>speeds[i-1]));
  assert.deepEqual([bonus,broken,speed],[70,0,10]);
  await go('the-freight-line');
  await p.keyboard.press('Space');await check();
  await p.keyboard.press('Escape');
  assert.equal(await p.getAttribute('#garden','data-state'),'over');
  await p.keyboard.press('Space');
  assert.equal(await p.getAttribute('#garden','data-state'),'play');
  await go('the-power-of-two');
  await p.evaluate(()=>{
   state.cells=Array.from({length:25},(_,i)=>i%2?4:8);
   state.cells.splice(20,5,4,8,4,8,0);state.next=2;move(2);
  });
  await check();
  await result.getByText('Urungkan').click();
  assert.equal(await p.evaluate(()=>state.over),false);
  console.log('Flight through 2 km, streak, retry, undo and mobile results OK');
 }finally{await browser.close()}
})();
