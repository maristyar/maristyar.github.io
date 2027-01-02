import {existsSync,readFileSync} from 'node:fs';

export const base='https://maristyar.github.io/';
export const author='Maristya Rahmadiansyah';
const person={
 '@type':'Person','@id':base+'#person',name:author,url:base+'#about',
 jobTitle:'Ilmuwan',affiliation:{'@type':'Organization',name:'Badan Riset dan Inovasi Nasional',alternateName:'BRIN'},
 knowsAbout:['Sensor serat optik','Fotonika','Hidrodinamika','Akustik bawah air','Pengolahan sinyal','Sistem kendali','Otomasi industri'],
 sameAs:['https://orcid.org/0000-0002-9278-9824','https://www.scopus.com/authid/detail.uri?authorId=58127596600',
 'https://www.linkedin.com/in/maristyar/','https://scholar.google.com/citations?user=VkUNF8EAAAAJ']
};
const site={'@type':'WebSite','@id':base+'#website',name:author,url:base};
const topics={
 'lab-32':'Klasifikasi Fashion-MNIST dengan Convolutional Neural Network',
 'lab-34':'Kalibrasi sensor FBG dengan regresi dan regularisasi',
 'lab-35':'Klasifikasi kondisi mesin dengan SVM dan Random Forest',
 'lab-33':'Prediksi sinyal dengan Long Short-Term Memory dan Gated Recurrent Unit',
 'lab-27':'Pergeseran spektrum FBG',
 'lab-28':'Penyaringan sinyal dengan FFT',
 'lab-31':'Pengenalan tulisan tangan dengan jaringan saraf dan MNIST',
 'lab-30':'Regulasi aliran massa dengan PID, PLC dan SCADA',
 'lab-29':'Pola arah larik hidrofon',
 'lab-26':'Kopling daya optik pada diplexer 2D',
 'lab-25':'Simulasi PD, PID, penempatan kutub, LQR, LQI dan MPC',
 'lab-1':'Teka-teki laser dan cermin',
 'lab-7':'Navigasi robot bawah air',
 'lab-9':'Tiga variasi tic-tac-toe',
 'lab-11':'Permainan pesawat amfibi',
 'lab-13':'Tutorial Rubik 3D interaktif',
 'lab-14':'Permainan kereta kargo',
 'lab-15':'Belajar dan bermain catur',
 'lab-21':'Latihan gerbang logika digital',
 'lab-22':'Teka-teki pangkat dua',
};
const descriptions={
 'article-1':'Mengapa daya keluaran diplexer 1310 nm turun dari 99,67% menjadi 64,7%? Bandingkan simulasi pandu gelombang 2D dan 3D di OptiBPM.',
 'article-2':'Apakah PLTS terapung selalu lebih dingin? Telusuri pengaruh angin pada suhu panel di Florida dan implikasinya bagi Waduk Cirata dan Sutami.',
 'article-3':'Pelajari algoritma Fast Fourier Transform (FFT) lewat delapan sampel, diagram kupu-kupu, serta contoh FFT dan IFFT dengan Python.',
 'article-4':'Hitung spektrum frekuensi sinyal sensor dengan transformasi Fourier diskret (DFT), mulai dari gelombang kotak dan deret Fourier.',
 'article-5':'Bagaimana jaringan saraf mengenali tulisan tangan? Ikuti perhitungan deep learning dengan NumPy dan bandingkan hasilnya dengan Keras.',
};
export function pageInfo(w){
 const topic=topics[w.id];
 return [w.url,topic?topic+' | '+w.title:w.title+' - '+author,descriptions[w.id]||w.detail,w];
}
const alternate={id:'karya.html',en:'en/'};
const html=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function metadata({path,title,desc,w,source,listing}){
 const en=path==='en/',lang=en?'en':'id',loc=base+path,article=w?.kind==='article';
 const imagePath='images/'+(w?w.url.split("/")[1]:en?'en':path?'karya':'home')+'.png';
 const png=existsSync(imagePath)?readFileSync(imagePath):null;
 const image=base+imagePath;
 const page={'@type':'WebPage','@id':loc+'#page',url:loc,name:title,inLanguage:lang,description:desc,image,isPartOf:site};
 if(!path)Object.assign(page,{'@type':'ProfilePage',mainEntity:{
  ...person,description:'Ilmuwan BRIN yang meneliti hidrodinamika dan akustik bawah air dengan sensor serat optik.',
  alumniOf:{'@type':'CollegeOrUniversity',name:'Institut Teknologi Bandung'}
 }});
 if(listing)Object.assign(page,{'@type':'CollectionPage',author:person,mainEntity:{'@type':'ItemList',itemListElement:listing}});
 if(path){
  const crumbs=[['Beranda',base]];
  if(en)crumbs[0][0]='Home';
  if(w)crumbs.push(article?['Artikel',base+'karya.html#article']:['Lab',base+'karya.html#lab']);
  crumbs.push([w?.title||(en?'Research and engineering':'Riset dan Rekayasa'),loc]);
  page.breadcrumb={'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))};
 }
 if(w){
  const game=w.labGroup==='games';
  const item={'@id':loc+'#work',name:w.title,url:loc,inLanguage:lang,description:desc,image,author:person,mainEntityOfPage:{'@id':page['@id']}};
  if(article){
   const dateModified=source.match(/<time datetime="(\d{4}-\d{2}-\d{2})"/)?.[1];
   if(!dateModified)throw Error('Tanggal revisi tidak ditemukan di '+path);
   Object.assign(item,{'@type':'Article',headline:w.title,dateModified});
  }else if(game)Object.assign(item,{'@type':'VideoGame',gamePlatform:'Web browser',applicationCategory:'Game',genre:w.type});
  else Object.assign(item,{'@type':'LearningResource',learningResourceType:'Simulasi interaktif',interactivityType:'active',about:topics[w.id]});
  page.mainEntity=item;
 }
 const tags=[
  '<meta name="robots" content="index,follow,max-image-preview:large">',
  '<meta name="description" content="'+html(desc)+'">',
  '<link rel="canonical" href="'+loc+'">'
 ];
 if(listing)for(const [code,url] of Object.entries(alternate))tags.push('<link rel="alternate" hreflang="'+code+'" href="'+base+url+'">');
 tags.push('<meta name="author" content="'+html(author)+'">');
 const social={
  'og:type':article?'article':'website','og:site_name':author,'og:locale':en?'en_US':'id_ID',
  'og:title':title,'og:description':desc,'og:url':loc,'og:image':image,'og:image:type':'image/png',
  ...(png?{'og:image:width':png.readUInt32BE(16),'og:image:height':png.readUInt32BE(20)}:{}),'og:image:alt':title,
  'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,'twitter:image':image,'twitter:image:alt':title
 };
 for(const [key,value] of Object.entries(social)){
  tags.push('<meta '+(key.startsWith('og:')?'property':'name')+'="'+key+'" content="'+html(value)+'">');
 }
 const json=JSON.stringify({'@context':'https://schema.org',...page}).replaceAll('<','\\u003c');
 tags.push('<script type="application/ld+json">'+json+'</script>');
 return ['<!-- metadata -->',...tags,'<!-- end metadata -->'].join('\n');
}
