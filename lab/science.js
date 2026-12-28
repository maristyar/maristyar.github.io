'use strict';
// Each instrument supplies two views of the same measurements and a transfer question.
window.science=(()=>{
  const el=id=>document.getElementById(id);
  const caption=document.querySelector('figcaption');
  const free=document.body.classList.contains('free-study');
  const tabs=document.createElement('div');
  tabs.className='views';
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label','Tampilan data');
  if(caption.firstChild.nodeType===Node.TEXT_NODE)caption.firstChild.remove();
  caption.prepend(tabs);
  const next=el('next');
  let alternate=false,study,confirmed=false;
  const review=document.createElement('dialog');
  review.className='review';
  review.setAttribute('aria-labelledby','question');
  review.innerHTML='<header><span></span><button aria-label="Tutup"><i class="mr-icon mr-clear" aria-hidden="true"></i></button></header><p class="evidence"></p><h2 id="question"></h2><div class="answers"></div><p class="reason" role="status"></p><button class="advance" hidden></button>';
  document.body.append(review);
  const answers=review.querySelector('.answers'),reason=review.querySelector('.reason'),advance=review.querySelector('.advance');
  const close=review.querySelector('header button');
  close.onclick=()=>review.close();
  advance.onclick=()=>{review.close();next.click()};
  function report(match,message){
    el('status').textContent=message;
    el('status').classList.toggle('success',match);
    next.hidden=!match;
    next.textContent=confirmed?advance.textContent:'Uji pemahaman';
    next.setAttribute('aria-haspopup',confirmed?'false':'dialog');
  }
  next.addEventListener('click',event=>{
    if(confirmed||next.hidden||free)return;
    event.stopImmediatePropagation();
    const {evidence,question,correct,others,clue,why}=study();
    const level=progress.current();
    review.querySelector('header span').textContent='Level '+(level+1)+' / '+progress.total;
    review.querySelector('.evidence').textContent=evidence;
    el('question').textContent=question;
    answers.replaceChildren();
    reason.textContent='';
    advance.hidden=true;
    const choices=[correct,...others];
    for(let i=choices.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [choices[i],choices[j]]=[choices[j],choices[i]];
    }
    for(const text of choices){
      const b=document.createElement('button');
      b.textContent=text;
      b.onclick=()=>{
        if(confirmed)return;
        if(text!==correct){
          b.className='miss';
          b.disabled=true;
          reason.textContent=clue;
          reason.scrollIntoView({block:'nearest'});
          return;
        }
        confirmed=true;
        b.className='hit';
        for(const button of answers.children)button.disabled=true;
        reason.textContent=why;
        progress.pass(level);
        window.recordSolution(level,why);
        advance.textContent=next.textContent=progress.complete()?'Main dari awal':'Level berikutnya';
        next.setAttribute('aria-haspopup','false');
        advance.hidden=false;
        advance.focus({preventScroll:true});
        advance.scrollIntoView({block:'nearest'});
      };
      answers.append(b);
    }
    review.showModal();
    review.scrollTop=0;
  },true);
  function views(labels,redraw,question){
    study=question;
    tabs.replaceChildren();
    confirmed=alternate=false;
    labels.forEach((label,i)=>{
      const button=document.createElement('button');
      button.textContent=label;
      button.setAttribute('aria-pressed',i===0);
      button.onclick=()=>{
        alternate=!!i;
        for(const b of tabs.children)b.setAttribute('aria-pressed',b===button);
        redraw();
      };
      tabs.append(button);
    });
  }
  // Flat tracks and filled signal traces use the same palette as the optical paths.
  function track(x,y,width,height){
    return '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" rx="8" fill="var(--paper)" stroke="var(--muted)" stroke-width="1"/>';
  }
  function trace(points,baseline){
    const ends=[[points.at(-1)[0],baseline],[points[0][0],baseline]];
    return '<polygon points="'+points.concat(ends).join(' ')+'" fill="var(--electric)" opacity=".24"/>'+
      line(points,'var(--electric)',4);
  }
  // Signed horizontal bars share one scale. A hollow mark denotes the target.
  function bars(rows,max,unit,signed=true){
    const step=276/rows.length;
    const zero=signed?295:146;
    const x=v=>zero+v/max*(444-zero);
    return '<g font-size="23" fill="var(--ink)">'+
      '<path d="M'+zero+' 20V298" stroke="var(--muted)" stroke-width="1.5"/>'+
      rows.map(([label,value,goal],i)=>{
        const y=22+step*(i+.5),end=x(value);
        return '<text x="12" y="'+(y+7)+'">'+label+'</text>'+
          track(134,y-16,322,32)+
          '<path d="M'+zero+' '+(y-16)+'v32" stroke="var(--muted)" stroke-width="1.5"/>'+
          '<rect x="'+Math.min(zero,end)+'" y="'+(y-10)+'" width="'+Math.abs(end-zero)+'" height="20" rx="4" fill="var(--electric)"/>'+
          (goal==null?'':'<circle cx="'+x(goal)+'" cy="'+y+'" r="10" fill="white" stroke="var(--accent)" stroke-width="4"/>')+
          '<text x="590" y="'+(y+7)+'" text-anchor="end">'+value.toLocaleString('id-ID',{maximumFractionDigits:2})+unit+'</text>';
      }).join('')+'<text x="'+zero+'" y="338" text-anchor="middle" fill="var(--muted)">0</text></g>';
  }
  return {report,views,bars,track,trace,get alternate(){return alternate}};
})();
