'use strict';
const size=1024;
// Iterative radix-2 transform in place. Inverse includes 1/N normalization.
function fft(re,im,inverse=false){
 const n=re.length;
 for(let i=1,j=0;i<n;i++){
  let bit=n>>1;
  while(j&bit){j^=bit;bit>>=1}
  j^=bit;
  if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}
 }
 for(let len=2;len<=n;len*=2){
  for(let k=0;k<len/2;k++){
   const phase=(inverse?2:-2)*Math.PI*k/len,c=Math.cos(phase),s=Math.sin(phase);
   for(let i=k;i<n;i+=len){
    const j=i+len/2,r=re[j]*c-im[j]*s,q=re[j]*s+im[j]*c;
    re[j]=re[i]-r;im[j]=im[i]-q;re[i]+=r;im[i]+=q;
   }
  }
 }
 if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n}
}
function record(seed,n=size){
 return Array.from({length:n},()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return Math.sqrt(12)*(seed/4294967296-.5);
 });
}
function sample(t,i,fs){
 if(t.shape===3)return i===Math.round(t.delay*fs/1000)?t.amp:0;
 const time=i/fs;
 const cycles=t.freq*time+(t.shape===2?(t.end-t.freq)*time*time/2:0)+(t.phase||0)/360;
 return t.amp*(t.shape===1?(cycles%1<.5?1:-1):Math.sin(2*Math.PI*cycles));
}
function spectrum(data,window){
 const n=data.length,im=new Array(n).fill(0);
 const weights=data.map((_,i)=>{
  const angle=2*Math.PI*i/n;
  return window===1?.5-.5*Math.cos(angle):window===2?.54-.46*Math.cos(angle):1;
 });
 const sum=weights.reduce((s,x)=>s+x,0);
 const re=data.map((x,i)=>x*weights[i]);
 fft(re,im);
 return re.slice(0,n/2+1).map((v,k)=>[k,Math.hypot(v,im[k])*(k&&k<n/2?2:1)/sum]);
}
const folded=(f,fs)=>Math.abs((f+fs/2)%fs-fs/2);
function filter(p,noise){
 const n=p.fs||size;
 const clean=Array.from({length:n},(_,i)=>p.tones.reduce((sum,t)=>sum+sample(t,i,n),0));
 const energy=clean.reduce((sum,s)=>sum+s*s,0);
 const input=clean.map((s,i)=>s+.6*Math.sin(2*Math.PI*p.interference*i/n)+noise[i]*p.noise);
 const re=input.slice(),im=new Array(n).fill(0);
 fft(re,im);
 const pass=f=>p.mode?Math.abs(f-p.cut)>2:f<=p.cut;
 for(let i=0;i<n;i++)if(!pass(Math.min(i,n-i)))re[i]=im[i]=0;
 fft(re,im,true);
 const snr=y=>{
  if(energy<1e-20)return null;
  const error=y.reduce((sum,v,i)=>sum+(v-clean[i])**2,0);
  return error<1e-20?Infinity:10*Math.log10(energy/error);
 };
 return {clean,input,output:re,before:spectrum(input,p.window),after:spectrum(re,p.window),
  inSNR:snr(input),outSNR:snr(re),removed:p.tones.filter(t=>!t.shape&&!pass(folded(t.freq,n))).map(t=>t.freq),leak:pass(folded(p.interference,n))};
}
function stft(samples,window){
 const length=128,frames=[];
 for(let i=0;i<=samples.length-length;i+=16)frames.push(spectrum(samples.slice(i,i+length),window).map(pair=>pair[1]));
 return frames;
}
// Positive-frequency Morlet wavelet with zero DC, L1 scale normalization.
// The one-second block is centered in two seconds of zero padding.
function cwt(samples,omega=6){
 const fs=samples.length,n=2*fs;
 const re=new Float64Array(n),im=new Float64Array(n);
 re.set(samples,fs/2);
 fft(re,im);
 const frames=Array.from({length:193},()=>[]);
 const a=new Float64Array(n),b=new Float64Array(n);
 for(let j=0;j<=48;j++){
  const center=fs/128*2**(j/8);
  a.fill(0);b.fill(0);
  for(let k=1;k<=n/2;k++){
   const t=omega*k*fs/(n*center);
   const gain=2*(Math.exp(-.5*(t-omega)**2)-Math.exp(-.5*(t*t+omega*omega)));
   a[k]=re[k]*gain;b[k]=im[k]*gain;
  }
  fft(a,b,true);
  frames.forEach((col,i)=>{
   const k=fs/2+Math.round(i*(fs-1)/(frames.length-1));
   col.push(Math.hypot(a[k],b[k]));
  });
 }
 return frames;
}
function heatmap(svg,frames,fs,logScale){
 const ny=frames[0].length,n=frames.length;
 const peak=Math.max(1e-12,...frames.flat());
 const canvas=document.createElement('canvas');
 canvas.width=n;canvas.height=ny;
 const ctx=canvas.getContext('2d'),bitmap=ctx.createImageData(n,ny);
 frames.forEach((col,i)=>col.forEach((v,j)=>{
  const t=Math.max(0,1+Math.log10(Math.max(1e-12,v/peak))/3);
  const k=4*((ny-j-1)*n+i);
  bitmap.data.set([244*(1-t),249-156*t,248-161*t,255],k);
 }));
 ctx.putImageData(bitmap,0,0);
 const w=svg.clientWidth,l=41,r=w-22;
 let html='<image x="'+l+'" y="10" width="'+(r-l)+'" height="144" preserveAspectRatio="none" href="'+canvas.toDataURL()+'"/>';
 for(let i=0;i<5;i++){
  const time=logScale?i/4:(64+(fs-128)*i/4)/fs;
  html+=textAt(l+(r-l)*i/4,174,fmt(time,3));
 }
 const ticks=logScale?6:4;
 for(let i=0;i<=ticks;i++){
  const hz=logScale?fs/128*2**i:i*fs/8;
  html+=textAt(l-6,158-i*144/ticks,fmt(hz),ink,'end');
 }
 draw(svg,183,html);
}
let noise,seed;
function renderSignal(p,view,plot){
 const fs=p.fs;
 el('cut').max=el('cutRange').max=fs/2;
 p.cut=Math.min(p.cut,fs/2);
 el('cut').value=el('cutRange').value=p.cut;
 showInputRange(el('cut'),'Hz');
 const {clean,input,output,before,after,inSNR,outSNR,removed,leak}=filter(p,noise);
 const title=p.mode?'Center frequency':'Cutoff frequency';
 el('cut').labels[0].textContent=title;
 el('cut').setAttribute('aria-label',title);
 el('cutRange').setAttribute('aria-label',title+' Hz');
 el('cutBounds').previousElementSibling.setAttribute('aria-label','Batas nilai '+title);
 const span=p.tones.some(t=>t.shape===3||t.shape===2)?1000:125;
 const samples=a=>a.slice(0,1+fs*span/1000).map((v,i)=>[i*1000/fs,v]);
 const peak=Math.max(.1,Math.ceil(Math.max(...clean.map(Math.abs),...input.map(Math.abs),...output.map(Math.abs))*2)/2);
 graph(view,{range:[0,span,-peak,peak],xTicks:5,height:196,series:[[samples(input),rust,'4 3'],[samples(output),green],[samples(clean),ink,'2 5']]});
 graph(plot,{range:[0,fs/2,0,Math.max(.1,Math.ceil(Math.max(...before.concat(after).map(b=>b[1]))*5)/5)],
  handle:[p.cut,0],marks:[[p.cut,ink]],series:[[after,green],[before,rust,'4 4']]});
 legends('Amplitudo (V) · Frekuensi (Hz)','Keluaran','Masukan');
 const mapKey=JSON.stringify([seed,fs,p.tones,p.interference,p.noise,p.window,p.omega,view.clientWidth]);
 if(p.mapKey!==mapKey){
  heatmap(el('waterfall'),stft(input,p.window),fs,false);
  heatmap(el('scalogram'),cwt(input,p.omega),fs,true);
  p.mapKey=mapKey;
 }
 const db=v=>v===null?'—':Number.isFinite(v)?fmt(v,1)+' dB':'∞ dB';
 el('liveValue').textContent='SNR '+db(outSNR);
 const tones=p.tones.filter(t=>t.shape!==3);
 const alias=tones.flatMap(t=>t.shape===2?[t.freq,t.end]:[t.freq]).concat(p.interference).filter(f=>f>fs/2);
 el('alias').textContent=(alias.length?'Aliasing terjadi pada '+alias.map(f=>fmt(f)+' → '+fmt(folded(f,fs))+' Hz').join(', ')+'. ':'')+
 (tones.some(t=>t.shape===1)?'Harmonik gelombang persegi di atas Nyquist terlipat. ':'')+
 (tones.some(t=>!Number.isInteger(t.freq))?'Frekuensi di antara bin FFT menimbulkan spectral leakage. Bandingkan pilihan window.':'Resolusi FFT 1 Hz. Coba frekuensi 40,5 Hz untuk melihat spectral leakage.');
 results([['SNR masukan',db(inSNR)],['SNR keluaran',db(outSNR)],['Nyquist',fmt(fs/2)+' Hz']],
 (removed.length?'Filter menolak frekuensi nominal '+[...new Set(removed)].map(f=>fmt(f)+' Hz').join(', ')+'. ':'')+
 (leak?'Gangguan masih lolos.':'Gangguan tersaring.')+
 (tones.some(t=>folded(t.freq,fs)===folded(p.interference,fs))?' Sinyal dan gangguan pada frekuensi yang sama sulit dipisahkan.':'')+
 (inSNR===null?' SNR tidak terdefinisi karena energi acuan nol.':''));
}
function setupTones(p,update){
 const tones=[40,70,110,200,250].map((freq,i)=>({freq,amp:[1,.8,.6,.4,.2][i],phase:0,shape:0,end:320,delay:50}));
 const rows=el('tones');
 rows.replaceChildren();
 function choose(n){
  p.tones=tones.slice(0,n);
  [...rows.children].forEach((row,i)=>row.hidden=i>=n);
 }
 choices('counts',[1,2,3,4,5],0,i=>{choose(i+1);update()});
 const names=['Sinus','Persegi','Chirp','Impuls'];
 tones.forEach((tone,i)=>{
  const n=i+1,row=document.createElement('div');
  row.className='tone';
  row.innerHTML='<div class="line"><strong>Sinyal '+n+'</strong><button class="shape" aria-haspopup="dialog" aria-label="Sinus, bentuk sinyal '+n+'">Sinus</button></div><div class="tone-data"></div>';
  rows.append(row);
  const shape=row.querySelector('button');
  shape.onclick=()=>{
   const picker=el('wavePicker');
   el('waveTitle').textContent='Bentuk sinyal '+n;
   choices('waveTypes',names,tone.shape,j=>{
    tone.shape=j;shape.textContent=names[j];shape.setAttribute('aria-label',names[j]+', bentuk sinyal '+n);showFields();picker.close();update();
   });
   picker.onclick=e=>{if(e.target===picker&&e.target.getBoundingClientRect().top>e.clientY)picker.close()};
   picker.showModal();
   el('waveTypes').children[tone.shape].focus();
  };
  for(const [key,label,min,max,step,unit] of [
   ['freq','Frekuensi',1,2000,.1,'Hz'],['amp','Amplitudo',.01,5,.01,'V'],
   ['phase','Fase',0,359,1,'°'],['end','Akhir',1,2000,.1,'Hz'],['delay','Waktu',0,998,1,'ms']
  ]){
   const id=(key==='freq'?'tone':key)+n;
   row.lastElementChild.insertAdjacentHTML('beforeend','<div class="tone-field" data-key="'+key+'"><label for="'+id+'">'+label+'</label><div><input id="'+id+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+tone[key]+'" aria-label="'+label+' sinyal '+n+'" inputmode="'+(step===1?'numeric':'decimal')+'"><small>'+unit+'</small></div></div>');
   const input=el(id);
   showInputRange(input,unit);
   input.onchange=()=>{
    if(input.value!==''){
     const v=Math.max(min,Math.min(max,input.valueAsNumber));
     tone[key]=Number(v.toFixed(step===1?0:key==='amp'?2:1));
    }
    input.value=tone[key];update();
   };
   input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
  }
  function showFields(){
   for(const cell of row.lastElementChild.children){
    const k=cell.dataset.key;
    cell.hidden=k==='delay'?tone.shape!==3:k==='end'?tone.shape!==2:k!=='amp'&&tone.shape===3;
   }
  }
  showFields();
 });
 choose(1);
 p.fs=size;p.window=0;p.omega=6;
 choices('morlet',[5,6,10],1,i=>{p.omega=[5,6,10][i];update()});
 choices('rates',[512,1024,2048],1,i=>{p.fs=512*2**i;update()});
 choices('windows',['Rectangular','Hann','Hamming'],0,i=>{p.window=i;update()});
}
if(typeof module!=='undefined')module.exports={filter,record,fft,sample,stft,folded,spectrum,cwt};
else experiment({
 fields:{
  interference:['Gangguan',150,5,1000,1,'Hz'],
  noise:['Derau',.25,0,1,.01,'V'],
  cut:['Cutoff frequency',80,1,1024,1,'Hz']
 },
 modes:['Low-Pass Filter','Notch Filter'],
 touchHint:'Geser garis untuk mengatur filter.',
 hint:'Ketuk grafik untuk mengatur frekuensi filter.',
 probe:(p,f)=>['cut',f],
 select:(p,i)=>{p.cut=i?Math.max(1,folded(p.interference,p.fs)):Math.min(p.fs/2,Math.max(...p.tones.map(t=>folded(t.freq,p.fs)))+40)},
 reset:(p,update)=>{seed=42;noise=record(seed,2048);setupTones(p,update)},
 action:()=>{noise=record(++seed,2048)},render:renderSignal
});
