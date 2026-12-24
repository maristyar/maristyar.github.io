(()=>{
const key=location.pathname.split('/').filter(p=>p&&p!=='index.html').pop();
const mount=document.createElement('section');
mount.className='experiment';mount.id='percobaan';
const fmt=n=>n.toLocaleString('id-ID',{maximumFractionDigits:3});
const link=(url,text)=>'<a href="../../'+url+'">'+text+' →</a>';
let title,label,range,description,related,anchor,calc;
switch(key){
case 'diplexer-directional-coupler':
 title='Ke mana daya yang hilang?';anchor='langkah-berikutnya';label='Panjang gelombang';range=[0,1,1,0];
 description='Bandingkan bagian daya masukan yang tiba di jalur tujuan, di jalur lain, dan yang tidak tercatat di dua keluaran. Angka berasal dari tabel simulasi di atas.';
 related=link('lab/pisahkan-cahaya/','Rakit pandu di Lab')+link('karya.html?tema=cahaya#semua','Telusuri riset cahaya');
 calc=i=>{const a=i?[99.84,.06,66.7,24.9]:[99.67,.05,64.7,34.6];return [(i?1550:1310)+' nm', ['2D','3D'].map((d,j)=>{let x=a[2*j],y=a[2*j+1];return '<div><strong>'+d+'</strong> '+fmt(x)+'% sampai, '+fmt(y)+'% bocor, '+fmt(100-x-y)+'% tersisa<div class="power"><i style="width:'+x+'%"></i><b style="width:'+y+'%"></b></div></div>'}).join('')]};break;
case 'floating-pv':
 title='Berapa kenaikan suhu sel?';anchor='sensor';label='Radiasi matahari';range=[100,1100,50,800];
 description='Ubah juga kecepatan angin pada tabel koefisien. Untuk contoh Orlando, ΔT = 0,9 × (1 − 0,2) × G / (22,30 + 2,18 × v). Ini estimasi tunak, dengan daya serap dan efisiensi tetap.';
 related=link('artikel/analisis-spektrum-frekuensi-dengan-fourier-transform/','Membaca pola data sensor');
 calc=g=>{const v=document.querySelector('#kecepatan').valueAsNumber;return [g+' W/m²','Pada angin '+fmt(v)+' m/s, sel diperkirakan '+fmt(.72*g/(22.3+2.18*v))+' °C di atas suhu udara.']};break;
case 'algoritma-super-cepat-fourier-transform':
 title='Berapa banyak perkalian yang dihemat?';anchor='ukuran-data-fft';label='Jumlah sampel';range=[3,15,1,3];
 description='Hitung perkalian kompleks DFT langsung (N²) dan FFT radix-2 (N log₂ N / 2), termasuk faktor satu. Ini hitungan operasi, bukan waktu eksekusi.';
 related=link('artikel/analisis-spektrum-frekuensi-dengan-fourier-transform/','Dari gelombang ke spektrum')+link('lab/gelombang/','Susun gelombang di Lab');
 calc=n=>[fmt(2**n),'DFT '+fmt(4**n)+', FFT '+fmt(n*2**(n-1))+'. Rasio '+fmt(2**(n+1)/n)+' kali.'];break;
case 'analisis-spektrum-frekuensi-dengan-fourier-transform':
 title='Dari dua nada menjadi satu sinyal';anchor='naive-dft';label='Frekuensi nada kedua';range=[1,16,1,5];
 description='Sinyal 2 Hz dijumlahkan dengan nada kedua beramplitudo 0,5. Sampel diambil 64 kali selama satu detik. Di bawah kurva, tinggi batang menyatakan amplitudo spektrum satu sisi.';
 related=link('lab/gelombang/','Coba kebalikannya di Lab')+link('artikel/algoritma-super-cepat-fourier-transform/','Cara kerja FFT');
 calc=f=>{
 const sin=(k,i)=>Math.sin(2*Math.PI*k*i/64);
 const y=Array.from({length:64},(_,i)=>sin(2,i)+.5*sin(f,i));
 const amps=Array.from({length:16},(_,i)=>Math.hypot(y.reduce((s,v,j)=>s+v*sin(i+1,j),0),y.reduce((s,v,j)=>s+v*Math.cos(2*Math.PI*(i+1)*j/64),0))/32);
 const peaks=amps.map((v,i)=>v>.001?(i+1)+' Hz ('+fmt(v)+')':'').filter(Boolean).join(' dan ');
 return [f+' Hz','Puncak pada '+peaks+'<svg aria-hidden="true" viewBox="0 0 480 156"><polyline fill="none" stroke="var(--electric)" stroke-width="2" points="'+y.map((v,i)=>[i*7.5+4,41-v*24].join(',')).join(' ')+'"/>'+amps.map((v,i)=>'<rect x="'+(i*30+10)+'" y="'+(134-32*v)+'" width="10" height="'+32*v+'" fill="var(--accent)"/><text x="'+(i*30+15)+'" y="151" text-anchor="middle" font-size="12">'+(i+1)+'</text>').join('')+'</svg>']
 };break;
case 'matematika-di-balik-deep-learning':
 title='Mengapa langkah besar bisa meleset?';anchor='hasil';label='Laju belajar η';range=[.05,2.2,.05,.3];
 description='Contoh satu bobot dengan galat L = (w − 3)² / 2. Mulai dari nol, perbarui w ← w − η(w − 3) sebanyak 12 kali. Ini ilustrasi gradien, bukan pelatihan ulang model digit.';
 related=link('artikel/algoritma-super-cepat-fourier-transform/','Menghitung lebih efisien dengan FFT');
 calc=eta=>{let w=0;const ys=[w];for(let i=0;i<12;i++){w-=eta*(w-3);ys.push(w)}
 const scale=54/Math.max(...ys.map(v=>Math.abs(v-3)));
 return [fmt(eta),'Bobot akhir '+fmt(w)+' dengan galat '+fmt((w-3)**2/2)+'. '+(eta>=2?eta===2?'Berayun tanpa mendekat':'Menjauh':eta>1?'Berayun mendekat':'Mendekati target')+'<svg aria-hidden="true" viewBox="0 0 480 124"><path d="M0 62H480" stroke="var(--accent)" stroke-dasharray="5 4"/><polyline fill="none" stroke="var(--electric)" stroke-width="2.5" points="'+ys.map((v,i)=>[i*39+5,62-scale*(v-3)].join(',')).join(' ')+'"/></svg>']}
}
if(!anchor||!document.getElementById(anchor))return;
mount.innerHTML='<h3>'+title+'</h3><p>'+description+'</p><label for="test-value">'+label+' <output></output></label><input id="test-value" type="range" min="'+range[0]+'" max="'+range[1]+'" step="'+range[2]+'" value="'+range[3]+'"><div class="measure" role="status"></div><nav>'+related+'</nav>';
document.getElementById(anchor).before(mount);
const slider=mount.querySelector('input');
function draw(){const [v,out]=calc(slider.valueAsNumber);slider.setAttribute('aria-valuetext',v);mount.querySelector('output').value=v;mount.querySelector('.measure').innerHTML=out}
slider.oninput=draw;document.querySelector('#kecepatan')?.addEventListener('input',draw);draw();
})();
