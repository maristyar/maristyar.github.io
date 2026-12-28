const scope=self.registration.scope;
const local=['localhost','127.0.0.1','[::1]'].includes(self.location.hostname);
const refresh=url=>local&&/\.(css|js)$/.test(url.pathname);
const prefix='mr-portfolio-'+new URL(scope).pathname+'-';
const version=prefix+'r3';
const asset=url=>url.href.startsWith(scope)&&/\.(css|js|wasm|woff2|svg|png|webp|csv|py)$/.test(url.pathname);
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(!event.source?.url.startsWith(scope)||!Array.isArray(event.data?.resources))return;
 event.waitUntil((async()=>{
  const cache=await caches.open(version);
  const page=new URL(event.source.url).pathname;
  const queue=[page,...new Set(event.data.resources.filter(s=>s.startsWith(scope)&&asset(new URL(s))))];
  async function run(){
   while(queue.length){
    const key=queue.shift();
    try{
     const recheck=local&&(key===page||refresh(new URL(key,scope)));
     if(!recheck&&await cache.match(key))continue;
     const res=await fetch(key,{cache:recheck?'no-cache':'force-cache'});
     if(res.ok&&!res.redirected)await cache.put(key,res);
    }catch{ /* Missing items will be tried on a future visit. */ }
   }
  }
  await Promise.all([run(),run()]);
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||!url.href.startsWith(scope)||req.headers.has('Range'))return;
 const nav=req.mode==='navigate';
 if(!nav&&!asset(url))return;
 const key=nav?url.pathname:req;
 const online=local&&(nav||refresh(url))?fetch(req,{cache:'no-cache'}):fetch(req);
 event.waitUntil(online.then(async response=>{
   if(response.ok&&!response.redirected){
    const copy=response.clone();
    await (await caches.open(version)).put(key,copy);
   }
 }).catch(()=>{}));
 event.respondWith(online.catch(async()=>await (await caches.open(version)).match(key)||
   new Response(nav?'Halaman ini belum tersimpan. Hubungkan kembali perangkat ke internet untuk membuka halaman ini.':'',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
});
