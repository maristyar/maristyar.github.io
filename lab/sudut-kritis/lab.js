'use strict';
const rad=Math.PI/180;
instrument({
  main:{variable:'Indeks luar n₂',symbol:'n₂',unit:'',min:1,max:1.49,step:.01,start:1.33,
    samples:[['Udara',1],['Air',1.33],['Minyak',1.47]]},
  extra:{variable:'Sudut datang',unit:'°',min:10,max:85,step:1,start:50},
  tasks:[[1,45],[1.33,60],[1.47,80],[1.25,55],[1.15,50],[1.4,70],[1.08,46],[1.28,59],[1.45,75],[1.49,84]],
  model(angle){
    const incident=angle*rad,limit=1.5*Math.sin(incident);
    return {
      expression:'θ<sub>c</sub> = sin⁻¹(n₂ / n₁)',quantity:'θc',suffix:'°',
      definition:'Sinar datang dari kaca (n₁ = 1,50) pada '+angle+'° terhadap normal. Ubah indeks luar n₂. Jika sudut datang melebihi θc, seluruh cahaya dipantulkan.',
      axis:'Sudut kritis (°) terhadap indeks luar n₂',
      calculate:n=>Math.asin(n/1.5)/rad,
      example:(n,c)=>'sin⁻¹('+fmt(n)+' / 1,50) ≈ '+fmt(c)+'°',
      hint:'Naikkan indeks luar untuk memperbesar sudut kritis.',
      insight:(n,c)=>angle>c?angle+'° melebihi '+fmt(c)+'°. Terjadi pemantulan internal total.':angle===c?'Sinar bias sejajar permukaan.':angle+'° di bawah '+fmt(c)+'°. Sebagian cahaya keluar pada '+fmt(Math.asin(limit/n)/rad)+'°.',
      scene(n,c){
        const ray=(t,side,up)=>{
          const scale=Math.min(55/Math.max(.001,Math.cos(t)),156/Math.sin(t));
          return [180+side*scale*Math.sin(t),66+up*scale*Math.cos(t)];
        };
        const incoming=ray(incident,-1,1),reflected=ray(incident,1,1);
        return rect(0,66,360,65)+path('M0 66H360',ink,1)+path('M180 2V130',ink,1,'3 4')+
          path('M'+incoming+'L180 66',teal,3)+circle(...incoming,4,teal)+
          path('M180 66L'+reflected,angle>c?teal:'#85b9b5',angle>c?3:1.5)+
          (angle<=c?path('M180 66L'+ray(Math.asin(Math.min(1,limit/n)),1,-1),rust,3):'')+
          path('M180 94A28 28 0 0 1 '+(180-28*Math.sin(incident))+' '+(66+28*Math.cos(incident)),ink,1)+
          circle(180,66,3,ink)+text(10,23,'n₂ = '+fmt(n),ink,'start')+text(10,44,angle>c?'Pantul total':'Ada pembiasan',angle>c?teal:rust,'start')+
          text(10,angle>70?105:84,'n₁ = 1,50',ink,'start')+text(10,angle>70?124:103,'θᵢ = '+angle+'°',ink,'start');
      }
    };
  }
});
