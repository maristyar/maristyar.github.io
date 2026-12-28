'use strict';
instrument({
  main:{variable:'Geser cermin x',symbol:'x',unit:'nm',min:0,max:600,step:1,start:150,
    samples:[['0',0],['λ/4',150],['λ/2',300]]},
  extra:{variable:'Panjang gelombang',unit:'nm',min:400,max:800,step:10,start:600},
  tasks:[[0,600],[75,600],[100,600],[50,600],[125,500],[160,640],[225,600],[90,720],[210,560],[352,660]],
  model(lambda){
    const phase=x=>4*Math.PI*x/lambda;
    return {
      expression:'I = 2 + 2 cos(4πx / λ)',quantity:'intensitas',suffix:' u.a.',
      definition:'Dua berkas sefase masing-masing berintensitas 1. Saat cermin bergeser x, lintasan berubah 2x. Panjang gelombang λ = '+lambda+' nm.',
      axis:'Intensitas relatif terhadap pergeseran cermin (nm)',
      calculate:x=>2+2*Math.cos(phase(x)),
      example:(x,v)=>'2 + 2 cos('+fmt(4*x/lambda)+'π) ≈ '+fmt(v),
      hint:'Coba x antara 0 dan λ/4 untuk menurunkan intensitas dari 4 ke 0.',
      insight:(x,v)=>v<.00001?'Gelap. Kedua medan berlawanan fase. Daya keluar melalui port lain.':v>3.99999?'Terang maksimum. Medan sefase kembali setiap cermin bergeser '+fmt(lambda/2)+' nm.':'Beda fase '+fmt(4*x/lambda)+'π. Geser cermin sejauh λ/4 untuk menukar puncak dan lembah.',
      scene(x,v){
        const end=164+x/20;
        const wave=(offset,y,c)=>path('M'+repeat(91,i=>(225+i*1.4)+' '+(y-13*Math.sin(i*Math.PI/22.5+offset))+' '),c,2);
        return rect(6,56,38,18,ink)+path('M44 65H'+end+'M101 65V12',teal,3)+
          path('M105 12V69H'+end,rust,1.6)+path('M82 12h42M'+end+' 44v42',ink,5)+
          path('M88 80l29 -29',ink,3)+path('M103 70v42',teal,1+v)+rect(80,109,46,14,ink)+
          text(13,46,'Laser',teal,'start')+text(12,121,'Detektor',ink,'start')+
          text(158,31,fmt(x)+' nm')+wave(0,35,teal)+wave(phase(x),35,rust)+
          rect(225,67,125,45,'#153c43',6)+'<g opacity="'+v/4+'">'+circle(287,89,17,'#7ee6d7')+circle(287,89,9,'white')+'</g>'+
          text(288,129,'I = '+fmt(v));
      }
    };
  }
});
