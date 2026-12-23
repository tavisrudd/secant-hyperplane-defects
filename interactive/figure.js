'use strict';
// Worked examples for "Secant–Hyperplane Defects of Complete Caps".
// Every number is computed here from (d, q, k) by the formulas of the paper.
function createPlateControls($, element) {
  const choose2 = n => n * (n - 1) / 2;
  const theta = (q, j) => j < 0 ? 0 : (q ** (j + 1) - 1) / (q - 1);
  const minus = x => String(x).replace('-', '−');
  const sub = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);

  // The loss polynomial and admissible set, eq. (1.5) and (1.6), and the local constants, eq. (5.1).
  function data(d, q, k) {
    const N = choose2(k), loss = N * (q - 1) - theta(q, d) + k;
    const Q = s => N - theta(q, d - 1) + q * choose2(s) - (k - 2) * s;
    const sizes = [...Array(k + 1).keys()];
    return {
      d, q, k, N, loss, Q, m: Math.floor(k / 2),
      admissible: sizes.filter(s => Q(s) >= 0 && Q(s) <= loss),
      oneSided: sizes.filter(s => Q(s) >= 0),
      t: theta(q, d - 2), R: (k - 2) * theta(q, d - 3), C0: choose2(k - 2) * theta(q, d - 4), D: q ** (d - 3),
    };
  }

  // Corollary 5.4 on the one-sided support of Remark 5.5.
  function bracket(c) {
    const W = c.oneSided.filter(s => s >= 2).map(s => s - 2), mean = c.R / c.t;
    const a = Math.max(...W.filter(w => w <= mean)), b = Math.min(...W.filter(w => w >= mean));
    let num = (a + b - 1) * c.R - a * b * c.t - 2 * c.C0, den = 2 * c.D;
    const beta = Math.ceil(num / den);
    const gcd = (x, y) => y ? gcd(y, x % y) : Math.abs(x), g = gcd(num, den);
    return { a, b, beta, tau: minus(num / g) + (den / g > 1 ? '/' + den / g : '') };
  }

  // Theorem 6.1: the envelope phi_m.
  function phi(m, T) {
    const j = Math.floor(T / (m - 1)), rho = T % (m - 1);
    return j * (m - 1) / m + rho / (rho + 1);
  }
  const decimal = x => String(Math.round(x * 10) / 10);

  let current = null;

  function slider(box, label, min, max, value, paint) {
    const row = element('div', '', 'figure-controls'), wrap = element('label', '', 'track');
    const input = element('input', ''), out = element('output', '');
    Object.assign(input, { type: 'range', min, max, step: 1, value });
    input.setAttribute('aria-label', label);
    wrap.append(element('span', label), input, out);
    row.append(wrap);
    box.append(row);
    input.oninput = () => { out.textContent = input.value; paint(+input.value); };
    out.textContent = input.value;
    return { set(v) { input.value = v; out.textContent = input.value; } };
  }

  function buttons(box, label, choices, pick) {
    const row = element('div', '', 'figure-controls');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', label);
    const made = choices.map(([value, text]) => {
      const b = element('button', text);
      b.type = 'button';
      b.dataset.value = value;
      b.onclick = () => pick(value);
      row.append(b);
      return b;
    });
    box.append(row);
    return value => made.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === String(value))));
  }

  function line(box, cls) {
    const p = element('p', '', cls);
    box.append(p);
    return p;
  }

  // ---- which section sizes can a complete cap of PG(4,7) have?
  const TOP = 330, BOTTOM = -20, LAST = 14;
  const X = s => 42 + s * 21.5, Y = v => 12 + (TOP - v) * (176 / (TOP - BOTTOM));
  // One solution of the three character equations for k = 32. It is checked below before it is shown.
  const SOLUTION = [[0, 357], [4, 932], [6, 1512]];

  function sectionSizes(box, saved) {
    let k = saved?.k ?? 31, s = saved?.s ?? 3;
    line(box).textContent = 'A complete k-cap in PG(4,7). Choose k, then move the number s of cap points in a solid. '
      + 'A solid can have s points only when its loss Q(s) lies in the shaded band from 0 to the total loss Λ₀.';
    const pressK = buttons(box, 'Cap size', [[31, 'k = 31'], [32, 'k = 32']], v => { k = v; paint(); });
    const plot = element('div', '');
    box.append(plot);
    slider(box, 's', 0, LAST, s, v => { s = v; paint(); });
    const at = line(box, 'figure-result');
    at.setAttribute('role', 'status');
    const set = line(box), test = line(box, 'figure-result');
    test.setAttribute('role', 'status');
    const note = line(box);
    function paint() {
      const c = data(4, 7, k), v = c.Q(s), inside = c.admissible.includes(s);
      pressK(k);
      let dots = '';
      for (let n = 0; n <= LAST; n++) {
        const q = c.Q(n), good = c.admissible.includes(n);
        if (q <= TOP) dots += '<circle cx="' + X(n) + '" cy="' + Y(q) + '" r="' + (n === s ? 6 : 3.5) + '" class="'
          + (good ? 'shd-in' : 'shd-out') + (n === s ? ' shd-sel' : '') + '"/>';
      }
      plot.innerHTML = '<svg class="shd-plot" viewBox="0 0 360 214" role="img" aria-label="Loss Q(s) for s from 0 to 14 against the band from 0 to '
        + c.loss + '. The admissible sizes are ' + c.admissible.join(', ') + '.">'
        + '<rect class="shd-band" x="' + X(-.4) + '" y="' + Y(c.loss) + '" width="' + (X(LAST + .4) - X(-.4)) + '" height="' + (Y(0) - Y(c.loss)) + '"/>'
        + '<path class="shd-axis" d="M' + X(-.4) + ' ' + Y(0) + 'H' + X(LAST + .4) + '"/>'
        + '<text x="4" y="' + (Y(0) + 4) + '">0</text><text x="4" y="' + (Y(c.loss) - (c.loss < 40 ? 3 : -4)) + '">' + c.loss + '</text>'
        + [0, 2, 4, 6, 8, 10, 12, 14].map(n => '<text class="shd-tick" x="' + X(n) + '" y="208">' + n + '</text>').join('')
        + dots + '</svg>';
      at.textContent = 's = ' + s + ': Q(s) = ' + minus(v) + (v < 0 ? ' < 0, so no solid has ' + s + ' points.'
        : v > c.loss ? ' > Λ₀ = ' + c.loss + ', so no solid has ' + s + ' points.'
        : ', between 0 and Λ₀ = ' + c.loss + ', so this size is admissible.');
      at.className = 'figure-result ' + (inside ? 'figure-cool' : 'figure-warm');
      set.textContent = 'Λ₀ = ' + c.loss + '. Admissible sizes: {' + c.admissible.join(', ') + '}.';
      const solids = theta(7, 4), points = k * theta(7, 3), pairs = c.N * theta(7, 2);
      if (c.admissible.length === 2) {
        const [lo, hi] = c.admissible, top = points - lo * solids, step = hi - lo;
        test.textContent = 'Count the solids: b' + sub(lo) + ' + b' + sub(hi) + ' = ' + solids + ' and ' + lo + 'b' + sub(lo) + ' + ' + hi + 'b' + sub(hi)
          + ' = ' + points + ', so ' + step + 'b' + sub(hi) + ' = ' + top + (top % step ? ', which ' + step + ' does not divide.' : '.');
        test.className = 'figure-result figure-warm';
        note.textContent = top % step ? 'So there is no complete cap of 31 points in PG(4,7).' : '';
      } else {
        const sum = f => SOLUTION.reduce((n, [size, count]) => n + f(size) * count, 0);
        const solves = sum(() => 1) === solids && sum(n => n) === points && sum(choose2) === pairs
          && SOLUTION.every(([size]) => c.admissible.includes(size));
        test.textContent = solves ? 'The three character equations now have a solution, for example '
          + SOLUTION.map(([size, count]) => 'b' + sub(size) + ' = ' + count).join(', ') + ' (all other counts zero).'
          : 'No solution is shown.';
        test.className = 'figure-result figure-cool';
        note.textContent = 'The test is passed. That does not construct a cap of 32 points.';
      }
    }
    paint();
    return () => ({ k, s });
  }

  // ---- what a lower bound on every T costs
  const CASES = [[4, 7, 31], [4, 8, 37], [4, 16, 97], [6, 8, 293], [6, 9, 387]];

  function coverageDemand(box, saved) {
    let n = saved?.n ?? 0, T = saved?.T ?? 1;
    line(box).textContent = 'Suppose every secant of a complete cap has at least T coplanar quadruples through it. '
      + 'The coverage bound then asks for a total loss of at least N φ(T). Compare it with the loss Λ₀ that the cap has.';
    const pressN = buttons(box, 'Parameters', CASES.map(([d, q, k], i) => [i, 'PG(' + d + ',' + q + '), k = ' + k]),
      v => { n = v; paint(); });
    const range = slider(box, 'T', 0, 30, T, v => { T = v; paint(); });
    const bars = element('div', '');
    box.append(bars);
    const result = line(box, 'figure-result');
    result.setAttribute('role', 'status');
    const forced = line(box);
    const jump = element('button', '');
    jump.type = 'button';
    const row = element('div', '', 'figure-controls');
    row.append(jump);
    box.append(row);
    function paint() {
      const c = data(...CASES[n]), b = bracket(c), demand = c.N * phi(c.m, T), over = demand > c.loss;
      pressN(n);
      const most = Math.max(demand, c.loss), width = v => 250 * v / most;
      bars.innerHTML = '<svg class="shd-bars" viewBox="0 0 360 92" role="img" aria-label="Loss demanded ' + decimal(demand)
        + ', loss available ' + c.loss + '">'
        + '<text x="4" y="16">demanded: N φ(T) = ' + decimal(demand) + '</text>'
        + '<rect class="shd-demand" x="4" y="24" height="14" width="' + width(demand) + '"/>'
        + '<text x="4" y="62">available: Λ₀ = ' + c.loss + '</text>'
        + '<rect class="shd-have" x="4" y="70" height="14" width="' + width(c.loss) + '"/></svg>';
      result.textContent = 'N = ' + c.N + ', m = ' + c.m + ', T = ' + T + ': ' + decimal(demand) + (over ? ' > ' : ' ≤ ')
        + c.loss + (over ? '. So no complete cap has at least T on every secant.' : '. This alone excludes nothing.');
      result.className = 'figure-result ' + (over ? 'figure-warm' : 'figure-cool');
      forced.textContent = 'From Corollary 5.4 and Remark 5.5, the reduced sizes w = s − 2 (cap points in a hyperplane off the secant) with Q(s) ≥ 0 bracket the mean R/t between a = ' + b.a
        + ' and b = ' + b.b + ', giving the bracket bound τ₀ = ' + b.tau + ', so T ≥ β = ' + b.beta + ' on every secant.';
      jump.textContent = 'Set T = β = ' + b.beta;
      jump.onclick = () => { T = b.beta; range.set(T); paint(); };
    }
    paint();
    return () => ({ n, T });
  }

  const scenes = { 'section-sizes': sectionSizes, 'coverage-demand': coverageDemand };
  const captions = {
    'section-sizes': 'Every value is exact. At k = 31 two sizes survive and the counting equations have no integer solution. '
      + 'At k = 32 the sizes 0 to 12 survive.',
    'coverage-demand': 'The demand is shown to one decimal place. The bound β is computed from the sizes with Q(s) ≥ 0.',
  };

  function show(scene, saved) {
    if (!scene || !scenes[scene]) { current = null; return; }
    const box = element('div', '', 'figure-body shd');
    $('model').replaceChildren(box);
    $('figtitle').textContent = 'Worked example';
    $('kind').textContent = '';
    $('caption').textContent = captions[scene];
    current = { scene, box, state: scenes[scene](box, saved) };
  }

  return {
    show: scene => show(scene),
    save: () => current?.state(),
    restore(scene, saved) { if (saved && current?.scene === scene) show(scene, saved); },
  };
}
