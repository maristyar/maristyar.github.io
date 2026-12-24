(() => {
  const en = document.documentElement.lang === 'en';
  const dialog = document.createElement('dialog');
  dialog.className = 'citation-dialog';
  dialog.setAttribute('aria-labelledby','citation-title');
  dialog.innerHTML = `
    <form method="dialog"><h2 id="citation-title">${en?'Cite this work':'Sitasi'}</h2>
      <button aria-label="${en?'Close':'Tutup'}">×</button></form>
    <div class="formats" role="group" aria-label="Format">
      <button>IEEE</button><button>APA</button><button>BibTeX</button>
    </div>
    <pre tabindex="0" aria-live="polite"></pre>
    <div class="cite-options"><button class="copy-reference"></button>
      <a class="citation-source" target="_blank" rel="noopener"></a>
      <span role="status"></span></div>`;
  document.body.append(dialog);
  const output = dialog.querySelector('pre');
  const copy = dialog.querySelector('.copy-reference');
  const status = dialog.querySelector('[role=status]');
  const source = dialog.querySelector('a');
  const formats = [...dialog.querySelectorAll('.formats button')];
  const cache = new Map();
  const references = JSON.parse(document.getElementById('references')?.textContent || '{}');
  let url, paper, controller;

  function articleText(style) {
    const title = document.querySelector('h1').textContent.trim().replace(/\.$/,'');
    const year = document.querySelector('.byline').textContent.match(/20\d\d/)[0];
    const date = new Date().toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'});
    if(style === 'IEEE') return `M. Rahmadiansyah, “${title},” ${year}. [Online]. Available: ${url}. Accessed: ${date}.`;
    if(style === 'APA') return `Rahmadiansyah, M. (${year}). ${title}. ${url}`;
    const key = new URL(url).pathname.split('/').filter(Boolean).pop().replace(/-/g,'');
    return `@misc{rahmadiansyah${year}${key},
  author = {Rahmadiansyah, Maristya},
  title = {{${title}}},
  year = {${year}},
  url = {${url}}
}`;
  }

  async function citation(style, signal) {
    if(!paper) return articleText(style);
    if(references[url]?.[style])return references[url][style];
    const key = url + style;
    if(cache.has(key)) return cache.get(key);
    const accept = style === 'BibTeX' ? 'application/x-bibtex' :
      'text/x-bibliography; style=' + style.toLowerCase() + '; locale=en-US';
    const doi=encodeURIComponent(new URL(url).pathname.slice(1));
    const response = await fetch('https://api.crossref.org/v1/works/'+doi+'/transform',
      {headers:{Accept:accept}, signal, referrerPolicy:'no-referrer'});
    if(!response.ok) throw Error('DOI');
    const text = (await response.text()).trim();
    if(!text || text.startsWith('<') || text.length>12000 ||
       (style==='BibTeX' && !text.startsWith('@'))) throw Error('Format');
    cache.set(key,text);
    return text;
  }

  let feedbackTimer;
  async function show(style) {
    clearTimeout(feedbackTimer);
    controller?.abort();
    controller = new AbortController();
    const request = controller;
    const timer = setTimeout(()=>request.abort(),20000);
    formats.forEach(b=>b.setAttribute('aria-pressed',b.textContent===style));
    status.textContent='';
    copy.disabled=true;
    copy.textContent=en?'Copy citation':'Salin sitasi';
    source.href=url;
    source.textContent=paper?'DOI':en?'Article':'Artikel';
    output.textContent=en?'Loading citation…':'Memuat sitasi…';
    try {
      const result=await citation(style,request.signal);
      if(controller!==request)return;
      output.textContent=result;
      copy.disabled=false;
    } catch {
      if(controller!==request)return;
      output.textContent=en?'Citation unavailable. Try again or open the DOI for publisher details.':
        'Sitasi belum bisa dimuat. Pilih ulang format atau buka DOI untuk melihat data penerbit.';
      copy.textContent=en?'Copy DOI':'Salin DOI';
      copy.disabled=false;
    } finally { clearTimeout(timer) }
  }
  copy.onclick=async()=>{
    const useDOI=copy.textContent.endsWith('DOI');
    const value=useDOI?url:output.textContent;
    const current=controller;
    try {
      await navigator.clipboard.writeText(value);
      if(current!==controller)return;
      status.textContent=en?'Copied':'Tersalin';
      clearTimeout(feedbackTimer);
      feedbackTimer=setTimeout(()=>{status.textContent=''},2000);
    } catch {
      if(current!==controller)return;
      output.textContent=value;
      const range=document.createRange();
      range.selectNodeContents(output);
      const selection=getSelection();
      selection.removeAllRanges();selection.addRange(range);
      status.textContent=en?'Copy the selected text':'Salin teks yang dipilih';
    }
  };
  formats.forEach(b=>b.onclick=()=>show(b.textContent));
  dialog.onclose=()=>{clearTimeout(feedbackTimer);controller?.abort();controller=null};
  document.addEventListener('click',event=>{
    const button=event.target.closest('.cite-paper,#cite');
    if(!button)return;
    paper=button.matches('.cite-paper');
    url=paper?button.closest('article').querySelector('h3 a').href:
      document.querySelector('link[rel=canonical]').href;
    dialog.showModal();
    show('IEEE');
  });
})();
