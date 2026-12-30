const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true});
const root=process.env.SITE_URL||'http://localhost:8080/mr/';
try{
const p=await b.newPage();
p.on('pageerror',e=>{console.error(e);process.exitCode=1});
for(const path of ['artikel/diplexer-3d/','lab/pendulum-terbalik/','lab/diplexer-dc/','lab/beneath-the-reef/','karya.html#semua','en/']){
 await p.goto(root+path);
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await p.waitForFunction(async()=>!!await caches.match(location.pathname),null,{timeout:9000});
 await p.waitForTimeout(750);
 await p.context().setOffline(true);
 await p.reload();
 const ok=await p.evaluate(async()=>{
  await document.fonts.ready;
  const loaded=[...document.fonts].filter(f=>f.status==='loaded');
  if(location.pathname.includes('/artikel/'))return loaded.length>1&&!!document.querySelector('.measure')?.textContent;
  if(location.pathname.includes('/lab/beneath-the-reef/')){
    document.querySelector('#go').click();
    return loaded.length>1&&document.querySelector('#go').textContent==='Naik';
  }
  if(location.pathname.includes('/lab/'))return loaded.length>1&&!!document.querySelector('#scene0');
  return !!document.querySelector('.site-header .language')&&!document.querySelector('#trail,.paths')&&!!document.querySelector('#catalog article:not([hidden])')
 });
 console.log(path,ok);
 if(!ok)process.exitCode=1;
 await p.context().setOffline(false);
}
}finally{await b.close()}
})();
