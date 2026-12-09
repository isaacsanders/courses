/* widgets.js - interactive labs part 1 (core helpers + labs for modules 1-3, 6, 8, 9).
   Every lab mounts from a  <div data-w="name" data-opts='{...}'>  element and uses HNSWLib for all computation. */
(function () {
  'use strict';
  var L = window.HNSWLib;
  var W = {};
  window.HNSWWidgets = {
    reg: W,
    mount: function (node) {
      var name = node.getAttribute('data-w'), f = W[name];
      if (!f) throw new Error('unknown widget ' + name);
      var o = {};
      try { o = JSON.parse(node.getAttribute('data-opts') || '{}'); } catch (e) {}
      f(node, o);
    }
  };

  /* ---------- tiny DOM helpers (children may be strings, nodes or arrays) ---------- */
  function add(parent, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { for (var i = 0; i < c.length; i++) add(parent, c[i]); return; }
    parent.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  function h(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) add(n, arguments[i]);
    return n;
  }
  var NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    for (var i = 2; i < arguments.length; i++) add(n, arguments[i]);
    return n;
  }
  function shell(root, o) {
    root.className = 'lab'; root.innerHTML = '';
    var head = h('div', { class: 'lab-h' }, h('span', null, 'Lab'), h('b', null, o.title || 'Interactive lab'));
    root.appendChild(head);
    if (o.tryit) root.appendChild(h('div', { class: 'try', html: '<b>Try this:</b> ' + o.tryit }));
    var body = h('div'); root.appendChild(body); return body;
  }
  function ctrl(label, min, max, step, val, fmt, onChange) {
    var out = h('output', null, fmt ? fmt(val) : String(val));
    var inp = h('input', { type: 'range', min: min, max: max, step: step, value: val, 'aria-label': label });
    inp.addEventListener('input', function () { var v = parseFloat(inp.value); out.textContent = fmt ? fmt(v) : String(v); });
    inp.addEventListener('change', function () { onChange(parseFloat(inp.value)); });
    var wrap = h('div', { class: 'ctrl' }, h('label', null, h('span', null, label), out), inp);
    wrap.input = inp; wrap.out = out;
    wrap.set = function (v) { inp.value = v; out.textContent = fmt ? fmt(v) : String(v); };
    return wrap;
  }
  function select(label, options, val, onChange) {
    var sel = h('select', { 'aria-label': label });
    options.forEach(function (o) { var op = h('option', { value: o[0] }, o[1]); if (String(o[0]) === String(val)) op.selected = true; sel.appendChild(op); });
    sel.addEventListener('change', function () { onChange(sel.value); });
    var wrap = h('div', { class: 'ctrl' }, h('label', null, h('span', null, label)), sel);
    wrap.sel = sel; return wrap;
  }
  function readout(items) {
    var box = h('div', { class: 'readout' });
    box.update = function (arr) { box.innerHTML = ''; arr.forEach(function (it) { box.appendChild(h('div', null, it[0], h('b', null, it[1]))); }); };
    if (items) box.update(items);
    return box;
  }
  function fmtN(x, d) { return (Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toLocaleString('en-US', { maximumFractionDigits: d || 0 }); }
  var COL = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
  W._u = { add: add, h: h, s: s, shell: shell, ctrl: ctrl, select: select, readout: readout, fmtN: fmtN, COL: COL, NS: NS };

  /* ---------- generic line chart (SVG) ---------- */
  function niceTicks(lo, hi, n) {
    var span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = (n * step) / span;
    if (err <= 0.15) step *= 10; else if (err <= 0.35) step *= 5; else if (err <= 0.75) step *= 2;
    var out = []; for (var v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(Math.round(v / step) * step);
    return out;
  }
  function lineChart(o) {
    var Wd = o.w || 640, Ht = o.h || 340, m = { l: 58, r: 16, t: 14, b: 46 };
    var pw = Wd - m.l - m.r, ph = Ht - m.t - m.b;
    var xs = [], ys = [];
    o.series.forEach(function (se) { se.points.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    var xmin = o.xmin !== undefined ? o.xmin : Math.min.apply(null, xs), xmax = o.xmax !== undefined ? o.xmax : Math.max.apply(null, xs);
    var ymin = o.ymin !== undefined ? o.ymin : Math.min.apply(null, ys), ymax = o.ymax !== undefined ? o.ymax : Math.max.apply(null, ys);
    if (!isFinite(xmin)) { xmin = 0; xmax = 1; ymin = 0; ymax = 1; }
    if (xmin === xmax) { xmin -= 1; xmax += 1; } if (ymin === ymax) { ymin -= 1; ymax += 1; }
    if (o.ylog) { ymin = Math.pow(10, Math.floor(Math.log10(ymin))); ymax = Math.pow(10, Math.ceil(Math.log10(ymax))); }
    if (o.xlog) { xmin = Math.pow(10, Math.floor(Math.log10(xmin))); xmax = Math.pow(10, Math.ceil(Math.log10(xmax))); }
    function tx(v) { var a = o.xlog ? Math.log10(v) : v, lo = o.xlog ? Math.log10(xmin) : xmin, hi = o.xlog ? Math.log10(xmax) : xmax; return m.l + (a - lo) / (hi - lo) * pw; }
    function ty(v) { var a = o.ylog ? Math.log10(v) : v, lo = o.ylog ? Math.log10(ymin) : ymin, hi = o.ylog ? Math.log10(ymax) : ymax; return m.t + ph - (a - lo) / (hi - lo) * ph; }
    var svg = s('svg', { viewBox: '0 0 ' + Wd + ' ' + Ht, class: 'viz', role: 'img', 'aria-label': o.title || 'chart' });
    function ticks(lo, hi, log) {
      if (!log) return niceTicks(lo, hi, 5);
      var t = []; for (var e = Math.log10(lo); e <= Math.log10(hi) + 1e-9; e++) t.push(Math.pow(10, Math.round(e))); return t;
    }
    ticks(ymin, ymax, o.ylog).forEach(function (v) {
      svg.appendChild(s('line', { x1: m.l, x2: m.l + pw, y1: ty(v), y2: ty(v), class: 'grid' }));
      svg.appendChild(s('text', { x: m.l - 6, y: ty(v) + 4, 'text-anchor': 'end' }, o.fmtY ? o.fmtY(v) : fmtN(v, v < 10 && v % 1 ? 2 : 0)));
    });
    ticks(xmin, xmax, o.xlog).forEach(function (v) {
      svg.appendChild(s('line', { x1: tx(v), x2: tx(v), y1: m.t, y2: m.t + ph, class: 'grid' }));
      svg.appendChild(s('text', { x: tx(v), y: m.t + ph + 16, 'text-anchor': 'middle' }, o.fmtX ? o.fmtX(v) : fmtN(v, 0)));
    });
    svg.appendChild(s('line', { x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph, class: 'axis' }));
    svg.appendChild(s('line', { x1: m.l, x2: m.l, y1: m.t, y2: m.t + ph, class: 'axis' }));
    if (o.xlabel) svg.appendChild(s('text', { x: m.l + pw / 2, y: Ht - 6, 'text-anchor': 'middle' }, o.xlabel));
    if (o.ylabel) svg.appendChild(s('text', { x: 14, y: m.t + ph / 2, 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + (m.t + ph / 2) + ')' }, o.ylabel));
    o.series.forEach(function (se, si) {
      var col = se.color || COL[si % COL.length];
      var pts = se.points.slice().sort(function (a, b) { return a[0] - b[0]; });
      if (pts.length > 1) svg.appendChild(s('polyline', { points: pts.map(function (p) { return tx(p[0]).toFixed(1) + ',' + ty(p[1]).toFixed(1); }).join(' '), fill: 'none', style: 'stroke:' + col + ';stroke-width:2;' + (se.dash ? 'stroke-dasharray:6 4;' : ''), 'stroke-linejoin': 'round' }));
      pts.forEach(function (p) {
        svg.appendChild(s('circle', { cx: tx(p[0]), cy: ty(p[1]), r: 4.5, style: 'fill:' + col + ';stroke:var(--surface);stroke-width:2' }, s('title', null, se.name + ': x=' + fmtN(p[0], 2) + ', y=' + fmtN(p[1], 3))));
      });
    });
    var legend = h('div', { class: 'legend' });
    o.series.forEach(function (se, si) { legend.appendChild(h('span', null, h('i', { style: 'background:' + (se.color || COL[si % COL.length]) }), se.name)); });
    var rows = '<tr><th>series</th><th>x</th><th>y</th></tr>';
    o.series.forEach(function (se) { se.points.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { rows += '<tr><td>' + se.name + '</td><td class="n">' + fmtN(p[0], 2) + '</td><td class="n">' + fmtN(p[1], 4) + '</td></tr>'; }); });
    var det = h('details', { class: 'tbl' }, h('summary', null, 'Table view'), h('table', { class: 't', html: rows }));
    return h('div', null, svg, legend, det);
  }
  W._u.lineChart = lineChart;

  /* ---------- 2D drawing helper ---------- */
  function plane(wd, ht, dw, dh, pad) {
    pad = pad === undefined ? 8 : pad;
    var sc = Math.min((wd - 2 * pad) / dw, (ht - 2 * pad) / dh);
    var svg = s('svg', { viewBox: '0 0 ' + wd + ' ' + ht, class: 'viz', role: 'img' });
    var P = { svg: svg, sc: sc, X: function (x) { return pad + x * sc; }, Y: function (y) { return pad + y * sc; } };
    P.inv = function (ev) {
      var r = svg.getBoundingClientRect(), k = wd / r.width;
      return [((ev.clientX - r.left) * k - pad) / sc, ((ev.clientY - r.top) * k - pad) / sc];
    };
    return P;
  }
  W._u.plane = plane;

  /* =====================================================================
     Lab: greedy routing on a k-NN graph (module 1)
     ===================================================================== */
  W.knnGreedy = function (root, o) {
    var body = shell(root, o);
    var st = { k: 3, preset: 'uniform', seed: 1, q: [0.7, 0.45], start: 0, n: 150 };
    var data, adj, P, status = readout();
    function gen() {
      var rng = L.mulberry32(st.seed * 7919 + 3); data = [];
      var i;
      if (st.preset === 'uniform') { for (i = 0; i < st.n; i++) data.push(Float64Array.of(rng() * 1.6, rng())); }
      else {
        for (i = 0; i < st.n; i++) {
          var cx = i % 2 ? 1.25 : 0.35;
          data.push(Float64Array.of(Math.min(1.6, Math.max(0, cx + 0.12 * L.gauss(rng))), Math.min(1, Math.max(0, 0.5 + 0.15 * L.gauss(rng)))));
        }
      }
      adj = L.knnGraph(data, st.k);
      st.start = Math.floor(rng() * st.n);
    }
    var wrap = h('div', { class: 'svgwrap' });
    function draw() {
      adj = L.knnGraph(data, st.k);
      P = plane(640, 400, 1.6, 1, 8); var svg = P.svg;
      var q = Float64Array.from(st.q), seen = {}, i, j;
      for (i = 0; i < data.length; i++) for (j = 0; j < adj[i].length; j++) {
        var a = i, b = adj[i][j], key = a < b ? a + '_' + b : b + '_' + a;
        if (seen[key]) continue; seen[key] = 1;
        svg.appendChild(s('line', { x1: P.X(data[a][0]), y1: P.Y(data[a][1]), x2: P.X(data[b][0]), y2: P.Y(data[b][1]), style: 'stroke:var(--grid);stroke-width:1' }));
      }
      var g = L.greedyWalk(adj, data, q, st.start), truth = L.bruteForce(data, q, 1)[0];
      for (i = 0; i + 1 < g.path.length; i++) svg.appendChild(s('line', { x1: P.X(data[g.path[i]][0]), y1: P.Y(data[g.path[i]][1]), x2: P.X(data[g.path[i + 1]][0]), y2: P.Y(data[g.path[i + 1]][1]), style: 'stroke:var(--s2);stroke-width:3' }));
      data.forEach(function (p) { svg.appendChild(s('circle', { cx: P.X(p[0]), cy: P.Y(p[1]), r: 3, style: 'fill:var(--muted)' })); });
      svg.appendChild(s('circle', { cx: P.X(data[truth][0]), cy: P.Y(data[truth][1]), r: 9, style: 'fill:none;stroke:var(--s3);stroke-width:3' }));
      svg.appendChild(s('circle', { cx: P.X(data[st.start][0]), cy: P.Y(data[st.start][1]), r: 7, style: 'fill:var(--s1);stroke:var(--surface);stroke-width:2' }));
      svg.appendChild(s('circle', { cx: P.X(data[g.end][0]), cy: P.Y(data[g.end][1]), r: 6, style: 'fill:var(--s2);stroke:var(--surface);stroke-width:2' }));
      svg.appendChild(s('path', { d: 'M' + P.X(q[0]) + ' ' + (P.Y(q[1]) - 9) + ' l3 6 l6 1 l-5 4 l1 6 l-5 -3 l-5 3 l1 -6 l-5 -4 l6 -1 z', style: 'fill:var(--text)' }));
      wrap.innerHTML = ''; wrap.appendChild(svg);
      svg.addEventListener('click', function (ev) { var p = P.inv(ev); st.q = [Math.max(0, Math.min(1.6, p[0])), Math.max(0, Math.min(1, p[1]))]; draw(); });
      // success rate over random (query,start) pairs
      var rng = L.mulberry32(99), ok = 0, T = 300;
      for (var t = 0; t < T; t++) {
        var qq = st.preset === 'uniform' ? Float64Array.of(rng() * 1.6, rng()) : (function () { var b = data[Math.floor(rng() * data.length)]; return Float64Array.of(b[0] + 0.02 * L.gauss(rng), b[1] + 0.02 * L.gauss(rng)); })();
        var tr = L.bruteForce(data, qq, 1)[0], gg = L.greedyWalk(adj, data, qq, Math.floor(rng() * data.length));
        if (gg.end === tr) ok++;
      }
      status.update([['Hops on this walk', g.path.length - 1], ['Distance computations', g.ndist], ['Found the true nearest?', g.end === truth ? 'yes' : 'NO - stuck'], ['Success over 300 random (query, start) pairs', Math.round(100 * ok / T) + '%']]);
    }
    var kc = ctrl('Links per node (k)', 1, 12, 1, st.k, null, function (v) { st.k = v; draw(); });
    var pre = select('Data', [['uniform', 'Uniform cloud'], ['clusters', 'Two separated clusters']], st.preset, function (v) { st.preset = v; gen(); draw(); });
    var rs = h('button', { class: 'btn', onclick: function () { st.start = Math.floor(Math.random() * st.n); draw(); } }, 'New random start');
    var ns = h('button', { class: 'btn', onclick: function () { st.seed++; gen(); draw(); } }, 'New data');
    body.appendChild(h('div', { class: 'ctrls' }, kc, pre, rs, ns));
    body.appendChild(h('div', { class: 'legend' }, h('span', null, h('i', { class: 'dot', style: 'background:var(--s1)' }), 'start'), h('span', null, h('i', { class: 'dot', style: 'background:var(--s2)' }), 'where greedy stopped'), h('span', null, h('i', { class: 'dot', style: 'background:transparent;border:3px solid var(--s3);box-sizing:border-box' }), 'true nearest neighbour'), h('span', null, '★ query (click the plot to move it)')));
    body.appendChild(wrap); body.appendChild(status);
    gen(); draw();
  };

  /* =====================================================================
     Lab: 1D hierarchy = skip list (module 2)
     ===================================================================== */
  W.layers1d = function (root, o) {
    var body = shell(root, o);
    var st = { n: 48, M: 3, mode: 'auto', seed: 4, q: 0.63, ef: 1 }, idx, status = readout(), wrap = h('div', { class: 'svgwrap' });
    function build() {
      var rng = L.mulberry32(st.seed * 31 + 7), data = [];
      for (var i = 0; i < st.n; i++) data.push(Float64Array.of(rng()));
      idx = L.buildIndex(data, { M: st.M, Mmax0: 2 * st.M, efConstruction: 60, seed: st.seed, mL: st.mode === 'flat' ? 0 : undefined });
    }
    function draw() {
      var Wd = 720, rowH = 74, top = 24, nL = idx.maxLevel + 1, Ht = top + nL * rowH + 20, padx = 20;
      var svg = s('svg', { viewBox: '0 0 ' + Wd + ' ' + Ht, class: 'viz', role: 'img', 'aria-label': 'Layers of a 1D HNSW index' });
      var X = function (v) { return padx + v * (Wd - 2 * padx); };
      var q = Float64Array.of(st.q), r = idx.search(q, 1, st.ef, true), expanded = {};
      r.trace.forEach(function (t) { expanded[t.layer + '_' + t.id] = 1; });
      for (var li = 0; li < nL; li++) {
        var l = nL - 1 - li, y = top + li * rowH + rowH - 18;
        svg.appendChild(s('text', { x: 4, y: y - 24 }, 'layer ' + l));
        svg.appendChild(s('line', { x1: padx, x2: Wd - padx, y1: y, y2: y, style: 'stroke:var(--grid);stroke-width:1' }));
        var seen = {};
        for (var id = 0; id < idx.size(); id++) {
          if (idx.level[id] < l) continue;
          idx.nbrs[id][l].forEach(function (nb) {
            var a = Math.min(id, nb), b = Math.max(id, nb), key = a + '_' + b; if (seen[key]) return; seen[key] = 1;
            var x1 = X(idx.data[a][0]), x2 = X(idx.data[b][0]), mid = (x1 + x2) / 2, ht = Math.min(34, 5 + Math.abs(x2 - x1) * 0.22);
            svg.appendChild(s('path', { d: 'M' + x1 + ' ' + y + ' Q' + mid + ' ' + (y - ht * 1.7) + ' ' + x2 + ' ' + y, fill: 'none', style: 'stroke:var(--s' + ((l % 3) + 1) + ');stroke-width:1.2;opacity:.75' }));
          });
        }
        for (id = 0; id < idx.size(); id++) {
          if (idx.level[id] < l) continue;
          var ex = expanded[l + '_' + id];
          svg.appendChild(s('circle', { cx: X(idx.data[id][0]), cy: y, r: ex ? 6 : 3.2, style: ex ? 'fill:var(--text);stroke:var(--surface);stroke-width:2' : 'fill:var(--s' + ((l % 3) + 1) + ')' }));
        }
      }
      svg.appendChild(s('line', { x1: X(st.q), x2: X(st.q), y1: 8, y2: Ht - 12, style: 'stroke:var(--s2);stroke-width:2;stroke-dasharray:5 4' }));
      svg.appendChild(s('text', { x: X(st.q) + 4, y: 14, style: 'fill:var(--s2)' }, 'query'));
      var found = idx.data[r.ids[0]][0], bf = L.bruteForce(idx.data, q, 1)[0];
      svg.appendChild(s('rect', { x: X(found) - 5, y: Ht - 14, width: 10, height: 10, style: 'fill:var(--s3)' }));
      svg.addEventListener('click', function (ev) { var rc = svg.getBoundingClientRect(); st.q = Math.max(0, Math.min(1, ((ev.clientX - rc.left) * (Wd / rc.width) - padx) / (Wd - 2 * padx))); draw(); });
      wrap.innerHTML = ''; wrap.appendChild(svg);
      var st2 = L.layerStats(idx);
      status.update([['Elements per layer (0 → top)', st2.counts.join(' / ')], ['Distance computations', r.ndist + ' of ' + st.n + ' (brute force)'], ['Nodes expanded (black)', r.trace.length], ['Found true nearest?', r.ids[0] === bf ? 'yes' : 'no']]);
    }
    body.appendChild(h('div', { class: 'ctrls' },
      ctrl('Elements N', 16, 90, 1, st.n, null, function (v) { st.n = v; build(); draw(); }),
      ctrl('M (links per element)', 2, 8, 1, st.M, null, function (v) { st.M = v; build(); draw(); }),
      ctrl('Search ef', 1, 12, 1, st.ef, null, function (v) { st.ef = v; draw(); }),
      select('Layers', [['auto', 'Hierarchy: mL = 1/ln(M)'], ['flat', 'Single layer: mL = 0']], st.mode, function (v) { st.mode = v; build(); draw(); }),
      h('button', { class: 'btn', onclick: function () { st.seed++; build(); draw(); } }, 'New points')));
    body.appendChild(h('div', { class: 'legend' }, h('span', null, 'Each row is one layer. Arcs are links; black dots are nodes whose neighbours the search examined; the green square is the answer. Click anywhere to move the query.')));
    body.appendChild(wrap); body.appendChild(status);
    build(); draw();
  };

  /* =====================================================================
     Lab: level sampler (module 3)
     ===================================================================== */
  W.levelSampler = function (root, o) {
    var body = shell(root, o);
    var st = { M: 16, mult: 1, N: 20000, seed: 1 }, out = h('div'), status = readout();
    function run() {
      var mL = st.mult / Math.log(st.M), rng = L.mulberry32(st.seed * 17), idx = new L.HNSW({ M: st.M, mL: mL, rng: rng });
      var counts = [], sum = 0, mx = 0;
      for (var i = 0; i < st.N; i++) { var l = idx.randomLevel(); sum += l; if (l > mx) mx = l; for (var k = 0; k <= l; k++) counts[k] = (counts[k] || 0) + 1; }
      var p = L.theory.pUp(mL), rows = '<tr><th>layer ℓ</th><th class="n">elements on layer ℓ (observed)</th><th class="n">N·p<sup>ℓ</sup> (theory)</th></tr>';
      for (k = 0; k < counts.length; k++) rows += '<tr><td>' + k + '</td><td class="n">' + counts[k] + '</td><td class="n">' + fmtN(L.theory.expectedLayerSize(st.N, mL, k), 1) + '</td></tr>';
      var maxC = counts[0], Wd = 640, bh = 22, Ht = counts.length * (bh + 6) + 10;
      var svg = s('svg', { viewBox: '0 0 ' + Wd + ' ' + Ht, class: 'viz', role: 'img', 'aria-label': 'Elements per layer, log scale' });
      for (k = 0; k < counts.length; k++) {
        var wbar = 40 + (Math.log10(counts[k]) / Math.log10(maxC)) * (Wd - 190);
        svg.appendChild(s('text', { x: 6, y: 10 + k * (bh + 6) + 15 }, 'layer ' + k));
        svg.appendChild(s('rect', { x: 64, y: 8 + k * (bh + 6), width: Math.max(2, wbar), height: bh, rx: 4, style: 'fill:var(--s' + ((k % 3) + 1) + ')' }));
        svg.appendChild(s('text', { x: 64 + Math.max(2, wbar) + 6, y: 10 + k * (bh + 6) + 15 }, counts[k]));
      }
      out.innerHTML = ''; out.appendChild(svg); out.appendChild(h('div', { class: 'note' }, 'Bar length is logarithmic: each layer is roughly 1/p = ' + fmtN(1 / p, 1) + ' times smaller than the one below.'));
      out.appendChild(h('details', { class: 'tbl' }, h('summary', null, 'Table view'), h('table', { class: 't', html: rows })));
      status.update([
        ['mL used', fmtN(mL, 4)],
        ['P(ℓ ≥ 1): observed / theory', fmtN(counts[1] ? counts[1] / st.N : 0, 4) + ' / ' + fmtN(p, 4)],
        ['Layers per element, observed', fmtN(1 + sum / st.N, 4)],
        ['… paper eq. (1): mₗ + 1', fmtN(L.theory.layersPerElementPaper(mL), 4)],
        ['… exact: 1 + p/(1−p)', fmtN(L.theory.layersPerElementExact(mL), 4)],
        ['Top layer: observed / ln(N)·mL', mx + ' / ' + fmtN(L.theory.expectedTopLayer(st.N, mL), 2)]
      ]);
    }
    body.appendChild(h('div', { class: 'ctrls' },
      ctrl('M', 2, 64, 1, st.M, null, function (v) { st.M = v; run(); }),
      ctrl('mL as a multiple of 1/ln(M)', 0.25, 4, 0.25, st.mult, function (v) { return v + '×'; }, function (v) { st.mult = v; run(); }),
      select('Samples N', [[2000, '2,000'], [20000, '20,000'], [200000, '200,000']], st.N, function (v) { st.N = parseInt(v, 10); run(); }),
      h('button', { class: 'btn', onclick: function () { st.seed++; run(); } }, 'Resample')));
    body.appendChild(out); body.appendChild(status); run();
  };

  /* =====================================================================
     Lab: neighbour-selection geometry (module 6)
     ===================================================================== */
  W.selectDemo = function (root, o) {
    var body = shell(root, o);
    var st = { M: 4, preset: 'fig2', extend: false, keep: false, q: [0.52, 0.5] }, pts = [], wrapA = h('div', { class: 'svgwrap' }), wrapB = h('div', { class: 'svgwrap' }), status = readout();
    var DW = 1.5, DH = 1, cl = [];
    function gen() {
      var rng = L.mulberry32(5), i; pts = []; cl = [];
      if (st.preset === 'fig2') {
        for (i = 0; i < 16; i++) { pts.push(Float64Array.of(0.1 + 0.4 * rng(), 0.3 + 0.4 * rng())); cl.push(0); }
        for (i = 0; i < 9; i++) { pts.push(Float64Array.of(1.0 + 0.3 * rng(), 0.35 + 0.3 * rng())); cl.push(1); }
        st.q = [0.55, 0.5];
      } else if (st.preset === 'uniform') {
        for (i = 0; i < 30; i++) { pts.push(Float64Array.of(DW * rng(), DH * rng())); cl.push(0); }
        st.q = [0.75, 0.5];
      } else {
        for (i = 0; i < 24; i++) { var a = 2 * Math.PI * i / 24; pts.push(Float64Array.of(0.75 + 0.38 * Math.cos(a), 0.5 + 0.38 * Math.sin(a))); cl.push(0); }
        for (i = 0; i < 6; i++) { pts.push(Float64Array.of(0.75 + 0.12 * L.gauss(rng), 0.5 + 0.1 * L.gauss(rng))); cl.push(1); }
        st.q = [0.75, 0.5];
      }
    }
    function pick() {
      var q = Float64Array.from(st.q), idx = new L.HNSW({ M: st.M, extendCandidates: st.extend, keepPruned: st.keep });
      idx.data = pts; idx.nbrs = pts.map(function () { return [[]]; });
      var c = pts.map(function (p, i) { return { id: i, d: L.sqdist(q, p) }; }).sort(function (a, b) { return a.d - b.d; });
      return { simple: idx.selectSimple(c, st.M), heur: idx.selectHeuristic(q, c, st.M, 0), q: q };
    }
    function pane(sel, title) {
      var P = plane(520, 350, DW, DH, 6), svg = P.svg, q = Float64Array.from(st.q);
      pts.forEach(function (p, i) { svg.appendChild(s('circle', { cx: P.X(p[0]), cy: P.Y(p[1]), r: 4, style: 'fill:' + (cl[i] ? 'var(--s5)' : 'var(--muted)') })); });
      sel.forEach(function (id, rank) {
        svg.appendChild(s('line', { x1: P.X(q[0]), y1: P.Y(q[1]), x2: P.X(pts[id][0]), y2: P.Y(pts[id][1]), style: 'stroke:var(--s2);stroke-width:2.5' }));
        svg.appendChild(s('circle', { cx: P.X(pts[id][0]), cy: P.Y(pts[id][1]), r: 7, style: 'fill:none;stroke:var(--s2);stroke-width:2.5' }));
      });
      svg.appendChild(s('circle', { cx: P.X(q[0]), cy: P.Y(q[1]), r: 7, style: 'fill:var(--text);stroke:var(--surface);stroke-width:2' }));
      svg.appendChild(s('text', { x: 10, y: 20, style: 'font-weight:600;fill:var(--text);font-size:13px;paint-order:stroke;stroke:var(--surface);stroke-width:4px' }, title));
      svg.addEventListener('click', function (ev) { var p = P.inv(ev); st.q = [Math.max(0, Math.min(DW, p[0])), Math.max(0, Math.min(DH, p[1]))]; draw(); });
      return svg;
    }
    function draw() {
      var r = pick();
      wrapA.innerHTML = ''; wrapA.appendChild(pane(r.simple, 'Alg. 3: M nearest'));
      wrapB.innerHTML = ''; wrapB.appendChild(pane(r.heur, 'Alg. 4: heuristic'));
      function cnt(a) { var c = [0, 0]; a.forEach(function (i) { c[cl[i]]++; }); return c[0] + ' near / ' + c[1] + ' far'; }
      status.update([['Alg. 3 picks (' + 'big group / other group)', cnt(r.simple)], ['Alg. 4 picks', cnt(r.heur)], ['Alg. 4 returned', r.heur.length + ' of M=' + st.M]]);
    }
    body.appendChild(h('div', { class: 'ctrls' },
      select('Candidates', [['fig2', 'Two clusters, q on the edge (Fig. 2)'], ['ring', 'Ring around q'], ['uniform', 'Uniform scatter']], st.preset, function (v) { st.preset = v; gen(); draw(); }),
      ctrl('M', 1, 10, 1, st.M, null, function (v) { st.M = v; draw(); }),
      h('label', { class: 'ctrl' }, h('span', null, 'extendCandidates'), h('input', { type: 'checkbox', onchange: function (e) { st.extend = e.target.checked; draw(); } })),
      h('label', { class: 'ctrl' }, h('span', null, 'keepPrunedConnections'), h('input', { type: 'checkbox', onchange: function (e) { st.keep = e.target.checked; draw(); } }))));
    body.appendChild(h('div', { class: 'cols2' }, wrapA, wrapB));
    body.appendChild(status);
    body.appendChild(h('div', { class: 'note' }, 'Black dot = the element being inserted (q). Orange = the neighbours it would link to. Click either plot to move q. Purple points are the second group.'));
    gen(); draw();
  };

  /* =====================================================================
     Lab: memory calculator (module 8)
     ===================================================================== */
  W.memCalc = function (root, o) {
    var body = shell(root, o);
    var st = { M: 16, f: 2, bytes: 4, N: 200, dim: 128, vb: 1 }, out = h('div'), status = readout();
    function run() {
      var mL = L.theory.autoMl(st.M), M0 = st.f * st.M, per = L.theory.memPerElementPaper(st.M, M0, st.M, mL, st.bytes), ex = L.theory.memPerElementExact(st.M, M0, st.M, mL, st.bytes);
      var total = per * st.N * 1e6 / 1e9, data = st.dim * st.vb * st.N * 1e6 / 1e9;
      status.update([['mL = 1/ln(M)', fmtN(mL, 4)], ['Links bytes/element, paper formula', fmtN(per, 1)], ['… using exact E[ℓ]', fmtN(ex, 1)], ['Links total for N (GB)', fmtN(total, 2)], ['Raw vectors (GB)', fmtN(data, 2)]]);
      var rows = '<tr><th class="n">M</th><th class="n">mL</th><th class="n">paper formula (B/element)</th><th class="n">exact E[ℓ] (B/element)</th></tr>';
      [6, 8, 12, 16, 24, 32, 48].forEach(function (M) {
        var m2 = L.theory.autoMl(M);
        rows += '<tr><td class="n">' + M + '</td><td class="n">' + fmtN(m2, 3) + '</td><td class="n">' + fmtN(L.theory.memPerElementPaper(M, st.f * M, M, m2, st.bytes), 1) + '</td><td class="n">' + fmtN(L.theory.memPerElementExact(M, st.f * M, M, m2, st.bytes), 1) + '</td></tr>';
      });
      out.innerHTML = ''; out.appendChild(h('table', { class: 't', html: rows }));
    }
    body.appendChild(h('div', { class: 'ctrls' },
      ctrl('M', 4, 64, 1, st.M, null, function (v) { st.M = v; run(); }),
      ctrl('Mmax0 as a multiple of M', 1, 4, 1, st.f, function (v) { return v + '×'; }, function (v) { st.f = v; run(); }),
      ctrl('Bytes per link', 2, 8, 2, st.bytes, null, function (v) { st.bytes = v; run(); }),
      ctrl('Elements N (millions)', 1, 1000, 1, st.N, null, function (v) { st.N = v; run(); }),
      ctrl('Vector dimension', 8, 1536, 8, st.dim, null, function (v) { st.dim = v; run(); }),
      select('Bytes per coordinate', [[1, '1 (uint8, like SIFT)'], [4, '4 (float32)']], st.vb, function (v) { st.vb = parseInt(v, 10); run(); })));
    body.appendChild(status); body.appendChild(out);
    body.appendChild(h('div', { class: 'note' }, 'The paper formula is (Mmax0 + mL·Mmax)·bytes with Mmax = M. The table fixes Mmax0 at the multiple you chose.'));
    run();
  };

  /* =====================================================================
     Table 3 with derived columns (module 9)
     ===================================================================== */
  W.table3 = function (root, o) {
    var body = shell(root, o);
    var rows = [
      ['Hierarchical NSW (1)', 'M=16, efConstruction=500', 5.6 * 60, 64],
      ['Hierarchical NSW (2)', 'M=16, efConstruction=40', 42, 64],
      ['Faiss (1)', 'OPQ64, IMI2x14, PQ64', 12 * 60, 30],
      ['Faiss (2)', 'OPQ32, IMI2x14, PQ32', 11 * 60, 23.5]
    ];
    var html = '<tr><th>Algorithm</th><th>Parameters</th><th class="n">Build time (printed)</th><th class="n">Peak memory (printed)</th><th class="n">Build, minutes (derived)</th><th class="n">Bytes per vector (derived)</th></tr>';
    var printed = ['5.6 hours', '42 minutes', '12 hours', '11 hours'];
    rows.forEach(function (r, i) {
      html += '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td class="n">' + printed[i] + '</td><td class="n">' + r[3] + ' Gb</td><td class="n">' + fmtN(r[2], 0) + '</td><td class="n">' + fmtN(r[3] * 1e9 / 200e6, 1) + '</td></tr>';
    });
    body.appendChild(h('table', { class: 't', html: html }));
    body.appendChild(h('div', { class: 'note', html: 'Derived columns are my arithmetic (200 million vectors, 1 Gb = 10<sup>9</sup> bytes), not numbers printed in the paper. Gb is the paper’s unit; it does not say whether it means gigabytes or gibibytes.' }));
  };
})();
