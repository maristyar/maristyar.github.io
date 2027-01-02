// Compare layout geometry instead of OS-dependent antialiasing.
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const file='tools/layout.json';
const root=process.env.SITE_URL||'http://localhost:8080/mr/';
const layouts={};
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'});
 try{
  const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
  for(const [width,height] of [[320,568],[360,780],[390,844],[1280,800]]){
   await page.setViewportSize({width,height});
   for(const path of ['karya.html#all','en/index.html']){
    await page.goto(root+path);
    await page.evaluate(()=>document.fonts.ready);
    const id=width+' '+path;
    layouts[id]=await page.evaluate(()=>{
     const boxes={};
     for(const selector of ['.site-header','.catalog-nav','.catalog-tools','#category','#year','.search','#top','.section-picker','.filters']){
      const el=document.querySelector(selector);
      if(!el?.offsetWidth)continue;
      const {x,y,width,height}=el.getBoundingClientRect();
      boxes[selector]=[x,y,width,height].map(Math.round);
     }
     for(const section of document.querySelectorAll('#catalog.overview section')){
      const style=getComputedStyle(section);
      const {x,width}=section.getBoundingClientRect();
      boxes[section.dataset.category]=[x,width,parseFloat(style.paddingLeft),parseFloat(style.paddingRight),parseFloat(style.paddingTop),parseFloat(style.paddingBottom)].map(Math.round);
     }
     for(const el of document.querySelectorAll('.site-header a,.catalog-tools summary,#catalog h3')){
      if(el.offsetWidth && el.scrollWidth>el.clientWidth+2 && getComputedStyle(el).textOverflow!=='ellipsis')
       throw Error('Horizontal clipping: '+el.textContent.trim());
      if(el.offsetHeight && el.scrollHeight>el.clientHeight+2 && getComputedStyle(el).overflowY==='hidden' && getComputedStyle(el).webkitLineClamp==='none')
       throw Error('Vertical clipping: '+el.textContent.trim());
     }
     const header=document.querySelector('.site-header').getBoundingClientRect();
     for(const el of document.querySelectorAll('.site-header .brand,.catalog-nav a')){
      const r=el.getBoundingClientRect();
      if(r.width&&Math.abs(r.y+r.height/2-header.y-header.height/2)>2)throw Error('Header alignment: '+el.outerHTML.slice(0,80));
     }
     if(document.documentElement.scrollWidth>innerWidth)throw Error('Horizontal overflow');
     return boxes;
    });
   }
  }
  if(process.argv.includes('--record'))fs.writeFileSync(file,JSON.stringify(layouts,null,1).replace(/\[\s+([\d,\s]+)\]/g,(_,s)=>'['+s.replace(/\s/g,'')+']')+'\n');
  const expected=JSON.parse(fs.readFileSync(file));
  for(const [id,boxes] of Object.entries(expected)){
   assert.deepEqual(Object.keys(layouts[id]),Object.keys(boxes),id);
   for(const [selector,values] of Object.entries(boxes)){
    const actual=layouts[id][selector];
    assert.ok(values.every((n,i)=>Math.abs(n-actual[i])<=2),id+' '+selector+' expected '+values+' got '+actual);
   }
  }
  console.log('Layout OK:',Object.keys(layouts).length,'views');
 }finally{await browser.close()}
})();
