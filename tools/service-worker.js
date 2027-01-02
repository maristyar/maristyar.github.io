const scope=self.registration.scope;
const prefix='mr-portfolio-'+new URL(scope).pathname+'-';
const version=prefix+release;
const key=path=>new URL(path+'?mr='+files[path],scope).href;

async function verify(response,path){
 if(!response.ok||response.redirected)throw Error('Unavailable: '+path);
 const data=await response.clone().arrayBuffer();
 // Git on Windows may check out text files with CRLF.
 const bytes=/\.(html|webmanifest|css|js|svg|csv|py)$/.test(path)
  ?new TextEncoder().encode(new TextDecoder('utf-8',{ignoreBOM:true}).decode(data).replaceAll('\r\n','\n')):data;
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 const actual=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 if(actual!==files[path])throw Error('Incomplete release: '+path);
 return response;
}

async function install(){
 const target=await caches.open(version);
 const phases=[[],[],[]];
 for(const path of Object.keys(files)){
  const secondary=/^(article\/|data\/)|katex|\.mp3$/i.test(path);
  phases[path.startsWith('lab/')?2:secondary?1:0].push(path);
 }
 async function copy(pending){
  while(pending.length){
   const path=pending.shift();
   const url=key(path);
   const previous=await caches.match(url,{ignoreVary:true});
   const response=previous||await verify(await fetch(new URL(path,scope),{cache:'no-store',priority:'low'}),path);
   await target.put(url,response);
  }
 }
 try{
  // Finish each group before the next one. Publish only the complete cache.
  for(const pending of phases){
   const batch=Array.from({length:pending===phases[2]?2:5},()=>copy(pending));
   try{await Promise.all(batch)}
   catch(error){
    pending.length=0;
    await Promise.allSettled(batch);
    throw error;
   }
  }
 }catch(error){
  await caches.delete(version);
  throw error;
 }
}
// Switch only after every asset is verified. Open documents keep their current state.
self.addEventListener('install',event=>event.waitUntil(install().then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys()){
  if(name.startsWith(prefix)&&name!==version)await caches.delete(name);
 }
 await self.clients.claim();
})()));

function partial(response,range){
 const parts=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!parts)return response;
 return response.blob().then(blob=>{
  const size=blob.size;
  const start=parts[1]?Number(parts[1]):Math.max(0,size-Number(parts[2]));
  const end=parts[1]&&parts[2]?Math.min(size-1,Number(parts[2])):size-1;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(blob.slice(start,end+1),{status:206,headers:{
   'Content-Type':blob.type,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),
   'Content-Range':'bytes '+start+'-'+end+'/'+size
  }});
 });
}
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(scope))return;
 const url=new URL(req.url);
 let path=url.pathname.slice(new URL(scope).pathname.length);
 if(!path||path.endsWith('/'))path+='index.html';
 const known=Object.hasOwn(files,path);
 if(!known&&req.mode!=='navigate')return;
 event.respondWith((async()=>{
  // Local previews should reflect edits immediately, even before a new build.
  if(known&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&
     ['document','script','style'].includes(req.destination)){
   try{
    const fresh=await fetch(req,{cache:'no-store'});
    if(fresh.ok&&!fresh.redirected)return fresh;
   }catch{ /* The verified cache is available when the local server is offline. */ }
  }
  const cache=await caches.open(version);
  if(!known){
   try{return await fetch(req)}
   catch{
    const page=await cache.match(key('404.html'),{ignoreVary:true});
    return new Response(page?.body,{status:404,headers:{'Content-Type':'text/html; charset=utf-8'}});
   }
  }
  const hit=await cache.match(key(path),{ignoreVary:true});
  if(!hit)return fetch(req);
  return req.headers.has('range')?partial(hit,req.headers.get('range')):hit;
 })());
});
