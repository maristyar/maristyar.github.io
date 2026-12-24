const {chromium}=require('playwright');
const fs=require('fs'),works=JSON.parse(fs.readFileSync('data/karya.json','utf8'));
const root=process.env.SITE_URL||'http://localhost:8080/mr/';
const errors=[],replayed=new Set();
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true,args:['--disable-gpu']});
 try{
 const p=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
 p.setDefaultTimeout(5000);
 p.on('pageerror',err=>errors.push(err.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const go=async path=>{await p.goto(root+path);await p.evaluate(()=>document.fonts.ready)};
 for(const path of ['', 'karya.html','en/', ...works.filter(w=>w.url.startsWith("artikel/")||w.url.startsWith("lab/")).map(w=>w.url)]){
 await go(path);
 if(path==='en/'&&await p.locator('#catalog article:visible').count()!==works.length)errors.push('English catalogue');
 const info=await p.evaluate(()=>{
 const perf=performance.getEntriesByType('navigation')[0];
 return [Math.round(perf.domContentLoadedEventEnd),Math.round(perf.loadEventEnd),document.querySelectorAll('article').length,document.querySelectorAll('.experiment').length]});
 console.log(path||'home',info.join(','));
 if(path.startsWith('artikel/')){
 await p.locator('#focus-mode').click();await p.keyboard.press('Escape');
 await p.locator('#test-value').press('End');
 if(!await p.locator('.measure').textContent())errors.push('model '+path)
 }
 if(path.startsWith('lab/')){
 await p.locator('.predict').click();await p.locator('.prediction button').first().click();await p.keyboard.press('Escape')
 }
 for(const [width,height] of [[1366,768],[1152,720],[1024,650],[820,900],[768,1024],[390,844],[375,667],[360,640],[320,568],[844,390],[667,375],[568,320]]){
 await p.setViewportSize({width,height});
 if(path.startsWith("artikel/"))await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 const report=await p.evaluate(()=>{
 let overflow=0;const html=document.documentElement;
 if(document.querySelector('.tuning')){
 for(let i=0;i<10;i++){
 progress.current=()=>i;start();
 for(let n=0;n<2;n++){
 if(n)document.querySelector('#hint').click();
 overflow=Math.max(overflow,html.scrollHeight-innerHeight,html.scrollWidth-innerWidth)
 }
 }
 }
 if(document.querySelector('#play'))overflow=Math.max(overflow,document.querySelector('#play footer').getBoundingClientRect().bottom+scrollY-innerHeight);
 return Math.max(overflow,html.scrollWidth-innerWidth)
 });
 if(report>1)errors.push([path,width,height,report])
 }
 }
 await p.setViewportSize({width:1280,height:800});await go('karya.html#semua');
 await p.fill('#query','AUV');await p.locator('.filters a').nth(1).click();await p.reload();
 if((await p.inputValue('#query'))!=='AUV'||await p.locator('#catalog article:visible').count()!==3)errors.push('search');
 await go('karya.html?tema=suara#semua');if(await p.locator('#trail,.paths').count()||new URL(p.url()).searchParams.has('tema'))errors.push('legacy topic');
 await go('lab/gelombang/');await p.fill('#r0','7');await p.fill('#r2','4');await p.locator('#next').click();await p.reload();
 if(!/2 /.test(await p.innerText('#stage')))errors.push('progress');
for(const dir of ['cermin','gelombang','hidrofon','pisahkan-cahaya']){
 await go('lab/'+dir+'/');
 await p.evaluate(()=>localStorage.clear());await p.reload();
 for(let i=0;i<10;i++){
 const solved=await p.evaluate(({i,dir})=>{
  if(progress.current()!==i)return false;
  if(dir==='cermin'){
   for(let k=0;k<12&&!solved;k++){const n=solution();if(n<0)break;mirrors[n].btn.click()}
  }else if(dir==='gelombang'){
    let prev=0;
    sliders.forEach((s,j)=>{
      let v=targets[i][j];if(j>0&&(i===9||i>=7&&j===1))v-=prev;
      prev=v;s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}))
    })
  }else if(dir==='hidrofon'){
    sliders.forEach((s,j)=>{s.value=points[i][j]/2;s.dispatchEvent(new Event('input',{bubbles:true}))})
  }else{
    function find(arr,start){
     if(arr.length===pieces.length)return Math.min(...power(arr,size))>=target?arr:null;
     for(let k=start;k<options.length;k++){const r=find([...arr,options[k]],k);if(r)return r}
    }
    const path=find([],0);
    if(!path)return false;
    for(const id of path)document.querySelector('#parts').children[options.indexOf(id)].click();
  }
  return !document.querySelector('#next').hidden
 },{i,dir});
 if(!solved){errors.push(dir+' solution '+i);break}
 for(const [width,height] of [[320,568],[568,320],[375,667]]){
 await p.setViewportSize({width,height});
 const over=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
 if(over>0)errors.push([dir,'win',i,width,over])
 }
 if(i===0&&!replayed.has(dir)){
  await p.click('#reset');
  if(await p.locator('#next').isVisible())errors.push(dir+' reset');
  await p.reload();
  if(!/^Level 1 /.test(await p.innerText('#stage')))throw Error(dir+' reset persisted incorrectly');
  // Replay once after checking that the saved level was reset.
  replayed.add(dir);i--;continue
 }
 if(i<9)await p.locator('#next').evaluate(el=>el.click())
 }
 console.log(dir,'completed',await p.innerText('#stage'));
}
 }finally{await browser.close();console.log('issues',errors);if(errors.length)process.exitCode=1}
})();
