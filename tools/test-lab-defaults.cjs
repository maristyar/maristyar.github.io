'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const labs=require('../data/karya.json').filter(w=>w.kind==='lab');
const root=process.env.SITE_URL||'http://localhost:8080/mr/';
const classifier={noise:0,epochs:10,rate:0.005,optimizer:'Adam'};

// Independent expectations. Numbers are input values, strings are labels or selected options.
const defaults={
 'lab-1':{stage:'Level 1 / 42',left:'0 / 1',right:'0 / 1'},
 'lab-5':{phase:'Sinyal dan noise',value:'0%',metric:'Sinyal 100%'},
 'lab-7':{distance:'0 m',best:'0 m'},
 'lab-9':{variants:'Classic',difficulty:'Sedang',message:'Giliran Anda (X)'},
 'lab-11':{distance:'0 m',best:'0 m',percent:'100%',speed:'10 m/s'},
 'lab-13':{stage:'Level 1 dari 10',timeline:0,rate:'1×'},
 'lab-14':{level:'1',score:'0',best:'0'},
 'lab-15':{trail:'Pilih buah untuk melihat langkah sah.'},
 'lab-21':{stage:'Level 1 / 42',moves:'0 / 1'},
 'lab-22':{score:'0',best:'0'},
 'lab-25':{startMode:'Stabilisasi',time:0,L:1,M:0.5,m:0.2,load:0.1,b:0.15,angle:8,rail:2,ref:0.25,limit:15,duration:10,push:3,start:1,width:1},
 'lab-26':{width:5,gap:4.12,length:3109,first:1310,second:1550,tabs:'Lintasan'},
 'lab-27':{wdm:'1',period:535,index:1.4486,length:10,modulation:1,strain:350,temp:35},
 'lab-28':{modes:'Low-Pass Filter',counts:'1',rates:'1024',windows:'Rectangular',tone1:40,amp1:1,phase1:0,noise:0.25,cut:80,interference:150},
 'lab-29':{modes:'Linear',count:8,spacing:7.5,freq:10000,source:30,steer:10,distance:50,speed:1500,snr:10},
 'lab-30':{clock:'00:00',rate:'1×',sp:6,kp:5,ki:3,kd:0.4,load:100,inTemp:35,alarm:'LSL aktif'},
 'lab-31':{...classifier,modelName:'Model awal / ReLU',activation:'ReLU'},
 'lab-32':{...classifier,modelName:'Model awal / Softmax',actual:'Sneaker'},
 'lab-33':{preset:'Sinus',cycles:2,steps:12,noise:0,adapt:0},
 'lab-34':{method:'Ridge',count:64,amount:'64 data latih',lambda:0.05,noise:18,correlation:0.5,outliers:1},
 'lab-35':{method:'RBF SVM',mode:'Uji titik',axes:'RMS / Kurtosis',count:'78 data latih',noise:25,minority:18,cost:2,gamma:0.7,depth:5,trees:21}
};

// Reviewed model bundles from v1.1.2, including the browser training and test samples.
const bundles={
 'handwritten-digit-recognition/weights.js':'5e8ce7196dc51f5619bf3626ca446403e3c6e998dcad25621d730b6c3d6af8f6',
 'digit-cnn/model.js':'65bea05203bdf1d1e444fcc8057fadeecd76b0b0473281066e7e0653b6554cee',
 'signal-forecast/model.js':'67242acc5b31522381edceb5f798ad46b1292170c9b163d9dd7753665dab3e28'
};
function checkFiles(){
 for(const [file,expected] of Object.entries(bundles)){
  const source=fs.readFileSync('lab/'+file,'utf8').replaceAll('\r\n','\n');
  assert.equal(createHash('sha256').update(source).digest('hex'),expected,
   file+' berubah. Periksa sumber bobot dan dataset sebelum memperbarui acuan.');
 }
 for(const dir of ['lab','data','assets']){
  for(const file of fs.readdirSync(dir,{recursive:true})){
   if(/(^|[\\/])(playwright-report|test-results|storage[-_]?state\.json|(?:local|session)storage\.json|trace\.zip)$|\.(har|pgn)$/i.test(file))
    throw Error('Periksa berkas pengujian di '+dir+'/'+file);
  }
 }
}

async function checkControls(page,id){
 const expected=defaults[id];
 assert.ok(expected,'Tambahkan kondisi awal untuk '+id);
 const actual=await page.evaluate(keys=>Object.fromEntries(keys.map(key=>{
  const el=document.getElementById(key);
  if(!el)throw Error('Elemen tidak ditemukan: #'+key);
  const selected=el.querySelector('[aria-pressed=true]');
  return [key,el instanceof HTMLInputElement?el.valueAsNumber:(selected||el).textContent.trim()];
 })),Object.keys(expected));
 assert.deepEqual(actual,expected);
}

async function checkTraining(page,id){
 const initial=await page.evaluateHandle(()=>JSON.stringify(typeof CNN!=='undefined'?CNN:typeof MNIST!=='undefined'?MNIST:MODELS));
 if(id==='lab-33'){
  await page.locator('#adapt').press('ArrowRight');
  assert.equal(await page.inputValue('#adapt'),'1');
 }else{
  await page.fill('#epochs','1');
  await page.click('#run');
  await page.waitForFunction(()=>document.querySelector('#historyNote').textContent.startsWith('Epoch 1 dari 1.')&&!document.querySelector('#epochs').disabled);
  assert.match(await page.innerText('#modelName'),/^Model latihan/);
 }
 assert.ok(await page.evaluate(before=>before===JSON.stringify(typeof CNN!=='undefined'?CNN:typeof MNIST!=='undefined'?MNIST:MODELS),initial),
  'Pelatihan mengubah bobot atau sampel bawaan');
 await initial.dispose();
 await page.reload();
 await checkControls(page,id);
}

async function checkLab(browser,{id,url}){
 // browser.newPage creates a separate non-persistent context for each Lab.
 const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(10000);
 try{
  await page.goto(new URL(url,root).href);
  await checkControls(page,id);
  if(id==='lab-1')assert.equal(await page.evaluate(()=>progress.current()),0);
  if(id==='lab-9')assert.equal(await page.getAttribute('[data-mode="computer"]','aria-pressed'),'true');
  if(id==='lab-13')assert.equal(await page.getAttribute('#learn','aria-pressed'),'true');
  if(id==='lab-14')assert.equal(await page.getAttribute('#pad-switch','aria-expanded'),'false');
  if(id==='lab-21')assert.deepEqual(await page.evaluate(()=>record),{done:0,best:[]});
  if(['lab-31','lab-32','lab-33'].includes(id))await checkTraining(page,id);

  // Inspect the state written on departure, including chess's pagehide handler.
  assert.equal(await page.evaluate(()=>sessionStorage.length),0);
  await page.goto('about:blank');
  const {origins}=await page.context().storageState();
  const saved=Object.fromEntries(origins.flatMap(o=>o.localStorage.map(k=>[k.name,k.value])));
  delete saved['mr-lab-reset-1'];
  if(id==='lab-22'){
   const {state,best,previous}=JSON.parse(saved['mr-power-1']);
   assert.deepEqual([state.turn,state.score,best,previous,state.lock,state.over],[0,0,0,null,-1,false]);
   assert.equal(state.cells.filter(Boolean).length,3);
   assert.ok(state.cells.every(n=>[0,2,4].includes(n)));
   delete saved['mr-power-1'];
  }
  if(id==='lab-15'){
   const game=JSON.parse(saved['mr-chess-1']);
   assert.deepEqual(game.config,{ai:true,level:1,human:'w',timer:0});
   assert.deepEqual([game.high,game.lesson,game.puzzleIndex,game.result],[0,0,0,'']);
   for(const name of ['study','puzzle','learned','retry','solo'])assert.deepEqual(game[name],[]);
   delete saved['mr-chess-1'];
  }
  assert.deepEqual(saved,{});
  assert.deepEqual(errors,[]);
 }catch(error){throw Error(id+' '+url+'\n'+error.message,{cause:error})}
 finally{await page.close()}
}

(async()=>{
 checkFiles();
 assert.equal(labs.length,Object.keys(defaults).length,'Periksa daftar Lab');
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--disable-gpu']});
 try{for(const lab of labs)await checkLab(browser,lab)}
 finally{await browser.close()}
 checkFiles();
 console.log(labs.length+' Lab: kondisi awal dan isolasi latihan OK');
})();
