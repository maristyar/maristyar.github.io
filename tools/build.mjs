// Run from the project root with node tools/build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const read=f=>readFileSync(f,'utf8').replace(/\r/g,'');
const write=(f,s)=>writeFileSync(f,s);
const works=JSON.parse(read('data/karya.json'));
const base='https://maristyar.github.io/', author='Maristya Rahmadiansyah';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const group=k=>works.filter(w=>w.kind===k);
function entry(w,en=false){
 const titleOnly=!en&&w.kind==='projects';
 const link=w.url?'<a href="'+esc(w.url)+'"'+(w.url.startsWith('http')?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(w.title)+'</a>':esc(w.title);
 const visual=w.id==='artikel-1'?'<div class="mini-chart" aria-label="Daya 1310 nm di jalur tujuan"><span>2D</span><meter value="99.67" max="100" aria-label="Simulasi 2D"></meter><span>99,67%</span><span>3D</span><meter value="64.7" max="100" aria-label="Simulasi 3D"></meter><span>64,7%</span></div>':w.id==='lab-1'?'<svg class="mini-laser" viewBox="0 0 320 56" aria-hidden="true"><path d="M5 43H82V13H301" stroke="var(--electric)" stroke-width="3" fill="none"/><path d="M71 54L93 32M71 24L93 2" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/><circle cx="305" cy="13" r="8" fill="white" stroke="var(--accent)" stroke-width="4"/></svg>':'';
 const abstract=w.kind==='publication'&&w.originalAbstract?'<details class="paper-abstract"><summary>'+(en?'Abstract':'Abstrak (EN)')+'</summary><p lang="en">'+esc(w.originalAbstract)+'</p></details>':'';
 return `<article id="${w.id}">
          <div class="meta"><time>${w.year}</time> ${esc(w.type)}</div>
          <div><h3>${link}</h3>${!titleOnly&&w.kind!=='publication'&&w.summary?'<p class="contribution">'+esc(w.summary)+'</p>':''}${titleOnly?'':'<p>'+esc(w.detail)+'</p>'}${!en&&w.preview?'<p class="preview-copy">'+esc(w.preview)+'</p>':''}${abstract}${en?visual.replace('Daya 1310 nm di jalur tujuan','1310 nm power at the intended output').replaceAll('Simulasi ','Simulation ').replaceAll(',','.'):visual}</div>
        </article>`;
}
let archive=read('karya.html').replace(/<section data-category="([^"]+)"[^>]*>[\s\S]*?<\/section>/g,(section,key)=>{
 const first=section.indexOf('<article'),last=section.lastIndexOf('</article>');
 if(first<0||!group(key).length)throw Error(key);
 return section.slice(0,first)+group(key).map(w=>entry(w)).join('\n        ')+section.slice(last+10);
});
write('karya.html',archive);
const types={
 'Jurnal':'Journal','Konferensi':'Conference','Hak cipta':'Copyright','Permohonan paten':'Patent application',
 'Industri':'Industry','Otomasi':'Automation','Sistem kendali':'Control systems','Pelatihan':'Training',
 'Fotonika':'Photonics','Energi surya':'Solar energy','Pengolahan sinyal':'Signal processing',
 'Optika':'Optics','Akustik':'Acoustics','Fotonika interaktif':'Photonics','Satu level':'Single level'
};
function englishEntry(w){
 const original=['publication','projects'].includes(w.kind);
 const link=w.url&&!w.url.startsWith('http')?'../'+w.url:w.url;
 let detail=w.detailEn||w.abstract||w.detail;
 if(w.kind==='publication')detail=w.detail.replace('hlm.','pp.');
 if(w.kind==='projects'){
   const months='Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' ');
   months.forEach((m,i)=>detail=detail.replaceAll(m,'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i]));
 }
 return entry({...w,title:original?w.title:w.en,type:w.typeEn||types[w.type]||w.type,url:link,
   summary:'',detail},true);
}
// English uses the archive's components, with permanent sections and fragment links.
const areas={publication:'Publications',copyright:'Patents and copyright',projects:'Projects',record:'Professional Record',artikel:'Articles',lab:'Lab'};
const sections=Object.entries(areas).map(([kind,label])=>{
 const hint=['artikel','lab'].includes(kind)?'<p class="language-note">Full '+(kind==='lab'?'experiments':'articles')+' open in Indonesian.</p>':'';
 return `<section id="${kind}" data-category="${kind}">
        <div class="section-title"><h2>${label}</h2>${hint}</div>
        ${group(kind).map(englishEntry).join('\n        ')}
      </section>`;
});
const header=archive.slice(archive.indexOf('<header'),archive.indexOf('</header>')+9)
 .replace('href="./#play"','href="../#play"').replace('src="icons/','src="../icons/')
 .replace(/<a class="language"[\s\S]*?<\/nav>/,'<a class="language" href="../karya.html" lang="id" hreflang="id" aria-label="Bahasa Indonesia"><span>Bahasa Indonesia</span><abbr>ID</abbr></a>\n    </nav>')
 .replace('Profil akademik dan profesional','Academic and professional profiles');
const style=['game','portfolio','controls','site-header','navigation','research'].map(file=>'<link rel="stylesheet" href="../css/'+file+'.css?v=6">').join('\n');
write('en/index.html',`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Research and engineering | ${author}</title>
<link rel="icon" href="../icons/favicon.svg">
${style}
<link rel="stylesheet" href="../icons/ui/icons.css">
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
      <div class="filters">${Object.entries(areas).map(([key,label])=>'<a href="#'+key+'">'+label+'</a>').join('')}</div>
      <a id="top" class="nav-link" href="#profile" aria-label="Back to top"><i class="mr-icon mr-arrow-up" aria-hidden="true"></i></a>
    </nav>
    <div id="catalog">${sections.join('\n      ')}</div>
  </main>
  <footer class="closing">
    <div><h2>What are you researching<span>?</span></h2><p>I use optical fibres to detect underwater vibrations. If you also work with sensors or signals, I’d love to hear about the challenges you face.</p></div>
    <a href="https://www.linkedin.com/in/maristyar/" target="_blank" rel="noopener noreferrer">Contact me on LinkedIn <i class="mr-icon mr-external" aria-hidden="true"></i></a>
    <small>© 2026 Maristya Rahmadiansyah. All rights reserved.</small>
  </footer>
  <script defer src="../js/sections.js"></script>
</body>
</html>`);
const pages=[
 ['',author,'Maristya Rahmadiansyah, ilmuwan BRIN di bidang fotonika dan analisis sinyal. Kenali riset sensor serat optik melalui eksperimen interaktif.'],
 ['karya.html','Riset dan Rekayasa | '+author,'Publikasi, paten, hak cipta, proyek, artikel dan eksperimen Maristya Rahmadiansyah tentang fotonika, otomasi dan akustik bawah air.'],
 ['en/','Research and engineering | '+author,'Optical sensing, underwater vibrations and signal analysis. Research, projects and experiments by Maristya Rahmadiansyah at BRIN.'],
 ...works.filter(w=>w.url.startsWith('artikel/')||w.url.startsWith('lab/')).map(w=>[w.url,w.title+' — '+author,w.detail,w])
];
for(const [path,title,desc,w] of pages){
 const f=path.endsWith('html')?path:path+'index.html', root=path.startsWith('lab/')||path.startsWith('artikel/')?'../../':'./';
 let s=read(f).replace(/<!-- metadata -->[\s\S]*?<!-- end metadata -->\n?/g,'').replace(/<meta name="description"[^>]*>\s*/g,'').replace(/<title>.*?<\/title>/,'<title>'+esc(title)+'</title>');
 const en=path==='en/', article=w?.kind==='artikel', loc=base+path;
 const person={'@type':'Person',name:author,url:base+'#about',affiliation:{'@type':'Organization',name:'Badan Riset dan Inovasi Nasional'},sameAs:['https://orcid.org/0000-0002-9278-9824','https://www.linkedin.com/in/maristyar/','https://scholar.google.com/citations?user=VkUNF8EAAAAJ']};
 const entity=article?{'@type':'Article',headline:w.title,author:person,dateModified:s.match(/<time datetime="([\d-]+)"/)?.[1]}:path==='karya.html'||en?{'@type':'CollectionPage',author:person,mainEntity:{'@type':'ItemList',itemListElement:group('publication').map((item,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'ScholarlyArticle',headline:item.title,url:item.url,identifier:item.url.slice(16)}}))}}:w?{'@type':'LearningResource',name:w.title,author:person}:{'@type':'ProfilePage',mainEntity:person};
 const meta=`<!-- metadata -->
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
 if(!en&&!s.includes('css/research.css'))s=s.replace('</head>','<link rel="stylesheet" href="'+root+'css/research.css?v=1">\n</head>');
 if(!s.includes('rel="preload" as="font"'))s=s.replace('</head>', ['ibm-plex-sans-latin-wght-normal','ibm-plex-serif-latin-400-normal'].map(name=>'<link rel="preload" as="font" type="font/woff2" crossorigin href="'+(en?'../':root)+'fonts/'+name+'.woff2">').join('\n')+'\n</head>');
 s=s.replace('</head>',meta+'\n</head>').replace(/(portfolio|models|game|article|levels|konsep|eksperimen|lab)\.(js|css)\?v=\w+/g,'$1.$2?v=layout9').replace(/portfolio\.(js|css)\?v=\w+/g,'portfolio.$1?v=layout10').replace(/css\/research\.css\?v=\d+/g,'css/research.css?v=6');
 if(!s.includes('offline.js'))s=s.replace('</body>','<script defer src="'+(en?'../':root)+'js/offline.js"></script>\n</body>');
 write(f,s);
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(([path])=>'<url><loc>'+base+path+'</loc></url>').join('\n')+'</urlset>\n');
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n');
