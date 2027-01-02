// Test a cold start after one online visit, including pages never visited online.
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const root=process.env.SITE_URL||'http://localhost:8080/mr/';
const paths=[...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname.slice(1));
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true});
 try{
  const context=await browser.newContext({reducedMotion:'reduce'});
  const home=await context.newPage();
  await home.goto(root);
  await home.waitForFunction(()=>document.getElementById('offlineStatus').textContent==='Siap offline',null,{timeout:60000});
  await home.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const count=await home.evaluate(async()=> (await (await caches.open((await caches.keys())[0])).keys()).length);
  const manifest=JSON.parse(fs.readFileSync('sw.js','utf8').match(/const files=(\{[\s\S]*?\});/)[1]);
  assert.equal(count,Object.keys(manifest).length,'Incomplete offline cache');
  console.log('Cached:',count);
  await home.close();
  await context.setOffline(true);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>{
   if(r.url().startsWith(root)&&r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url()+' '+r.failure()?.errorText);
  });
  for(const path of [...paths,'index.html?lab=1#play','lab/signal-processing/index.html']){
   const response=await page.goto(root+path);
   assert.ok(response.ok()&&response.fromServiceWorker(),path);
   await page.evaluate(()=>document.fonts.ready);
   assert.ok(await page.evaluate(()=>[...document.fonts].some(f=>f.status==='loaded')),'font '+path);
   if(path.startsWith('lab/signal-processing/'))await page.waitForSelector('#scalogram image',{state:'attached'});
   if(path==='lab/the-sixty-four-squares/'){
    const move=await page.evaluate(async()=>{
     const engine=await import('./engine.js');
     return (await engine.search('startpos',0))?.uci;
    });
    assert.match(move,/^[a-h][1-8][a-h][1-8]/);
   }
   if(path==='lab/beneath-the-reef/'){
    await page.click('#ocean');
    await page.waitForSelector('#ocean[data-state="running"]',{timeout:3000});
   }
   if(await page.locator('main.ml').count())assert.ok(await page.locator('#scores tr').count()>=4);
   if(path==='lab/signal-forecast/')assert.equal(await page.locator('#scores tr').count(),2);
   if(path==='lab/handwritten-digit-recognition/'||path==='lab/digit-cnn/')assert.equal(await page.locator('#bars .best').count(),1);
   if(path==='lab/mini-plc-scada/')assert.equal(await page.locator('.station .range-info').count(),6);
   if(path==='lab/pendulum-terbalik/')assert.equal(await page.locator('#scene0').count(),1);
   if(path==='lab/diplexer-dc/')assert.equal(await page.locator('#report tbody tr').count(),2);
   if(path==='karya.html'||path==='en/'){
    const papers=require('../data/karya.json').filter(w=>w.kind==='publication');
    const citations=require('../data/sitasi.json');
    const actual=await page.evaluate(async()=>{
     const entries={};
     const dialog=document.querySelector('.citation-dialog');
     for(const button of document.querySelectorAll('.cite-paper')){
      const url=button.closest('article').querySelector('h3 a').href;
      button.click();
      const formats=entries[url]={};
      for(const option of dialog.querySelectorAll('.formats button')){
       option.click();
       await Promise.resolve();
       formats[option.textContent]=dialog.querySelector('pre').textContent;
      }
      dialog.close();
     }
     return entries;
    });
    assert.equal(Object.keys(actual).length,papers.length);
    for(const {url} of papers)assert.deepEqual(actual[url],citations[url],path+' offline citation '+url);
   }
  }
  const range=await page.evaluate(async root=>{
   const res=await fetch(root+'assets/audio/orbit-v2.mp3',{headers:{Range:'bytes=1-32'}});
   return [res.status,(await res.arrayBuffer()).byteLength];
  },root);
  assert.deepEqual(range,[206,32]);
  for(const path of ['missing-offline-page','portfolio.html','lab/catur/']){
   const response=await page.goto(root+path);
   assert.equal(response.status(),404);
   assert.equal(page.url(),root+path);
   assert.match(await page.innerText('main h1'),/Halaman tidak ditemukan/);
   assert.deepEqual(await page.locator('main a').evaluateAll(links=>links.map(a=>a.href)),
     [root+'index.html#play',root+'karya.html']);
  }
  assert.deepEqual(errors,[]);
  console.log(paths.length,'offline pages, audio and 404 without redirects OK');
 }finally{await browser.close()}
})();
