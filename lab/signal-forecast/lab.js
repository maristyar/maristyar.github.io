'use strict';
(()=>{
 const $=id=>document.getElementById(id),plot=$('signal'),c=plot.getContext('2d');
 const fmt=(x,d=3)=>x.toFixed(d).replace('.',',');
 const kinds=['LSTM','GRU'], colors=['#006b68','#b5492e'];
 const buttons=[...$('preset').children],n=32;
 let seed=71;
 const noise=Array.from({length:n},()=>2*((seed=seed*16807%2147483647)/2147483647)-1);
 let preset=0,custom=null,input,ideal,models,limit=1,previous=null,timer=null,cursor=0;
 const gates={LSTM:['Forget','Input','Output','Hidden'],GRU:['Update','Reset','Hidden']};
 for(const k of kinds)$(k).innerHTML=gates[k].map(name=>'<div class="gate">'+name+'<i></i>'.repeat(10)+'</div>').join('');
 function stop(){
  clearInterval(timer);timer=null;$('run').textContent='Putar';
 }
 function update(){
  stop();
  const cycles=+$('cycles').value,h=+$('steps').value;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',!custom&&preset===i));
  $('cycles').disabled=!!custom;
  $('cyclesOut').textContent=custom?'—':fmt(cycles,1);
  $('noiseOut').textContent=$('noise').value+'%';
  $('stepsOut').textContent=h+' sampel';
  $('source').textContent=custom?'Gambar bebas':buttons[preset].textContent;
  ideal=Array.from({length:n+h},(_,i)=>{
   const a=Math.sin(i*2*Math.PI*cycles/n);
   return .9*(preset===1?Math.asin(a)*2/Math.PI:preset===2?a*Math.exp(-i*.025):a);
  });
  input=(custom||ideal.slice(0,n)).map((x,i)=>x+noise[i]*$('noise').value/100);
  const epochs=+$('adapt').value;
  $('adaptOut').textContent=epochs+' epoch';
  models=kinds.map(k=>forecast(k,input,h,epochs));
  limit=Math.max(custom?1.5:1,Math.ceil(2*Math.max(...input.concat(...models.map(m=>m.future)).map(Math.abs)))/2);
  $('scores').innerHTML=models.map(({future},i)=>{
   const err=future.map((v,j)=>v-ideal[n+j]);
   const mae=err.reduce((a,e)=>a+Math.abs(e),0)/h;
   const rmse=Math.sqrt(err.reduce((a,e)=>a+e*e,0)/h);
   return '<tr><td>'+kinds[i]+'</td><td>'+(custom?'—':fmt(mae))+'</td><td>'+(custom?'—':fmt(rmse))+'</td><td>'+fmt(future[0])+'</td></tr>';
  }).join('');
  $('result').textContent=custom?'Tidak ada acuan untuk gambar bebas. Bandingkan bentuk kedua prediksi.':'Galat dihitung terhadap '+h+' sampel acuan tanpa noise. Nilai lebih kecil berarti prediksi lebih dekat.';
  $('time').max=n+h-1;$('time').value=n;show();
 }
 function show(){
  const i=+$('time').value-1;
  $('stamp').textContent=(i+1)+' / '+$('time').max+(i<n?' · Masukan':' · Prediksi');
  models.forEach(({trace},m)=>{
   const state=trace[i],values=[...state.gates,state.h].flat();
   $(kinds[m]).querySelectorAll('i').forEach((cell,j)=>{
    const x=values[j];
    cell.style.backgroundColor='rgba('+(x<0?'181,73,46':'0,107,104')+','+(.06+.94*Math.abs(x))+')';
    cell.dataset.tooltip='Unit '+(j%10+1)+', '+fmt(x);
   });
  });
  draw();
 }
 const width=()=>plot.clientWidth-47,height=()=>plot.clientHeight-46;
 const X=i=>36+i*width()/(n-1+Number($('steps').value));
 const Y=v=>16+(1-v/limit)*height()/2;
 function draw(){
  const w=plot.clientWidth,h=plot.clientHeight;
  plot.width=w*2;plot.height=h*2;c.scale(2,2);
  function line(coords,color,dash=[],size=1){
   c.strokeStyle=color;c.lineWidth=size;c.setLineDash(dash);c.beginPath();
   for(const [x,y] of coords)c.lineTo(x,y);
   c.stroke();
  }
  c.font='12px sans-serif';c.fillStyle='#526971';c.textAlign='right';
  for(let j=-2;j<=2;j++){
   const v=limit*j/2;
   line([[36,Y(v)],[w-11,Y(v)]],'#d6e5e4');
   c.fillText(String(v).replace('.',','),31,Y(v)+4);
  }
  c.textAlign='center';
  for(let i of [0,7,15,23,31,n-1+Number($('steps').value)]){
   if(i===31&&+$('steps').value<5)continue;
   c.fillText(i+1,X(i),h-9);
  }
  const marker=+$('time').value-1;
  line([[X(31.5),16],[X(31.5),Y(-limit)]],'#526971',[3,4]);
  line([[X(marker),16],[X(marker),Y(-limit)]],'#98bdb9');
  line(input.map((v,j)=>[X(j),Y(v)]),'#102c39',[],2);
  if(!custom)line(ideal.slice(31).map((v,j)=>[X(j+31),Y(v)]),'#526971',[4,4],2);
  models.forEach((m,i)=>{
   const points=[input[31],...m.future].map((v,j)=>[X(j+31),Y(v)]);
   line(points,colors[i],i?[6,3]:[],2);
   c.fillStyle=colors[i];c.beginPath();c.arc(...points.at(-1),3,0,7);c.fill();
  });
  if(document.activeElement===plot){
   c.fillStyle='#006b68';c.beginPath();c.arc(X(cursor),Y(input[cursor]),4,0,7);c.fill();
  }
 }
 function change(i,v){
  if(!custom)custom=ideal.slice(0,n);
  v=Math.max(-1,Math.min(1,v));
  if(previous&&i!==cursor){
   const start=custom[cursor];
   for(let j=cursor;j!==i;j+=Math.sign(i-cursor))custom[j]=start+(v-start)*(j-cursor)/(i-cursor);
  }
  cursor=i;custom[i]=v;update();
 }
 function paint(e){
  const rect=plot.getBoundingClientRect(),x=e.clientX-rect.left;
  const i=Math.round((x-36)/(X(1)-36));
  if(i<0||i>=n)return;
  change(i,limit*(1-2*(e.clientY-rect.top-16)/height()));previous=true;
 }
 plot.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  plot.setPointerCapture(e.pointerId);previous=false;paint(e);
 };
 plot.onpointermove=e=>{if(e.buttons&&plot.hasPointerCapture(e.pointerId)&&e.isPrimary)paint(e)};
 plot.onlostpointercapture=()=>previous=false;
 plot.onfocus=plot.onblur=draw;
 plot.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  if(['ArrowLeft','ArrowRight'].includes(e.key))cursor=Math.min(31,Math.max(0,cursor+(e.key==='ArrowLeft'?-1:1)));
  else change(cursor,(custom||ideal)[cursor]+(e.key==='ArrowUp'?.05:-.05));
  draw();
 };
 buttons.forEach((b,i)=>b.onclick=()=>{custom=null;preset=i;update()});
 for(const id of ['steps','cycles','noise','adapt'])$(id).oninput=update;
 $('reset').onclick=()=>{
  for(const id of ['steps','cycles','noise','adapt'])$(id).value=$(id).defaultValue;
  preset=0;custom=null;update();
 };
 $('time').oninput=()=>{stop();show()};
 $('run').onclick=()=>{
  if(timer){stop();return}
  if(+$('time').value===n||$('time').value===$('time').max)$('time').value=1;
  $('run').textContent='Jeda';show();
  timer=setInterval(()=>{
   $('time').stepUp();show();
   if($('time').value===$('time').max)stop();
  },180);
 };
 document.querySelectorAll('.math').forEach(x=>katex.render(x.textContent,x,{displayMode:true,output:'mathml'}));
 MRFormula.lab(document.querySelector('.sequence'));
 update();new ResizeObserver(draw).observe(plot);
})();
