// Run with Node 24 and Playwright from the project root.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {Chess}=require('../lab/the-sixty-four-squares/vendor/chess.js');
const {lessons,challenges,position}=require('../lab/the-sixty-four-squares/course.js');
const {drills,branches}=require('../lab/the-sixty-four-squares/training.js');
for(const [type,rule,...tasks] of drills)for(const [setup,from,to] of tasks){
 const g=position(setup);
 assert(!g.isAttacked(g.findPiece({type:'k',color:'b'})[0],'w'));
 assert.equal(g.move({from,to}).piece,type)
}
for(const [key,options] of Object.entries(branches)){
 for(const [san] of options)assert.equal(position(key).move(san).san,san)
}
assert.equal(lessons.length,56);
assert.equal(new Set(challenges.map(x=>x.setup)).size,100);
for(const item of [...lessons,...challenges]){
 const game=position(item.setup);
 const other=game.turn()==='w'?'b':'w';
 assert(!game.isAttacked(game.findPiece({type:'k',color:other})[0],game.turn()),item.title);
 assert(!game.isGameOver(),item.title);
 assert(item.line.length%2);
 for(const san of item.line){
  const move=game.move(san);
  assert([move.lan,move.san].includes(san),item.title+' '+san)
 }
 if(item.group.startsWith('Mat dalam'))assert(game.isCheckmate(),item.title)
}
console.log('56 lessons and 100 puzzle lines legal, 55 mates verified.');
// Exhaust every reply to the first move of each mating exercise.
// Use the pinned 1.4.0 move primitives here to avoid SAN conversion in the search tree.
function forced(game,plies,attack){
 if(!plies&&!game.inCheck())return false;
 const moves=game._moves();
 if(!moves.length)return !attack&&game.inCheck();
 if(!plies)return false;
 for(const move of moves){
  game._makeMove(move);
  const ok=forced(game,plies-1,!attack);
  game._undoMove();
  if(ok===attack)return attack
 }
 return !attack
}
for(const [index,item] of challenges.slice(0,55).entries()){
 const g=position(item.setup);
 if(item.line.length>1)assert(!forced(g,item.line.length-2,true),'Shorter mate '+index);
 g.move(item.line[0]);
 assert(forced(g,item.line.length-1,false),'Escape found '+index)
}
console.log('55 forced mates verified against all replies.');
(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER||'msedge'});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6500);
 const root=process.env.SITE_URL||'http://localhost:8080/mr/';
 const click=name=>p.getByRole('button',{name,exact:true}).click();
 const at=s=>p.locator('[data-square='+s+']');
 const move=async(a,d)=>{await at(a).click();await at(d).click()};
 const wait=txt=>p.locator('#note').filter({hasText:txt}).waitFor();
 await p.goto(root+'lab/the-sixty-four-squares/');await p.evaluate(()=>document.fonts.ready);
 for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[412,915],[568,320],[844,390],[1024,768],[1280,720],[820,900],[768,1024]]){
  await p.setViewportSize({width,height});
  let actionsTop;
  for(const name of ['study','puzzle','play']){
   await p.locator('[data-mode='+name+']').evaluate(b=>b.click());
   const y=await p.locator('#actions').evaluate(el=>el.getBoundingClientRect().top);
   actionsTop??=y;
   assert(Math.abs(actionsTop-y)<=1,'Action row shifted at '+width+' in '+name);
   const size=await p.evaluate(()=>[document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth,document.querySelector('#board').clientWidth]);
   assert(size[0]<=1&&size[1]<=0&&size[2]>=170,[width,name,...size].join(' '))
  }
 }
 await p.setViewportSize({width:390,height:844});
 assert(await p.isHidden('#nextTask'));
 for(const [tab,label,total] of [['Belajar','Pelajaran',56],['Puzzle','Puzzle',100]]){
  await click(tab);
  assert(await p.isDisabled('#prevTask'));
  await click(label+' berikutnya');
  assert((await p.innerText('#picker')).startsWith('2 / '+total));
  await click(label+' sebelumnya');
  assert(await p.isDisabled('#prevTask'));
  await p.click('#picker');
  await p.locator('#content details summary').last().click();
  await p.locator('#content details button').last().click();
  assert(await p.isDisabled('#nextTask'));
  await p.click('#picker');
  await p.locator('#content details summary').first().click();
  await p.locator('#content details button').first().click();
 }
 await click('Main');
 await move('e2','e4');await wait('COM ');
 await click('Urungkan');assert(await at('e2').locator('svg').count());
 await click('Partai baru');await click('Dua pemain');await click('Mulai partai');
 await move('f2','f3');await move('e7','e5');await p.reload();
 await move('g2','g4');await move('d8','h4');await click('Tinjau partai');
 await click('Analisis semua langkah');
 await p.locator('.review-row').nth(3).waitFor();
 assert.match(await p.innerText('#content'),/Blunder/);
 assert.match(await p.locator('.review-row').last().innerText(),/Terbaik/);
 await p.locator('.review-row').last().click();
 await click('Kembali');await wait('Saran');await click('Selesai');
 await click('Menu');await click('Impor atau ekspor PGN');
 assert.match(await p.locator('textarea').inputValue(),/Qh4#/);
 await p.fill('textarea','1. e4 a6 2. e5 d5 *');await click('Impor PGN');
 await move('e5','d6');assert.equal(await at('d5').locator('svg').count(),0);
 await click('Menu');await click('Balik papan');
 assert.equal(await p.locator('#board button').first().getAttribute('data-square'),'h1');
 await click('Belajar');await click('Jalur belajar');
 for(const [type,rule,...tasks] of drills){
  await p.locator('.drills button').nth(drills.findIndex(d=>d[0]===type)).click();
  for(const [i,[,,to]] of tasks.entries()){
   if(i)await click('Uji sendiri');
   await p.locator('.diagram button[aria-label^="'+to+'"]').click()
  }
  await p.click('#content .option')
 }
 assert.equal(await p.locator('.drills .passed').count(),6);
 await click('Jelajah pembukaan');
 for(const san of ['e4','e5','Nf3','Nc6','Bc4'])await p.locator('#content .option').filter({hasText:new RegExp('^'+san+' ')}).click();
 assert.equal(await p.innerText('#heading'),'Italia');
 await click('Mundur satu langkah');
 assert.match(await p.innerText('#content'),/Spanyol/);
 await p.click('#close');
 await move('d2','d4');await wait('Latihan ini meminta');
 await click('Jalur belajar');assert.match(await p.innerText('#content'),/Ulangi tanpa bantuan/);
 await p.click('#content .solid');
 await move('e2','e4');await wait('Tepat!');
 await p.waitForSelector('dialog[data-result=win][open]');
 await p.click('dialog[data-result=win] .solid');await move('g1','f3');await wait('Tepat!');
 await p.click('dialog[data-result=win] #close');
 await p.click('#picker');await p.locator('#content button').filter({hasText:'Promosi dan skak'}).click();
 await move('a7','a8');await click('menteri');await wait('Tepat!');
 await p.click('dialog[data-result=win] #close');
 await p.click('#picker');
 await p.locator('summary').filter({hasText:'Permainan posisi'}).click();
 await p.locator('#content button').filter({hasText:'Lajur terbuka'}).click();
 await move('a1','e1');await wait('Alternatif diterima');
 await p.click('dialog[data-result=win] #close');
 await click('Jalur belajar');
 assert.equal(await p.locator('.drills .passed').count(),6);
 assert.equal(await p.locator('progress').first().evaluate(el=>el.value),3); // e4, Nf3 and promotion
 await p.reload();await click('Belajar');await click('Jalur belajar');
 assert.equal(await p.locator('.drills .passed').count(),6);
 assert.equal(await p.locator('progress').first().evaluate(el=>el.value),3);
 await p.click('#close');
 await click('Puzzle');await move('h1','a1');await wait('Tepat!');
 await p.click('dialog[data-result=win] .solid');await click('Puzzle Rush');await click('Mulai');
 assert(await p.isHidden('#prevTask')&&await p.isHidden('#nextTask'));
 await click('Akhiri');await p.click('#close');
 await click('Main');await click('Partai baru');await click('Komputer');await click('Hitam');await click('Mulai partai');await wait('COM ');
 // Timed local play and FIDE draw conditions.
 await click('Partai baru');await click('Dua pemain');await click('Blitz 3+2');await click('Mulai partai');
 await move('e2','e4');
 assert.equal(await p.innerText('#bottom time'),'3:02');
 await p.waitForFunction(()=>document.querySelector('#top time')?.textContent.startsWith('2:'),null,{timeout:3500});
 const load=async pg=>{
   await click('Menu');await click('Impor atau ekspor PGN');await p.fill('textarea',pg);await click('Impor PGN');
 };
 await load('1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 *');
 await click('Menu');await click('Klaim remis');
 assert.match(await p.innerText('#content'),/tiga kali/);await p.click('#close');
 await load('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 *');
 await move('e1','g1');assert.equal(await at('f1').locator('svg').count(),1);
 await load('[SetUp "1"]\n[FEN "7k/5K2/8/6Q1/8/8/8/8 w - - 0 1"]\n\n*');
 await move('g5','g6');assert.match(await p.innerText('#content'),/pat/);await p.click('#close');
 assert.deepEqual(errors,[]);
 await p.goto(root+'karya.html#lab');
 const ids=await p.locator('[data-group="games"] article').evaluateAll(nodes=>nodes.map(n=>n.id));
 const games=require('../data/karya.json').filter(w=>w.labGroup==='games').sort((a,b)=>b.labOrder-a.labOrder);
 assert.deepEqual(ids,games.map(w=>w.id));
 assert.equal(await p.locator('#lab-15 h3 a').getAttribute('href'),'lab/the-sixty-four-squares/index.html');
 console.log('Layout, AI, local play, PGN, review, study, puzzle, saves and catalogue OK.');
 }finally{await b.close()}
})();
