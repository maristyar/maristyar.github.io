'use strict';
function layerFlow(cnn){
 const plot=document.querySelector('#flow'),play=document.querySelector('#replay');
 const labels=cnn?['Input','ReLU','Pool','Output']:['Input','Hidden','Output'];
 const c=plot.getContext('2d');
 let data=[],frame=0,progress=1;
 function render(){
  const w=plot.clientWidth,h=plot.clientHeight;
  if(!w||!data.length)return;
  plot.width=w*2;plot.height=h*2;c.scale(2,2);
  const size=Math.min(94,w/labels.length*.72),gap=(w-size-4)/(labels.length-1);
  c.font='500 13px sans-serif';c.textAlign='center';
  labels.forEach((name,j)=>{
   const x=2+size/2+gap*j,y=(h-24)/2,t=progress*(labels.length-1)-j;
   if(j){
    const from=x-gap+size/2+3,to=x-size/2-3;
    c.strokeStyle='#c4d9d6';c.beginPath();c.moveTo(from,y);c.lineTo(to,y);c.stroke();
    if(t<0&&t>=-1){
     c.fillStyle='#b5492e';c.beginPath();c.arc(to+t*(to-from),y,3.5,0,7);c.fill();
    }
   }
   const reveal=j===0?1:Math.max(0,Math.min(1,(t+.25)*4));
   c.globalAlpha=.32+.68*reveal;
   c.fillStyle='#102c39';c.fillText(name,x,h-5);
   const values=data[j],peak=Math.max(.0001,...values.map(Math.abs));
   if(values.length===10){
    for(let i=0;i<10;i++){
     const a=x-size/2+i*size/10,bar=size*Math.abs(values[i])/peak*reveal;
     c.fillStyle='#e3efed';c.fillRect(a,y-size/2,size*.075,size);
     c.fillStyle=values[i]<0?'#b5492e':'#006b68';c.fillRect(a,y+size/2-bar,size*.075,bar);
    }
   }else{
    const n=Math.sqrt(values.length),k=size/n;
    c.fillStyle='#e3efed';c.fillRect(x-size/2,y-size/2,size,size);
    for(let i=0;i<values.length*reveal;i++){
     c.fillStyle='rgba(0,95,93,'+values[i]/peak+')';
     c.fillRect(x-size/2+i%n*k,y-size/2+Math.floor(i/n)*k,k+.2,k+.2);
    }
   }
   c.globalAlpha=1;
  });
 }
 function replay(){
  cancelAnimationFrame(frame);
  const start=performance.now();
  function tick(now){
   progress=Math.min(1,(now-start)/((labels.length-1)*750));render();
   if(progress<1)frame=requestAnimationFrame(tick);
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){progress=1;render()}
  else frame=requestAnimationFrame(tick);
 }
 play.onclick=replay;
 new ResizeObserver(render).observe(plot);
 return {replay,set(values,empty){
  data=values.map(v=>empty?new Float32Array(v.length):v.slice());
  play.disabled=empty;render();
 }};
}
