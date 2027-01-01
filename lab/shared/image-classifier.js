'use strict';
(()=>{
 const $=id=>document.getElementById(id),fmt=(v,d=2)=>v.toFixed(d).replace('.',',');
 const cnn=typeof CNN!=='undefined',flow=layerFlow(cnn);
 const size=cnn?[216,10]:[784,10,10],base=ANN.create(size,'ReLU',784,cnn?[CNN.head]:MNIST.weights);
 const correct=cnn?CNN.correct:MNIST.correct;
 const maps=Array.from({length:6},()=>new Float32Array(144));
 const labels=cnn?['Kaus','Celana','Pulover','Gaun','Mantel','Sandal','Kemeja','Sneaker','Tas','Bot']:Array.from({length:10},(_,i)=>String(i));
 const samples=cnn?fashionSamples(CNN.test):Digits.unpack(MNIST.test);
 const train=cnn?fashionSamples(CNN.train):Digits.unpack(MNIST.train);
 let original,originalLabel,erase=false;
 const ink=$('ink'),ctx=ink.getContext('2d',{willReadFrequently:true});
 const rng=ANN.rng(18),randomPixels=Float32Array.from({length:784},rng);
 let net=base,index=7,raw=null,chosen=0,strokes=[],active=null,example=false,history=[],task=0;
 const cells=[],rows=[];
 for(let j=0;j<10;j++){
  const row=document.createElement('div');
  row.innerHTML='<span>'+labels[j]+'</span><div><i></i></div><output></output>';
  $('bars').append(row);rows.push(row);
  if(cnn&&j>=6)continue;
  const button=document.createElement('button');
  button.innerHTML='<span>'+ (j+1)+'</span><canvas width="84" height="84"></canvas><i></i>';
  button.onclick=()=>{chosen=j;update();flow.replay()};
  $('units').append(button);cells.push(button);
 }
 function map(canvas,values,signed=false){
  const c=canvas.getContext('2d'),n=Math.sqrt(values.length),k=canvas.width/n;
  c.clearRect(0,0,canvas.width,canvas.height);
  let peak=signed?Math.max(0.00001,...values.map(Math.abs)):1;
  for(let i=0;i<values.length;i++){
   c.fillStyle=values[i]<0?'#b5492e':signed?'#006b68':'#102c39';
   c.globalAlpha=Math.min(1,Math.abs(values[i])/peak);
   c.fillRect(i%n*k,Math.floor(i/n)*k,k,k);
  }
  c.globalAlpha=1;
 }
 function update(){
  const noise=+$('noise').value/100;
  $('noiseValue').textContent=fmt(noise*100,0)+'%';
  const x=raw?raw.map((v,i)=>v*(1-noise)+randomPixels[i]*noise):new Float32Array(784);
  map($('pixels'),x);
  const features=cnn?extract(x,maps):x;
  const p=net.predict(features),best=p.indexOf(Math.max(...p));
  $('answer').textContent=raw?'Prediksi '+labels[best]+'  /  '+fmt(p[best]*100,1)+'%':cnn?'Gambar satu objek':'Tulis satu angka';
  rows.forEach((row,j)=>{
   row.classList.toggle('best',!!raw&&j===best);
   row.querySelector('i').style.width=(raw?p[j]*100:0)+'%';
   row.lastChild.textContent=raw?fmt(p[j]*100,1)+'%':'–';
  });
  $('undo').disabled=!strokes.length;
  if(cnn){
   const pool=features.subarray(chosen*36,chosen*36+36);
   const peak=Math.max(.001,...features);
   cells.forEach((b,j)=>{
    b.setAttribute('aria-pressed',String(j===chosen));
    b.setAttribute('aria-label','Filter '+(j+1));
    map(b.querySelector('canvas'),maps[j],true);
    b.lastChild.style.setProperty('--level',100*Math.max(...maps[j])/peak+'%');
   });
   map($('weights'),CNN.kernel[chosen].slice(0,25),true);
   map($('products'),pool,true);
   $('unitName').textContent='Filter '+(chosen+1);
   $('calculation').textContent='Bias '+fmt(CNN.kernel[chosen][25])+'. Aktivasi puncak setelah ReLU '+fmt(Math.max(...pool))+'.';
   $('modelName').textContent=(net===base?'Model awal':'Model latihan')+' / Softmax';
   flow.set([x,maps[chosen],pool,p],!raw);return;
  }
  const {w,y}=net.layers[0],max=Math.max(.001,...y.map(Math.abs));
  cells.forEach((b,j)=>{
   b.setAttribute('aria-pressed',String(j===chosen));
   b.setAttribute('aria-label','Neuron '+(j+1)+', aktivasi '+(raw?fmt(y[j]):'–'));
   map(b.querySelector('canvas'),w.subarray(j*785,j*785+784),true);
   b.lastChild.style.setProperty('--level',(raw?100*Math.abs(y[j])/max:0)+'%');
  });
  const weights=w.subarray(chosen*785,chosen*785+784),product=x.map((v,i)=>v*weights[i]);
  map($('weights'),weights,true);map($('products'),product,true);
  $('unitName').textContent='Neuron '+(chosen+1);
  const total=product.reduce((a,v)=>a+v,0),bias=w[chosen*785+784];
  $('calculation').textContent=raw?'Jumlah berbobot '+fmt(total)+', bias '+fmt(bias)+'. Aktivasi '+net.activation+' menghasilkan '+fmt(y[chosen])+'.':'Masukkan digit untuk melihat aktivasi.';
  $('architecture').textContent='784 → 10 → 10';
  flow.set([x,y,p],!raw);
  $('modelName').textContent=(net===base?'Model awal':'Model latihan')+' / '+net.activation;
  $('undo').disabled=!strokes.length;
 }
 function redraw(){
  ctx.clearRect(0,0,ink.width,ink.height);
  let blank=false;
  if(cnn)map(ink,original);
  ctx.save();
  ctx.strokeStyle='#102c39';ctx.lineWidth=ink.width/14;ctx.lineCap=ctx.lineJoin='round';
  for(const {line,remove} of strokes){
   if(!line){ctx.clearRect(0,0,ink.width,ink.height);blank=true;continue}
   ctx.globalCompositeOperation=remove?'destination-out':'source-over';
   ctx.beginPath();ctx.moveTo(...line[0]);ctx.lineTo(line[0][0]+.1,line[0][1]);
   for(const point of line)ctx.lineTo(...point);
   ctx.stroke();
  }
  ctx.restore();
  if(cnn){
   $('actual').textContent=blank?'':originalLabel;
   const pixels=ctx.getImageData(0,0,ink.width,ink.height).data;
   raw=original.map((v,i)=>pixels[i*4+3]/255);
   if(!raw.some(Boolean))raw=null;
  }else raw=Digits.normalize(ink);
  update();
 }
 function point(e){
  const r=ink.getBoundingClientRect();
  return [(e.clientX-r.left-ink.clientLeft)*ink.width/ink.clientWidth,
          (e.clientY-r.top-ink.clientTop)*ink.height/ink.clientHeight];
 }
 ink.onpointerdown=e=>{
  if(active!==null||e.button!==0)return;
  active=e.pointerId;ink.setPointerCapture(active);
  if(example&&!cnn){strokes=[];example=false}
  strokes.push({line:[point(e)],remove:erase});redraw();
 };
 ink.onpointermove=e=>{if(e.pointerId===active){strokes.at(-1).line.push(point(e));redraw()}};
 ink.onpointerup=ink.onpointercancel=ink.onlostpointercapture=()=>{if(active!==null){active=null;flow.replay()}};
 $('undo').onclick=()=>{active=null;strokes.pop();redraw()};
 if(cnn){
  function tool(remove){
   erase=remove;
   $('drawTool').setAttribute('aria-pressed',!erase);
   $('eraseTool').setAttribute('aria-pressed',erase);
  }
  $('drawTool').onclick=()=>tool(false);
  $('eraseTool').onclick=()=>tool(true);
  $('blank').onclick=()=>{active=null;strokes.push({line:null});tool(false);redraw()};
 }
 $('clearPad').onclick=()=>{active=null;strokes=[];example=false;redraw()};
 $('noise').oninput=update;
 function sample(){
  active=null;example=true;strokes=[];raw=samples[index].x;
  if(cnn){original=raw;originalLabel=labels[samples[index].label];$('actual').textContent=originalLabel}
  index=(index+17)%samples.length;map(ink,raw);update();flow.replay();
 }
 $('sample').onclick=sample;
 function plot(){
  const canvas=$('curve'),c=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
  canvas.width=w*2;canvas.height=h*2;c.scale(2,2);
  c.font='12px sans-serif';c.fillStyle='#526971';c.strokeStyle='#dce7e7';
  const y=v=>h-24-v*(h-38);
  for(let i=0;i<=4;i++){
   const t=y(i/4);c.fillText(i*25+'%',0,t+4);c.beginPath();c.moveTo(42,t);c.lineTo(w-8,t);c.stroke();
  }
  c.fillText('0',40,h-5);
  const count=history.length?history[0].total:+$('epochs').value;
  c.textAlign='right';c.fillText(count+' epoch',w-8,h-5);
  c.strokeStyle='#006b68';c.beginPath();c.lineWidth=2;
  history.forEach(({acc},i)=>c.lineTo(42+i*(w-50)/count,y(acc)));c.stroke();
  c.setLineDash([4,4]);c.strokeStyle='#b5492e';c.lineWidth=1.5;
  c.beginPath();c.moveTo(42,y(correct/10000));c.lineTo(w-8,y(correct/10000));c.stroke();
 }
 function setRunning(flag){
  $('run').textContent=flag?'Hentikan':'Latih ulang';
  document.querySelectorAll('.training input,.training .lab-choice button').forEach(b=>b.disabled=flag);
 }
 let cached;
 function datasets(){
  if(!cnn)return [train,samples];
  const encode=({x,label})=>({x:extract(x),label});
  return cached??=[train.map(encode),samples.map(encode)];
 }
 const initialNote=$('historyNote').textContent;
 function restore(){
  task++;setRunning(false);net=base;history=[];
  $('progress').textContent='';$('historyNote').textContent=initialNote;
  update();plot();
 }
 $('restore').onclick=restore;
 for(const id of cnn?['optimizer']:['activation','optimizer']){
  $(id).onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   for(const el of $(id).children)el.setAttribute('aria-pressed',String(el===b));
   if(id==='optimizer')$('rate').value=b.textContent==='Adam'?0.005:0.05;
  };
 }
 function validate(x){
  x.value=Math.max(+x.min,Math.min(+x.max,+x.value||+x.defaultValue)).toFixed(x.id==='epochs'?0:4);
 }
 for(let id of ['epochs','rate']){
  showInputRange($(id),'');$(id).onchange=()=>{validate($(id));plot()};
 }
 $('run').onclick=async()=>{
  if($('epochs').disabled){task++;setRunning(false);update();plot();$('historyNote').textContent='Pelatihan dihentikan. Bobot terakhir tetap aktif.';return}
  const key=++task,total=+$('epochs').value,rate=+$('rate').value;
  const selected=id=>$(id).querySelector('[aria-pressed=true]').textContent;
  const optimizer=selected('optimizer'),random=ANN.rng(83);
  net=ANN.create(size,cnn?'ReLU':selected('activation'));history=[];setRunning(true);
  const [training,testing]=datasets(),data=training.slice();
  let lastRender=-Infinity;
  for(let epoch=0;epoch<=total;epoch++){
   if(key!==task)return;
   let loss=0;
   if(epoch){
    for(let i=data.length-1;i>0;i--){
     const j=Math.floor(random()*(i+1));[data[i],data[j]]=[data[j],data[i]];
    }
    for(let i=0;i<data.length;i+=40){
     loss+=net.batch(data.slice(i,i+40),rate,optimizer);
     if(i%200===0){await new Promise(r=>setTimeout(r,0));if(key!==task)return}
    }
   }
   const hits=testing.filter(({x,label})=>{const p=net.predict(x);return p.indexOf(Math.max(...p))===label}).length;
   history.push({acc:hits/testing.length,total});
   $('progress').textContent=fmt(hits/2,1)+'%';
   $('historyNote').textContent='Epoch '+epoch+' dari '+total+'. '+hits+' dari 200 gambar uji terbaca benar.'+(epoch?' Loss '+fmt(loss/25,3)+'.':'');
   if(epoch===total||performance.now()-lastRender>90){
    update();plot();lastRender=performance.now();
   }
   if(total<=30)await new Promise(r=>setTimeout(r,90));
  }
  if(task===key)setRunning(false);
 };
 $('reference').textContent='Model awal dilatih dengan NumPy pada 60.000 gambar '+(cnn?'Fashion-MNIST':'MNIST')+'. Akurasi pada 10.000 gambar uji mencapai '+fmt(correct/100)+'% (garis jingga). Kurva hijau mengikuti latihan lokal pada sampel yang lebih kecil.';
 document.querySelectorAll('.math').forEach(x=>katex.render(x.textContent,x,{displayMode:true,output:'mathml'}));
 MRFormula.lab(document.querySelector('.digit-lab'));
 new ResizeObserver(plot).observe($('curve'));
 sample();plot();
})();
