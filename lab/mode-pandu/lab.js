'use strict';
const NA=Math.sqrt(1.45**2-1.444**2);
instrument({
  main:{variable:'Ukuran inti a',symbol:'a',unit:'µm',min:1,max:7,step:.1,start:4,
    samples:[['2 µm',2],['4 µm',4],['6 µm',6]]},
  extra:{variable:'Panjang gelombang',unit:'nm',min:1100,max:1650,step:10,start:1550},
  variants:['Serat','Slab'],variantTitle:'Geometri pandu',
  tasks:[[2,1550],[4.5,1550],[3,1310],[3.8,1310],[5.2,1490],[1.5,1550],[2.9,1550],[3.5,1310],[2.1,1200],[2.4,1260]],
  model(lambda,slab){
    const cutoff=slab?Math.PI/2:2.4048255577;
    const k=2*Math.PI*NA*1000/lambda;
    return {
      expression:'V = (2πa / λ) √(n₁² − n₂²)',quantity:'V',suffix:'',
      definition:(slab?'Slab simetris. a = setengah tebal inti. Batas V = π/2 per polarisasi.':'Serat step-index. a = jari-jari inti. Batas V ≈ 2,405.')+' λ = '+lambda+' nm dan NA ≈ '+fmt(NA)+'.',
      axis:'V terhadap ukuran a (µm)',
      calculate:a=>k*a,components:[()=>cutoff],
      example:(a,v)=>'2π × '+fmt(a)+' × '+fmt(NA)+' / '+fmt(lambda/1000)+' ≈ '+fmt(v),
      insight:(a,v)=>(v<cutoff?'Satu mode spasial. ':'Lebih dari satu mode diizinkan. ')+'Batas a ≈ '+fmt(cutoff/k)+' µm pada λ ini.',
      hint:'V sebanding dengan ukuran inti a dan berbanding terbalik dengan λ.',
      scene(a,v){
        const r=5+5*a, multi=v>=cutoff;
        const core=slab?rect(22,15,100,102,soft)+rect(22,66-r,100,2*r,'#93c9c1',1):circle(72,66,54,soft)+circle(72,66,r,'#93c9c1');
        const spots=multi?circle(72,66-r*.45,r*.4,teal)+circle(72,66+r*.45,r*.4,rust):circle(72,66,.73*r,teal);
        return core+spots+path('M72 66h24v-'+r+'H72',ink,1,'3 2')+text(103,66-r*.4,'a')+
          text(148,32,multi?'Mode lebih tinggi':'Mode dasar',teal,'start')+
          rect(148,60,196,7)+rect(148,60,196*v/Math.max(7*k,cutoff),7,teal)+
          path('M'+(148+196*cutoff/Math.max(7*k,cutoff))+' 49v28',rust,2)+
          text(148,99,'V = '+fmt(v),ink,'start')+text(148,119,'Batas '+fmt(cutoff),rust,'start');
      }
    };
  }
});
