'use strict';
const Digits=(()=>{
 function unpack(text){
  const data=atob(text),items=[];
  let pixel=0,x=new Float32Array(784);
  for(let i=0;i<data.length;i++){
   const n=data.charCodeAt(i);
   if(n)x[pixel++]=n/255;
   else pixel+=data.charCodeAt(++i);
   if(pixel===784){
    items.push({x,label:items.length%10});
    x=new Float32Array(784);pixel=0;
   }
  }
  if(pixel)throw Error('Incomplete digit');
  return items;
 }
 const small=document.createElement('canvas');small.width=small.height=28;
 const dest=small.getContext('2d',{willReadFrequently:true});
 function normalize(canvas){
  const w=canvas.width,h=canvas.height,src=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
  let l=w,r=-1,t=h,b=-1,m=0,sx=0,sy=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const a=src[(y*w+x)*4+3];
   if(a<32)continue;
   m+=a;sx+=x*a;sy+=y*a;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  if(!m)return null;
  const a=r-l+1,c=b-t+1,k=20/Math.max(a,c);
  dest.clearRect(0,0,28,28);dest.imageSmoothingQuality='high';
  // Fit the ink to a 20px square, then align by its center of mass.
  dest.drawImage(canvas,l,t,a,c,14-(sx/m-l+.5)*k,14-(sy/m-t+.5)*k,a*k,c*k);
  const pixels=dest.getImageData(0,0,28,28).data,values=new Float32Array(784);
  for(let i=0;i<784;i++)values[i]=pixels[i*4+3]/255;
  return values;
 }
 return {normalize,unpack};
})();
