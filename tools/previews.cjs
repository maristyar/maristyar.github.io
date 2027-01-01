// Generate 1200 x 630 social previews from the portfolio's own particle field.
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1200,height:630},serviceWorkers:'block',reducedMotion:'reduce'});
 await page.goto(process.env.SITE_URL||'http://localhost:8080/mr/');
 await page.evaluate(()=>document.fonts.ready);
 // Use the header silhouette for the white tab icon.
 const icon=await page.evaluate(async()=>{
   const logo=document.querySelector('.brand img');
   await logo.decode();
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=64;
   const ctx=canvas.getContext('2d');
   ctx.drawImage(logo,0,0,64,64);
   ctx.globalCompositeOperation='source-in';
   ctx.fillStyle='#fff';
   ctx.fillRect(0,0,64,64);
   return canvas.toDataURL().split(',')[1];
 });
 fs.writeFileSync('assets/icons/paraf.png',Buffer.from(icon,'base64'));
 if(process.argv[2]==='icon')return;
 await page.waitForTimeout(300);
 await page.evaluate(()=>{
   const particles=document.querySelector('#plot').toDataURL();
   document.body.innerHTML='<main id="preview"><div><div class="brand"><img src="assets/icons/scientist.svg" width="48" height="48" alt="">Maristya Rahmadiansyah</div><h1></h1><p></p></div><img id="field" alt=""></main>';
   document.querySelector('#field').src=particles;
 });
 await page.addStyleTag({content:`
   #preview{width:1200px;height:630px;display:flex;align-items:center;padding:68px;position:relative}
   #preview>div{width:590px;z-index:1}
   #preview .brand{justify-content:start;font-size:25px}
   #preview h1{font-size:66px;line-height:1.09;margin:52px 0 28px;text-wrap:balance}
   #preview h1:after{content:".";color:var(--accent)}
   #preview p{font-size:24px;color:var(--electric);max-width:none}
   #field{position:absolute;right:-107px;width:740px}
 `});
 fs.mkdirSync('images',{recursive:true});
 const work=JSON.parse(fs.readFileSync('data/karya.json','utf8'));
 for(const [name,label,category,id] of [['home','From Noise to Knowledge','Fotonika dan analisis sinyal'],['karya','Riset dan Rekayasa','Publikasi, proyek, artikel dan Lab'],['en','Research & Engineering','Optical sensing and signal analysis'],...work.filter(w=>/^(article|lab)\//.test(w.url)).map(w=>[w.url.split('/')[1],w.title,w.type,w.id])]){
 if(process.argv.length>2&&!process.argv.slice(2).some(arg=>arg===name||arg===id))continue;
 await page.evaluate(([title,cat])=>{
   const heading=document.querySelector('h1');
   heading.style.fontSize=title.length>41?'53px':'66px';
   heading.textContent=title;
   document.querySelector('p').textContent=cat;
 },[label,category]);
 await page.screenshot({path:'images/'+name+'.png'});
 }
 }finally{await browser.close()}
})();
