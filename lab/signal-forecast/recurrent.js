'use strict';
// The gate order matches tools/train-labs.py. Bias is the final column.
function forecast(kind,observed,horizon,epochs=0){
 const {w}=MODELS[kind],v=MODELS[kind].v.slice(),lstm=kind==='LSTM',trace=[],future=[];
 const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
 const zeros=()=>Array(10).fill(0);
 let h=zeros(),c=zeros(),next;
 for(let t=0;t<observed.length+horizon-1;t++){
  const x=t<observed.length?observed[t]:next;
  const u=[x,...h,1];
  function gate(start){return h.map((_,j)=>1/(1+Math.exp(-dot(w[start+j],u))))}
  const a=gate(0),b=gate(10),o=lstm?gate(20):null;
  const q=lstm?u:[x,...h.map((y,j)=>b[j]*y),1];
  const g=h.map((_,j)=>Math.tanh(dot(w[(lstm?30:20)+j],q)));
  if(lstm){
   c=c.map((y,j)=>a[j]*y+b[j]*g[j]);
   h=c.map((y,j)=>o[j]*Math.tanh(y));
  }else h=h.map((y,j)=>a[j]*y+(1-a[j])*g[j]);
  // Fit only the readout. At t = 31 we know 31 input-target pairs.
  if(epochs&&t===observed.length-1){
   const rows=trace.map(row=>[...row.h,1]);
   const grad=zeros().concat(0);
   for(let e=0;e<epochs;e++){
    grad.fill(0);
    for(let k=0;k<rows.length;k++){
     const error=dot(v,rows[k])-observed[k+1];
     for(let j=0;j<v.length;j++)grad[j]+=error*rows[k][j];
    }
    for(let j=0;j<v.length;j++)v[j]-=.08*grad[j]/rows.length;
   }
   trace.forEach((row,i)=>row.next=dot(v,rows[i]));
  }
  next=dot(v,[...h,1]);
  trace.push({x,next,h,gates:lstm?[a,b,o]:[a,b]});
  if(t>=observed.length-1)future.push(next);
 }
 return {trace,future};
}
