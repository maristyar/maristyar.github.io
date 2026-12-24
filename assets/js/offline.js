// Store only the current public page and its local reading/interaction assets.
if ('serviceWorker' in navigator && window.isSecureContext) {
 const worker=new URL('../../sw.js',document.currentScript.src);
 navigator.serviceWorker.register(worker).then(()=>navigator.serviceWorker.ready).then(reg=>{
  function keep(){
   const resources=performance.getEntriesByType('resource').map(r=>r.name);
   for(const node of document.querySelectorAll('article img,article a[download],figure a[href$=".png"]')){
    resources.push(node.src||node.href);
   }
   reg.active?.postMessage({page:location.pathname,resources});
  }
  if(document.readyState==='complete')keep();
  else window.addEventListener('load',keep,{once:true});
 }).catch(()=>{ /* The site still works in online-only browsers. */ });
}
