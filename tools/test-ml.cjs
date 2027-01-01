const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('lab/'+f+'.js','utf8');
const context=vm.createContext({assert});
vm.runInContext(read('shared/ml'),context);
vm.runInContext(read('sensor-calibration/lab').split("interact('chart'")[0],context);
vm.runInContext(read('machine-fault-classification/models'),context);
vm.runInContext(`
const data=range(50,i=>{
 const temp=i%5-2,strain=(i-25)*10;
 return {x:[1.2*strain+10*temp,temp],y:strain};
});
for(const type of [0,1,2,3]){
 const exact=fit(data,type,0,2);
 assert.ok(metrics(data,exact)[1]<.001);
 assert.ok(Math.abs(exact.predict([140,2])-100)<.001);
}
const ridge=fit(data,1,.6,2),ols=fit(data,0,0,2);
assert.ok(dot(ridge.beta,ridge.beta)<dot(ols.beta,ols.beta));
assert.ok(fit(data,2,1,2).beta.every(v=>Math.abs(v)<1e-8));
const points=classes.flatMap((_,y)=>range(12,i=>({x:[(y%2?1:-1)+i*.01,(y<2?1:-1)-i*.01],y})));
const rf=forest(points,31,5,true);
for(const model of [logistic(points),svm(points,false,2,.7),svm(points,true,2,.7),forest(points,1,4,false),rf]){
 for(const p of points)assert.equal(model.predict(p.x),p.y);
}
assert.equal(sum(rf.tally([0,0])),31);
assert.ok(rf.importance.every(v=>v>0));
`,context);
console.log('4 regressors, 5 classifiers OK');
