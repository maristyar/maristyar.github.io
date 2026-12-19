'use strict';

const sections = [...document.querySelectorAll('[data-category]')];
const links = [...document.querySelectorAll('.filters a')];
const query = document.querySelector('#query');
const clear = document.querySelector('#clear');
const picker = document.querySelector('.picker');
const choices = document.querySelector('#choices');
const yearLabel = document.querySelector('#year');
const categorySelect = document.querySelector('#category');
const toolbar = document.querySelector('.catalog-tools');
for (const link of links) categorySelect.add(new Option(link.textContent, link.hash));
function revealResults() {
  if (toolbar.getBoundingClientRect().top <= 1) {
    const start = document.querySelector('.summary').getBoundingClientRect().top - toolbar.offsetHeight;
    window.scrollBy({top: start, behavior: 'instant'});
  }
}
categorySelect.onchange = () => { location.hash = categorySelect.value; };
function closePicker() {
  picker.open = false;
  picker.querySelector('summary').focus({preventScroll:true});
}
choices.addEventListener('click', event => {
  if (!event.target.matches('button')) return;
  activeYear = event.target.value;
  closePicker();
  refresh();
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
document.querySelector('#top').onclick = () => {
  document.querySelector('.brand').focus({preventScroll:true});
  window.scrollTo({top:0});
};
const years = document.querySelector('#years');
const works = [...document.querySelectorAll('article')].map(node => ({
  node,
  category: node.closest('section').dataset.category,
  year: node.querySelector('time').textContent,
  text: node.textContent.toLowerCase().replace(/\s+/g, ' ') + ' ' + (node.querySelector('a')?.href || '').toLowerCase()
}));

// Each peak represents the number of works that match the category and search.
function drawPeak(canvas, count) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const style = getComputedStyle(canvas);
  let seed = 37;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const color of ['--electric', '--ink', '--accent']) {
    ctx.fillStyle = style.getPropertyValue(color);
    for (let i = 0; i < 135; i++) {
      const t = random();
      const peak = Math.sin(t * Math.PI) ** 3;
      const spread = Math.min(49, 5 + count * 6) * peak;
      const y = 116 - spread + (random() + random() - 1) * (6 + spread);
      ctx.beginPath();
      ctx.arc(t * 240, y, 1 + random() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

let activeYear = '';
const buttons = [...new Set(works.map(w => w.year))].sort().map(year => {
  const button = document.createElement('button');
  const option = document.createElement('button');
  option.value = option.textContent = year;
  choices.firstElementChild.after(option);
  button.value = year;
  button.innerHTML = '<canvas width="240" height="130" aria-hidden="true"></canvas><span>' + year + '</span>';
  button.addEventListener('click', () => {
    activeYear = activeYear === year ? '' : year;
    render();
  });
  years.append(button);
  return button;
});

const labels = {
  publication: 'publikasi', copyright: 'paten dan hak cipta',
  projects: 'proyek', lab: 'eksperimen', artikel: 'artikel'
};
for (const section of sections) {
  const key = section.dataset.category;
  const items = works.filter(w => w.category === key).sort((a,b) => b.year - a.year);
  const more = document.createElement('a');
  more.className = 'more full-list';
  more.href = '#' + key;
  more.textContent = 'Lihat semua ' + labels[key] + ' (' + items.length + ')';
  more.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    activeYear = '';
    query.value = '';
  };
  const source = section.querySelector('.more');
  for (const item of items) section.insertBefore(item.node, source);
  section.append(more);
}

function render() {
  const current = links.find(link => link.hash === location.hash) || links[0];
  const category = current.hash.slice(1);
  const words = query.value.toLowerCase().trim().split(/\s+/);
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
  yearLabel.textContent = activeYear || 'Tahun';
  for (const option of choices.children) {
    option.setAttribute('aria-pressed', option.value === activeYear);
  }
  categorySelect.value = current.hash;
  for (const button of buttons) {
    const total = inCategory.filter(w => w.year === button.value).length;
    button.setAttribute('aria-pressed', activeYear === button.value);
    button.setAttribute('aria-label', button.value + ', ' + total + ' karya');
    button.dataset.total = total;
    drawPeak(button.querySelector('canvas'), total);
  }
  const overview = category === 'semua';
  let shown = 0;
  for (const section of sections) {
    const key = section.dataset.category;
    const items = results.filter(w => w.category === key).sort((a,b) => b.year - a.year);
    const visible = overview ? items.slice(0, 3) : items;
    shown += visible.length;
    for (const w of works.filter(w => w.category === key)) w.node.hidden = !visible.includes(w);
    section.hidden = !visible.length && !(key === category && !section.querySelector('article'));
    section.querySelector('.full-list').hidden = !overview;
    const source = section.querySelector('.more:not(.full-list)');
    if (source) source.hidden = overview;
  }
  clear.hidden = !activeYear && !query.value && category === 'semua';
  document.querySelector('#count').textContent = results.length || category === 'artikel'
    ? (shown < results.length ? shown + ' dari ' : '') + results.length + ' karya' + (activeYear ? ' pada ' + activeYear : '')
    : 'Tidak ada karya yang cocok. Coba tahun atau kata lain.';
}

clear.onclick = () => {
  revealResults();
  activeYear = '';
  query.value = '';
  location.hash = 'semua';
  render();
  (categorySelect.offsetWidth ? categorySelect : links[0]).focus({preventScroll:true});
};
function refresh() {
  revealResults();
  render();
}
query.addEventListener('input', refresh);
window.addEventListener('hashchange', refresh);
document.querySelectorAll('.timeline, .catalog-tools, .summary').forEach(el => el.hidden = false);
render();



