'use strict';
// Use the same native dialog for retries and for advancing to another stage.
function gameResult(title,detail,action,play,kind='finish',view='Lihat papan'){
  const dialog=document.createElement('dialog');
  dialog.className='game-summary';
  dialog.dataset.result=kind;
  dialog.setAttribute('aria-labelledby','round-title');
  dialog.setAttribute('aria-describedby','round-detail');
  const heading=document.createElement('h2'),info=document.createElement('p');
  heading.id='round-title';heading.textContent=title;
  info.id='round-detail';info.textContent=detail;
  const actions=document.createElement('form');
  actions.method='dialog';
  for(const [name,value] of [[view,'view'],[action,'play']]){
    const button=document.createElement('button');
    button.value=value;
    button.textContent=name;
    button.autofocus=value==='play';
    actions.append(button);
  }
  dialog.append(heading,info,actions);
  document.body.append(dialog);
  actions.onsubmit=event=>{
    event.preventDefault();
    dialog.close();
    if(event.submitter?.value==='play')play();
  };
  dialog.onclose=()=>dialog.remove();
  dialog.showModal();
}
