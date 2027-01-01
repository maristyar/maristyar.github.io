'use strict';
// Small dense networks. Weights are stored by output neuron, with bias last.
const ANN=(()=>{
 const vec=n=>new Float32Array(n);
 function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
 function create(sizes,activation='ReLU',seed=784,weights){
  const random=rng(seed);
  const layers=sizes.slice(1).map((size,l)=>{
   const n=sizes[l],len=(n+1)*size,w=vec(len);
   if(weights)w.set(weights[l]);
   else for(let j=0;j<size;j++)for(let i=0;i<n;i++)w[j*(n+1)+i]=(random()*2-1)*Math.sqrt(6/n);
   return {n,size,w,y:vec(size),delta:vec(size),grad:vec(len),m:vec(len),v:vec(len)};
  });
  const last=layers.at(-1);
  function predict(x){
   for(const layer of layers){
    const {n,size,w,y}=layer;
    for(let j=0;j<size;j++){
     const o=j*(n+1);
     let z=w[o+n];
     for(let i=0;i<n;i++)z+=w[o+i]*x[i];
     y[j]=layer===last?z:activation==='ReLU'?Math.max(0,z):activation==='Tanh'?Math.tanh(z):1/(1+Math.exp(-z));
    }
    x=y;
   }
   let max=Math.max(...x),sum=0;
   for(let j=0;j<x.length;j++)sum+=x[j]=Math.exp(x[j]-max);
   for(let j=0;j<x.length;j++)x[j]/=sum;
   return x;
  }
  function backward(x,label){
   const out=predict(x);
   last.delta.set(out);last.delta[label]-=1;
   for(let l=layers.length-1;l>=0;l--){
    const {size,n,grad,w,delta}=layers[l],prev=layers[l-1],a=l?prev.y:x;
    if(prev)prev.delta.fill(0);
    for(let j=0;j<size;j++){
     const d=delta[j],o=j*(n+1);
     if(d===0)continue;
     for(let i=0;i<n;i++){
      grad[o+i]+=d*a[i];
      if(prev)prev.delta[i]+=d*w[o+i];
     }
     grad[o+n]+=d;
    }
    if(prev)for(let i=0;i<n;i++)
     prev.delta[i]*=activation==='ReLU'?+(a[i]>0):activation==='Tanh'?1-a[i]*a[i]:a[i]*(1-a[i]);
   }
   return -Math.log(Math.max(out[label],1e-12));
  }
  let t=0;
  function batch(items,rate,optimizer){
   let loss=0;
   for(const {x,label} of items)loss+=backward(x,label);
   t++;
   const a=1-Math.pow(.9,t),b=1-Math.pow(.999,t);
   for(const {w,m,v,grad} of layers){
    for(let i=0;i<w.length;i++){
     const g=grad[i]/items.length;
     if(optimizer==='Adam'){
      m[i]=.9*m[i]+.1*g;v[i]=.999*v[i]+.001*g*g;
      w[i]-=rate*(m[i]/a)/(Math.sqrt(v[i]/b)+1e-8);
     }else w[i]-=rate*g;
    }
    grad.fill(0);
   }
   return loss/items.length;
  }
  return {layers,sizes,activation,predict,batch};
 }
 return {create,rng};
})();
