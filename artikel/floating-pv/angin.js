const speed = document.querySelector('#kecepatan');
const value = document.querySelector('#nilai-angin');
const rows = document.querySelectorAll('#uji-angin tr[data-uc]');
const format = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function updateWind() {
  const v = speed.valueAsNumber;
  value.textContent = format.format(v) + ' m/s';
  speed.setAttribute('aria-valuetext', value.textContent);
  for (const row of rows) {
    const u = Number(row.dataset.uc) + Number(row.dataset.uv) * v;
    row.lastElementChild.textContent = format.format(u);
  }
}

speed.addEventListener('input', updateWind);
updateWind();

// Selisih terhadap sistem darat terbuka PVsyst, dalam persen, Cirata lalu Sutami.
const scenarios = [
  ['Singapura, rangka terbuka', 2.70, 3.34],
  ['Singapura, pelampung tertutup sedang', 1.44, 1.95],
  ['Singapura, pelampung tertutup besar', 1.18, 1.44],
  ['Nysted, pengukuran', 0.83, 1.17],
  ['Nysted, simulasi aliran udara', 0.26, 0.57],
  ['Terapung Orlando', -0.30, -0.23],
  ['Terapung Altamonte', -0.65, -0.63],
  ['Darat Cocoa', -0.73, -0.77],
  ['Darat PVsyst, pemasangan rapat', -2.53, -3.01]
];
const buttons = document.querySelectorAll('.waduk button');
const bars = document.querySelector('.bars');
const percent = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'always'
});
function showReservoir(index) {
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  bars.replaceChildren(...scenarios.map(scenario => {
    const delta = scenario[index + 1];
    const row = document.createElement('div');
    const name = document.createElement('span');
    const plot = document.createElement('span');
    const result = document.createElement('strong');
    name.textContent = scenario[0];
    plot.className = 'plot';
    plot.style.setProperty('--length', Math.abs(delta) / 7 * 100 + '%');
    plot.classList.toggle('negative', delta < 0);
    result.textContent = percent.format(delta) + '%';
    row.append(name, plot, result);
    return row;
  }));
}
buttons.forEach((button, i) => button.addEventListener('click', () => showReservoir(i)));
showReservoir(0);
