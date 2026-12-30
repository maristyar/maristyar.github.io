const assert = require('node:assert/strict');
const sim = require('../lab/pendulum-terbalik/model.js');
const p = {L:.6,M:1,m:.2,b:.15,load:.1,angle:8,ref:.25,limit:15,push:3,duration:10};
const gains = {pole:1.8,qi:10,r:.2,qx:12,qa:100,n:65,kp:45,kd:9,ki:.5,kx:4,kv:6};
const free = sim.run(p,{mode:'Off'});
assert.equal(free.stop,'Pendulum jatuh');
assert.equal(free.rms,0);
const still = sim.run({...p,angle:0,push:0,ref:0},{mode:'Off'});
assert.equal(still.peak,0);
assert.equal(sim.identify(still.rows,sim.plant(p)),null);

const pd=sim.run(p,{...gains,mode:'PD'});
assert.equal(pd.stop,'Batas rel');
assert.ok(Math.abs(pd.last.deg)<1);
const early=sim.run({...p,start:0,width:.1,push:-2},{...gains,mode:'LQR'});
assert.equal(early.rows[0].d,-2);
assert.equal(early.rows[5].d,0);
assert.equal(still.recovery,null);
const sustained=sim.run({...p,start:3,width:7},{...gains,mode:'LQI'});
assert.equal(sustained.recovery,null);
assert.ok(Math.abs(sustained.last.x-p.ref)<.01);
for(const mode of ['PID','PP','LQR','LQI','MPC']){
  const c = {...gains,mode};
  const run = sim.run(p,c);
  assert.equal(run.stop,'');
  assert.ok(Math.abs(run.recovery-(run.settled-3.2))<1e-8);
  assert.ok(run.settled>3 && run.settled<7);
  assert.equal(run.rows.filter(row=>row.d===p.push).length,10);
  assert.ok(Math.abs(run.last.x-p.ref)<.001);
  const limited = sim.run({...p,limit:1,angle:30},c);
  assert.ok(limited.rows.every(row=>Math.abs(row.u)<=1));
  assert.equal(Math.abs(limited.rows[0].u),1);
  console.log(mode,run.settled,'s');
}
for(const config of [p,{...p,load:0,M:1.6,L:.8,b:.4}]){
  const sys = sim.plant(config);
  const run = sim.run(config,{...gains,mode:'LQR'},sys);
  const fit = sim.identify(run.rows,sys);
  assert.ok(Math.abs(fit.M-config.M)<1e-6 && Math.abs(fit.b-config.b)<1e-6);
  assert.ok(fit.error<1e-6);
}

for(const mode of ['PID','PP','LQR','LQI','MPC']){
  const run=sim.run({...p,swing:true},{...gains,mode});
  assert.equal(run.rows[0].tilt,180);
  assert.ok(run.capture>0 && run.capture<3 && run.settled>run.capture && !run.stop);
  assert.ok(run.rows.every(r=>Math.abs(r.u)<=p.limit));
  assert.ok(run.rows.some(r=>r.lifting && r.v>0) && run.rows.some(r=>r.lifting && r.v<0));
  const handoff=run.rows.find(r=>!r.lifting);
  assert.ok(Math.abs(handoff.a)<.28 && Math.abs(handoff.w)<2.2);
}
const hanging=sim.run({...p,swing:true,push:0},{mode:'Off'});
assert.equal(hanging.capture,null);
assert.equal(hanging.rms,0);

const initial={...p,L:1,M:.5,start:1,width:1,rail:2};
for(const mode of ['PID','LQR'])for(const swing of [false,true]){
  const run=sim.run({...initial,swing},{...gains,mode});
  assert.equal(run.stop,'');
  assert.ok(run.settled>2 && run.settled<initial.duration);
  assert.equal(run.rows.filter(row=>row.d!==0).length,50);
  assert.equal(run.rows[50].d,3);
  assert.equal(run.rows[100].d,0);
}
const pid={...gains,mode:'PID'};
for(const swing of [false,true]){
  const short=sim.run({...p,swing,push:10,start:3,width:.2},pid);
  assert.ok(!short.stop && short.settled>3.2 && short.settled<7);
}
const left=sim.run({...p,push:10,start:3,width:1},pid);
const longer=sim.run({...p,push:10,start:3,width:1,rail:5},pid);
assert.ok(longer.last.t>left.last.t && longer.last.x<-2);
const shorter=sim.run({...p,push:10,start:3,width:1,rail:.5},pid);
assert.ok(shorter.stop==='Batas rel' && shorter.last.t<left.last.t);
assert.equal(left.stop,'Batas rel');
assert.ok(left.last.x<=-2 && left.rows.at(-2).x>-2);
