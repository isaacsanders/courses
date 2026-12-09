/* widgets.js — interactive labs. Each widget mounts into <div data-w="name" data-opts='{...}'>. */
(function (g) {
  'use strict';
  var K = g.K, fmt = K.fmt;
  var W = { reg: {} };

  /* ---------- tiny DOM helpers ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null) continue;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return e;
  }
  var NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]);
    return e;
  }
  var uid = 0;
  function id() { return 'w' + (++uid); }
  function clone(m) { return m.map(function (r) { return r.slice(); }); }
  function pfmt(p) { return p < 0.001 ? 'p < .001' : 'p = ' + p.toFixed(3).replace(/^0/, ''); }
  function sub(x) { return x; }

  function widgetShell(title, hint) {
    var root = h('div', { class: 'widget' });
    root.appendChild(h('header', null, h('h4', { text: title }), h('span', { text: hint || '' })));
    var body = h('div', { class: 'wbody' });
    root.appendChild(body);
    return { root: root, body: body };
  }

  function slider(label, min, max, step, value, onInput, f) {
    var i = id(), inp = h('input', { type: 'range', id: i, min: min, max: max, step: step, value: value });
    var out = h('output', { for: i });
    f = f || function (v) { return String(v); };
    function upd() { out.textContent = f(parseFloat(inp.value)); }
    inp.addEventListener('input', function () { upd(); onInput(parseFloat(inp.value)); });
    upd();
    var wrap = h('div', { class: 'ctl' }, h('label', { for: i, text: label }), inp, out);
    return { el: wrap, input: inp, set: function (v) { inp.value = v; upd(); }, get: function () { return parseFloat(inp.value); }, upd: upd };
  }

  /* ---------- scenario labels (risk-desk skins for the same maths) ---------- */
  var SCEN = {
    generic: { name: 'Generic (as in the paper)', cats: ['1', '2', '3', '4', '5'], A: 'Judge A', B: 'Judge B' },
    breaks: { name: 'P&L break cause', cats: ['Market data', 'Booking', 'Model'], A: 'Analyst A', B: 'Analyst B' },
    regime: { name: 'Vol regime label', cats: ['Calm', 'Elevated', 'Stress'], A: 'Classifier A', B: 'Classifier B' },
    alerts: { name: 'Limit alert triage', cats: ['True breach', 'Data issue', 'Benign'], A: 'Desk', B: 'Risk' }
  };

  var PRESETS = {
    table1: { label: 'Paper Table 1 (N = 200)', m: [[50, 26, 24], [24, 4, 32], [6, 30, 4]] },
    table2: { label: 'Paper Table 2 (N = 200)', m: [[88, 14, 18], [10, 40, 10], [2, 6, 12]] },
    perfect: { label: 'Perfect agreement', m: [[80, 0, 0], [0, 40, 0], [0, 0, 30]] },
    none: { label: 'Statistically independent judges', m: [[40, 30, 30], [24, 18, 18], [16, 12, 12]] },
    swap: { label: 'Systematic swap (B calls 1 as 2, 2 as 3, 3 as 1)', m: [[0, 40, 0], [0, 0, 40], [40, 0, 0]] },
    skew: { label: 'Rare event, 2 categories (N = 100)', m: [[90, 3], [4, 3]] },
    bal2: { label: 'Balanced, 2 categories (N = 100)', m: [[40, 10], [10, 40]] }
  };

  /* statistic catalogue for the matrix widget */
  var STAT = {
    N: { l: 'Units N', v: function (x) { return String(x.N); } },
    po: { l: 'Observed agreement p₀', sub: 'diagonal total ÷ N', v: function (x) { return fmt(x.po); } },
    pc: { l: 'Chance agreement p꜀', sub: 'Σ pᵢA · pᵢB on the diagonal', v: function (x) { return fmt(x.pc); } },
    fo: { l: 'f₀ (frequency form)', v: function (x) { return fmt(x.fo, 0); } },
    fc: { l: 'f꜀ (frequency form)', v: function (x) { return fmt(x.fc, 2); } },
    kappa: { l: 'κ', sub: '(p₀ − p꜀) ÷ (1 − p꜀)', hl: true, v: function (x) { return fmt(x.kappa); } },
    kmax: { l: 'κ max (κ_M)', sub: 'best κ the marginals allow, Eq. 6', v: function (x) { return fmt(x.kappaMax); } },
    ratio: { l: 'κ ÷ κ_M', sub: 'share of the attainable agreement reached', v: function (x) { return fmt(x.kappaOverMax); } },
    se: { l: 'σκ', sub: 'Eq. 7', v: function (x) { return fmt(x.se); } },
    ci: { l: '95% interval', sub: 'κ ± 1.96 σκ', v: function (x) { return '[' + fmt(x.ci95[0]) + ', ' + fmt(x.ci95[1]) + ']'; } },
    z0: { l: 'z against κ = 0', sub: 'κ ÷ σκ₀, Eq. 10', v: function (x) { return fmt(x.z0, 2) + '  (' + pfmt(x.p0) + ')'; } },
    chi2: { l: 'χ² (association)', sub: 'tests association, not agreement', v: function (x) { return fmt(x.chi2, 2); } },
    C: { l: 'Contingency coefficient C', sub: '√(χ² ÷ (χ² + N))', v: function (x) { return fmt(x.C); } },
    phi: { l: 'φ (2×2 only)', sub: 'product-moment correlation', v: function (x) { return x.k === 2 ? fmt(x.phi) : 'n/a (k ≠ 2)'; } },
    lower0: { l: 'Lower limit, r_m = 0', sub: '−1 ÷ (k − 1), Eq. 3', v: function (x) { return fmt(x.lower0); } },
    lowerMarg: { l: 'κ if p₀ = 0 for these marginals', sub: '−p꜀ ÷ (1 − p꜀)', v: function (x) { return fmt(x.lowerMarg); } },
    pcCohen: { l: 'p꜀ (Cohen)', sub: 'Σ pᵢA · pᵢB', v: function (x) { return fmt(x.pc); } },
    pcScott: { l: 'p꜀ (Scott)', sub: 'Σ ((pᵢA + pᵢB) ÷ 2)²', v: function (x) { return fmt(x.pcScott); } },
    pcModal: { l: 'p꜀ (Goodman–Kruskal style)', sub: 'mean of the two modal proportions', v: function (x) { return fmt(x.pcModal); } },
    pi: { l: 'Scott’s π', v: function (x) { return fmt(x.pi); } },
    lambda: { l: 'Modal-chance coefficient', v: function (x) { return fmt(x.lambda); } }
  };

  /* ====================================================================
   * Agreement matrix: editable k×k table, live statistics, optional ruler
   * ==================================================================== */
  function matrixWidget(el, o) {
    o = Object.assign({ preset: 'table1', stats: ['po', 'pc', 'kappa'], kSelect: false, scenario: false, permute: false, ruler: false, editable: true, presets: ['table1', 'table2', 'perfect', 'none', 'swap'], title: 'Agreement matrix', hint: 'Rows are Judge B, columns are Judge A, as in the paper. Edit any count.', onChange: null }, o || {});
    var m = clone(PRESETS[o.preset].m), k = m.length, scen = 'generic', inputs = [], expEls = [], rowTot = [], colTot = [], grand;
    var sh = widgetShell(o.title, o.hint);
    var cols = h('div', { class: 'cols' }), left = h('div', { class: 'wbody' }), right = h('div', { class: 'wbody' });
    cols.appendChild(left); cols.appendChild(right); sh.body.appendChild(cols);

    var ctl = h('div', { class: 'row' });
    var selP = h('select', { 'aria-label': 'Example table' });
    o.presets.forEach(function (key) { selP.appendChild(h('option', { value: key, text: PRESETS[key].label })); });
    selP.value = o.preset in PRESETS && o.presets.indexOf(o.preset) >= 0 ? o.preset : o.presets[0];
    selP.addEventListener('change', function () { setMatrix(PRESETS[selP.value].m); });
    if (o.editable) ctl.appendChild(h('div', { class: 'ctl' }, h('label', { text: 'Example' }), selP));
    var selK;
    if (o.kSelect) {
      selK = h('select', { 'aria-label': 'Number of categories' });
      [2, 3, 4, 5].forEach(function (n) { selK.appendChild(h('option', { value: n, text: n + ' categories' })); });
      selK.value = k;
      selK.addEventListener('change', function () { resize(parseInt(selK.value, 10)); });
      ctl.appendChild(h('div', { class: 'ctl' }, h('label', { text: 'Size k' }), selK));
    }
    var selS;
    if (o.scenario) {
      selS = h('select', { 'aria-label': 'Label set' });
      Object.keys(SCEN).forEach(function (key) { selS.appendChild(h('option', { value: key, text: SCEN[key].name })); });
      selS.addEventListener('change', function () { scen = selS.value; buildTable(); refresh(); });
      ctl.appendChild(h('div', { class: 'ctl' }, h('label', { text: 'Label set' }), selS));
    }
    if (o.permute) {
      ctl.appendChild(h('div', { class: 'ctl' }, h('label', { text: 'Relabel Judge B' }),
        h('button', { class: 'btn', type: 'button', text: 'Rotate B’s labels', onclick: function () { m = m.slice(1).concat([m[0]]); syncInputs(true); refresh(); } })));
    }
    left.appendChild(ctl);
    var tableHost = h('div', { class: 'tbl-wrap' });
    left.appendChild(tableHost);
    left.appendChild(h('div', { class: 'legend' },
      h('span', { html: '<i style="background:var(--accent-soft);box-shadow:inset 0 0 0 1px var(--accent)"></i>agreement diagonal' }),
      h('span', { text: 'small grey figure = count expected by chance (row total × column total ÷ N)' })));
    var statsHost = h('div', { class: 'stats' }), rulerHost = h('div');
    right.appendChild(statsHost);
    if (o.ruler) right.appendChild(rulerHost);
    el.appendChild(sh.root);

    function lab(i) { return SCEN[scen].cats[i] || String(i + 1); }

    function buildTable() {
      tableHost.innerHTML = ''; inputs = []; expEls = []; rowTot = []; colTot = [];
      var t = h('table', { class: 'mx' }), i, j;
      var r0 = h('tr'); r0.appendChild(h('th', { class: 'corner', html: 'rows: <span style="color:var(--jb)">' + SCEN[scen].B + '</span>' }));
      r0.appendChild(h('th', { class: 'ja', colspan: k, text: SCEN[scen].A + ' →' })); r0.appendChild(h('th')); t.appendChild(r0);
      var r1 = h('tr'); r1.appendChild(h('th'));
      for (j = 0; j < k; j++) r1.appendChild(h('th', { class: 'ja', text: lab(j) }));
      r1.appendChild(h('th', { text: 'Σ' })); t.appendChild(r1);
      for (i = 0; i < k; i++) {
        var tr = h('tr'); tr.appendChild(h('th', { class: 'jb', text: lab(i) })); inputs.push([]); expEls.push([]);
        for (j = 0; j < k; j++) {
          (function (i, j) {
            var inp = h('input', { type: 'number', min: 0, step: 1, value: m[i][j], 'aria-label': SCEN[scen].B + ' ' + lab(i) + ', ' + SCEN[scen].A + ' ' + lab(j) });
            if (!o.editable) inp.readOnly = true;
            inp.addEventListener('input', function () { var v = Math.max(0, Math.round(parseFloat(inp.value) || 0)); m[i][j] = v; refresh(); });
            var ex = h('span', { class: 'exp' });
            inputs[i].push(inp); expEls[i].push(ex);
            tr.appendChild(h('td', { class: 'cell' + (i === j ? ' diag' : '') }, inp, ex));
          })(i, j);
        }
        var rt = h('td', { class: 'tot' }); rowTot.push(rt); tr.appendChild(rt); t.appendChild(tr);
      }
      var rb = h('tr'); rb.appendChild(h('th', { text: 'Σ' }));
      for (j = 0; j < k; j++) { var ct = h('td', { class: 'tot' }); colTot.push(ct); rb.appendChild(ct); }
      grand = h('td', { class: 'tot' }); rb.appendChild(grand); t.appendChild(rb);
      tableHost.appendChild(t);
    }

    function syncInputs(force) {
      for (var i = 0; i < k; i++) for (var j = 0; j < k; j++)
        if (force || document.activeElement !== inputs[i][j]) inputs[i][j].value = m[i][j];
    }

    function refresh() {
      var st = K.stats(m), i, j;
      for (i = 0; i < k; i++) {
        for (j = 0; j < k; j++) expEls[i][j].textContent = st.N > 0 ? 'e = ' + (st.rowT[i] * st.colT[j] / st.N).toFixed(1) : '';
        rowTot[i].textContent = st.rowT[i];
      }
      for (j = 0; j < k; j++) colTot[j].textContent = st.colT[j];
      grand.textContent = st.N;
      statsHost.innerHTML = '';
      if (!st.valid) { statsHost.appendChild(h('div', { class: 'stat' }, h('span', { class: 'k', text: 'Enter some counts. If both judges put every unit in one category, p꜀ = 1 and κ is undefined.' }))); }
      else o.stats.forEach(function (key) {
        var d = STAT[key]; if (!d) return;
        var row = h('div', { class: 'stat' + (d.hl ? ' hl' : '') });
        var kk = h('span', { class: 'k', text: d.l }); if (d.sub) kk.appendChild(h('small', { text: d.sub }));
        row.appendChild(kk); row.appendChild(h('span', { class: 'v', text: d.v(st) }));
        statsHost.appendChild(row);
      });
      if (o.ruler) drawRuler(st);
      if (o.onChange) o.onChange(st, m);
    }

    function drawRuler(st) {
      rulerHost.innerHTML = '';
      if (!st.valid) return;
      var r = h('div', { class: 'ruler' });
      r.appendChild(h('div', { class: 'track' }));
      r.appendChild(h('div', { class: 'gap', style: 'left:' + (st.pc * 100) + '%;width:' + ((1 - st.pc) * 100) + '%' }));
      if (st.po > st.pc) r.appendChild(h('div', { class: 'got', style: 'left:' + (st.pc * 100) + '%;width:' + ((st.po - st.pc) * 100) + '%' }));
      function mark(p, text, cls, color) { r.appendChild(h('div', { class: 'mk ' + cls, style: 'left:' + (p * 100) + '%;color:' + color }, h('span', { class: 'lb', text: text }), h('span', { class: 'tk' }))); }
      mark(st.pc, 'p꜀ ' + fmt(st.pc, 2), 'up', 'var(--muted)');
      mark(st.po, 'p₀ ' + fmt(st.po, 2), 'dn', st.po >= st.pc ? 'var(--accent)' : 'var(--bad)');
      r.appendChild(h('div', { class: 'axis' }, h('span', { text: '0' }), h('span', { text: '1' })));
      rulerHost.appendChild(r);
      rulerHost.appendChild(h('p', { class: 'hint', html: st.po >= st.pc
        ? 'The grey stretch from p꜀ to 1 is everything beyond chance a judge pair could earn. The blue part is what they did earn. <b>κ = blue ÷ (blue + grey) = ' + fmt(st.kappa) + '</b>.'
        : 'p₀ is <b>below</b> p꜀: the judges agree less than independent guessing would, so κ is negative (' + fmt(st.kappa) + ').' }));
    }

    function setMatrix(nm) { m = clone(nm); if (m.length !== k) { k = m.length; if (selK) selK.value = k; buildTable(); } syncInputs(true); refresh(); }
    function resize(nk) {
      var nm = []; for (var i = 0; i < nk; i++) { nm.push([]); for (var j = 0; j < nk; j++) nm[i].push(i < k && j < k ? m[i][j] : (i === j ? 10 : 2)); }
      m = nm; k = nk; buildTable(); refresh();
    }
    buildTable(); refresh();
    return { set: setMatrix, get: function () { return clone(m); }, root: sh.root };
  }
  W.reg.matrix = matrixWidget;
  W.matrix = matrixWidget;

  /* ====================================================================
   * Chance mosaic (2 categories)
   * ==================================================================== */
  W.reg.chance = function (el, o) {
    var sh = widgetShell('Chance agreement from the marginals', 'Two judges, two categories. Chance agreement is the shaded area when each judge ignores the other.');
    var cols = h('div', { class: 'cols' }), left = h('div', { class: 'wbody' }), right = h('div', { class: 'wbody' });
    cols.appendChild(left); cols.appendChild(right); sh.body.appendChild(cols);
    var pA = 0.4, pB = 0.5, po = 0.5;
    var sA = slider('Judge A puts this share in category 1', 0.01, 0.99, 0.01, pA, function (v) { pA = v; update(); }, function (v) { return v.toFixed(2); });
    var sB = slider('Judge B puts this share in category 1', 0.01, 0.99, 0.01, pB, function (v) { pB = v; update(); }, function (v) { return v.toFixed(2); });
    var sO = slider('Observed agreement p₀ (limited to what the marginals allow)', 0, 1, 0.01, po, function (v) { po = v; update(true); }, function (v) { return v.toFixed(2); });
    left.appendChild(sA.el); left.appendChild(sB.el); left.appendChild(sO.el);
    var stats = h('div', { class: 'stats' }); left.appendChild(stats);
    var svg = s('svg', { viewBox: '0 0 300 300', class: 'viz', role: 'img', 'aria-label': 'Mosaic of joint probabilities under independence' });
    right.appendChild(svg);
    right.appendChild(h('p', { class: 'hint', text: 'Width of each column is Judge A’s share; height of each row is Judge B’s share. Each rectangle’s area is the joint probability if the judges are independent.' }));
    el.appendChild(sh.root);
    function update(fromPo) {
      var pc = pA * pB + (1 - pA) * (1 - pB);
      var lo = Math.max(0, 1 - pA - pB + 2 * Math.max(0, pA + pB - 1)), hi = 1 - Math.abs(pA - pB);
      sO.input.min = lo.toFixed(2); sO.input.max = hi.toFixed(2);
      if (po < lo) po = lo; if (po > hi) po = hi;
      sO.set(po);
      var kap = (po - pc) / (1 - pc), kM = (hi - pc) / (1 - pc);
      stats.innerHTML = '';
      [['Chance agreement p꜀', fmt(pc), 'pA·pB + (1−pA)(1−pB)'], ['Observed agreement p₀', fmt(po), ''], ['κ', fmt(kap), '(p₀ − p꜀) ÷ (1 − p꜀)', true], ['Highest p₀ these marginals allow', fmt(hi), '1 − |pA − pB|'], ['κ max for these marginals', fmt(kM), '']].forEach(function (r) {
        var kk = h('span', { class: 'k', text: r[0] }); if (r[2]) kk.appendChild(h('small', { text: r[2] }));
        stats.appendChild(h('div', { class: 'stat' + (r[3] ? ' hl' : '') }, kk, h('span', { class: 'v', text: r[1] })));
      });
      svg.innerHTML = '';
      var S = 260, X0 = 30, Y0 = 20, xs = [pA, 1 - pA], ys = [pB, 1 - pB], x = X0;
      for (var j = 0; j < 2; j++) {
        var y = Y0;
        for (var i = 0; i < 2; i++) {
          svg.appendChild(s('rect', { x: x, y: y, width: xs[j] * S, height: ys[i] * S, class: i === j ? 'm-diag' : 'm-off' }));
          var area = xs[j] * ys[i];
          if (xs[j] * S > 34 && ys[i] * S > 18) svg.appendChild(s('text', { x: x + xs[j] * S / 2, y: Y0 + (i === 0 ? 0 : ys[0] * S) + ys[i] * S / 2 + 4, 'text-anchor': 'middle', class: 'ink' }, document.createTextNode(area.toFixed(2))));
          y += ys[i] * S;
        }
        x += xs[j] * S;
      }
      svg.appendChild(s('text', { x: X0 + xs[0] * S / 2, y: 12, 'text-anchor': 'middle' }, document.createTextNode('A: cat 1')));
      svg.appendChild(s('text', { x: X0 + xs[0] * S + xs[1] * S / 2, y: 12, 'text-anchor': 'middle' }, document.createTextNode('A: cat 2')));
      svg.appendChild(s('text', { x: 4, y: Y0 + ys[0] * S / 2, 'text-anchor': 'start' }, document.createTextNode('B: 1')));
      svg.appendChild(s('text', { x: 4, y: Y0 + ys[0] * S + ys[1] * S / 2, 'text-anchor': 'start' }, document.createTextNode('B: 2')));
      svg.appendChild(s('text', { x: X0 + S / 2, y: 296, 'text-anchor': 'middle' }, document.createTextNode('shaded area = p꜀ = ' + pc.toFixed(3))));
    }
    update();
  };

  /* ====================================================================
   * Marginals, kappa max, lower limits (k = 3)
   * ==================================================================== */
  W.reg.bounds = function (el) {
    var sh = widgetShell('What the marginals allow', 'Set both judges’ category shares. The widget builds the best table those shares permit.');
    var cols = h('div', { class: 'cols' }), left = h('div', { class: 'wbody' }), right = h('div', { class: 'wbody' });
    cols.appendChild(left); cols.appendChild(right); sh.body.appendChild(cols);
    var A = [0.40, 0.30], B = [0.50, 0.30];
    function mk(lbl, arr, idx, color) {
      var sl = slider(lbl + ' category ' + (idx + 1), 0, 1, 0.01, arr[idx], function (v) {
        arr[idx] = v; var other = arr[1 - idx];
        if (v + other > 1) { arr[1 - idx] = Math.round((1 - v) * 100) / 100; sls[arr === A ? (idx === 0 ? 1 : 0) : (idx === 0 ? 3 : 2)].set(arr[1 - idx]); }
        update();
      }, function (v) { return v.toFixed(2); });
      return sl;
    }
    var sls = [mk('Judge A', A, 0), mk('Judge A', A, 1), mk('Judge B', B, 0), mk('Judge B', B, 1)];
    sls.forEach(function (x) { left.appendChild(x.el); });
    var derived = h('p', { class: 'hint' }); left.appendChild(derived);
    var stats = h('div', { class: 'stats' }); left.appendChild(stats);
    var tbl = h('div', { class: 'tbl-wrap' }); right.appendChild(tbl);
    var note = h('p', { class: 'hint' }); right.appendChild(note);
    el.appendChild(sh.root);
    function update() {
      var pA = [A[0], A[1], Math.max(0, 1 - A[0] - A[1])], pB = [B[0], B[1], Math.max(0, 1 - B[0] - B[1])];
      derived.textContent = 'Category 3 gets the rest: Judge A ' + pA[2].toFixed(2) + ', Judge B ' + pB[2].toFixed(2) + '.';
      var pc = 0, i; for (i = 0; i < 3; i++) pc += pA[i] * pB[i];
      var best = K.bestCase(pA, pB), poM = 0; for (i = 0; i < 3; i++) poM += best[i][i];
      var kM = (poM - pc) / (1 - pc);
      var ma = (pA[0] + pA[1] + pA[2]) / 3, mb = (pB[0] + pB[1] + pB[2]) / 3, sab = 0, saa = 0, sbb = 0;
      for (i = 0; i < 3; i++) { sab += (pA[i] - ma) * (pB[i] - mb); saa += Math.pow(pA[i] - ma, 2); sbb += Math.pow(pB[i] - mb, 2); }
      var rm = saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
      var feasible0 = true; for (i = 0; i < 3; i++) if (pA[i] + pB[i] > 1 + 1e-9) feasible0 = false;
      stats.innerHTML = '';
      [['Chance agreement p꜀', fmt(pc), 'Σ pᵢA · pᵢB'], ['Highest p₀ allowed, p₀ₘ', fmt(poM), 'sum of the smaller marginal in each category'], ['κ max, κ_M', fmt(kM), '(p₀ₘ − p꜀) ÷ (1 − p꜀), Eq. 6', true], ['Unattainable share, 1 − κ_M', fmt(1 - kM), 'cost of the judges’ different category widths'], ['r_m (A’s shares vs B’s shares)', fmt(rm, 2), 'correlation between the two marginal vectors'], ['κ if p₀ = 0', feasible0 ? fmt(-pc / (1 - pc)) : 'p₀ = 0 not reachable', 'compare with −1/(k−1) = −0.500']].forEach(function (r) {
        var kk = h('span', { class: 'k', text: r[0] }); if (r[2]) kk.appendChild(h('small', { text: r[2] }));
        stats.appendChild(h('div', { class: 'stat' + (r[3] ? ' hl' : '') }, kk, h('span', { class: 'v', text: r[1] })));
      });
      var t = h('table', { class: 't' }); var hr = h('tr', null, h('th', { text: 'Best case' }), h('th', { class: 'n', text: 'A: 1' }), h('th', { class: 'n', text: 'A: 2' }), h('th', { class: 'n', text: 'A: 3' }), h('th', { class: 'n', text: 'Σ' })); t.appendChild(hr);
      for (i = 0; i < 3; i++) {
        var tr = h('tr', null, h('th', { text: 'B: ' + (i + 1) }));
        for (var j = 0; j < 3; j++) tr.appendChild(h('td', { class: 'n', style: i === j ? 'background:var(--accent-soft);font-weight:600' : '', text: best[i][j].toFixed(2) }));
        tr.appendChild(h('td', { class: 'n', text: pB[i].toFixed(2) })); t.appendChild(tr);
      }
      var fr = h('tr', null, h('th', { text: 'Σ' })); for (i = 0; i < 3; i++) fr.appendChild(h('td', { class: 'n', text: pA[i].toFixed(2) })); fr.appendChild(h('td', { class: 'n', text: '1.00' })); t.appendChild(fr);
      tbl.innerHTML = ''; tbl.appendChild(t);
      note.textContent = 'Diagonal = min(pᵢA, pᵢB). Whatever is left over has to sit off the diagonal, which is disagreement forced by the marginals alone.';
    }
    update();
  };

  /* ====================================================================
   * kappa vs phi (2 x 2)
   * ==================================================================== */
  W.reg.phi = function (el) {
    var sh = widgetShell('κ and φ for a 2×2 table', 'Move the marginals apart and watch φ and κ separate.');
    var cols = h('div', { class: 'cols' }), left = h('div', { class: 'wbody' }), right = h('div', { class: 'wbody' });
    cols.appendChild(left); cols.appendChild(right); sh.body.appendChild(cols);
    var pA = 0.5, pB = 0.5, assoc = 0.8;
    var sA = slider('Judge A, share in category 1', 0.05, 0.95, 0.01, pA, function (v) { pA = v; update(); }, function (v) { return v.toFixed(2); });
    var sB = slider('Judge B, share in category 1', 0.05, 0.95, 0.01, pB, function (v) { pB = v; update(); }, function (v) { return v.toFixed(2); });
    var sC = slider('Strength of agreement (0 = independent, 1 = as aligned as the marginals permit)', 0, 1, 0.01, assoc, function (v) { assoc = v; update(); }, function (v) { return v.toFixed(2); });
    left.appendChild(sA.el); left.appendChild(sB.el); left.appendChild(sC.el);
    left.appendChild(h('div', { class: 'row' }, h('button', { class: 'btn small', type: 'button', text: 'Give B the same marginal as A', onclick: function () { pB = pA; sB.set(pB); update(); } })));
    var stats = h('div', { class: 'stats' }); right.appendChild(stats);
    var tbl = h('div', { class: 'tbl-wrap' }); right.appendChild(tbl);
    var note = h('p', { class: 'hint' }); right.appendChild(note);
    el.appendChild(sh.root);
    function update() {
      var p11lo = Math.max(0, pA + pB - 1), p11hi = Math.min(pA, pB), p11ind = pA * pB;
      var p11 = assoc <= 0 ? p11ind : p11ind + assoc * (p11hi - p11ind);
      var p12 = pB - p11, p21 = pA - p11, p22 = 1 - p11 - p12 - p21; // rows = B, cols = A: m[b][a]
      var T = [[p11, p21], [p12, p22]].map(function (r) { return r.map(function (x) { return x * 1000; }); });
      var st = K.stats(T), best = K.stats(K.bestCase([pA, 1 - pA], [pB, 1 - pB]).map(function (r) { return r.map(function (x) { return x * 1000; }); }));
      stats.innerHTML = '';
      [['κ', fmt(st.kappa), '', true], ['φ', fmt(st.phi), ''], ['κ − φ', fmt(st.kappa - st.phi), 'zero when the marginals match'], ['κ max', fmt(st.kappaMax), ''], ['φ max for these marginals', fmt(best.phi), 'φ of the most aligned table'], ['φ ÷ φ max', fmt(st.phi / best.phi), 'Cohen’s “corrected” φ']].forEach(function (r) {
        var kk = h('span', { class: 'k', text: r[0] }); if (r[2]) kk.appendChild(h('small', { text: r[2] }));
        stats.appendChild(h('div', { class: 'stat' + (r[3] ? ' hl' : '') }, kk, h('span', { class: 'v', text: r[1] })));
      });
      var t = h('table', { class: 't' }, h('tr', null, h('th', { text: '' }), h('th', { class: 'n', text: 'A: 1' }), h('th', { class: 'n', text: 'A: 2' })),
        h('tr', null, h('th', { text: 'B: 1' }), h('td', { class: 'n', text: p11.toFixed(3) }), h('td', { class: 'n', text: p21.toFixed(3) })),
        h('tr', null, h('th', { text: 'B: 2' }), h('td', { class: 'n', text: p12.toFixed(3) }), h('td', { class: 'n', text: p22.toFixed(3) })));
      tbl.innerHTML = ''; tbl.appendChild(t);
      note.textContent = Math.abs(pA - pB) < 0.005 ? 'Marginals equal: κ and φ are the same number, as the paper states.' : 'Marginals differ: κ falls below φ, and the gap grows as the marginals move apart.';
    }
    update();
  };

  /* ====================================================================
   * Sampling distribution of kappa (Monte Carlo) vs. Eq. 7
   * ==================================================================== */
  W.reg.sampling = function (el) {
    var sh = widgetShell('How much does κ move from sample to sample?', 'Population = the paper’s Table 2 proportions. Draw many samples of N units, compare with the paper’s normal approximation.');
    var cols = h('div', { class: 'cols' }), left = h('div', { class: 'wbody' }), right = h('div', { class: 'wbody' });
    cols.appendChild(left); cols.appendChild(right); sh.body.appendChild(cols);
    var pop = PRESETS.table2.m.map(function (r) { return r.map(function (x) { return x / 200; }); });
    var pst = K.stats(pop.map(function (r) { return r.map(function (x) { return x * 1000; }); }));
    var Ns = [20, 40, 100, 200, 500, 1000], Nidx = 3, seed = 7, nDraw = 2000;
    var sN = slider('Sample size N', 0, Ns.length - 1, 1, Nidx, function (v) { Nidx = v; draw(); }, function (v) { return String(Ns[v]); });
    left.appendChild(sN.el);
    left.appendChild(h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', text: 'Draw 2000 new samples', onclick: function () { seed += 1; draw(); } })));
    var stats = h('div', { class: 'stats' }); left.appendChild(stats);
    var svg = s('svg', { viewBox: '0 0 480 250', class: 'viz', role: 'img', 'aria-label': 'Histogram of simulated kappa values with normal curve' });
    right.appendChild(svg);
    var note = h('p', { class: 'hint' }); right.appendChild(note);
    el.appendChild(sh.root);
    function draw() {
      var N = Ns[Nidx], rng = K.rng(seed * 1000 + N), ks = [], cover = 0, i;
      for (i = 0; i < nDraw; i++) {
        var t = K.stats(K.sampleTable(pop, N, rng));
        if (!isFinite(t.kappa)) continue;
        ks.push(t.kappa);
        if (t.ci95[0] <= pst.kappa && pst.kappa <= t.ci95[1]) cover++;
      }
      var mean = ks.reduce(function (a, b) { return a + b; }, 0) / ks.length;
      var sd = Math.sqrt(ks.reduce(function (a, b) { return a + Math.pow(b - mean, 2); }, 0) / ks.length);
      var seP = Math.sqrt(pst.po * (1 - pst.po) / (N * Math.pow(1 - pst.pc, 2)));
      stats.innerHTML = '';
      [['Population κ', fmt(pst.kappa), '', true], ['Average κ̂ across samples', fmt(mean), ''], ['Observed spread (SD of κ̂)', fmt(sd), 'what actually happened'], ['Eq. 7 standard error', fmt(seP), 'what the paper’s formula predicts'], ['Samples whose 95% interval caught the true κ', (100 * cover / ks.length).toFixed(1) + '%', 'target 95%']].forEach(function (r) {
        var kk = h('span', { class: 'k', text: r[0] }); if (r[2]) kk.appendChild(h('small', { text: r[2] }));
        stats.appendChild(h('div', { class: 'stat' + (r[3] ? ' hl' : '') }, kk, h('span', { class: 'v', text: r[1] })));
      });
      // histogram
      var lo = pst.kappa - 4 * Math.max(sd, seP), hi = pst.kappa + 4 * Math.max(sd, seP), nb = 40, bins = [], b;
      for (b = 0; b < nb; b++) bins.push(0);
      ks.forEach(function (v) { var bi = Math.floor((v - lo) / (hi - lo) * nb); if (bi >= 0 && bi < nb) bins[bi]++; });
      var bw = (hi - lo) / nb, dens = bins.map(function (c) { return c / (ks.length * bw); });
      var ymax = Math.max(Math.max.apply(null, dens), 1 / (seP * Math.sqrt(2 * Math.PI))) * 1.08;
      var X0 = 34, X1 = 470, Y0 = 14, Y1 = 214;
      function X(v) { return X0 + (v - lo) / (hi - lo) * (X1 - X0); }
      function Y(d) { return Y1 - d / ymax * (Y1 - Y0); }
      svg.innerHTML = '';
      for (b = 0; b < nb; b++) if (dens[b] > 0) svg.appendChild(s('rect', { x: X(lo + b * bw) + 0.5, y: Y(dens[b]), width: (X1 - X0) / nb - 1, height: Y1 - Y(dens[b]), class: 'h-bar' }));
      var d = '';
      for (i = 0; i <= 120; i++) { var v = lo + (hi - lo) * i / 120, dd = Math.exp(-0.5 * Math.pow((v - pst.kappa) / seP, 2)) / (seP * Math.sqrt(2 * Math.PI)); d += (i ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(dd).toFixed(1); }
      svg.appendChild(s('path', { d: d, class: 'h-curve', fill: 'none' }));
      svg.appendChild(s('line', { x1: X0, y1: Y1, x2: X1, y2: Y1, class: 'ax' }));
      svg.appendChild(s('line', { x1: X(pst.kappa), y1: Y0, x2: X(pst.kappa), y2: Y1, class: 'h-true' }));
      for (i = 0; i <= 4; i++) { var tv = lo + (hi - lo) * i / 4; svg.appendChild(s('text', { x: X(tv), y: 230, 'text-anchor': 'middle' }, document.createTextNode(tv.toFixed(2)))); }
      svg.appendChild(s('text', { x: (X0 + X1) / 2, y: 246, 'text-anchor': 'middle' }, document.createTextNode('κ̂ from each sample · line = normal curve from Eq. 7')));
      note.textContent = N <= 40 ? 'Small N: the histogram is lumpier and the interval catches the true κ less often than 95%. The paper asks for N of about 100 or more for this reason.' : 'Bars are the simulated κ̂; the curve is the normal distribution the paper’s formula implies. They match closely once N is large.';
    }
    draw();
  };

  /* ====================================================================
   * z test for two independent kappas
   * ==================================================================== */
  W.reg.zdiff = function (el) {
    var sh = widgetShell('Compare two independent κ values', 'Eq. 9: z = (κ₁ − κ₂) ÷ √(σ₁² + σ₂²)');
    var v = { k1: 0.492, s1: 0.055, k2: 0.31, s2: 0.07 };
    var row = h('div', { class: 'row' });
    var out = h('div', { class: 'stats' });
    [['k1', 'κ₁'], ['s1', 'σ₁'], ['k2', 'κ₂'], ['s2', 'σ₂']].forEach(function (f) {
      var i = id(), inp = h('input', { type: 'number', step: 0.001, value: v[f[0]], id: i });
      inp.addEventListener('input', function () { v[f[0]] = parseFloat(inp.value); calc(); });
      row.appendChild(h('div', { class: 'ctl' }, h('label', { for: i, text: f[1] }), inp));
    });
    sh.body.appendChild(row); sh.body.appendChild(out); el.appendChild(sh.root);
    function calc() {
      var z = K.zDiff(v.k1, v.s1, v.k2, v.s2), p = K.pTwoSided(z);
      out.innerHTML = '';
      [['z', fmt(z, 2), true], ['two-sided p', p < 0.001 ? '< .001' : p.toFixed(3), false], ['Verdict at 5%', Math.abs(z) > 1.96 ? 'reliably different' : 'cannot tell them apart', false]].forEach(function (r) {
        out.appendChild(h('div', { class: 'stat' + (r[2] ? ' hl' : '') }, h('span', { class: 'k', text: r[0] }), h('span', { class: 'v', text: r[1] })));
      });
    }
    calc();
  };

  /* ====================================================================
   * Worked example: Table 2, fill-in-the-blank
   * ==================================================================== */
  W.reg.worked = function (el) {
    var m = PRESETS.table2.m, st = K.stats(m);
    var sh = widgetShell('Rebuild the paper’s illustrative example', 'Table 2 counts. Work each line by hand or in a notebook, type it in, press Enter.');
    var tbl = h('div', { class: 'tbl-wrap' });
    var t = h('table', { class: 't' }, h('tr', null, h('th', { text: 'Judge B ↓ / Judge A →' }), h('th', { class: 'n', text: '1' }), h('th', { class: 'n', text: '2' }), h('th', { class: 'n', text: '3' }), h('th', { class: 'n', text: 'Σ' })));
    for (var i = 0; i < 3; i++) { var tr = h('tr', null, h('th', { text: String(i + 1) })); for (var j = 0; j < 3; j++) tr.appendChild(h('td', { class: 'n', style: i === j ? 'background:var(--accent-soft);font-weight:600' : '', text: String(m[i][j]) })); tr.appendChild(h('td', { class: 'n', text: String(st.rowT[i]) })); t.appendChild(tr); }
    var fr = h('tr', null, h('th', { text: 'Σ' })); st.colT.forEach(function (c) { fr.appendChild(h('td', { class: 'n', text: String(c) })); }); fr.appendChild(h('td', { class: 'n', text: '200' })); t.appendChild(fr);
    tbl.appendChild(t); sh.body.appendChild(tbl);
    var steps = [
      { l: 'f₀ = number of agreements', a: st.fo, tol: 0.5, why: '88 + 40 + 12 = 140.' },
      { l: 'f꜀ = chance-expected agreements', a: st.fc, tol: 0.05, why: 'Row total × column total ÷ N on each diagonal cell: 120·100/200 + 60·60/200 + 20·40/200 = 60 + 18 + 4 = 82.' },
      { l: 'κ  (Eq. 2)', a: st.kappa, tol: 0.002, why: '(140 − 82) ÷ (200 − 82) = 58 ÷ 118 = .492.' },
      { l: 'p₀ᴹ = Σ min(pᵢA, pᵢB)', a: st.poM, tol: 0.002, why: 'A: .50, .30, .20. B: .60, .30, .10. Smaller of each pair: .50 + .30 + .10 = .90.' },
      { l: 'κ_M  (Eq. 6)', a: st.kappaMax, tol: 0.002, why: '(.90 − .41) ÷ (1 − .41) = .49 ÷ .59 = .831.' },
      { l: 'σκ  (Eq. 7)', a: st.se, tol: 0.001, why: '√(.70 · .30 ÷ (200 · .59²)) = √(.21 ÷ 69.62) = .055.' },
      { l: 'Upper end of the 95% interval', a: st.ci95[1], tol: 0.003, why: '.492 + 1.96 · .055 = .600 (the paper rounds σκ first). The lower end is .384.' },
      { l: 'σκ₀  (Eq. 10)', a: st.se0, tol: 0.001, why: '√(.41 ÷ (200 · .59)) = √(.41 ÷ 118) = .059.' },
      { l: 'z = κ ÷ σκ₀', a: st.z0, tol: 0.1, why: '.492 ÷ .059 = 8.34, far past 3.29, so p < .001.' }
    ];
    var list = h('div');
    steps.forEach(function (stp) {
      var i = id(), inp = h('input', { type: 'text', inputmode: 'decimal', id: i, 'aria-label': stp.l, placeholder: 'your answer' });
      var res = h('span', { class: 'res' });
      var row = h('div', { class: 'step' }, h('label', { for: i, text: stp.l }), inp, res, h('div', { class: 'why', html: '<b>' + fmt(stp.a, stp.tol >= 0.1 ? 2 : 3).replace(/\.000$/, '') + '</b> — ' + stp.why }));
      function check() {
        var x = parseFloat(inp.value.replace(',', '.'));
        if (isNaN(x)) { res.textContent = ''; return; }
        var ok = Math.abs(x - stp.a) <= stp.tol;
        res.textContent = ok ? '✓' : '✗'; res.className = 'res ' + (ok ? 'ok' : 'no');
        if (ok) row.classList.add('shown');
      }
      inp.addEventListener('change', check); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
      row.appendChild(h('button', { class: 'btn small', type: 'button', text: 'Show', style: 'display:none' }));
      list.appendChild(row);
      row.addEventListener('dblclick', function () { row.classList.toggle('shown'); });
    });
    sh.body.appendChild(list);
    sh.body.appendChild(h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', text: 'Show all working', onclick: function () { list.querySelectorAll('.step').forEach(function (r) { r.classList.add('shown'); }); } }),
      h('span', { class: 'hint', text: 'A ✓ reveals the working for that line. Double-click a line to toggle it.' })));
    el.appendChild(sh.root);
  };

  /* ====================================================================
   * Prevalence and kappa (two equally accurate raters)
   * ==================================================================== */
  W.reg.prevalence = function (el) {
    var sh = widgetShell('Same accuracy, different κ', 'Two independent raters, each correct with the probability you choose. Only the base rate of the “rare” category changes.');
    var cols = h('div', { class: 'cols' }), left = h('div', { class: 'wbody' }), right = h('div', { class: 'wbody' });
    cols.appendChild(left); cols.appendChild(right); sh.body.appendChild(cols);
    var prev = 0.5, aA = 0.95, aB = 0.95;
    var sP = slider('Base rate of the rare category (e.g. true breaches)', 0.01, 0.99, 0.01, prev, function (v) { prev = v; update(); }, function (v) { return (v * 100).toFixed(0) + '%'; });
    var sA = slider('Rater A accuracy', 0.5, 0.999, 0.001, aA, function (v) { aA = v; update(); }, function (v) { return (v * 100).toFixed(1) + '%'; });
    var sB = slider('Rater B accuracy', 0.5, 0.999, 0.001, aB, function (v) { aB = v; update(); }, function (v) { return (v * 100).toFixed(1) + '%'; });
    left.appendChild(sP.el); left.appendChild(sA.el); left.appendChild(sB.el);
    var stats = h('div', { class: 'stats' }); left.appendChild(stats);
    var svg = s('svg', { viewBox: '0 0 440 260', class: 'viz', role: 'img', 'aria-label': 'Kappa as a function of base rate' });
    right.appendChild(svg);
    right.appendChild(h('p', { class: 'hint', text: 'Curve: κ as the base rate moves, with both accuracies held where the sliders are. Dot: current setting. Dashed line: raw agreement p₀.' }));
    el.appendChild(sh.root);
    function calc(p) { var T = K.modelProbs([p, 1 - p], aA, aB).map(function (r) { return r.map(function (x) { return x * 10000; }); }); return K.stats(T); }
    function update() {
      var c = calc(prev);
      stats.innerHTML = '';
      [['Raw agreement p₀', fmt(c.po), 'looks great in all settings', false], ['Chance agreement p꜀', fmt(c.pc), 'rises as one category dominates', false], ['κ', fmt(c.kappa), '', true]].forEach(function (r) {
        var kk = h('span', { class: 'k', text: r[0] }); if (r[2]) kk.appendChild(h('small', { text: r[2] }));
        stats.appendChild(h('div', { class: 'stat' + (r[3] ? ' hl' : '') }, kk, h('span', { class: 'v', text: r[1] })));
      });
      var X0 = 38, X1 = 428, Y0 = 12, Y1 = 220;
      function X(p) { return X0 + p * (X1 - X0); } function Y(v) { return Y1 - v * (Y1 - Y0); }
      svg.innerHTML = '';
      [0, 0.25, 0.5, 0.75, 1].forEach(function (v) { svg.appendChild(s('line', { x1: X0, x2: X1, y1: Y(v), y2: Y(v), class: 'grid' })); svg.appendChild(s('text', { x: 4, y: Y(v) + 4 }, document.createTextNode(v.toFixed(2)))); });
      [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { svg.appendChild(s('text', { x: X(p), y: 236, 'text-anchor': 'middle' }, document.createTextNode((p * 100) + '%'))); });
      svg.appendChild(s('text', { x: (X0 + X1) / 2, y: 254, 'text-anchor': 'middle' }, document.createTextNode('base rate of the rare category')));
      var dk = '', dp = '';
      for (var i = 1; i <= 99; i++) { var p = i / 100, cc = calc(p); dk += (i > 1 ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Y(Math.max(-0.05, cc.kappa)).toFixed(1); dp += (i > 1 ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Y(cc.po).toFixed(1); }
      svg.appendChild(s('path', { d: dp, class: 'h-dash', fill: 'none' }));
      svg.appendChild(s('path', { d: dk, class: 'h-curve', fill: 'none' }));
      svg.appendChild(s('circle', { cx: X(prev), cy: Y(Math.max(-0.05, c.kappa)), r: 5, class: 'h-dot' }));
    }
    update();
  };

  /* ====================================================================
   * Capstone lab: two noisy raters, hidden truth, three categories
   * ==================================================================== */
  W.reg.lab = function (el) {
    var sh = widgetShell('Triage lab', 'Two analysts label N breaks. Truth is hidden; each analyst is right with the probability you set and errs evenly otherwise.');
    var cols = h('div', { class: 'cols' }), left = h('div', { class: 'wbody' }), right = h('div', { class: 'wbody' });
    cols.appendChild(left); cols.appendChild(right); sh.body.appendChild(cols);
    var P = [0.5, 0.3], aA = 0.85, aB = 0.8, N = 200, seed = 11;
    var sp1 = slider('True share: market-data breaks', 0.05, 0.9, 0.01, P[0], function (v) { P[0] = v; if (v + P[1] > 0.95) { P[1] = Math.round((0.95 - v) * 100) / 100; sp2.set(P[1]); } run(); }, function (v) { return (v * 100).toFixed(0) + '%'; });
    var sp2 = slider('True share: booking breaks', 0.05, 0.9, 0.01, P[1], function (v) { P[1] = v; if (v + P[0] > 0.95) { P[0] = Math.round((0.95 - v) * 100) / 100; sp1.set(P[0]); } run(); }, function (v) { return (v * 100).toFixed(0) + '%'; });
    var sa = slider('Analyst A accuracy', 0.4, 0.99, 0.01, aA, function (v) { aA = v; run(); }, function (v) { return (v * 100).toFixed(0) + '%'; });
    var sb = slider('Analyst B accuracy', 0.4, 0.99, 0.01, aB, function (v) { aB = v; run(); }, function (v) { return (v * 100).toFixed(0) + '%'; });
    var Ns = [30, 60, 100, 200, 500, 2000];
    var sn = slider('Number of breaks N', 0, Ns.length - 1, 1, 3, function (v) { N = Ns[v]; run(); }, function (v) { return String(Ns[v]); });
    [sp1, sp2, sa, sb, sn].forEach(function (x) { left.appendChild(x.el); });
    left.appendChild(h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', text: 'Draw a new sample', onclick: function () { seed++; run(); } })));
    var info = h('div', { class: 'stats' }); left.appendChild(info);
    var host = h('div'); right.appendChild(host);
    el.appendChild(sh.root);
    var mw = matrixWidget(host, { preset: 'table2', stats: ['po', 'pc', 'kappa', 'kmax', 'se', 'ci', 'z0'], editable: false, scenario: false, presets: ['table2'], title: 'The sample you drew', hint: 'Read-only. Same statistics as before.', onChange: null });
    mw.root.querySelector('select') && (mw.root.querySelector('select').parentNode.style.display = 'none');
    function run() {
      var prev = [P[0], P[1], Math.max(0.01, 1 - P[0] - P[1])];
      var pop = K.modelProbs(prev, aA, aB), rng = K.rng(seed * 7919 + N), m = K.sampleTable(pop, N, rng);
      mw.set(m);
      var truth = K.stats(pop.map(function (r) { return r.map(function (x) { return x * 100000; }); })), st = K.stats(m);
      var bt = K.bootstrap(m, 1000, K.rng(seed + 99));
      info.innerHTML = '';
      [['True κ for this setup', fmt(truth.kappa), 'infinite sample', true], ['This sample’s κ̂', fmt(st.kappa), ''], ['Interval from Eq. 7', '[' + fmt(st.ci95[0]) + ', ' + fmt(st.ci95[1]) + ']', 'the paper’s formula'], ['Bootstrap interval', '[' + fmt(bt.lo) + ', ' + fmt(bt.hi) + ']', '1000 resamples of this table (not in the paper)'], ['Interval holds the true κ?', (st.ci95[0] <= truth.kappa && truth.kappa <= st.ci95[1]) ? 'yes' : 'no', '']].forEach(function (r) {
        var kk = h('span', { class: 'k', text: r[0] }); if (r[2]) kk.appendChild(h('small', { text: r[2] }));
        info.appendChild(h('div', { class: 'stat' + (r[3] ? ' hl' : '') }, kk, h('span', { class: 'v', text: r[1] })));
      });
    }
    run();
  };

  /* ---------- mount ---------- */
  W.mount = function (root) {
    root.querySelectorAll('[data-w]').forEach(function (el) {
      if (el.dataset.mounted) return;
      el.dataset.mounted = '1';
      var o = {}; try { o = el.dataset.opts ? JSON.parse(el.dataset.opts) : {}; } catch (e) { o = {}; }
      var f = W.reg[el.dataset.w];
      if (f) f(el, o); else el.textContent = 'Unknown widget: ' + el.dataset.w;
    });
  };

  g.W = W;
})(window);
