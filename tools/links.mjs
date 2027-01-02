// Validate generated pages and optionally probe external links with HEAD.
import fs from 'node:fs';
import {author,base} from './seo.mjs';
const pages=[...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const links=new Set(),errors=[];
const works=JSON.parse(fs.readFileSync('data/karya.json','utf8'));
const version=fs.readFileSync('VERSION','utf8').trim();
const categories=JSON.parse(fs.readFileSync('data/categories.json','utf8'));
const expected=Object.groupBy(works,w=>w.kind);
const seenTitles=new Set(),seenDescriptions=new Set();
if(!pages.length||new Set(pages).size!==pages.length)errors.push('Empty or duplicate sitemap entries');
if(!fs.readFileSync('robots.txt','utf8').includes('Sitemap: '+base+'sitemap.xml'))errors.push('Incorrect sitemap in robots.txt');
const filename=url=>decodeURIComponent(url.pathname.slice(1))+(url.pathname.endsWith('/')?'index.html':'');
for(const page of pages){
 const file=filename(new URL(page)),text=fs.readFileSync(file,'utf8');
 if(file==='karya.html'||file==='en/index.html'){
  const menu=text.match(/class="filters"[^>]*>([\s\S]*?)<\/(?:nav|div)>/)?.[1]??'';
  const keys=[...menu.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);
  const sections=[...text.matchAll(/<section [^>]*data-category="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
  const order=Object.keys(categories);
  const menuOrder=file==='karya.html'?['all',...order]:order;
  if(keys.join()!==menuOrder.join()||sections.map(m=>m[1]).join()!==order.join())errors.push(file+' category mismatch');
  for(const [,kind,body] of sections){
   const actual=[...body.matchAll(/<article id="([^"]+)"/g)].map(m=>m[1]).sort();
   if(actual.join()!==expected[kind]?.map(w=>w.id).sort().join())errors.push(file+' incorrect entries in '+kind);
  }
 }
 for(const [,href] of text.matchAll(/<a\s[^>]*?\bhref="([^"]+)"/gi)){
  const url=new URL(href,page);
  if(url.origin===new URL(base).origin && href.split(/[?#]/)[0].endsWith('/'))errors.push(file+' folder link '+href);
 }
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
   if(!target.includes('id="'+id+'"')&&!(['karya.html','en/index.html'].includes(path)&&(id==='all'||target.includes('data-category="'+id+'"')))&&id!=='percobaan'&&!/^(persamaan|tabel|gambar)-\d+$/.test(id))errors.push(file+' fragment '+id);
  }
 }
 const one=(regex,label)=>{
  const matches=[...text.matchAll(regex)];
  if(matches.length!==1||!matches[0][1].trim())errors.push(file+' missing or duplicate '+label);
  return matches[0]?.[1];
 };
 const title=one(/<title>(.*?)<\/title>/g,'title');
 if(one(/<meta name="application-version" content="([^"]*)"/g,'application-version')!==version)errors.push(file+' version mismatch');
 if(page===base&&one(/<small id="app-version">([^<]*)<\/small>/g,'profile version')!=='v'+version)errors.push(file+' profile version mismatch');
 const description=one(/<meta name="description" content="([^"]*)"/g,'description');
 if(seenTitles.has(title)||seenDescriptions.has(description))errors.push(file+' reused title or description');
 seenTitles.add(title);seenDescriptions.add(description);
 if(one(/<link rel="canonical" href="([^"]*)"/g,'canonical')!==page||
    one(/<meta property="og:url" content="([^"]*)"/g,'og:url')!==page)errors.push(file+' URL mismatch');
 if(!/<meta name="robots" content="index,follow/.test(text))errors.push(file+' indexing directive');
 if(['karya.html','en/index.html'].includes(file)){
  for(const [lang,path] of [['id','karya.html'],['en','en/']]){
   if(!text.includes('hreflang="'+lang+'" href="'+base+path+'"'))errors.push(file+' missing alternate '+lang);
  }
 }
 const json=one(/<script type="application\/ld\+json">(.*?)<\/script>/g,'JSON-LD');
 if(!json)continue;
 const schema=JSON.parse(json);
 if(page===base){
  const heading=one(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g,'profile heading')?.replace(/<[^>]+>/g,'').trim();
  if(!title?.startsWith(author)||heading?.replace(/\.$/,'')!==author||
     schema['@type']!=='ProfilePage'||schema.mainEntity?.['@type']!=='Person'||
     schema.mainEntity?.name!==author)errors.push(file+' inconsistent profile identity');
 }
 if(schema.url!==page||schema.inLanguage!==text.match(/<html lang="([^"]+)"/)?.[1]||
    schema.image!==one(/<meta property="og:image" content="([^"]*)"/g,'og:image'))errors.push(file+' inconsistent JSON-LD');
 if(file.startsWith('article/')){
  const article=schema.mainEntity;
  if(!text.includes('<a rel="author" href="../../index.html#about">'+author+'</a>'))errors.push(file+' missing profile link');
  if(article?.['@type']!=='Article'||!article.author?.name||!article.headline||!article.image||
     article.dateModified!==text.match(/<time datetime="([^"]+)"/)?.[1])errors.push(file+' article metadata');
 }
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
