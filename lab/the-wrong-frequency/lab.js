'use strict';
const camera=range('fps','Kamera',2,30,1,'fps');
const speed=range('f','Roda',1,12,1,'putaran/s');
const playback=choices('play',[[true,'Putar'],[false,'Jeda']]);
const alias=s=>s.f-s.fps*Math.round(s.f/s.fps);
const ambiguous=s=>2*Math.abs(alias(s))===s.fps;
const direction=s=>ambiguous(s)?'Ambigu':!alias(s)?'Diam':alias(s)<0?'Mundur':'Maju';
const result=s=>ambiguous(s)?'Setengah putaran per bingkai. Kedua arah tampak sama.':
 'Kamera membaca '+Math.abs(alias(s))+' putaran/s. '+(alias(s)===s.f?'Arah dan lajunya sesuai.':alias(s)<0?'Penanda seolah bergerak ke belakang.':'Bandingkan posisi penanda di setiap bingkai.');
const equation=s=>ambiguous(s)?'Δθ = 180° per bingkai':'f tampak = '+s.f+' − '+Math.round(s.f/s.fps)+' × '+s.fps+' = '+alias(s)+' Hz';
function wheel(cx,id,color){
 return '<g transform="translate('+cx+' 158)"><g id="'+id+'">'+dot(0,0,103,dark)+dot(0,0,84,'#edf5f5')+
 times(12,j=>'<g transform="rotate('+j*30+')">'+line('M0 -18V-81','#a8c7c6',8)+line('M0 -95V-99','#799597',3)+'</g>')+
 line('M0 0V-76',color,10)+dot(0,-92,11,'white')+dot(0,-92,8,color)+dot(0,0,21,dark)+dot(0,0,9,'#abc5c4')+'</g></g>';
}
let elapsed=0,lastState;
function rotation(s){
 const frame=Math.floor(elapsed*s.fps);
 by('actual').setAttribute('transform','rotate('+360*s.f*elapsed+')');
 by('filmed').setAttribute('transform','rotate('+360*s.f*frame/s.fps+')');
}
discover({
 initial:{f:5,fps:6,play:!matchMedia('(prefers-reduced-motion: reduce)').matches},
 draw(s){
  if(s!==lastState)elapsed=0;
  lastState=s;
  const a=360*s.f/s.fps;
  return [label(133,29,'Roda asli',dark,'middle',23)+label(387,29,'Kamera',dark,'middle',23)+
   wheel(133,'actual',sea)+wheel(387,'filmed',fire)+
   label(133,290,'Maju '+s.f+' putaran/s',sea,'middle',20)+label(387,290,(s.guess===null?'?':direction(s))+' pada '+s.fps+' fps',fire,'middle',20)+
   times(7,j=>'<g transform="translate('+(68+64*j)+' 333) rotate('+j*a+')">'+dot(0,0,21,mist)+line('M0 0V-15',fire,3)+dot(0,-15,4,fire)+'</g>'),
   'Gerak ⅛ laju asli dan tujuh foto awal.'];
 },
 animate(s,dt){if(s.play||!dt){elapsed+=dt/8;rotation(s)}},
 steps:[
 {hint:'Atur kamera ke 5 fps agar satu foto diambil setiap putaran.',task:'Buat roda di kamera tampak diam.',controls:[camera,playback],goal:s=>s.fps===5,
 note:s=>s.fps===5?'Setiap foto menangkap penanda di posisi yang sama. Roda asli tetap berputar.':'Roda berputar 5 kali per detik. Coba ambil satu foto setiap putaran.'},
 {hint:'Geser satu langkah di atas 5 fps.',task:'Naikkan kamera dari 5 ke 6 fps.',controls:[camera,playback],goal:s=>s.fps===6,
 formula:equation,note:s=>s.fps===6?'Maju ⅚ putaran tampak seperti mundur ⅙ putaran setiap foto. Itulah aliasing.':result(s)},
 {hint:'Dua kali 8 adalah 16. Cari bilangan bulat pertama di atasnya.',task:'Roda kini 8 Hz. Cari fps bulat terendah yang akurat.',set:{f:8,fps:10},controls:[camera,playback],
 goal:s=>s.fps===17,formula:'fₛ > 2f',note:s=>s.fps===17?'Tepat. Pada 17 fps kamera menangkap kurang dari setengah putaran per foto.':s.fps>17?'Akurat. Turunkan lagi sampai satu langkah sebelum arah menjadi ambigu.':result(s)},
 {hint:'Dua foto yang berlawanan bisa berasal dari kedua arah.',task:'Bagaimana jika kamera tepat 16 fps?',set:{fps:16,guess:null,play:false},
 controls:[choices('guess',[[1,'Maju'],[2,'Mundur'],[3,'Ambigu']])],goal:s=>s.guess===3,
 note:s=>s.guess===3?'Benar. Setengah putaran ke kanan atau ke kiri berakhir pada posisi yang sama.':'Amati tujuh foto. Bisakah kita membedakan arah hanya dari dua posisi berlawanan?'},
 {task:'Cari gerak semu lainnya.',controls:[camera,speed,playback],formula:equation,note:result}
 ]
});
