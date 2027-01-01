'use strict';
const methods=['Logistic','Linear SVM','RBF SVM','Tree','Forest'];
const features=['RMS','Kurtosis','Crest factor','Frekuensi'];
const limits=[8,12,8,400],units=['mm/s','','','Hz'];
const centers=[[1.2,3,2.6,40],[5.7,2.8,1.9,55],[4.4,5,3.7,108],[3,8.6,5.9,280]];
let axes,train,test,models,chart,probe=[3.3,6],extra=[],timer;
function samples(seed,testing){
 const r=random(seed),noise=+$('noise').value/100;
 return centers.flatMap((mu,y)=>range(testing?30:y?+$('minority').value:24,()=>{
  const a=mu.map((v,j)=>clamp(v+gaussian(r)*limits[j]*(.045+noise*.25),0,limits[j]));
  return {x:axes.map(j=>a[j]),y};
 }));
}
function report(model){
 const matrix=classes.map(()=>[0,0,0,0]);
 test.forEach(t=>matrix[t.y][model.predict(t.x)]++);
 const scores=matrix.map((row,i)=>{
  const tp=row[i],p=tp/(sum(matrix.map(r=>r[i]))||1),r=tp/sum(row);
  return [p,r,2*p*r/(p+r||1)];
 });
 return {matrix,values:[sum(matrix.map((r,i)=>r[i]))/test.length,...range(3,j=>mean(scores.map(s=>s[j])))]};
}
let center,scale;
function standard(x){return x.map((v,j)=>(v-center[j])/scale[j])}
let saved;
function draw(reuse=false){
 const [a,b]=axes,model=models[selected('method')],nx=80,ny=60;
 const dx=limits[a]/nx,dy=limits[b]/ny;
 chart=graph('chart',0,limits[a],0,limits[b]);
 const {c,X,Y,mark}=chart;
 if(reuse&&saved)c.putImageData(saved,0,0);
 else{
  const label=selected('label'),field=[];
  for(let i=0;i<=nx;i++){
   field[i]=[];
   for(let j=0;j<=ny;j++){
    const x=standard([i*dx,j*dy]),s=model.scores?.(x);
    const k=s?argmax(s):model.predict(x);
    if(s)field[i][j]=s[label];
    c.fillStyle=colors[k]+'22';
    const l=Math.round(X((i-.5)*dx)*2)/2,t=Math.round(Y((j+.5)*dy)*2)/2;
    c.fillRect(l,t,Math.round(X((i+.5)*dx)*2)/2-l,Math.round(Y((j-.5)*dy)*2)/2-t);
   }
  }
  // Interpolate each crossing of the two one-versus-rest margins.
  if(model.scores)for(const level of [-1,1]){
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const box=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],cross=[];
    box.forEach(([u,v],index)=>{
     const [r,t]=box[(index+1)%4],a=field[u][v],b=field[r][t];
     if((a<level)===(b<level))return;
     const f=(level-a)/(b-a);
     cross.push([(u+f*(r-u))*dx,(v+f*(t-v))*dy]);
    });
    while(cross.length>1)chart.line(cross.splice(0,2),colors[label]+'ae',1.2);
   }
  }
  const compact=$('chart').clientWidth<400;
  train.forEach(({x,y},i)=>{
   mark(...x,colors[y],compact?2.4:3.2);
   if(model.support?.has(i))mark(...x,colors[y],compact?4.3:5.8,true);
  });
  saved=c.getImageData(0,0,c.canvas.width,c.canvas.height);
 }
 mark(...probe,'white',6);mark(...probe,'#102c39',6,true);mark(...probe,'#102c39',2);
 const x=standard(probe);
 $('prediction').textContent=classes[model.predict(x)];
 $('location').textContent=probe.map((v,i)=>features[axes[i]]+' '+fmt(v)+' '+units[axes[i]]).join(' · ');
 const forest=models[4],counts=forest.tally(x),total=sum(counts);
 $('votes').innerHTML=classes.map((label,i)=>'<div class="meter"><span>'+label+'</span><div><i style="background:'+colors[i]+';width:'+100*counts[i]/total+'%"></i></div><output>'+counts[i]+' / '+total+'</output></div>').join('');
 $('importance').textContent='Feature importance · '+axes.map((j,i)=>features[j]+' '+fmt(100*forest.importance[i]/(sum(forest.importance)||1),1)+'%').join(' · ');
 const {path,value}=models[3].path(x);
 const steps=path.map(([j,t,left])=>features[axes[j]]+(left?' ≤ ':' > ')+fmt(center[j]+scale[j]*t));
 steps.push(classes[value]);
 clearInterval(timer);
 $('path').textContent=steps.join(' → ');
 $('animate').onclick=()=>{
  clearInterval(timer);let i=1;
  $('path').textContent=steps[0];
  timer=setInterval(()=>{if(i>=steps.length){clearInterval(timer);return}$('path').textContent+=' → '+steps[i++]},530);
 };
}
function render(source){
 const pairs=[[0,1],[0,2],[0,3],[2,1],[2,3],[1,3]];
 if(['reset','axes','minority','noise'].includes(source)){
  axes=pairs[selected('axes')];extra=[];
  probe=axes.map(j=>limits[j]*.5);
 }
 if(!models||!['resize','label','method','mode'].includes(source)){
  train=samples(31,false).concat(extra);
  center=[0,1].map(j=>mean(train.map(t=>t.x[j])));
  scale=center.map((v,j)=>Math.sqrt(mean(train.map(t=>(t.x[j]-v)**2)))||1);
  const transform=t=>({x:standard(t.x),y:t.y});
  const data=train.map(transform);
  test=samples(763,true).map(transform);
  const C=+$('cost').value,g=+$('gamma').value,d=+$('depth').value;
  models=[logistic(data),svm(data,false,C,g),svm(data,true,C,g),forest(data,1,d,false),forest(data,+$('trees').value,d,true)];
 }
 $('axesNote').textContent=axes.map((j,i)=>(i?'Y · ':'X · ')+features[j]+' '+units[j]).join(' / ');
 const reports=models.map(report),k=selected('method');
 $('scores').innerHTML=reports.map(({values},i)=>'<tr class="'+(i===k?'current':'')+'"><td>'+methods[i]+'</td>'+values.map(v=>'<td>'+fmt(v*100,1)+'</td>').join('')+'</tr>').join('');
 $('matrix').innerHTML=reports[k].matrix.map((row,i)=>'<tr><td>'+classes[i]+'</td>'+row.map(v=>'<td style="background:rgba(0,107,104,'+v/100+')">'+v+'</td>').join('')+'</tr>').join('');
 $('count').textContent=train.length+' data latih';
 draw();
}
interact('chart',(e,start)=>{
 probe=chart.point(e);
 if(selected('mode')){
  if(!start||extra.length>=40)return;
  extra.push({x:probe,y:selected('label')});render('add');
 }else draw(true);
});
chartKeys((key,dx,dy,step)=>{
 if(key==='Enter'&&selected('mode')){
  if(extra.length>=40){$('coordinates').textContent='Batas 40 titik tambahan tercapai.';return}
  extra.push({x:probe.slice(),y:selected('label')});render('add');
 }else if(dx||dy){
  probe=probe.map((v,i)=>clamp(v+[dx,dy][i]*limits[axes[i]]*step/100,0,limits[axes[i]]));
  draw(true);
 }else return false;
 $('coordinates').textContent=[$('location').textContent,$('prediction').textContent,$('count').textContent].join(', ');
});
setup(render,()=>{});
