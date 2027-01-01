'use strict';
const classes=['Normal','Unbalance','Misalignment','Bearing fault'];
const argmax=a=>a.indexOf(Math.max(...a));
function votes(labels){
 const counts=[0,0,0,0];
 for(const j of labels)counts[j]++;
 return counts;
}
function logistic(data){
 const w=classes.map(()=>[0,0,0]);
 for(let iter=0;iter<150;iter++){
  const grad=w.map(()=>[0,0,0]);
  for(const {x,y} of data){
   const u=[...x,1],scores=w.map(row=>Math.exp(dot(row,u))),total=sum(scores);
   scores.forEach((s,j)=>u.forEach((v,k)=>grad[j][k]+=(s/total-Number(j===y))*v));
  }
  w.forEach((row,j)=>row.forEach((v,k)=>row[k]-=.6*grad[j][k]/data.length));
 }
 return {predict:x=>argmax(w.map(row=>dot(row,[...x,1])))};
}
// Binary C-SVMs trained one versus rest by pairwise dual updates (SMO).
function svm(data,rbf,C,gamma){
 const kernel=(x,t)=>rbf?Math.exp(-gamma*((x[0]-t[0])**2+(x[1]-t[1])**2)):dot(x,t);
 const K=data.map(a=>data.map(b=>kernel(a.x,b.x))),n=data.length;
 const support=new Set();
 const classifiers=classes.map((_,label)=>{
  const y=data.map(t=>t.y===label?1:-1),a=new Float64Array(n),scores=new Float64Array(n);
  let b=0;
  for(let pass=0;pass<50;pass++){
   let changed=0;
   for(let i=0;i<n;i++){
    const ei=scores[i]+b-y[i],v=y[i]*ei;
    if(!(v<-.001&&a[i]<C||v>.001&&a[i]>0))continue;
    for(let k=1;k<n;k++){
     const j=(i+k+pass)%n;
     if(j===i)continue;
     const ej=scores[j]+b-y[j],same=y[i]===y[j];
     const lo=same?Math.max(0,a[i]+a[j]-C):Math.max(0,a[j]-a[i]);
     const hi=same?Math.min(C,a[i]+a[j]):Math.min(C,C+a[j]-a[i]);
     const eta=K[i][i]+K[j][j]-2*K[i][j];
     if(hi<=lo||eta<1e-10)continue;
     const dj=clamp(a[j]+y[j]*(ei-ej)/eta,lo,hi)-a[j];
     if(Math.abs(dj)<1e-6)continue;
     const di=same?-dj:dj;
     a[i]+=di;a[j]+=dj;
     const u=b-ei-di*y[i]*K[i][i]-dj*y[j]*K[i][j];
     const z=b-ej-di*y[i]*K[i][j]-dj*y[j]*K[j][j];
     b=a[i]>0&&a[i]<C?u:a[j]>0&&a[j]<C?z:(u+z)/2;
     for(let m=0;m<n;m++)scores[m]+=di*y[i]*K[i][m]+dj*y[j]*K[j][m];
     changed++;break;
    }
   }
   if(!changed)break;
  }
  const sv=[];
  a.forEach((v,i)=>{if(v>1e-6){support.add(i);sv.push([data[i].x,v*y[i]])}});
  return x=>{let s=b;for(const [t,v] of sv)s+=v*kernel(x,t);return s};
 });
 const scores=x=>classifiers.map(fn=>fn(x));
 return {predict:x=>argmax(scores(x)),scores,support};
}
function forest(data,count,depth,randomize){
 const rand=random(126),importance=[0,0];
 function gini(rows){
  const a=votes(rows.map(t=>t.y));
  return rows.length-dot(a,a)/rows.length;
 }
 function grow(rows,level){
  const value=argmax(votes(rows.map(t=>t.y))),base=gini(rows);
  if(!base||level===depth||rows.length<3)return {value};
  let best=null,gain=1e-8;
  for(const j of randomize?[Math.floor(rand()*2)]:[0,1]){
   const sorted=rows.slice().sort((a,b)=>a.x[j]-b.x[j]);
   for(let i=1;i<sorted.length;i++){
    const u=sorted[i-1].x[j],v=sorted[i].x[j];
    if(u===v)continue;
    const left=sorted.slice(0,i),right=sorted.slice(i);
    const delta=base-gini(left)-gini(right);
    if(delta>gain){gain=delta;best={j,cut:(u+v)/2,left,right}}
   }
  }
  if(!best)return {value};
  importance[best.j]+=gain;
  return {j:best.j,cut:best.cut,left:grow(best.left,level+1),right:grow(best.right,level+1)};
 }
 const trees=range(count,()=>grow(randomize?data.map(()=>data[Math.floor(rand()*data.length)]):data,0));
 function walk(node,x,path){
  while(node.j!==undefined){
   const left=x[node.j]<=node.cut;
   if(path)path.push([node.j,node.cut,left]);
   node=left?node.left:node.right;
  }
  return node.value;
 }
 const tally=x=>votes(trees.map(t=>walk(t,x)));
 return {predict:x=>argmax(tally(x)),tally,importance,path:x=>{
  const path=[];const value=walk(trees[0],x,path);return {value,path};
 }};
}
