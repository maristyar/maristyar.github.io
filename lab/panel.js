// Keep game controls and state in their original handlers.
(()=>{
  const groups=[...document.querySelectorAll('.switch')];
  const study=document.querySelector('.study-toggle');
  const sheet=document.createElement('dialog');
  sheet.className='lab-options';
  sheet.setAttribute('aria-labelledby','panel-title');
  sheet.innerHTML='<header><h2 id="panel-title"></h2><button aria-label="Tutup"><i class="mr-icon mr-clear" aria-hidden="true"></i></button></header><div></div>';
  const actions=document.querySelector('.tuning .actions');
  if(groups.length||actions)document.body.append(sheet);
  if(actions){
    const concept=document.querySelector('#concept');
    const menu=document.createElement('button');
    menu.className='lab-picker lab-menu';
    menu.setAttribute('aria-haspopup','dialog');
    menu.textContent='Menu';
    concept.before(menu);
    menu.onclick=()=>{
      const list=sheet.querySelector('div');
      list.replaceChildren();
      sheet.querySelector('h2').textContent=document.querySelector('main h1').textContent.replace(/\.$/,'');
      const add=(label,control)=>{
        const item=document.createElement('button');
        item.textContent=label;
        item.onclick=()=>{sheet.close();control.click()};
        list.append(item);
      };
      if(actions.querySelector('#next').hidden){
        add(document.querySelector('#tip').hidden?'Petunjuk':'Sembunyikan petunjuk',actions.querySelector('#hint'));
      }
      add('Konsep',concept);
      add('Prediksi',actions.querySelector('.predict'));
      add(study&&document.body.classList.contains('free-study')?'Ulangi eksplorasi':'Ulangi level ini',actions.querySelector('#reset'));
      if(!document.body.classList.contains('free-study'))add('Kembali ke level 1',actions.querySelector('#reset-all'));
      sheet.showModal();
    };
  }
  sheet.querySelector('button').onclick=()=>sheet.close();
  document.addEventListener('click',e=>{
    if(!(e.target instanceof HTMLDialogElement))return;
    const r=e.target.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
  });
  function picker(title,options){
    const trigger=document.createElement('button');
    trigger.className='lab-picker';
    trigger.setAttribute('aria-haspopup','dialog');
    const sync=()=>{
      const selected=options().find(item=>item.active);
      const current=selected.label;
      trigger.textContent=selected.short||current;
      trigger.setAttribute('aria-label',title+', '+current);
    };
    trigger.onclick=()=>{
      sheet.querySelector('h2').textContent=title;
      const list=sheet.querySelector('div');
      list.replaceChildren();
      for(const item of options()){
        const button=document.createElement('button');
        button.textContent=item.label;
        button.setAttribute('aria-pressed',String(item.active));
        button.onclick=()=>{sheet.close();if(!item.active)item.choose()};
        list.append(button);
      }
      sheet.showModal();
      list.querySelector('[aria-pressed=true]').focus();
    };
    sync();
    return {trigger,sync};
  }
  if(groups.length){
    const bar=document.createElement('div');
    bar.className='lab-settings';
    groups[0].before(bar);
    for(const group of groups){
      const {trigger,sync}=picker(group.getAttribute('aria-label'),()=>[...group.children].map(b=>({
        label:b.textContent,short:b.dataset.short,active:b.getAttribute('aria-pressed')==='true',choose:()=>b.click()
      })));
      bar.append(trigger);
      const update=()=>{trigger.hidden=group.hidden;sync()};
      new MutationObserver(update).observe(group,{subtree:true,attributes:true,attributeFilter:['aria-pressed','hidden']});
      update();
    }
  }
  if(study&&!study.closest(".experiment-modes")){
    const free=document.body.classList.contains('free-study');
    const {trigger}=picker('Mode',()=>['Eksplorasi','Tantangan'].map((label,i)=>({
      label,short:free?label:'Mode',active:free===(i===0),choose:()=>study.click()
    })));
    study.after(trigger);
  }
})();
