// Run from the site root with Node and sharp. All coordinates are in SVG user units.
'use strict';
const fs=require('node:fs'),sharp=require('sharp');
const source=JSON.parse(require('node:child_process').execFileSync('python',['tools/measurements.py'],{maxBuffer:24*1024*1024,encoding:'utf8'}));
const folders=['algoritma-super-cepat-fourier-transform','analisis-spektrum-frekuensi-dengan-fourier-transform','diplexer-directional-coupler','floating-pv','matematika-di-balik-deep-learning'].map(d=>'artikel/'+d+'/');
const T='#006b68',R='#ac432a',K='#102c39',M='#48616b',L='#d6e3e3',P='#e7f2f1',W='white';
const {sin,cos,PI,abs,round,hypot}=Math,tau=2*PI,seq=(n,fn=i=>i)=>Array.from({length:n},(_,i)=>fn(i)),fmt=n=>String(+n.toFixed(3)).replace('.',','),u=n=>+n.toFixed(2);
const font=fs.readFileSync('assets/fonts/ibm-plex-sans-latin-wght-normal.woff2','base64');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
let out='',figures=new Map();
function txt(x,y,s,c=K,size=19,a='middle',b=450){out+='<text x="'+u(x)+'" y="'+u(y)+'" fill="'+c+'" font-size="'+size+'" font-weight="'+b+'" text-anchor="'+a+'">'+esc(s)+'</text>'}
function label(x,y,s,c=K){txt(x,y,s,c,21,'start',600)}
function path(d,c=T,w=3,dash='',fill='none'){out+='<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" stroke-linejoin="round" stroke-linecap="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'}
function line(x,y,a,b,c=L,w=1.5,d=''){path('M'+u(x)+' '+u(y)+'L'+u(a)+' '+u(b),c,w,d)}
function box(x,y,w,h,c=P,r=0){out+='<rect x="'+u(x)+'" y="'+u(y)+'" width="'+u(w)+'" height="'+u(h)+'" rx="'+r+'" fill="'+c+'"/>'}
function point(x,y,c=T,r=5){out+='<circle cx="'+u(x)+'" cy="'+u(y)+'" r="'+r+'" fill="'+c+'"/>'}
function poly(ps,c=T,w=3,d=''){path('M'+ps.map(([x,y])=>u(x)+' '+u(y)).join('L'),c,w,d)}
function key(x,y,s,c,d=''){line(x,y-6,x+30,y-6,c,3,d);txt(x+40,y,s,c,18,'start',550)}
function axis(x,y,w,h,xs,ys,xt=fmt,yt=fmt){
 const X=t=>x+w*(t-xs[0])/(xs.at(-1)-xs[0]),Y=t=>y+h*(ys.at(-1)-t)/(ys.at(-1)-ys[0]);
 ys.forEach(t=>{line(x,Y(t),x+w,Y(t),t===0?M:L,t===0?1.6:1);txt(x-13,Y(t)+6,yt(t),M,17,'end')});
 xs.forEach(t=>{line(X(t),y+h,X(t),y+h+5,M);txt(X(t),y+h+26,xt(t),M,17)});
 function curve(f,c=T,sw=3,dash='',n=640){poly(seq(n+1,i=>{let v=xs[0]+(xs.at(-1)-xs[0])*i/n;return [X(v),Y(f(v))]}),c,sw,dash)}
 return {X,Y,curve}
}
function save(i,n,h,title,source=false,w=800){
 const name=typeof n==='number'?'gambar-'+n:n;
 const file=folders[i]+name;
 figures.set(file,{w,h,source,title});
 fs.writeFileSync(file+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" lang="id"><title>'+esc(title)+'</title><style>@font-face{font-family:Plex;src:url(data:font/woff2;base64,'+font+') format("woff2");font-weight:100 700}text{font-family:Plex,sans-serif;font-variant-numeric:tabular-nums}</style><rect width="100%" height="100%" fill="white"/>'+out+'</svg>\n');out=''
}
function fourier(){
 const t=seq(5),pi=i=>['0','π','2π','3π','4π'][i],sq=[[0,1],[1,1],[1,-1],[2,-1],[2,1],[3,1],[3,-1],[4,-1]];
 label(34,43,'Sinyal gabungan');label(462,43,'Komponen frekuensi');
 const wave=(x,i)=>[1,.6,.35][i]*sin(tau*x*[2,5,11][i]);
 line(32,189,333,189,L);
 poly(seq(480,i=>[32+301*i/480,189-58*(wave(i/480,0)+wave(i/480,1)+wave(i/480,2))]),K);
 line(360,189,428,189,M,2);path('M418 181L428 189L418 197',M,2);txt(394,173,'DFT',M,17);
 [T,R,K].forEach((c,j)=>{let y=104+j*88;line(462,y,760,y,L);poly(seq(480,i=>[462+298*i/480,y-32*wave(i/480,j)]),c,2.6);txt(462,y+42,[2,5,11][j]+' Hz',c,17,'start',600)});
 txt(184,319,'Waktu  0–1 s',M);save(1,1,350,'Tiga frekuensi dalam satu sinyal');
 for(let n of [2,3,4,5]){
 const titles=['Gelombang kotak','Deret Fourier gelombang kotak','Deret Fourier untuk f(x) = x','Kosinus teredam'];
 label(34,40,titles[n-2]);
 let xs=n===5?[-30,-20,-10,0,10,20,30]:n===4?[-1,-.5,0,.5,1]:t;
 let {X,Y,curve}=axis(76,103,676,242,xs,n===5?[0,.1,.2,.3,.4,.5]:n===4?[-4,-2,0,2,4]:[-1.5,-1,-.5,0,.5,1,1.5],n===4?v=>['−π','−π/2','0','π/2','π'][2*v+2]:n===5?fmt:pi);
 if(n<=3)poly(sq.map(([x,y])=>[X(x),Y(y)]),n===2?T:M,n===2?3.5:2,n===3?'6 6':'');
 if(n===2){key(34,76,'Amplitudo ±1',T);txt(748,76,'Periode 2π',M,18,'end')}
 if(n===3||n===4){
 if(n===4)curve(x=>PI*x,M,1.8,'6 6');
 key(34,76,n===3?'Gelombang kotak':'f(x) = x',M,'6 6');
 (n===3?[3,5,10,25,50]:[5,10,50]).forEach((N,i,all)=>{
 const c=[R,'#be744f','#6a9194',K,T][i===all.length-1?4:i];
 key(244+i*106,76,'N = '+N,c);
 curve(x=>seq(N,j=>{let k=n===3?2*j+1:j+1;return (n===3?4:2*(-1)**j)*sin(k*x*PI)/((n===3?PI:1)*k)}).reduce((a,b)=>a+b),c,i===all.length-1?2.5:1.6,'',1800)
 })}
 if(n===5){
 key(34,76,'Magnitudo |X(f)|',T);
 for(let f of [-10,10]){line(X(f),Y(0),X(f),Y(.5),R,2,'5 6');txt(X(f),78,fmt(f)+' Hz',R,17)}
 curve(f=>hypot(1,tau*f)/(hypot(1,tau*(f-10))*hypot(1,tau*(f+10))),T,3,'',1800)}
 txt(414,408,n===5?'Frekuensi (Hz)':n===4?'x':'Waktu (s)',M);
 save(1,n,434,titles[n-2])
 }
 for(let n=6;n<=12;n++){
 let N=n>=10?4:8,one=n===9||n===12,fn=N===8?sin:cos;
 if(n===6||n===10){
 label(34,40,(N===8?'Sinus':'Kosinus')+' 1 Hz');key(230,40,'Sinyal kontinu',T);key(455,40,N+' sampel per detik',R);
 let {X,Y,curve}=axis(74,89,680,248,[0,.25,.5,.75,1,1.25,1.5],[-1.25,-1,-.5,0,.5,1,1.25],fmt,v=>abs(v)>1?'':fmt(v));
 curve(x=>fn(tau*x),T,2.6,'7 5');
 seq(N,i=>{let x=X(i/N),v=fn(tau*i/N),y=Y(v);line(x,Y(0),x,y,R,2.5);point(x,y,R);txt(x,y+(v<-.1?25:-14),fmt(+v.toFixed(2)),R,17)});
 txt(414,404,'Waktu (s)',M)
 }else{
 label(34,41,n===7?'Magnitudo DFT':(one?'Spektrum satu sisi':'Spektrum dua sisi')+' untuk '+(N===8?'sinus':'kosinus'));
 key(525,41,'Amplitudo',T);
 let {X,Y}=axis(75,97,668,238,seq(one?N/2+1:N),seq(6,i=>i*(one?.2:.1)));
 if(n!==7){let x=X(N/2);line(x,Y(0),x,91,R,1.7,'5 5');txt(x-8,83,'Nyquist',R,17,'end')}
 seq(one?N/2+1:N,i=>{let v=i===1||i===N-1?(one?1:.5):0;line(X(i),Y(0),X(i),Y(v),T,3);point(X(i),Y(v),T,v?7:4);if(v)txt(X(i),Y(v)-14,fmt(v),T,18)});
 txt(410,402,'Frekuensi (Hz)',M)
 }
 save(1,n,430,'Sampel dan spektrum frekuensi')
 }
}

function fft(){
 const order=[0,4,2,6,1,5,3,7],pos=(n,j)=>400+91*(j-(n-1)/2)*8/n;
 for(let s=0;s<4;s++){
 const n=2**s,y=49+s*98;
 seq(n,j=>{let x=pos(n,j),w=[310,182,124,58][s],c=s===0?K:j%2?R:T;
 if(s)line(pos(n/2,Math.floor(j/2)),y-75,x,y-22,M,1.6);
 box(x-w/2,y-22,w,44,s===3?c:s===0?K:j%2?'#f9ece7':P,8);
 txt(x,y+7,seq(8/n,k=>order[j]*n/8+k*n).join('   '),s===0||s===3?W:c,21,'middle',600)
 })}
 save(0,1,390,'Urutan pembagian indeks genap dan ganjil');
 label(28,40,'Masukan');label(260,40,'DFT 4 titik');label(565,40,'Keluaran');
 const row=i=>91+i*48+(i>3?24:0);
 for(let j=0;j<2;j++){
 let c=j?R:T,y=row(4*j);
 box(120,y-20,115,184,j?'#f9ece7':P,8);txt(177,y+67,'DFT',c,21,'middle',600);txt(177,y+93,j?'Ganjil':'Genap',c);
 for(let i=0;i<4;i++){
 let k=4*j+i,r=row(k);
 txt(52,r+6,'x['+(i*2+j)+']',c);line(82,r,120,r,c,2);line(235,r,270,r,c,2);
 txt(303,r+6,(j?'H':'G')+'['+i+']',c);line(337,r,566,r,c,2);
 line(387,r,535,row(k+(j?-4:4)),c,1.8);point(387,r,c,4);point(535,r,K,4);
 txt(581,r+6,'X['+k+']',K,19,'start',600);txt(652,r+6,j?'−':'+',c);txt(710,r+6,'W₈'+['⁰','¹','²','³'][i],c)
 }}
 txt(400,516,'X[k] = G[k] + W₈ᵏ H[k]  X[k + 4] = G[k] − W₈ᵏ H[k]',K,20);
 save(0,2,546,'Kupu-kupu FFT untuk dua kelompok DFT');
 const cols=[83,282,506,713],ys=i=>95+i*54;
 const vals=[order.map(i=>fmt(+sin(tau*i/8).toFixed(2))),[0,0,0,2,0,'1,41',0,'1,41'],[0,'−2i',0,'2i',0,'1,41 − 1,41i',0,'1,41 + 1,41i'],[0,'−4i',0,0,0,0,0,'4i']];
 cols.forEach((x,j)=>{
 let c=[K,T,R,K][j];
 txt(x,43,['Sampel','2 titik','4 titik','8 titik'][j],c,21,'middle',600);
 seq(8,i=>{
 let y=ys(i);
 if(j){let a=cols[j-1]+(j===1?64:70),b=x-70;
 line(a,y,b,y,M,1.6);line(a,y,b,ys(i^(1<<(j-1))),c,1.8);point(a,y,c,3);point(b,y,c,3)}
 box(x-(j?70:64),y-19,j?140:128,38,[P,P,'#f9ece7',K][j],6);
 txt(x,y+6,(j===0?'x['+order[i]+'] = ':j===3?'X['+i+'] = ':'')+vals[j][i],j===3?W:c,18,'middle',550)
 })});
 save(0,3,515,'FFT delapan titik, dari masukan hingga keluaran');
 const A=x=>3*sin(tau*x),B=x=>sin(20*tau*x),C=x=>.5*sin(10*tau*x);
 for(let n of [4,6]){
 const panels=n===4?[[A,3,'1 Hz',T],[B,1,'20 Hz',R],[C,.5,'10 Hz',M],[x=>A(x)+B(x)+C(x),5,'Gabungan',K]]:[[x=>A(x)+C(x),4,'Sebelum penyaringan (1 Hz dan 10 Hz)',K],[x=>A(x)+C(x),4,'Setelah penyaringan (di bawah 20 Hz)',T]];
 panels.forEach(([f,v,s,c],i)=>{let y=40+165*i;label(36,y,s,c);
 axis(74,y+18,675,88,[0,.5,1,1.5,2],[-v,0,v]).curve(f,c,2.4,'',1100)});
 txt(412,165*panels.length+25,'Waktu (s)',M);
 save(0,n,165*panels.length+52,'Amplitudo sinyal terhadap waktu')
 }
 label(35,43,'Spektrum amplitudo');let {X,Y}=axis(67,91,674,242,[0,10,20,30,40,50,60,70,80,90,100],[0,.5,1,1.5,2,2.5,3]);
 for(let [f,a,c] of [[1,3,T],[10,.5,M],[20,1,R]]){line(X(f),Y(0),X(f),Y(a),c,3);point(X(f),Y(a),c);txt(X(f)+10,Y(a)-9,f+' Hz',c,18,'start')}
 txt(405,395,'Frekuensi (Hz)',M);save(0,5,420,'Spektrum tiga frekuensi');
}
async function pixels(i,name){
 const {data,info:{width:w,height:h}}=await sharp(folders[i]+name+'.png').removeAlpha().raw().toBuffer({resolveWithObject:true});
 return (x,y)=>data.readUIntBE(3*(round(x)+w*round(y)),3)
}
async function digits(){
 for(let n of [1,3,4,5,6,7]){
 let at=await pixels(4,'gambar-'+n);
 box(40,40,336,336,P);
 seq(28,i=>seq(28,j=>{
 let v=at(37+(i+.5)*370/28,10+(j+.5)*370/28)&255;
 if(v)box(40+i*12,40+j*12,12,12,'rgb('+[231,242,241].map((a,k)=>round(a+([0,107,104][k]-a)*v/255)).join(',')+')')
 }));
 for(let j=0;j<=28;j++){let x=40+12*j;line(x,40,x,376,W,.55);line(40,x,376,x,W,.55)}
 for(let j=0;j<28;j+=5){txt(46+12*j,28,j,M,14);txt(28,51+12*j,j,M,14,'end')}
 save(4,n,403,'Intensitas piksel pada kisi 28 × 28',true,404)
 }
 const xx=[142,400,669],yy=i=>87+42*i;
 for(let k=0;k<2;k++)seq(10,i=>seq(10,j=>line(xx[k],yy(i),xx[k+1],yy(j),'#cbdcdc',1)));
 xx.forEach((x,k)=>{
 const c=[T,K,R][k];
 txt(x,37,['Masukan','Tersembunyi','Keluaran'][k],c,21,'middle',600);
 seq(10,i=>{let y=yy(i);
 if(!k)txt(x-34,y+6,'x['+([0,1,2,3,4,5,6,'…',782,783][i])+']',M,17,'end');
 point(x,y,c,17);txt(x,y+6,k===2?i:k===1?'h':i===7?'…':'x',W,17);
 if(k===2)txt(x+30,y+6,'p('+i+')',R,17,'start')
 });txt(x,531,['784 piksel','10 neuron','10 kelas'][k],c,19)
 });
 save(4,2,561,'Jaringan saraf dengan satu lapisan tersembunyi')
}

async function solar(){
 label(34,42,'Pelepasan panas U (W/m²K)');
 let a=axis(78,145,665,240,seq(6),[15,20,25,30,35,40,45,50]);
 [[T,'Orlando',''],[R,'Altamonte','7 4'],[K,'Cocoa','2 5'],[M,'Nysted','12 5']].forEach(([c,n,d],i)=>{
 const [v,b,m]=source.wind[i]||[null,22.6,4.9];
 key(36+185*i,86,n,c,d);a.curve(t=>b+m*t,c,3,d,5);
 if(v){point(a.X(v),a.Y(b+m*v),c,6);txt(36+185*i,114,fmt(v)+' m/s',c,17,'start')}
 });
 txt(407,449,'Kecepatan angin (m/s)',M);save(3,'angin',476,'Pelepasan panas terhadap kecepatan angin');
 label(32,43,'Selisih terhadap panel darat di Cocoa (°C)');
 key(35,86,'Orlando',T);key(225,86,'Altamonte',R);
 const S=v=>590+470*v;
 line(S(0),111,S(0),352,M,1.5);
 ['Rata-rata biasa','Rata-rata tertimbang','Kenaikan di atas suhu udara'].forEach((name,i)=>{
 const y=146+i*80;
 txt(28,y+6,name,K,18,'start');
 source.temperature.forEach((row,j)=>{
 const v=row[[0,2,1][i]],c=j?R:T,h=y-21+24*j;
 box(Math.min(S(0),S(v)),h,abs(v)*470,18,c,2);
 txt(S(v)+(v>0?9:-9),h+15,(v>0?'+':'')+fmt(v),c,17,v>0?'start':'end',600);
 })
 });
 txt(570,385,'Lebih rendah',M,17,'end');txt(610,385,'Lebih tinggi',M,17,'start');
 save(3,'suhu',413,'Suhu modul terapung terhadap panel darat di Cocoa',true);
 label(34,43,'Nilai relatif terhadap 25 °C');
 let X=t=>83+659*(t-15)/60;
 box(X(35),119,X(47.5)-X(35),245,'#f9ece7');txt(X(41),348,'IWAT Cirata',R,16);
 let b=axis(83,119,659,245,[15,25,35,45,55,65,75],[.8,.85,.9,.95,1,1.05]);
 [[.0032,T,'Daya maksimum',''],[.00289,R,'Tegangan terbuka','8 6'],[.0009,K,'Faktor pengisian','2 5']].forEach(([m,c,s,d],i)=>{
 key(38+i*246,83,s,c,d);
 let ps=seq(13,k=>[X(15+5*k),b.Y(1-m*(5*k-10))]);poly(ps,c,3,d);ps.forEach(p=>point(...p,c,4))
 });
 txt(410,429,'Suhu sel (°C)',M);save(3,'daya',453,'Pengaruh suhu terhadap kinerja sel silikon',true);
 [329,982].forEach((cx,j)=>{
 let x=204+j*392,y=224,c=j?R:T;
 txt(x,38,j?'Sutami':'Cirata',c,23,'middle',600);
 seq(8,i=>{
 const angle=tau*i/8,r=source.rose[j][i]*2.8;
 const coord=(a,r)=>[x+r*sin(a),y-r*cos(a)].map(u).join(' ');
 path('M'+x+' '+y+'L'+coord(angle-.38,r)+'A'+r+' '+r+' 0 0 1 '+coord(angle+.38,r)+'Z',W,1,'',c);
 txt(x+164*sin(angle),y-164*cos(angle)+6,['U','TL','T','TG','S','BD','B','BL'][i],K,18)
 });
 for(let r=28;r<=140;r+=28)out+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="#a1baba" stroke-dasharray="3 4"/>';
 txt(x,431,j?'Tenggara 47,1%':'Timur 28,4%, timur laut 23,4%',c,20,'middle',600)
 });
 txt(400,474,'Setiap lingkaran mewakili 10 poin persentase.',M,17);save(3,'arah',501,'Frekuensi arah angin di dua waduk',true);
 key(45,42,'Cirata',T);key(238,42,'Sutami',R);txt(747,42,'Selisih energi DC (%)',K,19,'end');
 const data=fs.readFileSync(folders[3]+'angin.js','utf8');
 line(499,65,499,583,M);
 [...data.matchAll(/\['([^']+)', ([-.\d]+), ([-.\d]+)\]/g)].forEach(([,s,a,b],i)=>{
 const ix=[6,5,4,2,3,7,8,9,1][i];
 if(+a!==source.energy[0][ix]||+b!==source.energy[1][ix])throw Error('Energy data mismatch '+s);
 let y=86+i*58;
 txt(22,y+6,s.replace('Singapura, pelampung tertutup ','Singapura, tertutup ').replace('Darat PVsyst, pemasangan rapat','PVsyst, rapat'),K,17,'start');
 [a,b].forEach((v,j)=>{let w=Number(v)*62,c=j?R:T;box(499+Math.min(w,0),y-14+j*16,abs(w),13,c);txt(499+w+(w<0?-6:6),y-2+j*16,fmt(+v),c,15,w<0?'end':'start')})
 });
 save(3,'energi',603,'Energi spesifik dibandingkan dengan panel darat')
}

function optics(){
 label(32,45,'Diplexer silika');txt(740,45,'Panjang total 7.109 µm',M,19,'end');
 [[72,118,'500'],[118,255,'1.500'],[255,539,'3.109'],[539,676,'1.500'],[676,722,'500']].forEach(([x,z,s])=>{
 line(x,110,z,110,M);line(x,103,x,117,M);line(z,103,z,117,M);
 txt((x+z)/2,91,s,M,17);if(x<676)line(x,132,x,327,L,1,'5 5')
 });txt(733,91,'µm',M,17,'start');
 for(let j of [-1,1]){
 const y=226+j*72,k=226+j*19,c=j===1?T:R;
 const bend=seq(101,i=>[118+137*i/100,y+(k-y)*(1-cos(PI*i/100))/2]);
 poly([[72,y],...bend,...bend.map(([x,v])=>[794-x,v]).reverse(),[722,y]],K,15);
 line(681,y,741,y,c,4);path('M737 '+(y-8)+'L749 '+y+'L737 '+(y+8),c,3,'',c);
 txt(721,y+(j<0?32:-45),j===1?'BAR':'CROSS',c,18,'middle',600);
 txt(721,y+(j<0?53:-24),j===1?'1310 nm':'1550 nm',c,17)
 }
 line(23,298,62,298,K,3);path('M53 290L64 298L53 306',K,3);txt(32,349,'Masukan',K,18,'start');
 txt(397,173,'Bagian sejajar',T,20,'middle',600);txt(397,289,'Celah 4,12 µm',K);txt(397,319,'Lebar inti 5 µm',M,18);
 save(2,'geometri',389,'Geometri diplexer silika');
 label(34,44,'Selisih panjang kopling (µm)');key(508,44,'Acuan '+fmt(+source.target.toFixed(2))+' µm',R,'6 4');
 let a=axis(90,84,645,266,[3.5,3.75,4,4.25,4.5,4.75],[-250,-200,-150,-100,-50,0,50,100,150,200]);
 line(90,a.Y(source.target),735,a.Y(source.target),R,2,'6 4');
 let pts=source.sweep.filter(([g])=>g>=3.5&&g<=4.75).map(([g,x,y])=>[a.X(g),a.Y(2*x-3*y)]);
 poly(pts.slice(2,4),T,3);pts.forEach(p=>point(...p,K,6));point(a.X(source.gap),a.Y(source.target),R,8);point(a.X(source.gap),a.Y(source.target),W,4);
 txt(435,286,fmt(source.gap)+' µm',R,19,'start',600);txt(410,420,'Celah antarinti (µm)',M);
 save(2,'koreksi',445,'Interpolasi panjang kopling');
 label(32,40,'Rasio ekstingsi (dB)');key(538,40,'Target 15 dB',M,'5 5');
 [source.spectrum.slice(0,7),source.spectrum.slice(7)].forEach((arr,j)=>{
 let x=60+391*j,c=j?R:T;
 label(x,92,j?'1550 nm, CROSS':'1310 nm, BAR',c);
 let {X,Y}=axis(x,126,293,216,seq(7),[0,10,20,30,40],i=>(j?1520:1280)+10*i);
 line(x,Y(15),x+293,Y(15),M,2,'5 5');
 let pts=arr.map((v,i)=>[X(i),Y(v)]);poly(pts,c);
 pts.forEach(([x,y],i)=>{point(x,y,c);txt(x,y-13,fmt(+arr[i].toFixed(1)),c,16)})
 });
 txt(400,409,'Panjang gelombang (nm)',M);
 save(2,'spektrum',438,'Spektrum rasio ekstingsi',true);
 label(32,42,'Rasio ekstingsi (dB)');key(408,42,'1310 nm',T);key(586,42,'1550 nm',R,'7 5');
 const start=217;
 line(start+195,94,start+195,440,M,1.5,'5 5');txt(start+195,82,'Target 15 dB',M,16);
 source.tolerance.forEach((values,i)=>{
 let y=124+i*71;
 txt(32,y+6,['Nominal','Celah −0,2 µm','Celah +0,2 µm','Lebar −0,2 µm','Lebar +0,2 µm'][i],K,19,'start');
 values.forEach((v,j)=>{let x=start+v*13,b=y-12+j*24,c=j?R:T;
 line(start,b,x,b,c,2.6,j?'7 5':'');if(j)box(x-5,b-5,10,10,c);else point(x,b,c,5);
 txt(v<15?431:x+12,b+6,v.toFixed(2).replace('.',','),c,17,'start',600)})
 });
 line(start,449,start+520,449,M);seq(5,i=>txt(start+i*130,476,i*10,M,17));
 save(2,'toleransi',503,'Toleransi ukuran diplexer')
}
async function coupling(){
 for(let i=0;i<6;i++){
 let j=i%2,k=Math.floor(i/2),c=j?R:T;
 let x=62+389*j,y=133+(k===1?272:0),er=fmt(+source.er[i].toFixed(2));
 if(i===0||i===4){key(33,39,'BAR',K);key(156,39,'CROSS',K,'7 5');box(314,23,23,18,P);txt(348,39,'Bagian sejajar',M,18,'start');txt(746,39,'Daya ternormalisasi',K,18,'end')}
 label(x,y-33,(j?'1550':'1310')+' nm, '+['awal','final','3D'][k]+', '+er+' dB',c);
 let lenMM=k===0?7.862:7.109;
 box(x+294*2/lenMM,y,294*(lenMM-4)/lenMM,160,P);
 let {Y}=axis(x,y,294,160,[0,2,4,6,lenMM],[0,.25,.5,.75,1],v=>v===lenMM?'':v);
 function draw(index,faint){
 for(let b of [0,1])poly(source.power[index].map(row=>[x+294*row[0]/(1000*lenMM),Y(row[b+1])]),faint?'#90a6ac':c,faint?1.6:2.8,b?'6 5':'')
 }
 if(k===2)draw(2+j,true);
 draw(i,false);
 if(i===3||i===5){txt(400,y+228,'Jarak rambat z (mm)',M);save(2,i===3?'kopling':'daya-3d',y+253,'Perpindahan daya pada kedua port',true)}
 }
}

// Scientific colour scale: recover intensity from the source legend, then draw
// isobands, keeping the original files available for detailed inspection.
const palette=['#102c39','#125153','#007572','#43968a','#80b8a4','#c3d8b9','#f7e5be','#e29567','#ac432a'];
function ramp(v){
 const i=Math.min(7,Math.floor(v*8)),a=parseInt(palette[i].slice(1),16),b=parseInt(palette[i+1].slice(1),16);
 return 'rgb('+[16,8,0].map(k=>round((a>>k&255)*(1-v*8+i)+(b>>k&255)*(v*8-i))).join(',')+')'
}
function field(at,left,top,width,height,X,Y,Wd,Ht,ny){
 const nx=Math.round(Wd*ny/Ht),grid=Array.from({length:ny},(_,j)=>Float32Array.from(seq(nx,i=>{
 let rgb=at(left+width*i/(nx-1),top+height*j/(ny-1)),r=rgb>>16,g=rgb>>8&255,b=rgb&255;
 if(Math.min(r,b)>20)return 0;
 return Math.max(0,Math.min(1,(b>=250?g-33:r>=250?987-g:510+r-b-33)/954))
 })));
 contours(grid,X,Y,Wd,Ht)
}
function contours(grid,X,Y,Wd,Ht){
 box(X,Y,Wd,Ht,K);
 // A zero border closes contours at the outer samples without drawing across the field.
 const edge=Array(grid[0].length+2).fill(0);
 grid=[edge,...grid.map(row=>[0,...row,0]),edge];
 const ny=grid.length,nx=grid[0].length;
 const bounded=(v,n)=>Math.max(0,Math.min(1,(v-1)/(n-3)));
 // Trace the boundaries of each superlevel set on a triangulated grid.
 const id=(i,j)=>j*nx+i;
 for(let l=1;l<=36;l++){
 const z=l/36,edges=new Map(),nodes=new Map();
 function cut(i,j,k,h){
 let a=id(i,j),b=id(k,h),key=Math.min(a,b)*nx*ny+Math.max(a,b),p=grid[j][i],q=grid[h][k],t=(z-p)/(q-p);
 if(!nodes.has(key))nodes.set(key,[i+t*(k-i),j+t*(h-j)]);
 return key
 }
 function add(a,b){for(const [p,q] of [[a,b],[b,a]]){if(!edges.has(p))edges.set(p,[]);edges.get(p).push(q)}}
 for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
 let a=grid[y][x]>=z,b=grid[y][x+1]>=z,c=grid[y+1][x+1]>=z,d=grid[y+1][x]>=z;
 if(a===b&&b===c&&c===d)continue;
 let cuts=[];
 if(a!==b)cuts.push(cut(x,y,x+1,y));
 if(b!==c)cuts.push(cut(x+1,y,x+1,y+1));
 if(c!==d)cuts.push(cut(x+1,y+1,x,y+1));
 if(d!==a)cuts.push(cut(x,y+1,x,y));
 add(cuts[0],cuts[1]);if(cuts.length===4)add(cuts[2],cuts[3])
 }
 let shape='';
 function trace(key){
 let ps=[];
 while(edges.has(key)){
 let steps=edges.get(key);edges.delete(key);ps.push(nodes.get(key));key=steps.find(v=>edges.has(v))
 }
 if(ps.length<3)return;
 shape+='M'+ps.filter((p,i)=>i===0||i===ps.length-1||i%2===0||p[0]<=1||p[0]>=nx-2||p[1]<=1||p[1]>=ny-2).map(([a,b])=>u(X+Wd*bounded(a,nx))+' '+u(Y+Ht*bounded(b,ny))).join('L')+'Z'
 }
 for(let [k,v] of edges)if(v.length===1)trace(k);
 for(let k of edges.keys())trace(k);
 if(shape)out+='<path d="'+shape+'" fill-rule="evenodd" fill="'+ramp(z)+'"/>'
 }
}
function scale(y){
 txt(39,y+6,'Intensitas relatif',M,17,'start');
 seq(100,i=>box(232+i*4.9,y-10,5,14,ramp(i/99)));
 for(let j=0;j<=4;j++)txt(232+122.5*j,y+28,fmt(j/4),M,16)
}
async function fields(){
 for(let n of ['medan-2d','medan-3d']){
 const at=n==='medan-2d'?await pixels(2,n):null;
 for(let i of [0,1]){
 let y=75+i*264;
 label(40,y-31,(i?'1550':'1310')+' nm, '+(n==='medan-2d'?'2D':'3D'),i?R:T);
 txt(750,y-31,at?'y (µm)':'x (µm)',M,17,'end');
 if(at)field(at,176,94+454*i,1405,325,74,y,680,158,111);
 else contours(source.xz[i],74,y,680,158);
 for(let j of [-20,0,20])txt(62,y+85-j*158/48,fmt(j),M,16,'end');
 for(let j=0;j<=7;j++)txt(74+j*680/7.109,y+181,j,M,16)
 }
 txt(410,561,'Jarak rambat z (mm)',M);scale(604);
 save(2,n,655,'Intensitas medan di sepanjang pandu',true)
 }
 txt(32,49,'z (µm)',M,18,'start');
 for(let j=0;j<2;j++){
 let x=145+318*j;
 txt(x+141,49,j?'1550 nm':'1310 nm',j?R:T,22,'middle',600);
 source.sections[j].forEach(({z,bar,field},i)=>{
 let y=80+i*123;
 if(!j)txt(32,y+44,z,M,19,'start',600);
 contours(field,x,y,282,74);
 let delta=(z===1250||z===5859?9.78:z>=2000&&z<=5109?4.56:15)*282/50;
 for(let dx of [-delta,delta])path('M'+u(x+141+dx-14.1)+' '+(y+23.1)+'h28.2v28.4h-28.2Z',W,1,'3 3');
 const p=round(bar*10)/10;
 txt(x+141,y+98,'BAR '+fmt(p)+'%, CROSS '+fmt(100-p)+'%',K,17)
 })
 }
 scale(1204);save(2,'penampang',1256,'Penampang medan dan distribusi daya',true)
}
function update(){
 for(let dir of folders){
 const file=dir+'index.html';
 let s=fs.readFileSync(file,'utf8').replace(/<figure\b[^>]*>[\s\S]*?<\/figure>/g,fig=>{
 const m=fig.match(/<img [^>]*src="([^"/]+)\.(?:webp|png|svg)"[^>]*>/);
 if(!m)return fig;
 const n=m[1],f=figures.get(dir+n);if(!f)throw Error(dir+n);
 let alt=m[0].match(/alt="([^"]*)"/)[1];
 let caption=fig.match(/<figcaption>[\s\S]*?<\/figcaption>/)?.[0]||'<figcaption>'+alt+'</figcaption>';
 const descriptions={
 suhu:'Selisih suhu modul terapung terhadap panel darat di Cocoa. Pembobotan berdasarkan iradiansi mengubah tanda selisih di Altamonte.',
 arah:'Frekuensi arah angin di Cirata dan Sutami saat iradiansi melebihi 400 W/m², berdasarkan NASA POWER.',
 kopling:'Daya BAR (garis utuh) dan CROSS (garis putus-putus) pada desain awal dan final. Arsiran menandai bagian sejajar. Kurva mengikuti titik monitor S2 dan S3.',
 penampang:'Sembilan penampang medan 3D. Kotak putus-putus menunjukkan inti 5 × 5 µm. Persentase menunjukkan bagian intensitas di masing-masing sisi penampang. Sampel tepat di garis tengah dibagi rata.',
 'medan-3d':'Irisan medan 3D dari OptiBPM. Intensitas dihitung dari kuadrat amplitudo dan dinormalisasi terhadap puncak masukan tiap panjang gelombang. Warna paling pekat pada ujung merah skala mewakili nilai 1 atau lebih.',
 'medan-2d':'Distribusi intensitas 2D yang direkonstruksi dari skala warna gambar simulasi asli. Jalur utama pada keluaran berada di bawah untuk 1310 nm dan di atas untuk 1550 nm.'
 };
 if(descriptions[n]){alt=descriptions[n];caption='<figcaption>'+alt+'</figcaption>'}
 const showOriginal=n==='medan-2d'||n==='suhu'||(dir===folders[4]&&f.source);
 const link=showOriginal?'<a class="source-plot" href="'+n+'.png">'+(n==='suhu'?'Lihat histogram dan koefisien Ross asli':'Lihat gambar asli')+'</a>':'';
 return '<figure class="scientific"><a href="'+n+'.svg" aria-label="Perbesar gambar '+alt+'"><img src="'+n+'.svg" width="'+f.w+'" height="'+f.h+'" alt="'+alt+'" loading="lazy"></a>'+caption+link+'</figure>'
 }).replace('href="energi.png"','href="energi.svg"');
 if(dir===folders[2]){
 s=s.replace('pada tiga posisi terakhir','sejak akhir ruas sejajar').replace(/rugi internalnya cuma [\d,]+ dB/,'rugi internalnya cuma '+fmt(+source.loss[1].toFixed(3))+' dB');
 for(const [label,series] of [['ER',source.er],['IL',source.loss]]){
 [1310,1550].forEach((nm,i)=>{
 const prefix='<tr><td>'+nm+' nm, '+label+'</td>';
 const cell=k=>'<td>'+series[k+i].toFixed(3).replace('.',',')+' dB</td>';
 s=s.replace(new RegExp(prefix+'.*?</tr>'),prefix+cell(2)+cell(4)+'</tr>');
 });
 }
 }
 if(dir===folders[3]){
 s=s.replace('−0,57 °C','−0,56 °C');
 source.wind.forEach(([,uc,uv],i)=>{
 const site=['Orlando','Altamonte','Cocoa'][i];
 s=s.replace(new RegExp('data-uc="[^"]+" data-uv="[^"]+"><td>'+site+'</td><td>[^<]+</td><td>[^<]+</td>'),'data-uc="'+uc+'" data-uv="'+uv+'"><td>'+site+'</td><td>'+fmt(uc)+'</td><td>'+fmt(uv)+'</td>');
 })
 }
 fs.writeFileSync(file,s)
 }
}
(async()=>{fourier();fft();await digits();await solar();optics();await coupling();await fields();update();console.log(figures.size+' SVG')})().catch(e=>{console.error(e);process.exitCode=1});
