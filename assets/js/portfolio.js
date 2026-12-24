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
  function closePicker() {
    picker.open = false;
    summary.focus({preventScroll:true});
  }
  picker.addEventListener('toggle', () => {
    if (picker.open) alignOptions(picker);
  });
  picker.addEventListener('click', event => {
    const option = event.target.closest('button');
    if (!option) return;
    closePicker();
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
  year: node.querySelector('time').textContent,
  text: (node.textContent + ' ' + (node.dataset.short || '')).toLowerCase().replace(/\s+/g, ' ') + ' ' + (node.querySelector('a')?.href || '').toLowerCase()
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
const availableYears = [...new Set(works.map(w => w.year))].sort().reverse();
if(!availableYears.includes(activeYear))activeYear='';
for (const year of availableYears) {
  const option = document.createElement('button');
  option.value = option.textContent = year;
  choices.append(option);
}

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

function render() {
  const current = links.find(link => link.hash === location.hash) || links[0];
  const category = current.hash.slice(1);
  const words = query.value.toLowerCase().trim().split(/\s+/);
  saveFilters();
  const matches = works.filter(w => words.every(word => w.text.includes(word)));
  const inCategory = matches.filter(w => category === 'semua' || w.category === category);
  const inYear = w => !activeYear || w.year === activeYear;
  const results = inCategory.filter(inYear);

  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    const key = link.hash.slice(1);
    link.dataset.count = matches.filter(w => inYear(w) && (key === 'semua' || key === w.category)).length;
  }
  yearLabel.textContent = activeYear || (english?'Year':'Tahun');
  for (const option of choices.children) {
    option.setAttribute('aria-pressed', option.value === activeYear);
  }
  categoryLabel.textContent = current.textContent;
  categorySelect.setAttribute('aria-label', (english?'Category: ':'Kategori: ') + current.textContent);
  for (const option of categories.children) {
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
    const visible = overview ? items.slice(0, Number(section.dataset.preview || 3)) : items;
    if (changedView && ['publication', 'copyright', 'projects'].includes(key)) {
      for (const title of section.querySelectorAll('h3')) {
        if (overview) title.title = title.textContent.trim();
        else title.removeAttribute('title');
      }
    }
    shown += visible.length;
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
  const unit = category === 'record' || category === 'semua' ? ' entri' : ' karya';
  document.querySelector('#count').textContent = total
    ? (shown < total ? shown+' dari ' : '') + total + unit + (activeYear ? ' pada '+activeYear : '')
    : 'Tidak ada hasil yang cocok. Coba tahun atau kata lain.';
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
query.addEventListener('input', refresh);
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
  activeYear=state.get('tahun')||'';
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
