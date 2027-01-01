// Precache independently of app installation. The site also works without a worker.
if('serviceWorker' in navigator && window.isSecureContext){
 const worker=new URL('../../sw.js',document.currentScript.src);
 const install=document.getElementById('installMR');
 const status=document.getElementById('offlineStatus');
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 let promptEvent,ready=false;
 function showInstall(){
  if(!install)return;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  install.hidden=!ready||standalone()||(!promptEvent&&!ios);
 }
 if(install){
  window.addEventListener('beforeinstallprompt',event=>{
   event.preventDefault();
   promptEvent=event;
   showInstall();
  });
  window.addEventListener('appinstalled',()=>{install.hidden=true;promptEvent=null});
  install.onclick=async()=>{
   if(!promptEvent){
    delete status.dataset.ready;
    status.textContent='Pilih Bagikan → Tambahkan ke Layar Utama.';
    return;
   }
   const event=promptEvent;
   promptEvent=null;
   install.hidden=true;
   await event.prompt();
  };
 }
 let registration;
 async function check(){
  try{
   if(registration?.active){
    if(!registration.waiting&&!registration.installing)await registration.update();
    return;
   }
   if(status)status.textContent='Menyiapkan akses offline…';
   registration=await navigator.serviceWorker.register(worker,{updateViaCache:'none'});
   const pending=registration.installing;
   if(!registration.active&&pending){
    pending.addEventListener('statechange',()=>{
     if(pending.state==='redundant'&&!registration.active&&status)status.textContent='Akses offline belum siap. Coba muat ulang saat online.';
    });
   }
   await navigator.serviceWorker.ready;
   ready=true;
   if(status){status.dataset.ready='';status.textContent='Siap offline'}
   showInstall();
  }catch{
   if(status&&!ready)status.textContent='Akses offline belum siap.';
  }
 }
 check();
 window.addEventListener('online',check);
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&navigator.onLine&&ready)check();
 });
}
