// Predictions are optional. A trial begins with the first change after a reset.
(()=>{
const by=id=>document.getElementById(id);
const kind=location.pathname.split('/').filter(x=>x&&x!=='index.html').pop();
const dialog=by('theory'),concept=by('concept');
const content={
 'sudut-kritis':['Sudut kritis','Jika indeks luar naik mendekati indeks kaca, bagaimana sudut kritis berubah?',['Naik','Turun'],0,'Rasio indeks naik sehingga sudut kritis juga naik.'],
 'mode-pandu':['Frekuensi ternormalisasi','Pada geometri tetap, apa akibat memperbesar panjang gelombang?',['V naik','V turun'],1,'V berbanding terbalik dengan panjang gelombang.'],
 interferometer:['Interferensi','Cermin bergeser λ/4 dari posisi terang. Apa hasilnya?',['Gelap','Terang'],0,'Lintasan berubah λ/2 sehingga beda fase berubah π.'],
 kantilever:['Lendutan','Panjang balok menjadi dua kali. Berapa kali lendutan ujungnya pada beban tetap?',['2 kali','8 kali'],1,'Lendutan sebanding dengan pangkat tiga panjang balok.'],
 'redaman-serat':['Redaman','Dua segmen serat identik masing-masing menyisakan separuh daya. Berapa daya yang tersisa?',['Seperempat','Nol'],0,'Setiap segmen mengurangi separuh daya yang masuk ke segmen itu.'],
 'sensor-fbg':['Kompensasi suhu','Jika kedua puncak bergeser sama jauh dan searah, berapa regangannya?',['Nol','Selalu positif'],0,'Sumbangan suhu sama pada kedua kisi. Selisih pergeseran menunjukkan regangan.'],
 aliasing:['Aliasing','Apakah galat nol selalu membuktikan bahwa frekuensi pilihan Anda benar?',['Ya','Tidak'],1,'Beberapa kosinus bisa melalui semua titik yang sama. Ubah laju pengukuran untuk membedakannya.'],
 cermin:['Pemantulan','Jika cermin diputar 90°, ke mana arah sinar pantul berikutnya?',['Berbalik 180°','Tetap sama'],0,'Pada sudut datang tetap terhadap papan, perubahan arah pantul dua kali sudut putar cermin.'],
 gelombang:['Superposisi','Bagaimana jika amplitudo suatu komponen dikalikan −1?',['Frekuensi berlipat','Puncak dan lembah bertukar'],1,'Tanda negatif membalik simpangan tanpa mengubah frekuensi.'],
 'kalibrasi-fbg':['Regresi linear','Jika b naik 5 pm dan m tetap, bagaimana prediksi pada setiap gaya berubah?',['Naik 5 pm','Naik 5 pm/N'],0,'Titik potong bergeser 5 pm tanpa mengubah kemiringan.'],
 'pisahkan-cahaya':['Kopling optik','Dalam data simulasi ini, apa akibat memperkecil celah?',['Jarak kopling bertambah','Jarak kopling berkurang'],1,'Medan kedua pandu makin bertumpang tindih. Transfer penuh terjadi pada jarak lebih pendek.']
}[kind];
const exploring=document.body.classList.contains('free-study');
const key='mr-log-1-'+kind;
let log={};
try{log=JSON.parse(localStorage.getItem(key))||{}}catch{}
let changes=0,won=false;
function save(){try{localStorage.setItem(key,JSON.stringify(log))}catch{}}
function record(){
 if(won||exploring||document.body.classList.contains('free-study'))return;
 const i=progress.current();
 const row=log[i]??={attempts:0};
 if(++changes===1){row.attempts++;save()}
}
document.addEventListener('click',e=>{
 if(e.target.closest('#next:not([aria-haspopup="dialog"]),#reset')){changes=0;won=false}
 if(e.target.closest('#arena button:not(.views button,.lab-picker),#parts button,#controls button'))record();
},true);
let dragging=false, counted=false;
document.addEventListener('pointerdown',e=>{
 dragging=e.target.matches('#controls input');counted=false;
},true);
for(const name of ['pointerup','pointercancel'])document.addEventListener(name,()=>dragging=false,true);
document.addEventListener('input',e=>{if(e.target.matches('#controls input')&&(!dragging||!counted)){record();counted=true}},true);
document.addEventListener('drop',e=>{if(e.target.closest('#slots,#board'))record()},true);
const prompt=document.createElement('div');
prompt.className='prediction';
prompt.innerHTML='<h3 id="prediction-title">Prediksi Anda</h3><p>'+content[1]+'</p><div></div><p role="status"></p>';
for(const [i,answer] of content[2].entries()){
 const b=document.createElement('button');b.textContent=answer;
 b.setAttribute('aria-pressed','false');
 b.onclick=()=>{
   for(const option of prompt.querySelectorAll('button'))option.setAttribute('aria-pressed',String(option===b));
   prompt.classList.toggle('retry',i!==content[3]);
   prompt.lastChild.textContent=(i===content[3]?'Tepat. ':'Coba pikirkan lagi. ')+content[4]};
 prompt.querySelector('div').append(b);
}
const notes=document.createElement('details');
notes.className='history';
dialog.querySelector('form').before(notes);
by('task').after(prompt);
const ask=document.createElement('button');
ask.className='predict';ask.textContent='Prediksi';ask.setAttribute('aria-haspopup','dialog');
by('hint').after(ask);
const conceptTitle=dialog.getAttribute('aria-labelledby');
function open(prediction){
 dialog.classList.toggle('prediction-only',prediction);
 dialog.setAttribute('aria-labelledby',prediction?'prediction-title':conceptTitle);
 prompt.hidden=!prediction;
 const intro=document.querySelector('main > p');
 by('task').textContent=intro.dataset.task || intro.textContent;
 notes.innerHTML='<summary>Riwayat di perangkat ini</summary><p><strong>'+content[0]+'</strong></p><p>Percobaan dimulai saat kontrol pertama kali diubah setelah memulai atau mengulang level.</p>';
 const list=document.createElement('ol');
 for(const [i,row] of Object.entries(log)){
  const li=document.createElement('li');li.value=Number(i)+1;
  li.textContent=row.attempts+' percobaan'+(row.best?'. Hasil terbaik '+row.best+' langkah. '+row.concept:', belum selesai');list.append(li)
 }
 notes.append(list.childElementCount?list:'Belum ada percobaan.');
 notes.hidden=exploring;
 notes.open=false;
 dialog.showModal();dialog.scrollTop=0;
 if(prediction)prompt.querySelector('button').focus();
}
concept.onclick=()=>open(false);
ask.onclick=()=>open(true);
dialog.addEventListener('click',event=>{
 if(event.target!==dialog)return;
 const box=dialog.getBoundingClientRect();
 if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
});
// Restart the board and its saved cursor together. Keep personal records.
window.restartLab=(first=false)=>{
 changes=0;won=false;dragging=false;counted=false;
 if(exploring){start();return}
 progress.restart(first);
 start();
 prompt.lastChild.textContent='';
 for(const b of prompt.querySelectorAll('button'))b.setAttribute('aria-pressed','false');
 const status=by('status'),level=progress.current()+1;
 status.textContent='Level '+level+' dimulai ulang.';
};
const resetButton=by('reset-all');
const resetDialog=document.createElement('dialog');
resetDialog.className='reset-dialog';
resetDialog.setAttribute('aria-labelledby','reset-title');
resetDialog.setAttribute('aria-describedby','reset-description');
resetDialog.innerHTML='<h2 id="reset-title">Kembali ke level 1?</h2>'+
 '<p id="reset-description"></p><form method="dialog">'+
 '<button value="cancel" autofocus>Batal</button>'+
 '<button value="restart">Mulai dari level 1</button></form>';
document.body.append(resetDialog);
resetButton.setAttribute('aria-haspopup','dialog');
resetButton.onclick=()=>{
 const level=progress.current()+1;
 by('reset-title').textContent=level===1?'Mulai ulang level 1?':'Kembali ke level 1?';
 by('reset-description').textContent=(level===1?'Papan akan kembali ke kondisi awal.':'Anda berada di level '+level+'. Anda perlu menyelesaikan setiap level lagi.')+' Riwayat percobaan tetap tersimpan.';
 resetDialog.returnValue='';
 resetDialog.showModal();
};
resetDialog.addEventListener('close',()=>{
 if(resetDialog.returnValue==='restart')window.restartLab(true);
 resetButton.focus({preventScroll:true});
});
window.recordSolution=(i,text)=>{
 if(!won){
  if(!changes)record();
  const row=log[i];row.best=Math.min(row.best||Infinity,kind==='cermin'?moves:changes);
  row.concept=content[0];save();won=true;
 }
 return text;
};
})();
