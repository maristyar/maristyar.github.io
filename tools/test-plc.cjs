'use strict';
const assert=require('node:assert/strict');
const {scan,tank}=require('../lab/mini-plc-scada/process.js');
const s=tank();
function run(seconds){
 for(let i=0;i<seconds*20;i++){
  const mass=s.mass;
  scan(s);
  assert.ok(Math.abs(s.mass-mass-.05*(s.feed-s.flow))<1e-9);
  assert.ok(s.mass>0&&s.mass<1000&&s.out>=0&&s.out<=100);
  if(s.low||s.trip)assert.equal(s.flow,0);
  if(s.high)assert.equal(s.open,false);
 }
}
scan(s,0);assert.equal(s.mass,0);assert.ok(s.low&&!s.motor&&Number.isFinite(s.temp));
run(12);assert.ok(!s.motor);run(28);
assert.ok(s.tt>25&&s.tt<=s.temp&&s.temp===35);
assert.ok(s.pressure>1&&s.pressure<2.6);
assert.ok(Math.abs(s.level-s.mass/10)<0.5);

assert.ok(Math.abs(s.pv-6)<.05);
s.sp=8;run(25);assert.ok(Math.abs(s.pv-8)<.05);
s.load=50;run(15);
assert.ok(s.pv<7&&s.out>99);
s.load=100;run(30);assert.ok(Math.abs(s.pv-8)<.05);
s.mode='manual';s.manual=70;run(1);assert.equal(s.out,70);
s.mode='auto';run(.05);assert.ok(Math.abs(s.out-70)<2);
s.trip=true;run(1);assert.equal(s.motor,false);
s.trip=false;s.inlet='open';s.pump='stop';run(120);assert.ok(s.high&&!s.open);
const temp=s.temp;s.inTemp=15;run(5);assert.equal(s.temp,temp);assert.ok(s.pressure<0.2);
s.inlet='closed';s.pump='start';run(150);assert.ok(s.low&&!s.motor&&s.pump==='stop');
s.inlet='auto';run(6);assert.ok(!s.low&&!s.motor);
s.pump='auto';run(600);assert.ok(s.motor);
console.log('PLC process tests OK');
