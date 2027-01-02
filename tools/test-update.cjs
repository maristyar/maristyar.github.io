// Exercise the real worker on a disposable origin, without editing deployed files.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
const template=fs.readFileSync('tools/service-worker.js','utf8');
let revision=1,broken=false;
const downloads=[];
const server=http.createServer((req,res)=>{
 const path=req.url.slice(1),files={'lab/test/model.js':'model '+revision,'article/test/index.html':'article','index.html':'MR '+revision,'same.css':'body{}'};
 if(revision===1)files['obsolete.txt']='removed';
 res.setHeader('Cache-Control','no-store');
 if(path==='sw.js'){
  res.setHeader('Content-Type','text/javascript');
  const hashes=Object.fromEntries(Object.entries(files).map(([file,data])=>[file,hash(data)]));
  return res.end('const release="'+revision+'",files='+JSON.stringify(hashes)+';\n'+template);
 }
 if(!path){res.setHeader('Content-Type','text/html');return res.end(files['index.html'])}
 if(!(path in files)){res.statusCode=404;return res.end()}
 downloads.push(path);
 res.setHeader('Content-Type',path==='index.html'?'text/html':'text/plain');
 res.end(broken&&path.startsWith('lab/')?'partial':files[path]);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const root='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({channel:process.env.BROWSER||'msedge'});
 try{
  const ctx=await b.newContext();
  const p=await ctx.newPage();
  await p.goto(root);
  await p.evaluate(async()=>{
   localStorage.setItem('progress','42');
   await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});
   await navigator.serviceWorker.ready;
  });
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const update=()=>p.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready;
   await reg.update();
   const w=reg.installing;
   if(!w)return reg.waiting?'installed':'redundant';
   return new Promise(resolve=>{
    const check=()=>{if(w.state!=='installing')resolve(w.state)};
    w.onstatechange=check;check();
   });
  });
  const version=()=>p.evaluate(()=>fetch('./').then(r=>r.text()));
  const other=await ctx.newPage();
  await other.goto(root);
  assert.ok(downloads.indexOf('index.html')<downloads.indexOf('article/test/index.html'),'Home before articles');
  assert.ok(downloads.indexOf('article/test/index.html')<downloads.indexOf('lab/test/model.js'),'Lab last');
  downloads.length=0;
  revision=2;broken=true;
  assert.equal(await update(),'redundant');
  assert.equal(await version(),'MR 1');
  assert.deepEqual(downloads,['index.html','lab/test/model.js']);
  assert.equal(await p.evaluate(()=>fetch('lab/test/model.js').then(r=>r.text())),'model 1');
  downloads.length=0;
  broken=false;
  revision=3;
  await update();
  await p.waitForFunction(async()=>await (await fetch('./')).text()==='MR 3');
  assert.deepEqual(downloads,['index.html','lab/test/model.js']);
  assert.equal(await p.innerText('body'),'MR 1');
  assert.equal(await other.innerText('body'),'MR 1');
  await p.reload();
  assert.equal(await p.innerText('body'),'MR 3');
  assert.equal(await other.innerText('body'),'MR 1');
  await ctx.setOffline(true);
  await other.reload();
  assert.equal(await other.innerText('body'),'MR 3');
  assert.equal(await other.evaluate(()=>localStorage.getItem('progress')),'42');
  assert.equal(await other.evaluate(async()=> (await caches.keys()).length),1);
  assert.equal(await other.evaluate(async()=>!!(await caches.match('obsolete.txt',{ignoreSearch:true}))),false);
  console.log('Rollback, activation with two tabs, refresh, offline, cleanup and progress OK');
 }finally{await b.close();server.close()}
})();
