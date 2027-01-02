const {chromium}=require('playwright');
const fs=require('fs'),works=JSON.parse(fs.readFileSync('data/karya.json','utf8'));
const areas=JSON.parse(fs.readFileSync('data/categories.json','utf8'));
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
 await go('./?lab=1#play');
 if(!await p.locator('#play').isVisible()||await p.locator('link[rel="stylesheet"][href*="lab/"]').count())errors.push('From Noise signature layout');
 for(const path of ['', 'karya.html','en/', ...works.filter(w=>w.url.startsWith("article/")||w.url.startsWith("lab/")).map(w=>w.url)]){
 await go(path);
 if(path.startsWith('lab/')&&await p.locator('link[href^="../mobile.css"]').count()!==1)errors.push('Lab layout '+path);
 if(!await p.locator('link[rel="icon"][href$="icons/paraf.png?v=white5"]').count())errors.push('Paraf '+path);
 if(path==='en/'&&await p.locator('#catalog article:visible').count()!==works.length)errors.push('English catalogue');
 if(path==='en/'||path==='karya.html'){
  await p.setViewportSize({width:1280,height:800});
  const profile=await p.locator('.catalog-nav .nav-link').evaluate(a=>a.href);
  if(profile!==new URL('index.html#about',root).href)errors.push(path+' profile destination');
  for(const button of [p.locator('.catalog-nav a[target]').first(),p.locator('#top')]){
   await button.hover();
   const tip=p.locator('#mr-tooltip');
   if(!await tip.isVisible()||!(await tip.innerText()).includes(await button.getAttribute('aria-label')))errors.push(path+' tooltip');
   await p.keyboard.press('Escape');
   if(await tip.isVisible())errors.push(path+' tooltip dismissal');
  }
 }
 const info=await p.evaluate(()=>{
 const perf=performance.getEntriesByType('navigation')[0];
 return [Math.round(perf.domContentLoadedEventEnd),Math.round(perf.loadEventEnd),document.querySelectorAll('article').length,document.querySelectorAll('.experiment').length]});
 console.log(path||'home',info.join(','));
 if(path==='lab/pendulum-terbalik/'||path==='lab/diplexer-dc/'){
   const previous=p.viewportSize();
   for(const width of [320,390,430,1280]){
     await p.setViewportSize({width,height:850});
     if(width<=820){
       const pendulum=path.includes('pendulum');
       const modes=pendulum?['#signals [data-key=x]','#signals [data-key=u]','#signals [data-key=deg]']:['#spec','#prop'];
       for(const mode of modes){
         await p.click(mode);
         if(await p.locator('#axis').evaluate(e=>!e.textContent||e.offsetHeight>Math.ceil(parseFloat(getComputedStyle(e).lineHeight))||e.scrollWidth>e.clientWidth))errors.push([path,width,mode,'caption']);
       }
       if(pendulum)for(const key of ['id','results']){
         await p.click('#tabs [data-key='+key+']');
         if(await p.locator('#explain table').evaluate(t=>{
           const cells=t.rows[0].cells;
           return Math.abs(cells[cells.length-1].offsetWidth-cells[cells.length-2].offsetWidth)>1||
             [...t.querySelectorAll('td')].some(c=>c.scrollWidth>c.clientWidth+1);
         }))errors.push([path,width,key,'columns']);
       }
     }
     const missingRange=await p.locator('main input[type=number]').evaluateAll(inputs=>inputs.some(el=>{
       const hint=document.getElementById(el.getAttribute('aria-describedby'));
       return !hint?.textContent||!hint.previousElementSibling.matches('button.range-info');
     }));
     if(missingRange)errors.push([path,width,'input bounds']);
     const infoButton=p.locator('.range-info').first();
     await infoButton.focus();
     await infoButton.press('Enter');
     const tip=p.locator('[role=tooltip]:visible');
     if(await tip.count()!==1||await tip.evaluate(e=>e.getBoundingClientRect().left<0||e.getBoundingClientRect().right>innerWidth))errors.push([path,width,'range tooltip']);
     await p.keyboard.press('Escape');
     if(await tip.count())errors.push([path,width,'dismiss range']);
     const badButtons=await p.locator('main button:not(.range-info)').evaluateAll(buttons=>buttons.filter(b=>{
       const css=getComputedStyle(b);
       return css.padding!=='12px 14px'||css.borderRadius!=='8px'||b.offsetHeight<44;
     }).map(b=>b.id||b.textContent));
     if(badButtons.length)errors.push([path,width,'button spacing',badButtons]);
     const uneven=await p.evaluate(()=>{
       const rect=e=>e.getBoundingClientRect();
       const blocks=document.querySelectorAll('.workspace aside,#panels,.dc .section,.dc .results,.analysis,.lab-note');
       return [...blocks].filter(e=>{
         if(getComputedStyle(e).borderTopWidth==='0px')return false;
         const before=rect(e).top-rect(e.previousElementSibling).bottom;
         const after=parseFloat(getComputedStyle(e).paddingTop);
         return before<18||Math.abs(before-after)>1;
       }).map(e=>e.id||e.className||e.tagName);
     });
     if(uneven.length||!await p.locator('.lab-note h2').isVisible())errors.push([path,width,'divider spacing',uneven]);
   }
   if(path.includes('pendulum')){
     const bar=()=>p.locator('#time').evaluate(e=>e.offsetWidth);
     const initialWidth=await bar();
     for(let i=0;i<3;i++){
       await p.click('#speed');
       if(await bar()!==initialWidth)errors.push('Speed shifts time bar');
     }
     const systemHeight=await p.locator('#settings').evaluate(e=>e.offsetHeight);
     for(const tab of [1,2,0]){
       await p.click('#panels [data-key="'+tab+'"]');
       if(await p.locator('#settings').evaluate(e=>e.offsetHeight)!==systemHeight)errors.push(['Pendulum tab height',tab]);
       const gap=await p.evaluate(()=>document.querySelector('.analysis').getBoundingClientRect().top-document.querySelector('#pulse').getBoundingClientRect().bottom);
       if(Math.abs(gap-24)>1)errors.push(['Pendulum desktop gap',tab,gap]);
     }
   }
   if(path.includes('pendulum')){
     for(const [length,mass] of [['0.5','0.1'],['1','0.2']]){
       await p.fill('#L',length);await p.press('#L','Enter');
       if(await p.inputValue('#m')!==mass)errors.push(['Mass scaling',length]);
     }
     for(const [key,value] of [['rail','5'],['push','10'],['width','1']]){
       await p.fill('#'+key,value);await p.press('#'+key,'Enter');
     }
     const track=await p.evaluate(()=>{
       const time=document.querySelector('#time');
       return [0,95,120,0].map(i=>{
         time.value=i;time.dispatchEvent(new Event('input'));
         const axis=document.querySelector('#scene0 .axes');
         const arm=document.querySelector('#scene0 line[stroke-width="5"]');
         return [Number(axis.dataset.origin),Number(axis.dataset.scale),arm.getTotalLength()];
       });
     });
     if(track[0][0]===track[2][0]||track[0][0]!==track[3][0]||
        track.some(([x,scale,length])=>scale!==track[0][1]||Math.abs(length-scale)>.01))errors.push('Cart tracking');
     await p.click('#defaults');
   }
   const choice=p.locator(path.includes('pendulum')?'#panels button:nth-child(2)':'#upper');
   await choice.hover();
   if(await choice.evaluate(e=>getComputedStyle(e).backgroundColor)!=='rgb(234, 243, 241)')errors.push([path,'choice hover']);
   await choice.click();
   if(await choice.evaluate(e=>getComputedStyle(e).backgroundColor)!=='rgb(222, 239, 235)')errors.push([path,'choice active']);
   await p.click(path.includes('pendulum')?'#defaults':'#reset');
   await p.setViewportSize(previous);
 }
 if(path.startsWith('article/')){
 await p.locator('#focus-mode').click();await p.keyboard.press('Escape');
 await p.locator('#test-value').press('End');
 if(!await p.locator('.measure').textContent())errors.push('model '+path)
 }
 if(await p.locator('.connections a').evaluateAll(links=>links.some(a=>!/(article|lab)\//.test(a.pathname))))errors.push('related '+path);
 if(await p.locator('#tiles').count()){
   await p.click('#concept');await p.keyboard.press('Escape');
   await p.setViewportSize({width:320,height:568});
   for(const [index,choice] of [[0,1],[2,2],[1,1],[1,0]]){
     await p.locator('.lab-settings button').nth(index).click();
     await p.locator('.lab-options div button').nth(choice).click();
     if(await p.evaluate(()=>document.documentElement.scrollHeight>innerHeight))errors.push('mobile settings');
     if(index===1&&await p.evaluate(()=>{
      const bar=document.querySelector('.lab-settings'),r=bar.getBoundingClientRect(),b=bar.children[1].getBoundingClientRect();
      return Math.abs(b.x+b.width/2-r.x-r.width/2)>1;
     }))errors.push('Three in a Row opponent alignment');
   }
   await p.setViewportSize({width:1280,height:800});
   for(const variant of ['classic','stack','shifting']){
   await p.click('[data-variant="'+variant+'"]');
   const layered=variant==='stack';
   const tap=async i=>p.locator('#tiles button').nth(i).click();
   const pick=async i=>p.locator('#stock button').nth(i).click();
   await p.click('[data-mode="local"]');
   for(const i of [0,3,1,4,2]){if(layered)await pick(0);await tap(i)}
   if(!/X menang/.test(await p.innerText('#message')))errors.push('row '+path);
   if(!/X menang/.test(await p.innerText('#result[open] #verdict')))errors.push('popup '+path);
   await p.click('#replay');
   if(await p.locator('#tiles .piece').count())errors.push('replay '+path);
   if(variant==='shifting'){
     for(const i of [0,1,2,4,3,5])await tap(i);
     for(const [from,to] of [[0,8],[1,6],[2,7]]){
       if(!await p.locator('#tiles button').nth(from).evaluate(b=>b.classList.contains('chosen')))errors.push('oldest');
       await tap(to);
       if(await p.locator('#tiles .piece').count()!==6)errors.push('rotation');
     }
   }
   if(layered){
     await pick(0);await tap(0);await pick(1);await tap(0);await pick(0);await tap(2);
     await tap(0);await tap(3);
     if(await p.locator('#tiles button:first-child .X').count()!==1)errors.push('uncover');
   }
   await p.click('[data-mode="computer"]');
   for(let i=0;i<3;i++){
     await p.locator('#difficulty button').nth(i).click();
     if(layered)await pick(0);
     await tap(4);await p.waitForSelector('#tiles .O');
   }
   }
 }else if(path==='lab/twist-by-twist/'){
  await p.setViewportSize({width:390,height:844});
  const chooseCube=async size=>{
   await p.click('.title .lab-picker');
   await p.locator('.lab-options[open] div button').nth([1,4,2,5,3].indexOf(size)).click();
   if(await p.getAttribute('[data-size="'+size+'"]','aria-pressed')!=='true')errors.push('Cube size '+size);
  };
  await p.waitForSelector('#learn[aria-pressed=true]');
  await chooseCube(2);await p.click('#practice');await chooseCube(1);
  await p.waitForSelector('#learn[aria-pressed=true]');await p.click('#practice');
  await p.click('#letters');
  const edge=await p.locator('[data-flip=L]').boundingBox();
  const x=edge.x+edge.width/2,y=edge.y+edge.height/2;
  await p.mouse.move(x,y);await p.mouse.down();
  await p.mouse.move(x+170,y,{steps:10});await p.mouse.up();
  await p.waitForSelector('#home.away');
  await p.click('#home');
  await p.waitForSelector('[data-flip=L]:visible');
  if(!await p.isDisabled('#undo')||await p.getAttribute('#letters','aria-pressed')!=='true')errors.push('Floppy Cube view');
  await p.click('#letters');
  await p.click('#concept');await p.keyboard.press('Escape');
  await p.keyboard.press('ArrowLeft');await p.waitForSelector('#undo:enabled');
  await p.click('#undo');await p.waitForSelector('#undo:disabled');
  for(let level=1;level<=10;level++){
   for(let move=0;move<Math.ceil(level/3);move++){
    await p.click('#hint');await p.click('#board .point');
    await p.waitForFunction(()=>!document.querySelector('#board .point'));
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(true))));
   }
   await p.waitForSelector('#board.won');await p.click('dialog[data-result=win][open] button[value=play]');
  }
  await p.evaluate(()=>{
   const ivy=ivyModel();
   for(const face of 'ABCD'){
     if(ivy.apply(ivy.home,[face,face,face]).some((v,i)=>v!==i))throw Error('Ivy turn');
   }
   const lesson=ivy.solve(ivy.apply(ivy.home,['A','B']));
   if(lesson.chapters.length!==2||lesson.states.at(-1).some((v,i)=>v!==i))throw Error('Ivy lesson');
   const pyramid=pyramidModel();
   for(const seq of [["U","L","r","u"],["B","R'","L","b","U'","l'"]]){
     const plan=pyramid.solve(pyramid.apply(pyramid.home,seq));
     if(plan.states.at(-1).some((v,i)=>v!==i))throw Error('Pyraminx');
   }
   const c=cubeModel(3,true);
   if(c.queue.length!==192||c.queue.some(state=>c.solve(state).states.at(-1).some((v,i)=>v!==i)))throw Error('Floppy Cube');
  });
  await p.click('#learn');
  for(const size of [1,2,3,4,5]){
   await chooseCube(size);
   const bounds=()=>p.evaluate(()=>['#regular canvas:not([hidden])','#practice'].map(id=>{
    const {x,y,width,height}=document.querySelector(id).getBoundingClientRect();
    return [x,y,width,height];
   }));
   const tutorial=await bounds();
   await p.click('#practice');
   if(JSON.stringify(tutorial)!==JSON.stringify(await bounds()))errors.push('Cube layout shift '+size);
   await p.click('#learn');
   await p.click('#forward');await p.waitForFunction(()=>document.querySelector('#timeline').value==='1');
   if(await p.locator('dialog[data-result][open]').count())await p.keyboard.press('Escape');
   await p.click('#prev');await p.waitForFunction(()=>document.querySelector('#timeline').value==='0');
   await p.click('#target');await p.waitForSelector('#example[open]');await p.keyboard.press('Escape');
   await p.click('#stage');await p.click('#list button:nth-child(2)');
   await p.click('#practice');const turn=size===1?'[data-flip=L]':'#turns button';await p.click(turn);await p.click('#undo');
   await p.click(turn);await p.waitForSelector('#undo:enabled');await p.click(size===1?'#learn':'#solve');
   await p.click('#formula');await p.click('#groups button');
   for(let i=0;i<7;i++){
    await p.locator('#timeline').press('End');
    await p.click('dialog[data-result=win][open] button[value=view]');
    if(await p.getAttribute('#cube','data-solved')==='true')break;
    await p.click('#auto');
   }
   await p.waitForSelector('#cube[data-solved=true]',{state:'attached'});
   await p.click('#mix');await p.click('#auto');await p.waitForFunction(()=>+document.querySelector('#timeline').value>0);
   if(await p.locator('dialog[data-result][open]').count())await p.keyboard.press('Escape');
   else await p.click('#auto');
  }
  await p.evaluate(()=>{
   for(const size of [2,3]){
    const c=cubeModel(size);
    for(let i=0;i<15;i++){
     const start=c.apply(c.home,c.scramble()),moves=c.solve(start).steps.map(s=>s.m);
     if(c.apply(start,moves).some((v,j)=>v!==j))throw Error('Twist by Twist '+size);
    }
   }
  });
  await p.setViewportSize({width:1280,height:800});
 }else if(path==='lab/the-freight-line/'){
  await p.keyboard.press('Space');
  await p.waitForSelector('#garden[data-state=play]');
  await p.waitForFunction(()=>document.querySelector('#score').textContent==='1');
  await p.keyboard.press('ArrowUp');await p.keyboard.press('Space');
  await p.waitForSelector('#garden[data-state=pause]');
  await p.click('#concept');await p.keyboard.press('Escape');
 }else if(path==='lab/the-sixty-four-squares/'){
   await p.click('#concept');await p.keyboard.press('Escape');
   if(await p.locator('#board button').count()!==64)errors.push('chess board');
 }else if(path==='lab/beneath-the-reef/'||path==='lab/chasing-the-light/'||path==='lab/the-logic-factory/'||path==='lab/the-power-of-two/'){
 await p.click('#concept');await p.keyboard.press('Escape');
 }else if(path==='lab/diplexer-dc/'){
   await p.click('#playback');
   await p.waitForFunction(()=>document.querySelector('#probe').valueAsNumber<document.querySelector('#probe').max);
   await p.evaluate(()=>dispatchEvent(new Event('pagehide')));
   if(await p.innerText('#playback')==='Jeda')errors.push('Diplexer playback after pagehide');
   await p.click('#before');
   if(await p.inputValue('#length')!=='3862')errors.push('Diplexer preset');
   await p.click('#design');
   if(await p.inputValue('#length')!=='3109')errors.push('Diplexer correction');
   const previous=p.viewportSize();
   for(const width of [320,360,390,430,540,541]){
    await p.setViewportSize({width,height:800});
    const cramped=await p.locator('.dc button:not(.range-info)').evaluateAll(buttons=>buttons.filter(button=>{
     const box=button.getBoundingClientRect(),range=document.createRange();
     range.selectNodeContents(button);
     const text=range.getBoundingClientRect();
     return box.height<44||text.height>25||text.left-box.left<13.5||box.right-text.right<13.5||box.right>document.body.clientWidth-18;
    }).map(button=>button.id));
    if(cramped.length)errors.push(['Diplexer buttons',width,cramped]);
   }
   await p.setViewportSize(previous);
 }else if(path==='lab/pendulum-terbalik/'){
   await p.click('#run');await p.waitForFunction(()=>Number(document.querySelector('#time').value)>2);
   await p.evaluate(()=>dispatchEvent(new Event('pagehide')));
   if(await p.innerText('#run')!=='Lanjutkan')errors.push('Pendulum playback after pagehide');
   await p.click('#run');
   await p.click('#run');await p.click('#rewind');
   if(await p.locator('#views article').count()!==2)errors.push('Pendulum views');
   const viewport=p.viewportSize();
   const scales=new Map();
   for(const width of [1280,390,320]){
     await p.setViewportSize({width,height:820});
     for(const start of ['balance','swing']){
       await p.click('#startMode [data-key='+start+']');
       const drift=await p.evaluate(()=>{
         const time=document.querySelector('#time'),lengths=[];
         for(const index of [0,25,45,95,150,250,0]){
           time.value=index;
           time.dispatchEvent(new Event('input'));
           for(const arm of document.querySelectorAll('#views line[stroke-width="5"]')){
             lengths.push(arm.getTotalLength()*arm.getScreenCTM().a);
           }
         }
         return lengths.length===14?Math.max(...lengths)-Math.min(...lengths):Infinity;
       });
       if(drift>.05)errors.push(['Pendulum rod length',width,start,drift]);
       for(const signal of ['x','u','deg']){
         await p.click('#signals [data-key='+signal+']');
         const ticks=await p.locator('#graph text').evaluateAll(list=>list.map(t=>t.textContent.replace(/ s$/,'')).join('|'));
         if(width===1280)scales.set(start+signal,ticks);
         else if(!ticks||ticks!==scales.get(start+signal))errors.push(['Pendulum grid',width,start,signal]);
       }
     }
   }
   await p.setViewportSize(viewport);
   await p.click('#defaults');
 }else if(await p.locator('main.ml').count()){
   const calibration=path.includes('sensor-calibration');
   const amount=()=>p.locator(calibration?'#amount':'#count').innerText().then(t=>parseInt(t,10));
   const before=await amount();
   if(!calibration)await p.click('#mode button:last-child');
   await p.locator('#chart').press('ArrowRight');
   await p.locator('#chart').press('Enter');
   if(await amount()!==before+1)errors.push('Keyboard point '+path);
   if(calibration){
    await p.locator('#chart').press('PageUp');
    await p.locator('#chart').press('ArrowUp');
    if(!(await p.innerText('#coordinates')).includes('Titik'))errors.push('Keyboard selection');
    await p.locator('#chart').press('Escape');
   }
   await p.click('#chart');
   await p.click('#method button:last-child');
   await p.click('#animate');await p.click('#reset');
   if(await p.locator('#scores tr').count()!==(path.includes('sensor')?4:5))errors.push('ML comparison');
 }else if(path==='lab/signal-forecast/'){
   await p.click('#preset button:nth-child(2)');
   await p.click('#signal');
   if(!await p.locator('#scores').innerText().then(s=>s.includes('—')))errors.push('Forecast missing reference');
   await p.click('#reset');await p.click('#run');await p.click('#run');
 }else if(path==='lab/digit-cnn/'||path==='lab/handwritten-digit-recognition/'){
   await p.click('#replay');
   if(await p.locator('#epochs').getAttribute('max')!=='300')errors.push('Epoch limit');

   if(await p.locator('#units button').count()!==(path.includes('cnn')?6:10))errors.push('ANN neurons');
   await p.click('#clearPad');await p.click('#sample');
   if(!await p.locator('#bars .best').count())errors.push('ANN prediction');
   await p.fill('#epochs','2');await p.click('#run');
   await p.waitForFunction(()=>document.querySelector('#historyNote').textContent.includes('Epoch 2 dari 2')&&!document.querySelector('#epochs').disabled);
   await p.click('#restore');
 }else if(path==='lab/mini-plc-scada/'){
   const toolbar=()=>p.locator('.toolbar button').evaluateAll(items=>items.map(b=>[b.offsetLeft,b.offsetTop,b.offsetWidth]).join('|'));
   const initial=await toolbar();
   await p.click('[data-rate="5"]');await p.click('#run');
   // At 5x, filling to the 130 kg pump restart threshold takes at least 2.6 s.
   // Allow for slow frames and read the Indonesian decimal separator.
   await p.waitForFunction(()=>parseFloat(document.querySelector('#pv').textContent.replace(',','.'))>0,
     null,{timeout:20000});
   if(await toolbar()!==initial)errors.push('PLC toolbar running');
   await p.click('#run');
   if(await toolbar()!==initial)errors.push('PLC toolbar paused');
   await p.click('#run');
   await p.click('#trip');
   if(!await p.locator('#alarm').isVisible())errors.push('Pump trip');
   await p.click('#resetSim');
 }else if(await p.locator('main.science-lab').count()){
   if(path.includes('signal-processing')){
    await p.click('.shape');
    await p.click('#waveTypes button:nth-child(3)');
    const map=()=>p.getAttribute('#scalogram image','href');
    const original=await map();
    await p.click('#morlet button:last-child');
    if(!original||await map()===original||!await p.locator('#end1').isVisible())errors.push('Wavelet analysis');
    await p.click('#counts button:last-child');
    await p.fill('#amp5','2.75');await p.press('#amp5','Enter');
    await p.click('#counts button:first-child');
    await p.click('#counts button:last-child');
    if(await p.inputValue('#amp5')!=='2.75'||await p.locator('#tones .tone:visible').count()!==5)errors.push('Signal rows');
    await p.click('#reset');
    if(await p.locator('#tones .tone:visible').count()!==1)errors.push('Signal reset');
   }
   const values=()=>p.locator('#metrics').innerText();
   const initial=await values();
   await p.click('#tune');
   if(initial===await values())errors.push([path,'action']);
   await p.click('#reset');
   if(initial!==await values())errors.push([path,'reset']);
   if(await p.locator('#modes button').count())await p.click('#modes button:last-child');
   const settings=()=>p.locator('#inputs input[type=number]').evaluateAll(list=>list.map(e=>e.value).join());
   const before=await settings();
   await p.click('#plotData',{position:{x:120,y:80}});
   if(before===await settings())errors.push([path,'plot input']);
   await p.setViewportSize({width:390,height:844});
   await p.locator('.response').evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top+40));
   await p.waitForFunction(()=>document.querySelector('#plotData circle'));
   const header=await p.locator('.site-header').boundingBox();
   const panel=await p.locator('.response').boundingBox();
   if(Math.abs(panel.y-header.height)>1)errors.push([path,'mobile plot position']);
   const plot=await p.locator('#plotData').boundingBox(),previous=await settings();
   await p.mouse.move(plot.x+90,plot.y+50);await p.mouse.down();
   await p.mouse.move(plot.x+260,plot.y+50,{steps:5});await p.mouse.up();
   if(previous===await settings())errors.push([path,'drag plot']);
   await p.setViewportSize({width:320,height:568});
   if(await p.locator('.response').evaluate(e=>getComputedStyle(e).position==='sticky'))errors.push([path,'short screen']);
   for(const width of [320,390,1280]){
    await p.setViewportSize({width,height:800});
    if(await p.locator('.math').evaluateAll(list=>list.some(e=>!e.querySelector('math')||e.scrollWidth>e.clientWidth+1)))errors.push([path,width,'formula']);
   }
   await p.setViewportSize({width:1280,height:720});
 }else if(await p.locator('main.study').count()){
 await p.click('#concept');await p.keyboard.press('Escape');
 }else if(path.startsWith('lab/')){
 if(await p.locator('.lab-menu').isVisible()){
   await p.click('.lab-menu');await p.locator('.lab-options div').getByText('Prediksi',{exact:true}).click();
 }else await p.locator('.predict').click();
 await p.locator('.prediction button').first().click();await p.keyboard.press('Escape')
 }
 for(const [width,height] of [[1366,768],[1152,720],[1024,650],[820,900],[768,1024],[390,844],[375,667],[360,640],[320,568],[844,390],[667,375],[568,320]]){
 await p.setViewportSize({width,height});
 if(path==='karya.html'){
  const uneven=await p.locator('#catalog.overview section').evaluateAll(cards=>cards.filter(card=>{
   const style=getComputedStyle(card);
   if(style.paddingLeft!==style.paddingRight)return true;
   if(!matchMedia('(max-width:640px)').matches)return false;
   const box=card.getBoundingClientRect();
   const left=card.querySelector('h2').getBoundingClientRect().left-box.left;
   const right=box.right-card.querySelector('.full-list').getBoundingClientRect().right;
   return Math.abs(left-right)>0.5;
  }).map(card=>card.dataset.category));
  if(uneven.length)errors.push(['Overview padding',width,uneven]);
 }
 if(path.startsWith("article/"))await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 const report=await p.evaluate(()=>{
 let overflow=0;const html=document.documentElement;
 if(document.querySelector('.tuning')&&!document.querySelector('.lesson')){
 for(let i=0;i<10;i++){
 progress.current=()=>i;start();
 for(let n=0;n<2;n++){
 if(n)document.querySelector('#hint').click();
 overflow=Math.max(overflow,html.scrollHeight-innerHeight,html.scrollWidth-innerWidth)
 }
 }
 }
 if(document.querySelector('#ocean,#tiles,.match,main:not(.bench,.dc) canvas:not(#plot)'))overflow=Math.max(overflow,html.scrollHeight-innerHeight);
 if(document.querySelector('#play'))overflow=Math.max(overflow,document.querySelector('#play footer').getBoundingClientRect().bottom+scrollY-innerHeight);
 return Math.max(overflow,html.scrollWidth-innerWidth)
 });
 if(report>1)errors.push([path,width,height,report])
 }
 }
 for(const width of [320,1280]){
  await p.setViewportSize({width,height:width===320?568:800});
  await go('');
  const board=await p.locator('#plot').boundingBox();
  await p.click('#plot');
  if(!await p.innerText('#feedback')||(await p.locator('#plot').boundingBox()).height!==board.height)errors.push('Sweep guidance '+width);
  await go('karya.html#lab');
  await p.keyboard.press('/');
  await p.locator('#query:focus').fill('LPDP');
  await p.keyboard.press('Enter');
  await p.click('#count button');
  await p.waitForSelector('[data-category="record"] article:visible');
  if(await p.inputValue('#query')!=='LPDP')errors.push('Cross-category search '+width);
 }
 await p.setViewportSize({width:1280,height:800});await go('karya.html#all');
 const categories=await p.locator('#catalog section').evaluateAll(nodes=>nodes.map(n=>n.dataset.category));
 if(categories.join()!==Object.keys(areas).join())errors.push('menu order');
 for(const [kind,area] of Object.entries(areas)){
  const section=p.locator('#catalog.overview [data-category="'+kind+'"]');
  const count=works.filter(w=>w.kind===kind&&w.labGroup!=='signature').length;
  if(await section.locator('article:visible').count()!==Math.min(count,area.preview))errors.push(kind+' preview');
  if(await section.evaluate(el=>Number(getComputedStyle(el).order))!==area.order)errors.push(kind+' order');
 }
 const years=await p.locator('.year-list button').evaluateAll(nodes=>nodes.map(n=>Number(n.value)));
 if(years.length!==101||years[0]!==2094||years.at(-1)!==1994)errors.push('year range');
 await p.fill('#query','AUV');await p.locator('.filters a').nth(1).click();await p.reload();
 if((await p.inputValue('#query'))!=='AUV'||await p.locator('#catalog article:visible').count()!==3)errors.push('search');
 await go('karya.html?tema=suara#all');if(await p.locator('#trail,.paths').count()||new URL(p.url()).searchParams.has('tema'))errors.push('legacy topic');
 await go('karya.html#all');
 await p.fill('#query','tri–axial');
 if(!await p.locator('#publication-1').isVisible()||!await p.locator('#suggest-publication-1').isVisible())errors.push('Hyphenated title');
 await p.fill('#query','triaxial');
 if(!await p.locator('#publication-1').isVisible())errors.push('Unhyphenated title');
 await p.fill('#query','');await p.keyboard.press('Escape');
 const previews=await p.locator('.lab-group article:visible').evaluateAll(list=>list.map(node=>node.id));
 const latest=works.filter(w=>['games','science'].includes(w.labGroup)).sort((a,b)=>b.added-a.added||b.year-a.year).slice(0,areas.lab.preview);
 if(previews.length!==latest.length||latest.some(w=>!previews.includes(w.id)))errors.push(['Lab preview',previews]);
 await p.fill('#query','Pendulum Terbalik');
 if(!await p.locator('#suggest-lab-25').isVisible())errors.push('Science suggestion');
 await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await p.waitForURL('**/pendulum-terbalik/index.html');
 await go('karya.html#all');
 await p.fill('#query','From Noise');
 if(!await p.locator('#suggest-lab-5').isVisible())errors.push('Signature suggestion');
 await p.keyboard.press('Escape');
 if(await p.locator('#suggestions').isVisible())errors.push('Search dismissal');
 await p.fill('#query','2026');
 const labs=await p.locator('.lab-group article:visible').evaluateAll(nodes=>nodes.map(n=>n.closest('.lab-group').dataset.group));
 if(!['games','science','signature'].every(group=>labs.includes(group)))errors.push('Lab search in Semua');
 await p.fill('#query','Bragg');
 if(!await p.locator('#lab-27').isVisible())errors.push('Science in Semua');
 await p.fill('#query','');
 await go('karya.html#lab');
 const expectedLabs={games:[22,21,15,13,14,11,7,1,9],science:[35,34,33,32,31,30,29,28,27,26,25],signature:[5]};
 if((await p.locator('.lab-label:visible').allTextContents()).join('|')!=='Games & Puzzles|Science Experiments|Signature')errors.push('Lab group order');
 for(const [key,ids] of Object.entries(expectedLabs)){
   const articles=p.locator('[data-group="'+key+'"] article:visible');
   const order=await articles.evaluateAll(nodes=>nodes.map(n=>n.id));
   if(order.join()!==ids.map(id=>'lab-'+id).join())errors.push([key,order]);
 }
 await p.fill('#query','penerbangan');
 if(await p.locator('.lab-label:visible').count()!==1||!await p.locator('#lab-11').isVisible())errors.push('Lab topic filter');

 // Simulate an existing installation opening a game directly after the update.
 const laser=new URL('lab/cermin/',root).pathname;
 const oldLabKeys=['mr-logic-1','mr-logic-2','mr-chess-1','mr-power-1','mr-garden-best',
  'mr-freight-pad','mr-photon-distance','mr-auv-distance-v1','mr-log-1-cermin',
  'mr-lab-1-'+laser,'mr-sequence-v2-'+laser];
 const upgrade=await browser.newPage({serviceWorkers:'block',storageState:{cookies:[],origins:[{
  origin:new URL(root).origin,localStorage:[...oldLabKeys.map(name=>({name,value:'{"done":5,"best":[]}'})),{name:'mr-font',value:'110'}]
 }]}});
 await upgrade.goto(root+'lab/the-logic-factory/');
 if(!await upgrade.evaluate(keys=>index===0&&keys.every(k=>localStorage.getItem(k)===null)&&localStorage.getItem('mr-font')==='110',oldLabKeys))errors.push('Lab reset');
 await upgrade.evaluate(()=>localStorage.setItem('mr-logic-2','{"done":2,"best":[]}'));
 await upgrade.reload();
 if(!await upgrade.evaluate(()=>index===2))errors.push('Lab reset repeated');
 await upgrade.close();
 await go('lab/the-logic-factory/');
 await p.evaluate(()=>{
  start(0);
  for(let n=0;n<42;n++){
   if(index!==n)throw Error('Wrong level '+n);
   const {answer}=Circuit.solve(stage,config);
   answer.forEach((gate,j)=>{
    if(config[j]===gate)return;
    board.querySelectorAll('button')[j].click();
    popup.querySelectorAll('.gate-list button')[stage.menus[j].indexOf(gate)].click();
   });
   if(won)throw Error('Premature win '+n);
   el('test').click();
   if(!won||!popup.open)throw Error('Circuit '+n);
   if(n<41)popup.querySelector('div button').click();
  }
 });
 for(const dir of ['the-laser-labyrinth']){
 await go('lab/'+dir+'/?mode=tantangan');
 await p.evaluate(()=>localStorage.clear());await p.reload();
 const total=42;
 for(let i=0;i<total;i++){
 const solved=await p.evaluate(({i,dir})=>{
  if(progress.current()!==i||!document.querySelector('#next').hidden)return false;
   for(let k=0;k<24&&!solved;k++){const n=solution();if(n<0)break;mirrors[n].btn.click()}
  return !document.querySelector('#next').hidden
 },{i,dir});
 if(!solved){errors.push(dir+' solution '+i);break}
 for(const [width,height] of [[320,568],[568,320],[375,667]]){
 await p.setViewportSize({width,height});
 const over=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
 if(over>0)errors.push([dir,'win',i,width,over])
 }
 if(dir==='the-laser-labyrinth')await p.click('#outcome [value=view]');
 if(i===0&&!replayed.has(dir)){
  await p.click('.lab-menu');
  await p.locator('.lab-options div').getByText('Ulangi level ini',{exact:true}).click();
  if(await p.locator('#next').isVisible())errors.push(dir+' reset');
  await p.reload();
  if(!/^Level 1 /.test(await p.innerText('#stage')))throw Error(dir+' reset persisted incorrectly');
  // Replay once after checking that the saved level was reset.
  replayed.add(dir);i--;continue
 }
 if(i<total-1)await p.locator('#next').evaluate(el=>el.click())
 }
 console.log(dir,'completed',await p.innerText('#stage'));
}
 // Control the clock so crossing the first reef is independent of machine speed.
 await p.setViewportSize({width:390,height:844});
 await p.clock.install({time:new Date('2026-01-01T12:00:00Z')});
 await p.clock.pauseAt(new Date('2026-01-01T12:01:00Z'));
 await go('lab/beneath-the-reef/');
 const tap=selector=>p.locator(selector).evaluate(el=>el.click());
 await tap('#ocean');await p.clock.runFor(650);await p.keyboard.press('ArrowUp');
 await p.clock.runFor(1150);
 if(await p.getAttribute('#ocean','data-state')!=='running')errors.push('AUV clearance');
 await p.keyboard.press('Space');
 const paused=await p.innerText('#distance');
 await p.clock.runFor(700);
 if(await p.innerText('#distance')!==paused)errors.push('AUV pause');
 await tap('#ocean');await p.clock.runFor(1350);await p.keyboard.press('ArrowDown');
 await p.clock.runFor(1150);
 if(await p.getAttribute('#ocean','data-state')!=='running')errors.push('AUV dive');
 await p.clock.runFor(3500);
 const best=await p.innerText('#best');
 if(await p.getAttribute('#ocean','data-state')!=='over'||parseInt(best)<18)errors.push('AUV collision');
 await tap('dialog[data-result][open] button[value=play]');
 if(await p.innerText('#distance')!=='0 m')errors.push('AUV restart');
 await p.reload();
 if(await p.innerText('#best')!==best)errors.push('AUV record');
 console.log('AUV best',best);
 await go('lab/chasing-the-light/');
 // Cross into the gate just after its centre passes. The original single-frame test missed this.
 await p.keyboard.press('Space');await p.clock.runFor(1220);await p.keyboard.press('ArrowRight');await p.clock.runFor(550);
 if(parseInt(await p.innerText('#percent'))>50)errors.push('photon gate');
 await p.keyboard.press('Space');const d=await p.innerText('#distance');await p.clock.runFor(450);
 if(await p.innerText('#distance')!==d)errors.push('photon pause');
 await p.keyboard.press('Space');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await p.clock.runFor(2100);
 // The first buoy, boom and second buoy exhaust the battery.
 const finish=parseInt(await p.innerText('#best'));
 if(await p.getAttribute('#track','data-state')!=='over'||!(finish>=29&&finish<36))errors.push('photon finish');
 const record=await p.innerText('#best');
 await p.waitForSelector('dialog[data-result][open] button[value=play]:focus');
 await p.keyboard.press('Space');
 if(await p.innerText('#percent')!=='100%')errors.push('photon replay');
 await p.reload();
 if(await p.innerText('#best')!==record)errors.push('photon record');
 // Cross both full-width barriers, then spend a shield on the solid block.
 // Keep the right lane safe at 100 m so a random buoy cannot end the speed test.
 // The reload after this check restores the browser's random generator.
 await p.evaluate(()=>{Math.random=()=>0.85});
 const swipe=async dy=>{
   const rect=await p.locator('#track').boundingBox();
   const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y+dy);await p.mouse.up();
 };
 await p.keyboard.press('Space');await p.clock.runFor(1850);
 await swipe(-60);await p.clock.runFor(600);
 if(await p.getAttribute('#track','data-move')!=='jump'||parseInt(await p.innerText('#percent'))<99)errors.push('photon jump');
 await p.clock.runFor(1550);await swipe(60);await p.clock.runFor(620);
 if(await p.getAttribute('#track','data-move')!=='duck'||parseInt(await p.innerText('#percent'))<99)errors.push('photon duck');
 await p.clock.runFor(2250);
 if(!/Pelampung aktif/.test(await p.innerText('#hint')))errors.push('photon shield');
 const protectedPower=parseInt(await p.innerText('#percent'));
 if(protectedPower<35||protectedPower>40)errors.push('red buoy cost');
 await p.keyboard.press('ArrowRight');await p.clock.runFor(1350);
 if(/Pelampung aktif/.test(await p.innerText('#hint'))||Math.abs(parseInt(await p.innerText('#percent'))-protectedPower)>3)errors.push('photon block');
 await p.clock.runFor(3300);
 if(await p.innerText('#speed')!=='13 m/s')errors.push('photon checkpoint');
 await p.reload();
 await p.keyboard.press('Space');await p.clock.runFor(1120);
 if(!/Naik/.test(await p.innerText('#cue')))errors.push('jump cue');
 await p.keyboard.press('ArrowUp');await p.clock.runFor(1280);
 if(parseInt(await p.innerText('#percent'))<99)errors.push('jump at first cue');
 await p.clock.runFor(2140);await p.keyboard.press('ArrowDown');await p.clock.runFor(120);
 if(parseInt(await p.innerText('#percent'))<99)errors.push('late duck');
 await p.clock.runFor(410);await swipe(-60);await p.clock.runFor(780);
 if(parseInt(await p.innerText('#percent'))<95)errors.push('jump over mine');
 await p.locator('#concept').evaluate(b=>b.click());await p.keyboard.press('Escape');await p.keyboard.press('Space');
 if(await p.getAttribute('#track','data-state')!=='play')errors.push('resume after rules');
 }finally{await browser.close();console.log('issues',errors);if(errors.length)process.exitCode=1}
})();
