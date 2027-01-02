// Cold local loads, excluding the separate background offline installation.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root=process.env.SITE_URL||'http://localhost:8080/mr/';
const limits={'index.html':210000,'karya.html':390000,'en/index.html':410000};
const files=JSON.parse(fs.readFileSync('sw.js','utf8').match(/const files=(\{[\s\S]*?\});/)[1]);
const bytes=Object.keys(files).reduce((sum,path)=>sum+fs.statSync(path).size,0);
console.log('Offline bytes:',bytes);
assert.ok(bytes<=19300000,'Offline package exceeds 19.3 MB');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'});
 try{
  for(const [path,limit] of Object.entries(limits)){
   const times=[];
   let largest=0;
   for(let i=0;i<3;i++){
    const page=await browser.newPage({viewport:{width:360,height:780},serviceWorkers:'block'});
    try{
     await page.goto(root+path);
     const sample=await page.evaluate(async()=>{
      await document.fonts.ready;
      const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')];
      return {ms:Math.round(performance.now()),size:entries.reduce((n,e)=>n+e.decodedBodySize,0)};
     });
     times.push(sample.ms);
     largest=Math.max(largest,sample.size);
    }finally{await page.close()}
   }
   const median=times.sort((a,b)=>a-b)[1];
   console.log(path,largest,'bytes, median',median,'ms',times);
   assert.ok(largest>0&&largest<=limit,path+' exceeds '+limit+' bytes');
   assert.ok(median<=1200,path+' exceeds 1200 ms');
  }
 }finally{await browser.close()}
})();
