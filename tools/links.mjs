// Validate generated pages and optionally probe external links with HEAD.
import fs from 'node:fs';
const base='https://maristyar.github.io/';
const pages=[...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const links=new Set(),errors=[];
const filename=url=>decodeURIComponent(url.pathname.slice(1))+(url.pathname.endsWith('/')?'index.html':'');
for(const page of pages){
 const file=filename(new URL(page)),text=fs.readFileSync(file,'utf8');
 const ids=new Set();
 for(const [,id] of text.matchAll(/\sid="([^"]+)"/g)){
  if(ids.has(id))errors.push(file+' duplicate '+id);
  ids.add(id);
 }
 for(const [,src] of text.matchAll(/(?:href|src|property="og:image" content)="([^"]+)"/g)){
  const url=new URL(src.replaceAll('&amp;','&'),page);
  if(!url.href.startsWith(base)){if(url.protocol==='https:')links.add(url.href);continue}
  const path=filename(url);
  if(!fs.existsSync(path)){errors.push(file+' missing '+path);continue}
  if(url.hash && path.endsWith('.html')){
   const id=decodeURIComponent(url.hash.slice(1)),target=fs.readFileSync(path,'utf8');
   if(!target.includes('id="'+id+'"')&&!(['karya.html','en/index.html'].includes(path)&&(id==='semua'||target.includes('data-category="'+id+'"')))&&id!=='percobaan'&&!/^(persamaan|tabel|gambar)-\d+$/.test(id))errors.push(file+' fragment '+id);
  }
 }
 JSON.parse(text.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
}
console.log(pages.length,'pages,',links.size,'external URLs,',errors.length,'local problems');
if(errors.length){console.log(errors);process.exitCode=1}
if(process.argv.includes('--external')){
 for(const url of links)try{
  const res=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(6000)});
  if(!res.ok)console.warn('Review',res.status,url);
  if([404,410].includes(res.status))process.exitCode=1;
 }catch{console.warn('Not verified',url)}
}
