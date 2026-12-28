// Run from the project root with node tools/build.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import {illustration} from './illustrations.mjs';
const read=f=>readFileSync(f,'utf8').replace(/\r/g,'');
const write=(f,s)=>writeFileSync(f,s);
const works=JSON.parse(read('data/karya.json'));
const references=JSON.parse(read('data/sitasi.json'));
const localPages=works.filter(w=>w.url.startsWith('artikel/')||w.url.startsWith('lab/'));
const ids=new Set();
for(const {id} of works){
 if(!id||ids.has(id))throw Error('ID karya kosong atau ganda: '+id);
 ids.add(id);
}
for(const {url} of localPages){
 if(!existsSync(url+'index.html'))throw Error('Halaman belum tersedia: '+url+'index.html');
}
const base='https://maristyar.github.io/', author='Maristya Rahmadiansyah';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// Stamp new IDs once. Editing existing entries preserves their position.
const previous=read('karya.html');
const known=new Set([...previous.matchAll(/<article id="([^"]+)"/g)].map(m=>m[1]));
let serial=Math.max(0,...works.map(w=>w.added||0));
const additions=works.filter(w=>!known.has(w.id));
for(const w of additions)w.added??=++serial;
const recent=(a,b)=>(b.added||0)-(a.added||0);
const labGroups={games:'Games & Puzzles',science:'Science Experiments',signature:'Signature'};
const labTypes={Interaktif:'Interactive',Simulasi:'Simulation',Refleks:'Reflexes',Logika:'Logic',Strategi:'Strategy'};
// The first Games & Puzzles entry is also the preview on Semua.
const labOrder=(a,b)=>(a.labOrder??Infinity)-(b.labOrder??Infinity);
const group=k=>works.filter(w=>w.kind===k).sort(k==='lab'?labOrder:(a,b)=>recent(a,b)||b.year-a.year);
for(const lab of group('lab')){
 if(!labGroups[lab.labGroup]||!labTypes[lab.type])throw Error('Unknown Lab group or type: '+lab.id);
}
const eligible=w=>w.kind!=='lab'||w.labGroup==='games';
const featured=group('lab').find(eligible);
function connections(w){
 if(w.kind!=='lab')return '';
 const links=(w.related||[]).map(id=>{
   const target=works.find(v=>v.id===id);
   if(!target)throw Error('Unknown related work: '+id);
   if(!['artikel','lab'].includes(target.kind))return '';
   return '<a href="../../'+esc(target.url)+'"><span>'+(target.kind==='lab'?'Lab':'Artikel')+'</span> '+esc(target.title)+'</a>';
 }).join('');
 return links?'<nav class="connections" aria-label="Karya terkait">'+links+'</nav>':'';
}
function entry(w,en=false,hidden=false,sameYear=false){
 const titleOnly=!en&&w.kind==='projects';
 const link=w.url?'<a href="'+esc(w.url)+'"'+(w.url.startsWith('http')?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(w.title)+'</a>':esc(w.title);
 const preview={
  'lab-21':'preview.svg?v=2','lab-22':'preview.svg?v=2','lab-1':'preview.webp?v=coast1','lab-7':'preview.webp','lab-9':'preview.svg','lab-15':'preview.svg?v=2',
  'lab-11':'preview.webp?v=coast1','lab-13':'preview.webp','lab-14':'preview.webp?v=port1'
 }[w.id];
 const visual=preview?'<img class="mini-auv" src="'+esc(w.url+preview)+'" width="960" height="400" alt="" loading="lazy">':w.id==='artikel-1'?'<div class="mini-chart" aria-label="Daya 1310 nm di jalur tujuan"><span>2D</span><meter value="99.67" max="100" aria-label="Simulasi 2D"></meter><span>99,67%</span><span>3D</span><meter value="64.70" max="100" aria-label="Simulasi 3D"></meter><span>64,70%</span></div>':'';
 const abstract=w.kind==='publication'&&w.originalAbstract?'<details class="paper-abstract"><summary>'+(en?'Abstract':'Abstrak (EN)')+'</summary><p lang="en">'+esc(w.originalAbstract)+'</p></details>':'';
 const actions=w.kind==='publication'?'<div class="paper-tools">'+abstract+'<button type="button" class="cite-paper" aria-haspopup="dialog">'+(en?'Cite':'Sitasi')+'</button></div>':abstract;
 return `<article id="${w.id}"${sameYear?' class="same-year"':''}${w===featured?' data-featured':''}${hidden?" hidden":""}${w.short&&!en?' data-short="'+esc(w.short)+'"':''}>
          <div class="meta"><time>${w.year}</time> ${esc(w.type)}</div>
          <div>${illustration(w)}<h3>${link}</h3>${!titleOnly&&w.kind!=='publication'&&w.summary?'<p class="contribution">'+esc(w.summary)+'</p>':''}${titleOnly?'<p class="project-date">'+esc(w.detail)+'</p>':'<p>'+esc(w.detail)+'</p>'}${!en&&w.preview?'<p class="preview-copy">'+esc(w.preview)+'</p>':''}${actions}${en?visual.replace('Daya 1310 nm di jalur tujuan','1310 nm power at the intended output').replaceAll('Simulasi ','Simulation ').replaceAll(',','.'):visual}</div>
        </article>`;
}
function rowsFor(items,en,limit){
 if(items[0]?.kind==='lab'){
   return Object.entries(labGroups).map(([key,label])=>{
     const rows=items.filter(w=>w.labGroup===key)
       .map(w=>en?englishEntry(w):entry(w,false,w!==featured)).join('\n');
     return `<div class="lab-group" data-group="${key}" role="group" aria-label="${esc(label)}">
          <div class="lab-label">${esc(label)}</div>
          ${rows}
        </div>`;
   }).join('\n        ');
 }
 return items.map((w,i)=>en?englishEntry(w,['publication','copyright','record'].includes(w.kind)&&items[i-1]?.year===w.year):entry(w,false,i>=limit)).join('\n        ');
}
let previewCount=0;
const sectionPattern=/<section data-category="([^"]+)"[^>]*>[\s\S]*?<\/section>/g;
let archive=previous.replace(sectionPattern,(section,key)=>{
 const first=key==='lab'?section.indexOf('</h2>')+5:section.indexOf('<article'),last=section.lastIndexOf('</article>');
 if(first<0||!group(key).length)throw Error(key);
 const items=group(key);
 const limit=Number(section.match(/data-preview="(\d+)"/)?.[1] || 3);
 previewCount+=Math.min(limit,items.filter(eligible).length);
 const label=section.match(/<h2>(.*?)<\/h2>/)[1].toLowerCase();
 const rows=rowsFor(items,false,limit);
 const more='<a class="more full-list" href="#'+key+'" aria-label="Lihat semua '+label+' ('+items.length+')">Lihat semua ('+items.length+')</a>';
 if(key==='lab')return section.slice(0,first)+'\n        '+rows+'\n        '+more+'\n      </section>';
 const tail=section.slice(last+10).replace(/\s*<a class="more full-list"[^>]*>.*?<\/a>/,'');
 return section.slice(0,first)+rows+'\n        '+more+tail;
});
archive=archive.replace(/(<span role="status" id="count">).*?<\/span>/, '$1'+previewCount+' dari '+works.filter(eligible).length+' entri</span>');
if(additions.length)write('data/karya.json',JSON.stringify(works,null,2)+'\n');
write('karya.html',archive);
const types={
 ...labTypes,
 'Jurnal':'Journal','Konferensi':'Conference','Hak cipta':'Copyright','Permohonan paten':'Patent application',
 'Industri':'Industry','Otomasi':'Automation','Sistem kendali':'Control systems','Pelatihan':'Training',
 'Fotonika':'Photonics','Energi surya':'Solar energy','Pengolahan sinyal':'Signal processing',
 'Optika':'Optics','Akustik':'Acoustics','Fotonika interaktif':'Photonics','Satu level':'Single level'
};
function englishEntry(w,sameYear=false){
 const original=['publication','projects'].includes(w.kind);
 const link=w.url&&!w.url.startsWith('http')?'../'+w.url:w.url;
 let detail=w.detailEn||w.abstract||w.detail;
 if(w.kind==='publication')detail=w.detail.replace('hlm.','pp.');
 if(w.kind==='projects'){
   const months='Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' ');
   months.forEach((m,i)=>detail=detail.replaceAll(m,'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i]));
 }
 return entry({...w,title:original?w.title:w.en,type:w.typeEn||types[w.type]||w.type,url:link,
   summary:'',detail},true,false,sameYear);
}
// English uses the archive's components, with permanent sections and fragment links.
const areas={publication:'Publications',copyright:'Patents and copyright',projects:'Projects',record:'Professional Record',artikel:'Articles',lab:'Lab'};
const sections=Object.entries(areas).map(([kind,label])=>{
 const hint=['artikel','lab'].includes(kind)?'<p class="language-note">Full '+(kind==='lab'?'experiments':'articles')+' open in Indonesian.</p>':'';
 return `<section id="${kind}" data-category="${kind}">
        <div class="section-title"><h2>${label}</h2>${hint}</div>
        ${rowsFor(group(kind),true)}
      </section>`;
});
const header=archive.slice(archive.indexOf('<header'),archive.indexOf('</header>')+9)
 .replace('href="./#play"','href="../#play"').replace('src="assets/icons/','src="../assets/icons/')
 .replace(/<a class="language"[\s\S]*?<\/nav>/,'<a class="language" href="../karya.html" lang="id" hreflang="id" aria-label="Bahasa Indonesia" title="Bahasa Indonesia"><i class="mr-icon mr-language" aria-hidden="true"></i><span>Bahasa Indonesia</span><abbr>ID</abbr></a>\n    </nav>')
 .replace('Profil akademik dan profesional','Academic and professional profiles');
const style=['game','portfolio','controls','site-header','navigation','research'].map(file=>'<link rel="stylesheet" href="../assets/css/'+file+'.css?v=6">').join('\n');
write('en/index.html',`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Research and engineering | ${author}</title>
<link rel="icon" href="../assets/icons/paraf.png?v=white5">
${style}
<link rel="stylesheet" href="../assets/icons/ui/icons.css?v=2">
</head>
<body class="archive continuous" id="profile">
  ${header}
  <main>
    <div class="mast">
      <h1>Research &amp; <span>Engineering</span><b>.</b></h1>
      <p>I’m a scientist at Badan Riset dan Inovasi Nasional. I studied Engineering Physics at Institut Teknologi Bandung and am pursuing a master’s in Electrical Engineering at Universitas Indonesia.</p>
      <div class="scholar" role="group" aria-label="Google Scholar metrics">
        <span><strong>20</strong> citations</span><span><strong>3</strong> h-index</span><span><strong>0</strong> i10-index</span>
      </div>
    </div>
    <nav class="catalog-tools" aria-label="Sections">
      <button type="button" class="section-picker" aria-haspopup="dialog" aria-controls="sections" hidden><span>Sections</span><i class="mr-icon mr-expand" aria-hidden="true"></i></button>
      <div class="filters">${Object.entries(areas).map(([key,label])=>'<a href="#'+key+'">'+label+'</a>').join('')}</div>
      <a id="top" class="nav-link" href="#profile" aria-label="Back to top"><i class="mr-icon mr-arrow-up" aria-hidden="true"></i></a>
    </nav>
    <div id="catalog" class="focused">${sections.join('\n      ')}</div>
  </main>
  <footer class="closing">
    <div><h2>Let’s talk<span>.</span></h2><p>I welcome collaborations in photonics and signal processing.</p></div>
    <a href="https://www.linkedin.com/in/maristyar/" target="_blank" rel="noopener noreferrer">Connect on LinkedIn <i class="mr-icon mr-external" aria-hidden="true"></i></a>
    <small>© 2026 Maristya Rahmadiansyah. All rights reserved.</small>
  </footer>
  <dialog class="filter-sheet" id="sections" aria-labelledby="section-title">
    <div class="sheet-heading">
      <h2 id="section-title">Sections</h2>
      <button type="button" aria-label="Close sections"><i class="mr-icon mr-clear" aria-hidden="true"></i></button>
    </div>
    <div class="options" id="categories"></div>
  </dialog>
  <script defer src="../assets/js/sections.js?v=2"></script>
</body>
</html>`);
const pages=[
 ['',author,'Maristya Rahmadiansyah, ilmuwan BRIN di bidang fotonika dan analisis sinyal. Kenali riset sensor serat optik melalui eksperimen interaktif.'],
 ['karya.html','Riset dan Rekayasa | '+author,'Publikasi, paten, hak cipta, proyek, artikel dan eksperimen Maristya Rahmadiansyah tentang fotonika, otomasi dan akustik bawah air.'],
 ['en/','Research and engineering | '+author,'Optical sensing, underwater vibrations and signal analysis. Research, projects and experiments by Maristya Rahmadiansyah at BRIN.'],
 ...localPages.map(w=>[w.url,w.title+' — '+author,w.detail,w])
];
for(const [path,title,desc,w] of pages){
 const f=path.endsWith('html')?path:path+'index.html', root=path.startsWith('lab/')||path.startsWith('artikel/')?'../../':'./';
 let s=read(f).replace(/<!-- metadata -->[\s\S]*?<!-- end metadata -->\n?/g,'').replace(/<meta name="description"[^>]*>\s*/g,'').replace(/<title>.*?<\/title>/,'<title>'+esc(title)+'</title>');
 const en=path==='en/', article=w?.kind==='artikel', loc=base+path;
 // The signature experience lives on the homepage and keeps its own layout.
 if(path.startsWith('lab/')){
   s=s.replace(/<link rel="stylesheet" href="\.\.\/mobile\.css[^"]*">\n?/g,'');
   s=s.replace('</head>','<link rel="stylesheet" href="../mobile.css?v=1">\n</head>');
 }
 if(w?.kind==='lab'||article){
   s=s.replace(/<!-- related -->[\s\S]*?<!-- end related -->\n?/g,'');
   const marker=article?'</article>':'<form method="dialog">';
   const related=connections(w);
   if(related)s=s.replace(marker,'<!-- related -->'+related+'<!-- end related -->\n'+marker);
 }
 if(en||path==='karya.html'){
   const records=Object.fromEntries(group('publication').filter(w=>references[w.url]).map(w=>[w.url,references[w.url]]));
   const data=JSON.stringify(records).replaceAll('<','\\u003c');
   s=s.replace(/<script id="references"[^>]*>.*?<\/script>\n?/g,'')
      .replace('</head>','<script id="references" type="application/json">'+data+'</script>\n</head>');
 }
 if(article||en||path==='karya.html'){
   if(!s.includes('js/citations.js'))s=s.replace('</head>','<script defer src="'+(en?'../':root)+'assets/js/citations.js?v=1"></script>\n</head>');
 }
 s=s.replace(/js\/(reading|models|article|citations)\.js(?:\?v=\w+)?"/g,'js/$1.js?v=work23"');
 const person={'@type':'Person',name:author,url:base+'#about',affiliation:{'@type':'Organization',name:'Badan Riset dan Inovasi Nasional'},sameAs:['https://orcid.org/0000-0002-9278-9824','https://www.linkedin.com/in/maristyar/','https://scholar.google.com/citations?user=VkUNF8EAAAAJ']};
 const listing=(path==='karya.html'||en)?[...group('publication'),...localPages].map((item,i)=>({
   '@type':'ListItem',position:i+1,item:item.kind==='publication'?
   {'@type':'ScholarlyArticle',headline:item.title,url:item.url,identifier:item.url.slice(16)}:
   {'@type':item.kind==='artikel'?'Article':item.labGroup==='games'?'VideoGame':'LearningResource',name:item.title,url:base+item.url}
 })):null;
 const entity=article?{'@type':'Article',headline:w.title,author:person,dateModified:s.match(/<time datetime="([\d-]+)"/)?.[1]}:path==='karya.html'||en?{'@type':'CollectionPage',author:person,mainEntity:{'@type':'ItemList',itemListElement:listing}}:w?{'@type':w.labGroup==='games'?'VideoGame':'LearningResource',name:w.title,description:w.detail,image:base+'images/'+w.id+'.png',author:person,...(w.labGroup==='games'?{gamePlatform:'Web browser',applicationCategory:'Game',genre:w.type}:{educationalUse:'interactive simulation'})}:{'@type':'ProfilePage',mainEntity:person};
 const meta=`<!-- metadata -->
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${loc}">
<meta property="og:type" content="${article?'article':'website'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${loc}">
<meta property="og:image" content="${base}images/${w?w.id:en?'en':path?'karya':'home'}.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org',...entity,url:loc,inLanguage:en?'en':'id'})}</script>
<!-- end metadata -->`;
 if(!en&&!s.includes('css/research.css'))s=s.replace('</head>','<link rel="stylesheet" href="'+root+'assets/css/research.css?v=17">\n</head>');
 if(!s.includes('rel="preload" as="font"'))s=s.replace('</head>', ['ibm-plex-sans-latin-wght-normal','ibm-plex-serif-latin-400-normal'].map(name=>'<link rel="preload" as="font" type="font/woff2" crossorigin href="'+(en?'../':root)+'assets/fonts/'+name+'.woff2">').join('\n')+'\n</head>');
 s=s.replace('</head>',meta+'\n</head>').replace(/(levels|konsep)\.(js|css)\?v=\w+/g,'$1.$2?v=layout13').replace('konsep.js?v=layout13',s.includes('optika.js')||path==='lab/kalibrasi-fbg/'?'konsep.js?v=layout15':'konsep.js?v=layout14').replace('levels.js?v=layout13','levels.js?v=layout15').replace(/navigation\.css\?v=\w+/g,'navigation.css?v=nav8').replace(/portfolio\.css\?v=\w+/g,'portfolio.css?v=layout34').replace(/(game|controls)\.css\?v=\w+/g,'$1.css?v=layout21').replace(/site-header\.css\?v=\w+/g,'site-header.css?v=layout16').replace(/article\.css\?v=\w+/g,'article.css?v=layout17').replace(/eksperimen\.css\?v=\w+/g,'eksperimen.css?v=layout21').replace(/(lab)\.css\?v=\w+/g,'$1.css?v=layout21').replace(/portfolio\.js\?v=\w+/g,'portfolio.js?v=work33').replace(/css\/research\.css\?v=\d+/g,'css/research.css?v=17').replace(/reading\.js\?v=\w+/g,'reading.js?v=work26');
 if(!s.includes('js/navigation.js'))s=s.replace('</head>','<script defer src="'+(en?'../':root)+'assets/js/navigation.js?v=1"></script>\n</head>');
 if(f==='index.html')s=s.replace('game.css?v=layout21','game.css?v=signal2');
 s=s.replace(/js\/game\.js\?v=\w+/g,'js/game.js?v=signal2');
 if(!s.includes('offline.js'))s=s.replace('</body>','<script defer src="'+(en?'../':root)+'assets/js/offline.js"></script>\n</body>');
 s=s.replace(/(icons\/scientist\.svg)(?:\?v=\w+)?(?:#light)?/g,'$1?v=paraf1');
 s=s.replace(/<link rel="icon"[^>]+>/g,'<link rel="icon" type="image/png" sizes="64x64" href="'+(en?'../':root)+'assets/icons/paraf.png?v=white5">');
 write(f,s);
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(([path])=>'<url><loc>'+base+path+'</loc></url>').join('\n')+'</urlset>\n');
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n');
