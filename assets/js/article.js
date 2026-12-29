'use strict';

// Urutan mengikuti posisi dalam artikel. Gunakan id tetap untuk rujukan silang.
function numberIllustrations(article) {
  let topic = '';
  const counts = {Gambar:0, Tabel:0, Persamaan:0};
  for (const item of article.querySelectorAll('h2,h3,figure,table,.formula')) {
    if (item.matches('h2,h3')) {
      topic = item.textContent.trim();
      continue;
    }
    const equation = item.matches('.formula');
    const table = item.matches('table');
    const kind = equation ? 'Persamaan' : table ? 'Tabel' : 'Gambar';
    const number = ++counts[kind];
    item.id ||= kind.toLowerCase() + '-' + number;
    if (equation) {
      const label = document.createElement('span');
      label.className = 'equation-number';
      label.textContent = '(' + number + ')';
      label.setAttribute('aria-hidden', 'true');
      item.append(label);
      item.setAttribute('role', 'group');
      item.setAttribute('aria-label', 'Persamaan ' + number);
      for (const ref of article.querySelectorAll('a.eq-ref[href="#' + CSS.escape(item.id) + '"]')) {
        ref.textContent = label.textContent;
        ref.setAttribute('aria-label', 'Persamaan ' + number);
      }
      continue;
    }
    const tag = table ? 'caption' : 'figcaption';
    let caption = item.querySelector(':scope > ' + tag);
    if (!caption) {
      caption = document.createElement(tag);
      caption.textContent = item.dataset.caption || item.querySelector('img')?.alt || topic;
      if (table) item.prepend(caption);
      else item.append(caption);
    }
    const prefix = document.createElement('strong');
    prefix.textContent = kind + ' ' + number;
    caption.prepend(prefix, caption.textContent.trim() ? '. ' : '');
  }
}
numberIllustrations(document.querySelector('article'));

const contents = document.querySelector('.contents');
const compact = matchMedia('(max-width: 820px)');
const exp=contents.querySelector('a[href="#percobaan"]');
const anchor=document.querySelector('#percobaan + h2');
if(exp&&!anchor)exp.remove();
if(exp && anchor)contents.querySelector('a[href="#'+anchor.id+'"]')?.before(exp);
const links = [...contents.querySelectorAll('a')];
const headings = links.map(link => document.getElementById(link.hash.slice(1)));
const sidebar = contents.parentElement;
const title = document.querySelector('h1');
const readingTitle = document.querySelector('.reading-title');
const summary=contents.querySelector('summary');
const currentSection=document.createElement('span');
currentSection.className='current-section';
summary.append(currentSection);
let active;

function syncContents() {
  readingTitle.classList.toggle('visible', title.getBoundingClientRect().bottom <= readingTitle.offsetHeight);
  const cutoff = readingTitle.offsetHeight + (compact.matches ? 72 : 30);
  const current = headings.findLastIndex(heading => heading.getBoundingClientRect().top <= cutoff);
  const next = links[current];
  if (active === next) return;
  active?.removeAttribute('aria-current');
  active = next;
  currentSection.textContent=active?.textContent.trim()||'';
  if (!active) return;
  active.setAttribute('aria-current', 'location');
  if (!compact.matches && contents.open) {
    const link = active.getBoundingClientRect();
    const frame = sidebar.getBoundingClientRect();
    if (link.bottom > frame.bottom) sidebar.scrollTop += link.bottom - frame.bottom;
    if (link.top < frame.top) sidebar.scrollTop -= frame.top - link.top;
  }
}

function setLayout() {
  contents.open = !compact.matches;
  syncContents();
}
setLayout();
compact.addEventListener('change', setLayout);
window.addEventListener('scroll', syncContents, { passive: true });
window.addEventListener('load', syncContents);
// Fit each expression to its own column, including formulas nested in lists.
const formulas = [...document.querySelectorAll('.formula')];
const inlineMath = [...document.querySelectorAll('article :is(p,li) > .katex')];
function fitMath() {
  inlineMath.forEach(el => { el.style.zoom = 1; });
  const ratios = inlineMath.map(el => (el.parentElement.clientWidth - 4) / el.getBoundingClientRect().width);
  inlineMath.forEach((el,i) => { if(ratios[i] < 1) el.style.zoom = ratios[i] * .96; });
  const terms = formulas.map(box => box.firstElementChild);
  terms.forEach(term => { term.style.zoom = 1; });
  const limits = formulas.map(box => box.clientWidth - box.lastElementChild.offsetWidth - 2);
  // Allow for MathML glyph rounding when the browser scales long matrices.
  const scales = formulas.map((box, i) => {
    const ratio = limits[i] / terms[i].scrollWidth;
    return ratio >= 1 ? 1 : ratio * 0.95;
  });
  terms.forEach((term, i) => { term.style.zoom = scales[i]; });
  const widths = terms.map(term => term.getBoundingClientRect().width);
  terms.forEach((term, i) => {
    if (widths[i] > limits[i]) term.style.zoom = scales[i] * (limits[i] - 8) / widths[i];
  });
  syncContents();
}
let lastWidth;
new ResizeObserver(([entry]) => {
  if (lastWidth === entry.contentRect.width) return;
  lastWidth = entry.contentRect.width;
  fitMath();
}).observe(document.querySelector('article'));
document.fonts.ready.then(fitMath);
document.addEventListener('reading-size', fitMath);
function closeContents(){
 if(!compact.matches||!contents.open)return;
 contents.open=false;
 sidebar.scrollTop=0;
}
contents.addEventListener('click',event=>{
 if(event.target.closest('a')&&!event.ctrlKey&&!event.metaKey)closeContents();
});
contents.addEventListener('toggle',()=>{
 if(!contents.open){sidebar.scrollTop=0;return}
 if(!compact.matches||!active)return;
 const offset=active.getBoundingClientRect().top-sidebar.getBoundingClientRect().top;
 sidebar.scrollTop+=offset-sidebar.clientHeight/2;
});
document.addEventListener('pointerdown',event=>{
 if(!contents.contains(event.target))closeContents();
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||!compact.matches||!contents.open)return;
 closeContents();
 summary.focus({preventScroll:true});
});

async function copyCode(code) {
  try {
    await navigator.clipboard.writeText(code.textContent);
    return true;
  } catch {
    // HTTP previews may not have access to the Clipboard API.
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(code);
    selection.removeAllRanges();
    selection.addRange(range);
    if (!document.execCommand('copy')) return false;
    selection.removeAllRanges();
    return true;
  }
}

for (const block of document.querySelectorAll('.python')) {
  const button = block.querySelector('button');
  const label = button.querySelector('span');
  const code = block.querySelector('code');
  let timer;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const copied = await copyCode(code).catch(() => false);
    button.classList.toggle('copied', copied);
    label.textContent = copied ? 'Tersalin' : 'Salin manual';
    clearTimeout(timer);
    timer = setTimeout(() => { button.classList.remove('copied'); label.textContent = 'Salin'; }, 2200);
  });
}
