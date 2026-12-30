const assert=require('node:assert/strict');
const fs=require('node:fs');
const dc=require('../lab/diplexer-dc/model.js');
const source=fs.readFileSync('artikel/diplexer-3d/kopling.js','utf8');
const samples=JSON.parse(source.match(/const samples\s*=\s*(\[[^;]+\]);/)[1]);
assert.equal(samples.length,13);
const design={width:5,gap:4.12,length:3109,bends:true,first:1310,second:1550};
for(const [i,row] of samples.entries()){
 for(const [j,nm] of [1310,1550].entries()){
  const c=dc.channel({...design,bends:false,gap:2.5+i/4},nm);
  assert.ok(Math.abs(c.L0-row[j])<1e-7);
  assert.ok(c.cross(c.L0)>.999999 && c.cross(2*c.L0)<1e-10);
 }
}
const before={...design,length:3862,gap:4.25};
assert.ok(Math.abs(dc.channel(before,1550).out-.55)<.001);
assert.ok(Math.abs(dc.channel(before,1310).out-.207)<.001);
assert.equal(dc.total(design),7109);
const score=p=>Math.min(1-dc.channel(p,p.first).out,dc.channel(p,p.second).out);
assert.ok(score(design)>.9999);
for(const width of [4,5,5.2])for(const gap of [2.5,4.12,5.5])for(const bends of [true,false]){
 const p={...design,width,gap,bends,first:1260,second:1625};
 const length=dc.tune(p);
 assert.ok(length>=500 && length<=8000 && score({...p,length})>=score(p));
 for(const nm of [1260,1310,1480,1550,1625]){
  const c=dc.channel(p,nm);
  assert.ok(c.L0>0 && c.cross(0)===0);
  for(let i=0;i<=100;i++){
   const y=c.cross(i*dc.total(p)/100);
   assert.ok(y>=0&&y<=1);
  }
 }
}
console.log('Diplexer OK');