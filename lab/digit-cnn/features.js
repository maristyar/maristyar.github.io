'use strict';
// Valid cross-correlation with stride 2, followed by ReLU and 2x2 max pooling.
function extract(x, maps){
 const out=new Float32Array(216);
 for(let f=0;f<6;f++){
  const k=CNN.kernel[f];
  for(let r=0;r<12;r++)for(let c=0;c<12;c++){
   let v=k[25];
   for(let j=0;j<5;j++){
    const a=(2*r+j)*28+2*c;
    for(let i=0;i<5;i++)v+=x[a+i]*k[j*5+i];
   }
   const pos=f*36+(r>>1)*6+(c>>1);
   if(maps)maps[f][r*12+c]=Math.max(0,v);
   out[pos]=Math.max(out[pos],v);
  }
 }
 return out;
}

function fashionSamples(encoded){
 const bytes=atob(encoded);
 return Array.from({length:bytes.length/784},(_,i)=>({
  label:i%10,x:Float32Array.from({length:784},(_,j)=>bytes.charCodeAt(i*784+j)/255)
 }));
}
