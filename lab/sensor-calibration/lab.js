'use strict';
const names=['OLS','Ridge','Lasso','Elastic Net'];
let cursor=[0,0],picked=-1;
let training=[],testing=[],models=[],chart,drag=-1,animation;
function dataset(n,seed,outliers){
 const r=random(seed),rho=+$('correlation').value;
 return range(n,i=>{
  const strain=(r()-.5)*800;
  const temp=12*(rho*strain/400+Math.sqrt(1-rho*rho)*(2*r()-1));
  const error=+$('noise').value*gaussian(r);
  const shift=1.2*strain+10*temp+error+(i<outliers?(i%2?-1:1)*300:0);
  return {x:[shift,temp,2*r()-1,2*r()-1],y:strain};
 });
}
// Center and standardize on training data only. Intercept is not penalized.
function fit(data,type,lambda,p){
 const n=data.length,y0=mean(data.map(t=>t.y));
 const mu=range(p,j=>mean(data.map(t=>t.x[j])));
 const sd=mu.map((m,j)=>Math.sqrt(mean(data.map(t=>(t.x[j]-m)**2)))||1);
 const cols=mu.map((m,j)=>Float64Array.from(data,t=>(t.x[j]-m)/sd[j]));
 const ys=Math.sqrt(mean(data.map(t=>(t.y-y0)**2)))||1;
 const residual=Float64Array.from(data,t=>(t.y-y0)/ys),beta=range(p,()=>0);
 const alpha=[0,0,1,.5][type],penalty=type?lambda:0;
 for(let epoch=0;epoch<4000;epoch++){
  let change=0;
  for(let j=0;j<p;j++){
   const col=cols[j];let z=0,ss=0;
   for(let i=0;i<n;i++){z+=col[i]*residual[i];ss+=col[i]*col[i]}
   z=(z+ss*beta[j])/n;
   const next=ss?Math.sign(z)*Math.max(0,Math.abs(z)-penalty*alpha)/(ss/n+penalty*(1-alpha)):0;
   const delta=next-beta[j];beta[j]=next;
   change=Math.max(change,Math.abs(delta));
   for(let i=0;i<n;i++)residual[i]-=col[i]*delta;
  }
  if(change<1e-8)break;
 }
 const predict=x=>y0+ys*sum(beta.map((b,j)=>b*(x[j]-mu[j])/sd[j]));
 return {beta,predict};
}
function metrics(data,model){
 const m=mean(data.map(t=>t.y)),errors=data.map(t=>t.y-model.predict(t.x));
 const mse=mean(errors.map(v=>v*v));
 return [mean(errors.map(Math.abs)),Math.sqrt(mse),1-mse/mean(data.map(t=>(t.y-m)**2))];
}
function render(source){
 if(['reset','count','noise','correlation','outliers'].includes(source)){
  picked=-1;cursor=[0,0];
  training=dataset(+$('count').value,142,+$('outliers').value);
  testing=dataset(100,839,0);
 }
 const selectedModel=selected('method'),p=selected('extras')?4:2;
 models=names.map((_,i)=>fit(training,i,+$('lambda').value,p));
 const current=models[selectedModel];
 chart=graph('chart',-1200,1200,-600,600);
 chart.line([-1200,1200].map(x=>[x,current.predict([x,0,0,0])]),colors[0],2.5);
 training.forEach(t=>chart.mark(t.x[0],t.y,t.x[1]>=0?colors[1]:colors[2],3.4));
 if($('chart').matches(':focus-visible')){
  chart.mark(...cursor,'#102c39',7,true);
  $('coordinates').textContent=(picked<0?'Penanda':'Titik '+(picked+1))+' '+fmt(cursor[0],1)+' pm, '+fmt(cursor[1],1)+' µε.';
 }
 $('amount').textContent=training.length+' data latih';
 $('scores').innerHTML=models.map((model,i)=>{
  const stats=metrics(testing,model);
  return '<tr class="'+(i===selectedModel?'current':'')+'"><td>'+names[i]+'</td><td>'+fmt(metrics(training,model)[1],1)+'</td><td>'+fmt(stats[0],1)+'</td><td>'+fmt(stats[1],1)+'</td><td>'+fmt(stats[2],3)+'</td></tr>';
 }).join('');
 const scale=Math.max(1,...current.beta.map(Math.abs));
 $('coeff').innerHTML=current.beta.map((v,j)=>'<div class="meter"><span>'+['Δλ','ΔT','Acak A','Acak B'][j]+'</span><div><i style="left:'+(50+50*Math.min(v,0)/scale)+'%;width:'+50*Math.abs(v)/scale+'%;background:'+colors[+(v<0)]+'"></i></div><output>'+fmt(v,3)+'</output></div>').join('');
 const errors=testing.map(t=>[t.y,t.y-current.predict(t.x)]);
 const bound=Math.max(20,Math.ceil(Math.max(...errors.map(t=>Math.abs(t[1])))/20)*20);
 const residual=graph('residual',-400,400,-bound,bound);
 residual.line([[-400,0],[400,0]],'#829897');
 errors.forEach(([x,y])=>residual.mark(x,y,colors[0],2.4));
 $('summary').textContent=names[selectedModel]+' · RMSE uji '+fmt(metrics(testing,current)[1],1)+' µε';
}
interact('chart',(e,start)=>{
 const [x,y]=chart.point(e);picked=-1;cursor=[x,y];
 if(start){
  drag=training.findIndex(t=>Math.hypot(chart.X(t.x[0])-chart.X(x),chart.Y(t.y)-chart.Y(y))<12);
  if(drag<0){
   if(training.length>=200)return;
   drag=training.push({x:[x,0,0,0],y})-1;
  }
 }
 if(drag<0)return;
 training[drag].x[0]=x;training[drag].y=y;render('point');
});
$('chart').onfocus=$('chart').onblur=()=>render('focus');
chartKeys((key,dx,dy,step)=>{
 if(key==='PageUp'||key==='PageDown'){
  const n=training.length;
  picked=key==='PageDown'?(picked+1)%n:(picked<0?n-1:(picked+n-1)%n);
  cursor=[training[picked].x[0],training[picked].y];
 }else if(key==='Escape')picked=-1;
 else if(key==='Enter'){
  if(training.length>=200){$('coordinates').textContent='Batas 200 titik tercapai.';return}
  picked=training.push({x:[cursor[0],0,0,0],y:cursor[1]})-1;
 }else{
  cursor=[clamp(cursor[0]+dx*10*step,-1200,1200),clamp(cursor[1]+dy*5*step,-600,600)];
  if(picked>=0){training[picked].x[0]=cursor[0];training[picked].y=cursor[1]}
 }
 render('point');
});
function stop(){clearInterval(animation);animation=null;$('animate').textContent='Putar λ'}
$('animate').onclick=()=>{
 if(animation){stop();return}
 $('animate').textContent='Jeda';
 if(!selected('method'))$('method').children[1].click();
 let tick=0;
 animation=setInterval(()=>{
  $('lambda').value=tick/100;$('lambdaOut').textContent=fmt(tick/100);
  render('lambda');if(++tick>100)stop();
 },60);
};
setup(source=>{if(source==='lambda')stop();render(source)},stop);
