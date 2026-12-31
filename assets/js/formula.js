'use strict';
// Only articles number equations. Both layouts share the fitting rules.
const MRFormula = (() => {
  function number(item, number) {
    item.id ||= 'persamaan-' + number;
    const label = document.createElement('span');
    label.className = 'equation-number';
    label.textContent = '(' + number + ')';
    label.setAttribute('aria-hidden', 'true');
    item.append(label);
    item.setAttribute('role', 'group');
    item.setAttribute('aria-label', 'Persamaan ' + number);
    return label;
  }
  function fit(formulas) {
    const terms = formulas.map(box => box.firstElementChild);
    terms.forEach(term => { term.style.zoom = 1; });
    // Mirror the number's space on the left so the expression stays centered.
    const limits = formulas.map(box => box.clientWidth - 2 * (box.querySelector('.equation-number')?.offsetWidth ?? 0) - 2);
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
  }
  function display(latex) {
    return '<div class="math formula">'+katex.renderToString(latex,{displayMode:true,output:'mathml'})+'</div>';
  }
  function lab(root) {
    const formulas = [...root.querySelectorAll('.math')];
    formulas.forEach(box => box.classList.add('formula'));
    fit(formulas);
    if (observed.has(root)) return;
    observed.add(root);
    const refit = () => fit([...root.querySelectorAll('.formula')]);
    let width = root.clientWidth;
    new ResizeObserver(() => {
      if (width === root.clientWidth) return;
      width = root.clientWidth;
      refit();
    }).observe(root);
    document.fonts.ready.then(refit);
  }
  const observed = new WeakSet();
  return {number, fit, display, lab};
})();
