'use strict';
const loadControl=range('r','Hambatan beban',0,200,1,v=>v===200?'Terbuka':v+' Ω');
const light=range('sun','Cahaya',25,100,5,'%');
const voc=.8,vmp=voc*11**(-.1);
function operating({r,sun}){
 const current=v=>.2*sun*(1-(v/voc)**10);
 const power=v=>v*current(v);
 let lo=0,hi=voc;
 for(let i=0;i<40;i++){
  const mid=(lo+hi)/2;
  if(mid<current(mid)*r/1000)lo=mid;else hi=mid;
 }
 const v=r===200?voc:lo;
 return {v,current,power,fraction:power(v)/power(vmp)};
}
const optimum=s=>operating(s).fraction>=.99;
const equation=s=>{
 const {v,current,power}=operating(s);
 return 'P = VI ≈ '+fmt(v,3)+' × '+fmt(current(v))+' = '+fmt(power(v))+' mW';
};
function result(s){
 const {fraction}=operating(s);
 return fmt(fraction*100,1)+'% daya maksimum. '+(optimum(s)?'Beban cocok dengan kondisi cahaya saat ini.':'Geser titik jingga ke puncak kurva daya.');
}
function panel(s){
 const {v,current,power}=operating(s);
 const X=v=>55+510*v,Y=i=>302-9*i,Z=p=>302-15*p;
 const art=dot(46,47,17,'#e9994d')+times(8,i=>'<g transform="translate(46 47) rotate('+i*45+')">'+line('M0 -23V-29','#e9994d',3)+'</g>')+
 (s.sun<100?'<g opacity="'+(1-s.sun/100)+'">'+dot(38,54,18,'#89a6ac')+dot(59,45,24,'#89a6ac')+box(27,51,64,21,'#89a6ac',10)+'</g>':'')+
 box(106,16,98,65,dark)+times(12,i=>box(112+i%4*23,22+Math.floor(i/4)*19,19,15,sea,1))+
 line('M204 26H289M204 71H365V26H330',dark,3)+
 line(s.r===200?'M289 26l36 -16':'M289 26l5 -8 6 16 6 -16 6 16 6 -16 6 16 6 -8',fire,3)+
 label(309,60,s.r===200?'Terbuka':s.r+' Ω',dark,'middle',18)+label(497,51,fmt(v,3)+' V',dark,'end',21)+
 label(26,107,'Arus '+fmt(current(v))+' mA',sea)+label(494,107,'Daya '+fmt(power(v))+' mW',fire,'end')+
 times(5,i=>line('M55 '+Y(i*5)+'H463',rule,1)+label(43,Y(i*5)+5,i*5,sea,'end',16))+
 times(4,i=>label(475,Z(i*4)+5,i*4,fire,'start',16))+
 times(5,i=>label(X(i*.2),334,fmt(i*.2)+' V',dark,'middle',17))+
 plot(180,t=>[X(t*voc),Y(current(t*voc))],sea,3)+plot(180,t=>[X(t*voc),Z(power(t*voc))],fire,3)+
 line('M'+X(v)+' 120V302',dark,1.6,'5 5')+dot(X(v),Y(current(v)),7,sea)+marker(X(v),Z(power(v)));
 return [art,'Tegangan '+fmt(v,3)+' V, daya '+fmt(power(v))+' mW.'];
}
discover({
 initial:{r:200,sun:100},draw:panel,
 drag(x,y,s){
  const v=clamp((x-55)/510,0,.8);
  const r=1000*v/operating(s).current(v);
  return ['r',Math.min(200,r)];
 },
 steps:[
 {hint:'Geser pengatur hambatan ke kiri sampai mendekati 50 Ω.',task:'Hubungkan beban 50 Ω ke sel surya.',controls:[loadControl],touch:true,goal:s=>Math.abs(s.r-50)<=2,
 note:s=>s.r===200?'Tegangan mencapai 0,8 V tetapi arus nol. Geser hambatan untuk menutup rangkaian.':Math.abs(s.r-50)<=2?'Tegangan turun, tetapi daya naik karena arus mulai mengalir.':'Coba dekat 50 Ω. Amati arus hijau dan daya jingga.'},
 {hint:'Coba hambatan antara 33 dan 36 Ω.',task:'Ambil sedikitnya 99% daya maksimum.',controls:[loadControl],touch:true,formula:equation,goal:optimum,note:result},
 {task:'Awan menutup separuh cahaya. Capai 99% lagi.',set:{sun:50},controls:[loadControl],touch:true,goal:optimum,
 formula:equation,note:s=>optimum(s)?'Daya maksimum kini separuh semula. Hambatan optimal kira-kira dua kali lipat.':result(s),
 hint:'Arus turun separuh. Coba dua kali hambatan pada cahaya penuh.'},
 {hint:'Ketika rangkaian terputus, muatan tidak dapat mengalir.',task:'Mengapa daya nol saat beban dilepas?',set:{r:200,guess:null},
 controls:[choices('guess',[[1,'Arus nol'],[2,'Tegangan nol'],[3,'Cahaya hilang']])],goal:s=>s.guess===1,
 note:s=>s.guess===1?'Benar. Tegangan saja tidak cukup untuk menyalurkan daya.':'Lihat titik di ujung kanan. Besaran mana dalam P = VI yang menjadi nol?'},
 {task:'Sesuaikan beban dengan cahaya.',set:{r:69},controls:[loadControl,light],touch:true,formula:equation,note:result}
 ]
});
