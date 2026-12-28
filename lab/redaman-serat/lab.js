'use strict';
instrument({
  main:{variable:'Jarak z',symbol:'z',unit:'km',min:0,max:100,step:1,start:50,
    samples:[['0 km',0],['50 km',50],['100 km',100]]},
  extra:{variable:'Redaman A',unit:'dB/km',min:.1,max:.35,step:.01,start:.2},
  variants:['Daya (mW)','Relatif (dB)'],variantTitle:'Skala keluaran',
  tasks:[[10,.2],[20,.2],[25,.3],[40,.25],[65,.15],[50,.2],[75,.3],[28,.25],[93,.16],[84,.32]],
  model(A,db){
    const power=z=>10*10**(-A*z/10);
    return {
      expression:db?'10 log₁₀(P / P₀) = −Az':'P(z) = P₀ e<sup>−αz</sup>',
      quantity:db?'level relatif':'daya',suffix:db?' dB':' mW',
      definition:'Daya masuk 10 mW. Redaman A = '+fmt(A)+' dB/km setara α ≈ '+fmt(A*Math.LN10/10)+' km⁻¹. Bandingkan kedua skala pada jarak yang sama.',
      axis:(db?'Level relatif (dB)':'Daya (mW)')+' terhadap jarak (km)',
      calculate:z=>db?-A*z:power(z),
      example:(z,v)=>db?'−'+fmt(A)+' × '+z+' = '+fmt(v)+' dB':'10 × 10^(−'+fmt(A*z/10)+') ≈ '+fmt(v)+' mW',
      hint:'Setiap rugi 10 dB menyisakan sepersepuluh daya sebelumnya.',
      insight:z=>'Tersisa '+fmt(power(z)*10)+'% daya awal. Setiap '+fmt(10/A)+' km, daya dibagi 10 dan level relatif turun 10 dB.',
      scene(z){
        const end=25+3.1*z;
        return rect(25,42,310,46,soft,10)+path('M25 65H335','#bdd6d5',4)+
          repeat(z,i=>rect(25+i*3.1,65-power(i)*1.7,3.3,3.4*power(i),teal,0))+
          path('M'+end+' 36v58',rust,2)+circle(end,65,5)+text(25,24,'10 mW',teal,'start')+
          text(335,24,fmt(power(z))+' mW',rust,'end')+text(25,114,z+' km',ink,'start')+
          text(335,114,'Rugi '+fmt(A*z)+' dB',ink,'end');
      }
    };
  }
});
