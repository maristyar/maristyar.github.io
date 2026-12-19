// Panjang kopling dua pandu lurus dari sapuan BPM 2D, dalam µm.
const samples = [
  [903,705], [1003,768], [1115,838], [1256,922], [1421,1016],
  [1573,1107], [1764,1210], [1931,1303], [2237,1463], [2465,1592],
  [2783,1746], [3049,1879], [3520,2105]
];
const gap = document.querySelector('#celah');
const chart = document.querySelector('#sapu');
const fixed = (n, digits) => n.toFixed(digits).replace('.', ',');
const microns = n => n.toLocaleString('id-ID') + ' µm';

function plotGap() {
  const [a,b] = samples[Math.round((gap.valueAsNumber - 2.5) * 4)];
  const distance = fixed(gap.valueAsNumber,2) + ' µm';
  gap.setAttribute('aria-valuetext', distance);
  chart.querySelector('output').textContent = distance;
  chart.querySelector('#rasio').textContent = fixed(a / b,3);
  chart.querySelector('#beda').textContent = microns(2*a - 3*b).replace('-', '−');
  const totals = [2*a,3*b];
  const scale = Math.max(...totals);
  chart.querySelectorAll('.panjang').forEach((row,i) => {
    row.querySelector('strong').textContent = microns(totals[i]);
    row.querySelector('.segmen').style.width = 100 * totals[i] / scale + '%';
    row.querySelector('small').textContent = (i+2) + ' × ' + microns(i ? b : a);
  });
}
gap.addEventListener('input',plotGap);
plotGap();
