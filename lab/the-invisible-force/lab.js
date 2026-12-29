'use strict';
const masses=[0,25,50,75,100];
const weights=choices('mass',masses.map(m=>[m,m?m+' g':'Kosong']));
const temp=range('heat','Perubahan suhu',-5,10,1,'°C');
const shift=s=>2*s.mass+10*s.heat;
const explain=s=>'Sensor bergeser '+shift(s)+' pm. Acuan bergeser '+10*s.heat+' pm. Selisihnya tetap '+2*s.mass+' pm.';
function weight(x,y,m,hidden=false){
 return box(x-14,y-53,28,14,'#38525a',4)+box(x-35,y-43,70,43,hidden?dark:sea,7)+
 label(x,y-15,hidden?'?':m+' g','white','middle',hidden?26:19);
}
function beam(s,i){
 const end=84+s.mass*.28,reading=shift(s),ref=s.heat*10;
 const X=v=>52+(v+50)*1.17;
 const curve=(v,c)=>plot(260,t=>[32+456*t,328-92*Math.exp(-(((32+456*t-X(v))/15)**2))],c,3.4);
 const art=box(24,38,32,130,mist)+times(7,j=>line('M27 '+(54+j*18)+'l24 -13','#91b9b3',2))+
 line('M56 38V168',dark,4)+line('M56 84H483','#bed5d2',2,'5 6')+
 plot(60,t=>[56+376*t,84+(end-84)*t*t*(3-t)/2],sea,11)+
 times(12,j=>line('M'+(68+j*5)+' 71v12',fire,3))+label(68,68,'FBG',fire)+
 (s.mass?weight(432,end-6,s.mass,i===2):line('M398 78V35H466V78',sea,2,'5 4')+label(432,69,'+ ',sea,'middle',26))+
 (i===0||i===4?masses.slice(1).map((m,j)=>'<g opacity="'+(m===s.mass?.28:1)+'">'+weight(99+j*80,172,m)+'</g>').join(''):label(67,154,'ΔT = '+s.heat+' °C',dark))+
 line('M26 182H494',rule)+label(30,213,'Acuan '+ref+' pm',sea)+label(490,213,'Sensor '+reading+' pm',fire,'end')+
 line('M32 328H488',rule)+curve(reading,fire)+curve(ref,sea)+
 label(260,354,'Pergeseran panjang gelombang (pm)',dark,'middle',17);
 return [art,s.mass?'Jarak kedua puncak = '+(reading-ref)+' pm':'Tanpa beban, kedua puncak berimpit.',
  'Pergeseran sensor '+reading+' pm, acuan '+ref+' pm.'];
}
let heldMass;
discover({
 initial:{mass:0,heat:0},draw:beam,
 drag(x,y,s,i,event){
  if(event==='pointerdown'){
   heldMass=y>115&&y<180&&x>=59&&x<379?25*(1+Math.floor((x-59)/80)):0;
   if(heldMass)svg.insertAdjacentHTML('beforeend','<g id="held" opacity=".85">'+weight(0,0,heldMass)+'</g>');
  }
  const held=by('held');
  if(!held)return;
  if(event==='pointerup'){
   held.remove();
   if(x>370&&y<132||y>112&&y<185&&Math.abs(x-(19+heldMass*3.2))<40)return ['mass',heldMass];
  }else held.setAttribute('transform','translate('+x+' '+(y+22)+')');
 },
 steps:[
 {hint:'Beban 50 g ada di urutan kedua. Perhatikan puncak jingga saat balok melengkung.',task:'Letakkan 50 g di ujung balok.',touch:true,controls:[weights],goal:s=>s.mass===50,
 note:s=>!s.mass?'Seret beban ke tanda + atau ketuk tombol 50 g.':s.mass===50?'Puncak jingga bergeser 100 pm. Kisi pada balok ikut meregang.':'Beban '+s.mass+' g menggeser puncak '+shift(s)+' pm. Bandingkan dengan 50 g.'},
 {hint:'Dua kali 50 g adalah 100 g.',task:'Gandakan beban. Apakah pergeserannya juga dua kali lipat?',controls:[weights],goal:s=>s.mass===100,
 formula:'Δλ = k m     (k = 2 pm/g)',note:s=>s.mass===100?'Pergeseran naik dari 100 ke 200 pm. Setiap tambahan 1 g menggeser puncak 2 pm.':'Pada 50 g, pergeseran 100 pm. Pilih 100 g untuk menguji hubungan ini.'},
 {hint:'Bagi angka sensor berwarna jingga dengan 2.',task:'Berapa massa benda misterius?',set:()=>({mass:[25,50,75][Math.floor(Math.random()*3)],guess:null}),
 controls:[choices('guess',[25,50,75].map(m=>[m,m+' g']))],goal:s=>s.guess===s.mass,formula:'m = Δλ / k',
 note:s=>s.guess===null?'Baca pergeseran puncak sensor. Setiap gram menggesernya 2 pm.':s.guess===s.mass?'Tepat. '+shift(s)+' pm dibagi 2 pm/g memberi '+s.mass+' g.':'Beban '+s.guess+' g seharusnya memberi '+2*s.guess+' pm. Coba lagi.'},
 {hint:'Kurangi angka sensor dengan 50 pm.',task:'Suhu naik 5 °C. Berapa pergeseran akibat beban saja?',set:{heat:5,guess:null},
 controls:s=>[choices('guess',[s.mass*2+50,s.mass*2,s.mass*2+100].map(v=>[v,v+' pm']))],
 goal:s=>s.guess===s.mass*2,formula:'Δλ beban = Δλ sensor − Δλ acuan',
 note:s=>s.guess===s.mass*2?'Benar. Massa tetap '+s.mass+' g. Kisi acuan membantu menghilangkan pengaruh suhu.':'Kisi acuan bebas dari tarikan balok. Kedua kisi menghangat dan bergeser 50 pm.'},
 {task:'Pisahkan efek suhu dan massa.',controls:[weights,temp],touch:true,note:explain,formula:s=>'m = ('+shift(s)+' − ('+(10*s.heat)+')) / 2 = '+s.mass+' g'}
 ]
});
