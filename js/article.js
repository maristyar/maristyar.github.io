'use strict';

const contents = document.querySelector('.contents');
const compact = matchMedia('(max-width: 820px)');
const links = [...contents.querySelectorAll('a')];
const headings = links.map(link => document.getElementById(link.hash.slice(1)));
const sidebar = contents.parentElement;
const title = document.querySelector('h1');
const readingTitle = document.querySelector('.reading-title');
let active;

function syncContents() {
  readingTitle.classList.toggle('visible', title.getBoundingClientRect().bottom <= 0);
  const cutoff = readingTitle.offsetHeight + (compact.matches ? 72 : 30);
  const current = headings.findLastIndex(heading => heading.getBoundingClientRect().top <= cutoff);
  const next = links[current];
  if (active === next) return;
  active?.removeAttribute('aria-current');
  active = next;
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
function fitMath() {
  const terms = formulas.map(box => box.firstElementChild);
  terms.forEach(term => { term.style.zoom = 1; });
  const scales = formulas.map((box, i) => Math.min(1, (box.clientWidth - 2) / terms[i].scrollWidth));
  terms.forEach((term, i) => { term.style.zoom = scales[i]; });
  syncContents();
}
let lastWidth;
new ResizeObserver(([entry]) => {
  if (lastWidth === entry.contentRect.width) return;
  lastWidth = entry.contentRect.width;
  fitMath();
}).observe(document.querySelector('article'));
document.fonts.ready.then(fitMath);
contents.addEventListener('click', event => {
  if (compact.matches && event.target.closest('a')) contents.open = false;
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
    label.textContent = copied ? 'Tersalin' : 'Salin manual';
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = 'Salin'; }, 2200);
  });
}
