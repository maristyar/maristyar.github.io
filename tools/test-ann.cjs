const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const source=['shared/network.js','handwritten-digit-recognition/weights.js'].map(name=>fs.readFileSync('lab/'+name,'utf8')).join('\n');
const {ANN,MNIST}=vm.runInNewContext(source+'\n;({ANN,MNIST})');
const net=ANN.create([784,10,10],'ReLU',784,MNIST.weights);
const data=execFileSync('python',['-c',`import numpy as np, sys
with np.load('tools/datasets/mnist/mnist.npz') as d:
    sys.stdout.buffer.write(d['y_test'].tobytes()+d['x_test'].tobytes())`],{maxBuffer:10000000});
assert.equal(data.length,7850000);
let hits=0;
for(let i=0;i<10000;i++){
 const start=10000+i*784;
 const p=net.predict(Float32Array.from(data.subarray(start,start+784),x=>x/255));
 assert.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-5);
 if(p.indexOf(Math.max(...p))===data[i])hits++;
}
assert.equal(hits,MNIST.correct);
console.log('MNIST JS / NumPy:',hits,'/ 10000');

const loadLab=(lab,files,exports)=>vm.runInNewContext(files.map(f=>fs.readFileSync('lab/'+lab+'/'+f+'.js','utf8')).join('\n')+'\n;({'+exports+'})');
const {CNN,extract}=loadLab('digit-cnn',['model','features'],'CNN,extract');
const head=ANN.create([216,10],'ReLU',784,[CNN.head]);
const fashion=execFileSync('python',['-B','-c',`import sys
sys.path.insert(0,'tools')
from fashion import load
_,_,x,y=load()
sys.stdout.buffer.write(y.tobytes()+x.tobytes())`],{maxBuffer:10000000});
let correct=0;
for(let i=0;i<10000;i++){
 const start=10000+i*784;
 const p=head.predict(extract(Float32Array.from(fashion.subarray(start,start+784),x=>x/255)));
 assert.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-5);
 if(p.indexOf(Math.max(...p))===fashion[i])correct++;
}
assert.equal(correct,CNN.correct);
console.log('CNN JS / NumPy:',correct,'/ 10000');
const {forecast}=loadLab('signal-forecast',['model','recurrent'],'forecast');
for(const kind of ['LSTM','GRU']){
 const x=Array.from({length:32},(_,i)=>.9*Math.sin(i*Math.PI/8));
 const {trace,future}=forecast(kind,x,24);
 assert.equal(trace.length,55);
 assert.equal(future.length,24);
 assert.ok(future.every(Number.isFinite));
 assert.ok(Math.abs(future[0])<.1);
 assert.ok(trace.every(t=>t.gates.flat().every(a=>a>=0&&a<=1)));
 assert.equal(forecast(kind,x,1).future[0],future[0]);
 const tuned=forecast(kind,x,24,300);
 assert.ok(tuned.future.every(Number.isFinite));
 assert.equal(tuned.future[0],forecast(kind,x,1,300).future[0]);
 assert.equal(forecast(kind,x,1).future[0],future[0]);
 assert.notEqual(tuned.future[0],future[0]);
 console.log(kind,'forecast OK');
}
