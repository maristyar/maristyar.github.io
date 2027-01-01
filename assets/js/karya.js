'use strict';

const english=document.documentElement.lang==='en';
const sections = [...document.querySelectorAll('[data-category]')];
const links = [...document.querySelectorAll('.filters a')];
const query = document.querySelector('#query');
const clear = document.querySelector('#clear');
const pickers = document.querySelectorAll('.picker');
const choices = document.querySelector('#choices');
const yearLabel = document.querySelector('#year');
const categorySelect = document.querySelector('#category summary');
const categoryLabel = document.querySelector('#category-label');
const categories = document.querySelector('#categories');
const toolbar = document.querySelector('.catalog-tools');
const mobile = matchMedia('(max-width:760px)');
const sheet = document.querySelector('.filter-sheet');
const closeSheet = () => sheet.close();
sheet.querySelector('button').onclick = closeSheet;
sheet.addEventListener('click', event => {
  if (event.target !== sheet) return;
  const bounds = sheet.getBoundingClientRect();
  if (event.clientY < bounds.top || event.clientX < bounds.left || event.clientX > bounds.right) closeSheet();
});
mobile.addEventListener('change', () => {
  if (sheet.open) closeSheet();
  for (const picker of pickers) picker.open = false;
});
new ResizeObserver(([entry]) => {
  query.placeholder = entry.contentRect.width < 68 ? 'Cari' : 'Cari karya';
}).observe(query);
for (const link of links) {
  const button = document.createElement('button');
  button.value = link.hash;
  button.textContent = link.textContent;
  categories.append(button);
}
function revealResults() {
  const headerBottom = document.querySelector('.site-header').getBoundingClientRect().bottom;
  if (toolbar.getBoundingClientRect().top <= headerBottom + 1) {
    const start = document.querySelector('.summary').getBoundingClientRect().top - toolbar.getBoundingClientRect().bottom;
    window.scrollBy({top: start, behavior: 'instant'});
  }
}
function alignOptions(picker) {
  const panel = picker.querySelector('.options');
  const left = picker.offsetLeft;
  const centered = (picker.offsetWidth - panel.offsetWidth) / 2;
  const offset = Math.max(-left, Math.min(centered, toolbar.clientWidth - left - panel.offsetWidth));
  panel.style.left = offset + 'px';
}

const resize = new ResizeObserver(() => {
  for (const picker of pickers) if (picker.open) alignOptions(picker);
});
resize.observe(toolbar);
for (const picker of pickers) {
  resize.observe(picker);
  const summary = picker.querySelector('summary');
  const panel = picker.querySelector('.options');
  summary.addEventListener('click', event => {
    if (!mobile.matches) return;
    event.preventDefault();
    sheet.querySelector('h2').textContent = panel === categories ? 'Kategori' : 'Tahun';
    sheet.append(panel);
    sheet.addEventListener('close', () => {
      picker.append(panel);
      summary.focus({preventScroll:true});
    }, {once:true});
    sheet.showModal();
    if (panel === choices) {
      centerYear();
      choices.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      return;
    }
    const selected = panel.querySelector('[aria-pressed="true"]');
    selected?.focus({preventScroll:true});
    if (selected) panel.scrollTop = selected.offsetTop - panel.offsetTop - (panel.clientHeight - selected.offsetHeight) / 2;
  });
  function closePicker() {
    picker.open = false;
    summary.focus({preventScroll:true});
  }
  picker.addEventListener('toggle', () => {
    if (!picker.open) return;
    alignOptions(picker);
    if (panel === choices) centerYear();
  });
  panel.addEventListener('click', event => {
    const option = event.target.closest('button');
    if (!option) return;
    if (sheet.open) closeSheet();
    else closePicker();
    if (categories.contains(option)) {
      location.hash = option.value;
    } else {
      activeYear = option.value;
      refresh();
      animateCatalog();
    }
  });
  document.addEventListener('click', event => {
    if (!picker.contains(event.target)) picker.open = false;
  });
  picker.addEventListener('focusout', event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
  });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape') closePicker();
  });
}
document.querySelector('#top').onclick = () => {
  document.querySelector('.brand').focus({preventScroll:true});
  window.scrollTo({top:0});
};
const works = [...document.querySelectorAll('article')].map(node => ({
  node,
  category: node.closest('section').dataset.category,
  labGroup: node.closest('.lab-group')?.dataset.group,
  year: node.querySelector('time').textContent,
  text: [node.textContent.replace(node.querySelector('.project-date')?.textContent || '',''),node.dataset.short,node.closest('.lab-group')?.getAttribute('aria-label')].join(' ').toLowerCase().replace(/\s+/g, ' ') + ' ' + (node.querySelector('a')?.href || '').toLowerCase()
}));

const params = new URLSearchParams(location.search);
// Only restore an explicit return from the detail page opened in this tab.
const returnKey = 'mr:catalog:' + location.pathname;
let returnView;
try {
  const saved = JSON.parse(sessionStorage.getItem(returnKey));
  sessionStorage.removeItem(returnKey);
  if (saved && document.referrer && new URL(document.referrer).pathname === saved.detail &&
      location.hash === saved.category && !location.search &&
      performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    returnView = saved;
    for (const [key,value] of new URLSearchParams(saved.filters)) params.set(key,value);
  }
} catch { /* Storage is optional. */ }
let activeYear = params.get('tahun') || '';
query.value = params.get('q') || '';
function saveFilters(){
  const url=new URL(location.href);
  for(const [key,value] of Object.entries({q:query.value.trim(),tahun:activeYear,tema:''})){
    if(value)url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  if(url.href!==location.href)history.replaceState(null,'',url);
}
const firstYear = 1994, lastYear = 2094;
const yearList = document.createElement('div');
yearList.className = 'year-list';
choices.append(yearList);
const years = new Map();
for (let year = lastYear; year >= firstYear; year--) {
  const option = document.createElement('button');
  option.value = option.textContent = String(year);
  yearList.append(option);
  years.set(option.value, option);
}
if (!years.has(activeYear)) activeYear = '';
const currentYear = String(Math.min(lastYear, Math.max(firstYear, new Date().getFullYear())));
function centerYear() {
  const target = years.get(activeYear || currentYear);
  yearList.scrollTop = target.offsetTop - (yearList.clientHeight - target.offsetHeight) / 2;
}
yearList.addEventListener('keydown', event => {
  const n = Number(event.target.value);
  const next = {ArrowUp:n+1, ArrowDown:n-1, Home:lastYear, End:firstYear, PageUp:n+5, PageDown:n-5}[event.key];
  if (next === undefined) return;
  event.preventDefault();
  const target = years.get(String(Math.min(lastYear, Math.max(firstYear, next))));
  event.target.tabIndex = -1;
  target.tabIndex = 0;
  target.focus({preventScroll:true});
  yearList.scrollTop = target.offsetTop - (yearList.clientHeight - target.offsetHeight) / 2;
});

const catalog = document.querySelector('#catalog');
catalog.addEventListener('click', event => {
  const link = event.target.closest('h3 a');
  if (!link || link.origin !== location.origin || event.defaultPrevented ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const category = '#' + link.closest('section').dataset.category;
  if (location.hash !== category) return;
  try {
    sessionStorage.setItem(returnKey, JSON.stringify({
      category, detail:link.pathname, filters:location.search, y:window.scrollY
    }));
  } catch { /* Keep normal link navigation available. */ }
});

const invitations = {
  publication: 'Ingin meneliti sensor serat optik atau pengolahan sinyal bawah air bersama?',
  copyright: 'Tertarik membahas penerapan teknologi ini dalam riset atau industri?',
  projects: 'Perlu menghubungkan instrumen lapangan, PLC, dan SCADA di fasilitas Anda?',
  record: 'Ingin mengundang saya untuk kuliah tamu atau pelatihan teknis?',
  artikel: 'Ada hasil eksperimen serupa yang ingin Anda diskusikan?',
  lab: 'Ingin menggunakan simulasi ini dalam perkuliahan atau pelatihan?'
};
const closing = document.querySelector('.closing p');
const generalInvitation = closing.textContent;
function render() {
  const current = links.find(link => link.hash === location.hash) || links[0];
  const category = current.hash.slice(1);
  closing.textContent = invitations[category] || generalInvitation;
  catalog.classList.toggle('focused', category !== 'semua');
  const words = query.value.toLowerCase().trim().split(/\s+/);
  saveFilters();
  const matches = works.filter(w => words.every(word => w.text.includes(word)));
  const belongs = (w, key) => key === 'semua' || w.category === key;
  const inCategory = matches.filter(w => belongs(w, category));
  const inYear = w => !activeYear || w.year === activeYear;
  const results = inCategory.filter(inYear);

  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    const key = link.hash.slice(1);
    link.dataset.count = matches.filter(w => inYear(w) && belongs(w, key)).length;
  }
  yearLabel.textContent = activeYear || (english?'Year':'Tahun');
  const counts = new Map();
  for (const item of inCategory) counts.set(item.year, (counts.get(item.year) || 0) + 1);
  choices.firstElementChild.setAttribute('aria-pressed', !activeYear);
  for (const [year, option] of years) {
    const count = counts.get(year) || 0;
    const label = count ? count+' entri' : '';
    if (option.dataset.count !== label) option.dataset.count = label;
    const pressed = String(year === activeYear);
    if (option.getAttribute('aria-pressed') !== pressed) option.setAttribute('aria-pressed', pressed);
    const tab = year === (activeYear || currentYear) ? 0 : -1;
    if (option.tabIndex !== tab) option.tabIndex = tab;
  }
  categoryLabel.textContent = current.textContent;
  categorySelect.setAttribute('aria-label', (english?'Category: ':'Kategori: ') + current.textContent);
  for (const [index,option] of [...categories.children].entries()) {
    option.dataset.count = links[index].dataset.count;
    option.setAttribute('aria-pressed', option.value === current.hash);
  }
  const overview = category === 'semua' && !query.value.trim() && !activeYear;
  catalog.classList.toggle('overview', overview);
  let shown = 0;
  const changedView = catalog.dataset.view !== (overview ? 'overview' : 'list');
  catalog.dataset.view = overview ? 'overview' : 'list';
  for (const section of sections) {
    const key = section.dataset.category;
    const items = results.filter(w => w.category === key);
    const visible = !overview ? items : key==='lab' ? items.filter(w=>w.node.hasAttribute('data-featured')) : items.slice(0, Number(section.dataset.preview || 3));
    if (changedView && ['publication', 'copyright', 'projects'].includes(key)) {
      for (const title of section.querySelectorAll('h3')) {
        if (overview) title.title = title.textContent.trim();
        else title.removeAttribute('title');
      }
    }
    shown += visible.length;
    let lastYear;
    if (['publication','copyright','record'].includes(key)) for (const item of visible) {
      item.node.classList.toggle('same-year', item.year === lastYear);
      lastYear = item.year;
    }
    for (const w of works) {
      if (w.category !== key) continue;
      const hidden = !visible.includes(w);
      if (w.node.hidden !== hidden) w.node.hidden = hidden;
    }
    section.hidden = !visible.length && !(key === category && !section.querySelector('article'));
    section.querySelector('.full-list').hidden = !overview;
    const source = section.querySelector('.more:not(.full-list)');
    if (source) source.hidden = overview || category==='semua';
  }
  clear.hidden = !activeYear && !query.value && category === 'semua';
  const total = results.length;
  catalog.classList.toggle('short', total <= 3);
  const unit = category === 'record' || category === 'semua' ? ' entri' : ' karya';
  document.querySelector('#count').textContent = total
    ? (shown < total ? shown+' dari ' : '') + total + unit + (activeYear ? ' pada '+activeYear : '')
    : 'Tidak ada hasil yang cocok. Coba tahun atau kata lain.';
  if(!total)offerResults(matches.filter(inYear),inCategory);
}

// Preserve the query. Relax one filter at a time.
function offerResults(elsewhere,inCategory){
  const count=document.querySelector('#count');
  const action=document.createElement('button');
  action.type='button';
  if(activeYear&&inCategory.length){
    action.textContent='Lihat semua tahun ('+inCategory.length+')';
    action.onclick=()=>{activeYear='';refresh();animateCatalog();focusResults()};
  }else if(elsewhere.length){
    const targets=new Set(elsewhere.map(item=>item.category));
    const target=targets.size===1?elsewhere[0].category:'semua';
    const label=links.find(link=>link.hash==='#'+target).textContent.trim();
    action.textContent=target==='semua'?'Cari di semua kategori':'Lihat '+label+' ('+elsewhere.length+')';
    action.onclick=()=>{location.hash=target;focusResults()};
  }else if(query.value.trim()){
    action.textContent='Hapus kata kunci';
    action.onclick=()=>{query.value='';refresh();query.focus({preventScroll:true})};
  }else return;
  count.replaceChildren(elsewhere.length?'Tidak ada di kategori ini. ':'Tidak ada hasil. ',action);
}
function focusResults(){
  const count=document.querySelector('#count');
  count.tabIndex=-1;
  count.focus({preventScroll:true});
}

clear.onclick = () => {
  revealResults();
  activeYear = '';
  query.value = '';
  saveFilters();
  location.hash = 'semua';
  render();
  animateCatalog();
  (categorySelect.offsetWidth ? categorySelect : links[0]).focus({preventScroll:true});
};
function refresh() {
  revealResults();
  render();
}
// Search across the entire catalogue. The underlying list keeps its category filter.
const suggestions=document.querySelector('#suggestions');
query.setAttribute('aria-keyshortcuts','/');
query.title='Cari karya (/)';
document.addEventListener('keydown',event=>{
  if(event.key!=='/'||event.ctrlKey||event.metaKey||event.altKey||event.isComposing||
     event.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
  event.preventDefault();
  query.focus({preventScroll:true});
  query.select();
});
function fitSuggestions(){
  if(suggestions.hidden||!window.visualViewport)return;
  const viewport=window.visualViewport;
  const room=viewport.offsetTop+viewport.height-suggestions.getBoundingClientRect().top-8;
  suggestions.style.setProperty('--space',Math.max(64,room)+'px');
}
window.visualViewport?.addEventListener('resize',fitSuggestions);
window.visualViewport?.addEventListener('scroll',fitSuggestions);
let highlighted=-1;
const candidates=works.map(work=>({
  ...work,
  title:work.node.querySelector('h3').textContent.trim(),
  label:work.node.closest('.lab-group')?.getAttribute('aria-label')||work.node.closest('section').querySelector('h2').textContent.trim()
}));
function dismiss(){
  suggestions.hidden=true;
  highlighted=-1;
  query.setAttribute('aria-expanded','false');
  query.removeAttribute('aria-activedescendant');
}
function selectSuggestion(item){
  dismiss();
  const link=item.node.querySelector('h3 a');
  if(link&&link.origin===location.origin){
    link.click();
    return;
  }
  query.value=item.title;
  location.hash=item.category;
  refresh();
  query.blur();
  item.node.tabIndex=-1;
  item.node.focus({preventScroll:true});
  item.node.scrollIntoView({block:'center'});
}
function suggest(){
  dismiss();
  if(document.activeElement!==query)return;
  const term=query.value.trim().toLowerCase();
  const words=term.split(/\s+/);
  const rank=item=>{
    const title=item.title.toLowerCase();
    return title.startsWith(term)?0:title.includes(term)?1:item.label.toLowerCase().includes(term)?2:3;
  };
  const pool=candidates.filter(w=>(!activeYear||w.year===activeYear)&&words.every(word=>w.text.includes(word)));
  const rows=term?pool.sort((a,b)=>rank(a)-rank(b)).slice(0,6):
    ['games','science','signature','artikel'].map(key=>pool.find(w=>(w.labGroup||w.category)===key)).filter(Boolean);
  // Keep cross-category matches discoverable for broad terms such as FBG.
  const extra=pool.find(w=>w.labGroup==='science'||w.labGroup==='signature');
  if(term&&extra&&!rows.includes(extra)&&!rows.some(w=>w.labGroup==='science'||w.labGroup==='signature'))rows[rows.length-1]=extra;
  suggestions.replaceChildren();
  if(!rows.length)return;
  for(const item of rows){
    const row=document.createElement('div'),name=document.createElement('span'),meta=document.createElement('small');
    row.id='suggest-'+item.node.id;
    row.setAttribute('role','option');
    row.setAttribute('aria-selected','false');
    name.textContent=item.title;
    meta.textContent=item.label+' / '+item.year;
    row.append(name,meta);
    row.onclick=()=>selectSuggestion(item);
    suggestions.append(row);
  }
  suggestions.hidden=false;
  fitSuggestions();
  suggestions.scrollTop=0;
  query.setAttribute('aria-expanded','true');
}
suggestions.onmousedown=e=>e.preventDefault();
query.addEventListener('focus',suggest);
query.addEventListener('click',suggest);
query.addEventListener('input',()=>{refresh();suggest()});
query.addEventListener('blur',dismiss);
query.addEventListener('keydown',event=>{
  if(event.isComposing)return;
  if(event.key==='Escape'&&!suggestions.hidden){event.preventDefault();dismiss();if(mobile.matches)query.blur();return}
  if(event.key==='Enter'){
    if(highlighted>=0){event.preventDefault();suggestions.children[highlighted].click()}
    else {dismiss();if(mobile.matches)query.blur()}
    return;
  }
  if(!['ArrowUp','ArrowDown'].includes(event.key))return;
  if(suggestions.hidden)suggest();
  if(suggestions.hidden)return;
  event.preventDefault();
  const rows=[...suggestions.children],d=event.key==='ArrowDown'?1:-1;
  highlighted=highlighted<0?(d===1?0:rows.length-1):(highlighted+d+rows.length)%rows.length;
  rows.forEach((row,i)=>row.setAttribute('aria-selected',i===highlighted));
  query.setAttribute('aria-activedescendant',rows[highlighted].id);
  rows[highlighted].scrollIntoView({block:'nearest'});
});
function switchCategory() {
  const previous = links.find(link => link.hasAttribute('aria-current'));
  refresh();
  if (previous?.hasAttribute('aria-current')) return;
  animateCatalog();
}
function animateCatalog() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const running = catalog.getAnimations().find(a => a.animationName === 'masuk');
  if (running) running.currentTime = 0;
  else catalog.classList.add('entering');
}
catalog.addEventListener('animationend', event => {
  if (event.target === catalog) catalog.classList.remove('entering');
});
window.addEventListener('hashchange', switchCategory);
window.addEventListener('popstate',()=>{
  const state=new URLSearchParams(location.search);
  activeYear=years.has(state.get('tahun'))?state.get('tahun'):'';
  query.value=state.get('q')||'';
});
render();
if (returnView?.y > 0) {
  const root = document.documentElement;
  const stop = new AbortController();
  for (const type of ['wheel','pointerdown','keydown','touchstart']) {
    window.addEventListener(type, () => stop.abort(), {signal:stop.signal, passive:true});
  }
  // Avoid the browser adjusting our saved position a second time during font swap.
  root.style.overflowAnchor = 'none';
  const restore = () => {
    if (!stop.signal.aborted && location.hash === returnView.category) {
      scrollTo({top:returnView.y, behavior:'instant'});
    }
  };
  restore();
  document.fonts.ready.then(() => {
    restore();
    requestAnimationFrame(() => {
      root.style.removeProperty('overflow-anchor');
      stop.abort();
    });
  });
}
