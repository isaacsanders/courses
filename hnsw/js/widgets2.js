/* widgets2.js - interactive labs part 2 (2D index explorer, experiments, hand trace, capstone). */
(function () {
  'use strict';
  var L = window.HNSWLib, W = window.HNSWWidgets.reg, U = W._u;
  var h = U.h, s = U.s, shell = U.shell, ctrl = U.ctrl, select = U.select, readout = U.readout, fmtN = U.fmtN, plane = U.plane, COL = U.COL, lineChart = U.lineChart;

  /* cached datasets + brute-force truths for the experiment labs */
  var DS = {};
  function getDS(d, N, K) {
    var key = d + '|' + N + '|' + K;
    if (!DS[key]) {
      var data = L.uniformData(N, d, L.mulberry32(1000 + d)), qs = L.uniformData(100, d, L.mulberry32(7));
      DS[key] = { data: data, qs: qs, truths: qs.map(function (q) { return L.bruteForce(data, q, K); }) };
    }
    return DS[key];
  }
  var LADDER = [10, 12, 16, 20, 30, 40, 60, 80, 120, 160, 240];

  /* =====================================================================
     Lab: HNSW explorer in 2D (query / insert)
     ===================================================================== */
  W.hnsw2d = function (root, o) {
    var body = shell(root, o);
    var st = { n: o.n || 350, M: o.M || 5, ef: o.ef || 1, K: o.K || 1, mode: o.mode || 'query', seed: 1, q: [0.72, 0.33], last: null };
    var idx, grid = h('div', { class: 'cols2' }), status = readout(), msg = h('div', { class: 'status' });
    function build() {
      var rng = L.mulberry32(st.seed * 13 + 1), data = [];
      for (var i = 0; i < st.n; i++) data.push(Float64Array.of(rng(), rng()));
      idx = L.buildIndex(data, { M: st.M, Mmax0: 2 * st.M, efConstruction: 60, seed: st.seed }); st.last = null;
    }
    function draw() {
      var q = Float64Array.from(st.q), ef = Math.max(st.ef, st.K), r = idx.search(q, st.K, ef, true);
      var truth = L.bruteForce(idx.data, q, st.K), rec = L.recallOf(r.ids, truth);
      var nL = idx.maxLevel + 1, expanded = [], l;
      for (l = 0; l < nL; l++) expanded[l] = [];
      r.trace.forEach(function (t) { expanded[t.layer].push(t.id); });
      grid.innerHTML = '';
      for (l = nL - 1; l >= 0; l--) {
        (function (l) {
          var P = plane(300, 300, 1, 1, 6), svg = P.svg, seen = {}, id;
          var ex = {}; expanded[l].forEach(function (i) { ex[i] = 1; });
          for (id = 0; id < idx.size(); id++) {
            if (idx.level[id] < l) continue;
            idx.nbrs[id][l].forEach(function (nb) {
              var a = Math.min(id, nb), b = Math.max(id, nb), key = a + '_' + b; if (seen[key]) return; seen[key] = 1;
              var mine = st.last && (a === st.last.id || b === st.last.id);
              svg.appendChild(s('line', { x1: P.X(idx.data[a][0]), y1: P.Y(idx.data[a][1]), x2: P.X(idx.data[b][0]), y2: P.Y(idx.data[b][1]), style: mine ? 'stroke:var(--s4);stroke-width:2.4' : 'stroke:' + (l === 0 ? 'var(--grid)' : COL[l % 3]) + ';stroke-width:' + (l === 0 ? 1 : 1.3) + ';opacity:' + (l === 0 ? 1 : 0.8) }));
            });
          }
          for (var i = 0; i + 1 < expanded[l].length; i++) {
            var a1 = expanded[l][i], b1 = expanded[l][i + 1];
            if (idx.nbrs[a1][l].indexOf(b1) >= 0 || idx.nbrs[b1][l].indexOf(a1) >= 0) svg.appendChild(s('line', { x1: P.X(idx.data[a1][0]), y1: P.Y(idx.data[a1][1]), x2: P.X(idx.data[b1][0]), y2: P.Y(idx.data[b1][1]), style: 'stroke:var(--text);stroke-width:2.6' }));
          }
          for (id = 0; id < idx.size(); id++) {
            if (idx.level[id] < l) continue;
            svg.appendChild(s('circle', { cx: P.X(idx.data[id][0]), cy: P.Y(idx.data[id][1]), r: ex[id] ? 5 : (l === 0 ? 2.2 : 3.6), style: ex[id] ? 'fill:var(--text);stroke:var(--surface);stroke-width:1.5' : 'fill:' + (l === 0 ? 'var(--muted)' : COL[l % 3]) }));
          }
          if (l === 0) r.ids.forEach(function (i) { svg.appendChild(s('circle', { cx: P.X(idx.data[i][0]), cy: P.Y(idx.data[i][1]), r: 8, style: 'fill:none;stroke:var(--s3);stroke-width:3' })); });
          if (st.last && idx.level[st.last.id] >= l) svg.appendChild(s('circle', { cx: P.X(idx.data[st.last.id][0]), cy: P.Y(idx.data[st.last.id][1]), r: 7, style: 'fill:var(--s4);stroke:var(--surface);stroke-width:2' }));
          svg.appendChild(s('path', { d: 'M' + P.X(q[0]) + ' ' + (P.Y(q[1]) - 8) + ' l3 6 l6 1 l-5 4 l1 6 l-5 -3 l-5 3 l1 -6 l-5 -4 l6 -1 z', style: 'fill:var(--s2)' }));
          var cnt = 0; for (id = 0; id < idx.size(); id++) if (idx.level[id] >= l) cnt++;
          svg.appendChild(s('text', { x: 10, y: 18, style: 'font-weight:600;fill:var(--text);font-size:13px;paint-order:stroke;stroke:var(--surface);stroke-width:4px' }, 'layer ' + l + ' · ' + cnt + ' elements'));
          svg.addEventListener('click', function (ev) {
            var p = P.inv(ev), x = Math.max(0, Math.min(1, p[0])), y = Math.max(0, Math.min(1, p[1]));
            if (st.mode === 'insert') {
              var nid = idx.add(Float64Array.of(x, y)), lv = idx.level[nid];
              st.last = { id: nid };
              msg.textContent = 'Inserted element #' + nid + ' with random level ℓ = ' + lv + '. It was linked into layers 0' + (lv ? '–' + lv : '') + ' (magenta edges; layer 0 has ' + idx.nbrs[nid][0].length + ' links).';
            } else { st.q = [x, y]; }
            draw();
          });
          grid.appendChild(h('div', { class: 'svgwrap' }, svg));
        })(l);
      }
      var perLayer = expanded.map(function (a, i) { return 'L' + i + ':' + a.length; }).reverse().join('  ');
      status.update([['Elements', idx.size()], ['Distance computations', r.ndist + ' (brute force: ' + idx.size() + ')'], ['Nodes expanded per layer (top→bottom)', perLayer], ['Recall@' + st.K, fmtN(rec, 2)]]);
    }
    body.appendChild(h('div', { class: 'ctrls' },
      select('Click action', [['query', 'Move the query'], ['insert', 'Insert a new element']], st.mode, function (v) { st.mode = v; msg.textContent = ''; }),
      ctrl('M', 2, 12, 1, st.M, null, function (v) { st.M = v; build(); draw(); }),
      ctrl('Search ef', 1, 60, 1, st.ef, null, function (v) { st.ef = v; draw(); }),
      ctrl('K (neighbours wanted)', 1, 10, 1, st.K, null, function (v) { st.K = v; draw(); }),
      ctrl('Elements N', 100, 1200, 50, st.n, null, function (v) { st.n = v; build(); draw(); }),
      h('button', { class: 'btn', onclick: function () { st.seed++; build(); draw(); } }, 'New data')));
    body.appendChild(h('div', { class: 'legend' }, h('span', null, 'Orange star = query · black = nodes whose neighbours were examined · green rings = returned neighbours (layer 0) · magenta = the element you inserted')));
    body.appendChild(grid); body.appendChild(status); body.appendChild(msg);
    build(); draw();
  };

  /* =====================================================================
     Lab: clustered-data experiment (module 6, paper Fig. 7)
     ===================================================================== */
  W.clusterLab = function (root, o) {
    var body = shell(root, o);
    var st = { C: 40, per: 100, sigma: 0.01, ef: 40, M: 16 }, out = h('div'), status = h('div', { class: 'status' }), runBtn = h('button', { class: 'btn primary' }, 'Run experiment');
    function run() {
      runBtn.disabled = true; out.innerHTML = '';
      var d = 10, rng = L.mulberry32(21), cd = L.clusteredData(st.C, st.per, d, st.sigma, rng), data = cd.data, qs = [], i;
      for (i = 0; i < 100; i++) { var b = data[Math.floor(rng() * data.length)]; qs.push(Float64Array.from(b, function (x) { return x + 0.2 * st.sigma * L.gauss(rng); })); }
      var truths = qs.map(function (q) { return L.bruteForce(data, q, 10); });
      var cfgs = [['Alg. 3 (simple)', { heuristic: false }], ['Alg. 4 (heuristic)', { heuristic: true }], ['Alg. 4 + extendCandidates', { heuristic: true, extendCandidates: true }]], rows = [], k = 0;
      function next() {
        if (k >= cfgs.length) {
          var html = '<tr><th>Neighbour selection</th><th class="n">recall@10</th><th class="n">distance computations / query</th><th class="n">layer-0 components</th><th class="n">build (ms)</th></tr>';
          rows.forEach(function (r) { html += '<tr><td>' + r[0] + '</td><td class="n">' + fmtN(r[1], 3) + '</td><td class="n">' + fmtN(r[2], 0) + '</td><td class="n">' + r[3] + '</td><td class="n">' + r[4] + '</td></tr>'; });
          out.innerHTML = ''; out.appendChild(h('table', { class: 't', html: html }));
          out.appendChild(h('div', { class: 'note' }, data.length + ' points in d=10, ' + st.C + ' isolated Gaussian clusters; 100 queries taken from the data; M=' + st.M + ', Mmax0=2M, efConstruction=100, ef=' + st.ef + '. Brute force would cost ' + data.length + ' distance computations.'));
          status.textContent = ''; runBtn.disabled = false; return;
        }
        status.textContent = 'Building ' + cfgs[k][0] + '…';
        setTimeout(function () {
          var t0 = Date.now(), idx = L.buildIndex(data, Object.assign({ M: st.M, Mmax0: 2 * st.M, efConstruction: 100, seed: 5 }, cfgs[k][1])), bt = Date.now() - t0;
          var ev = L.evaluate(idx, qs, 10, st.ef, truths);
          rows.push([cfgs[k][0], ev.recall, ev.ndist, L.components0(idx), bt]); k++; next();
        }, 20);
      }
      next();
    }
    runBtn.addEventListener('click', run);
    body.appendChild(h('div', { class: 'ctrls' },
      ctrl('Number of clusters', 10, 80, 10, st.C, null, function (v) { st.C = v; }),
      ctrl('Points per cluster', 50, 150, 25, st.per, null, function (v) { st.per = v; }),
      ctrl('Cluster spread σ', 0.002, 0.05, 0.002, st.sigma, function (v) { return v.toFixed(3); }, function (v) { st.sigma = v; }),
      ctrl('Search ef', 10, 200, 10, st.ef, null, function (v) { st.ef = v; }),
      ctrl('M', 4, 32, 2, st.M, null, function (v) { st.M = v; }), runBtn));
    body.appendChild(status); body.appendChild(out);
  };

  /* =====================================================================
     Lab: parameter explorer (module 7)
     ===================================================================== */
  W.paramLab = function (root, o) {
    var body = shell(root, o);
    var st = { d: 16, N: 4000, M: 8, f: 2, mode: 'auto', heur: 'yes', efC: 100 };
    var runs = [], chartBox = h('div'), status = h('div', { class: 'status' }), busy = false;
    function label(c) {
      return 'd=' + c.d + ' N=' + c.N + ' M=' + c.M + ' Mmax0=' + (c.f === 1 ? 'M' : c.f + 'M') + ' mL=' + (c.mode === 'flat' ? '0' : c.mode === 'double' ? '2/lnM' : '1/lnM') + (c.heur === 'yes' ? '' : ' simple') + ' efC=' + c.efC;
    }
    function one(c, done) {
      var ds = getDS(c.d, c.N, 10), t0 = Date.now();
      var mL = c.mode === 'flat' ? 0 : (c.mode === 'double' ? 2 : 1) / Math.log(c.M);
      var idx = L.buildIndex(ds.data, { M: c.M, Mmax0: c.f * c.M, efConstruction: c.efC, mL: mL, heuristic: c.heur === 'yes', seed: 3 });
      var bt = Date.now() - t0, pts = [];
      LADDER.forEach(function (ef) { var r = L.evaluate(idx, ds.qs, 10, ef, ds.truths); pts.push([r.ndist, r.recall, ef]); });
      done({ name: label(c), points: pts, build: bt });
    }
    function redraw() {
      chartBox.innerHTML = '';
      if (!runs.length) { chartBox.appendChild(h('div', { class: 'note' }, 'No runs yet. Press “Run this setting”, or pick a preset.')); return; }
      chartBox.appendChild(lineChart({ w: 680, h: 360, title: 'Recall versus distance computations', xlog: true, xlabel: 'distance computations per query (log scale)', ylabel: 'recall@10', ymin: 0.4, ymax: 1, fmtY: function (v) { return v.toFixed(1); },
        series: runs.map(function (r, i) { return { name: r.name + ' (build ' + r.build + ' ms)', points: r.points.map(function (p) { return [p[0], p[1]]; }), color: COL[i % COL.length] }; }) }));
    }
    function runList(list, i) {
      if (i >= list.length) { status.textContent = ''; busy = false; return; }
      busy = true; status.textContent = 'Building and measuring ' + (i + 1) + ' of ' + list.length + '…';
      setTimeout(function () {
        one(list[i], function (r) { runs.push(r); if (runs.length > 5) runs.shift(); redraw(); runList(list, i + 1); });
      }, 20);
    }
    function launch(list) { if (busy) return; runList(list, 0); }
    var presets = o.presets || [];
    var pr = h('div', { class: 'presets' }, h('span', null, 'Presets:'));
    presets.forEach(function (p) { pr.appendChild(h('button', { class: 'chip', onclick: function () { runs = []; redraw(); launch(p.cfgs.map(function (c) { return Object.assign({}, st, c); })); } }, p.name)); });
    body.appendChild(pr);
    body.appendChild(h('div', { class: 'ctrls' },
      select('Dimension d', [[2, '2'], [4, '4'], [8, '8'], [16, '16'], [32, '32']], st.d, function (v) { st.d = parseInt(v, 10); }),
      select('Elements N', [[1000, '1,000'], [2000, '2,000'], [4000, '4,000'], [6000, '6,000']], st.N, function (v) { st.N = parseInt(v, 10); }),
      ctrl('M', 2, 32, 1, st.M, null, function (v) { st.M = v; }),
      select('Mmax0', [[1, '= M'], [2, '= 2M'], [4, '= 4M']], st.f, function (v) { st.f = parseInt(v, 10); }),
      select('Layers (mL)', [['flat', '0 (single layer)'], ['auto', '1/ln(M)'], ['double', '2/ln(M)']], st.mode, function (v) { st.mode = v; }),
      select('Neighbour selection', [['yes', 'Alg. 4 heuristic'], ['no', 'Alg. 3 simple']], st.heur, function (v) { st.heur = v; }),
      ctrl('efConstruction', 20, 200, 20, st.efC, null, function (v) { st.efC = v; }),
      h('button', { class: 'btn primary', onclick: function () { launch([Object.assign({}, st)]); } }, 'Run this setting'),
      h('button', { class: 'btn', onclick: function () { runs = []; redraw(); } }, 'Clear')));
    body.appendChild(status); body.appendChild(chartBox);
    body.appendChild(h('div', { class: 'note' }, 'Data: uniform random vectors in the unit cube, 100 queries, 10-NN. Each curve sweeps ef over ' + LADDER.join(', ') + '. Up to five curves are kept so you can compare.'));
    redraw();
  };

  /* =====================================================================
     Lab: scaling with dataset size, hierarchy vs single layer (module 8)
     ===================================================================== */
  W.scaleLab = function (root, o) {
    var body = shell(root, o);
    var st = { d: 2, M: 6 }, chartBox = h('div'), status = h('div', { class: 'status' }), busy = false;
    var CP = [250, 500, 1000, 2000, 4000, 8000];
    function run() {
      if (busy) return; busy = true; chartBox.innerHTML = '';
      var d = st.d, data = L.uniformData(CP[CP.length - 1], d, L.mulberry32(500 + d)), qs = L.uniformData(100, d, L.mulberry32(9));
      var variants = [{ name: 'Hierarchy (mL = 1/ln M)', mL: undefined }, { name: 'Single layer (mL = 0)', mL: 0 }];
      variants.forEach(function (v) { v.idx = new L.HNSW({ M: st.M, Mmax0: 2 * st.M, efConstruction: 100, seed: 3, mL: v.mL }); v.pts = []; v.rows = []; });
      var ci = 0, added = 0;
      function step() {
        if (ci >= CP.length) {
          chartBox.innerHTML = '';
          chartBox.appendChild(lineChart({ w: 680, h: 340, title: 'Distance computations to reach recall 0.95', xlog: true, xlabel: 'dataset size N (log scale)', ylabel: 'distance computations per query', ymin: 0,
            series: variants.map(function (v, i) { return { name: v.name, points: v.pts, color: COL[i] }; }) }));
          var html = '<tr><th class="n">N</th><th class="n">hierarchy: ef</th><th class="n">hierarchy: dist. comps</th><th class="n">single layer: ef</th><th class="n">single layer: dist. comps</th><th class="n">ratio</th></tr>';
          CP.forEach(function (n, i) { html += '<tr><td class="n">' + n + '</td><td class="n">' + variants[0].rows[i].ef + '</td><td class="n">' + fmtN(variants[0].rows[i].nd, 0) + '</td><td class="n">' + variants[1].rows[i].ef + '</td><td class="n">' + fmtN(variants[1].rows[i].nd, 0) + '</td><td class="n">' + fmtN(variants[1].rows[i].nd / variants[0].rows[i].nd, 2) + '</td></tr>'; });
          chartBox.appendChild(h('table', { class: 't', html: html }));
          status.textContent = ''; busy = false; return;
        }
        status.textContent = 'N = ' + CP[ci] + '… (building both indexes, then searching)';
        setTimeout(function () {
          while (added < CP[ci]) { variants.forEach(function (v) { v.idx.add(data[added]); }); added++; }
          var sub = data.slice(0, CP[ci]), truths = qs.map(function (q) { return L.bruteForce(sub, q, 10); });
          variants.forEach(function (v) { var r = L.efForRecall(v.idx, qs, 10, 0.95, truths); v.pts.push([CP[ci], r.ndist]); v.rows.push({ ef: r.ef, nd: r.ndist }); });
          ci++; step();
        }, 20);
      }
      step();
    }
    body.appendChild(h('div', { class: 'ctrls' },
      select('Dimension d', [[2, '2'], [4, '4'], [8, '8']], st.d, function (v) { st.d = parseInt(v, 10); }),
      ctrl('M', 4, 16, 2, st.M, null, function (v) { st.M = v; }),
      h('button', { class: 'btn primary', onclick: run }, 'Run scaling experiment')));
    body.appendChild(status); body.appendChild(chartBox);
    body.appendChild(h('div', { class: 'note' }, 'Both indexes are grown by inserting the same points in the same order, and measured at each size. For each size the smallest ef (from a fixed ladder) that reaches mean 10-NN recall 0.95 over 100 queries is used. Takes a few seconds.'));
  };

  /* =====================================================================
     Lab: hand-trace of SEARCH-LAYER (module 10)
     ===================================================================== */
  W.handTrace = function (root, o) {
    var body = shell(root, o);
    var P = [[6, 5], [4, 6], [5, 2], [3, 3], [7, 1], [2, 6], [1, 3], [8, 4], [2, 0], [0, 4]].map(function (p) { return Float64Array.from(p); });
    var adj = [[1, 2, 7], [0, 3, 5], [0, 3, 4, 8], [1, 2, 6, 8], [2, 7], [1, 6, 9], [3, 5, 8, 9], [0, 4], [2, 3, 6], [5, 6]];
    var q = Float64Array.from([1, 1]), ef = 3, T = L.traceSearchLayer(P, adj, q, [0], ef);
    W._trace = T;
    var pl = plane(440, 330, 9, 7, 24), svg = pl.svg, i;
    var seen = {};
    for (i = 0; i < P.length; i++) adj[i].forEach(function (j) { var a = Math.min(i, j), b = Math.max(i, j), k = a + '_' + b; if (seen[k]) return; seen[k] = 1; svg.appendChild(s('line', { x1: pl.X(P[a][0] + 0.3), y1: pl.Y(6.3 - P[a][1]), x2: pl.X(P[b][0] + 0.3), y2: pl.Y(6.3 - P[b][1]), style: 'stroke:var(--muted);stroke-width:1.5' })); });
    P.forEach(function (p, id) {
      svg.appendChild(s('circle', { cx: pl.X(p[0] + 0.3), cy: pl.Y(6.3 - p[1]), r: 13, style: 'fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.5' }));
      svg.appendChild(s('text', { x: pl.X(p[0] + 0.3), y: pl.Y(6.3 - p[1]) + 4, 'text-anchor': 'middle', style: 'fill:var(--text);font-weight:700;font-size:12px' }, id));
    });
    svg.appendChild(s('path', { d: 'M' + pl.X(q[0] + 0.3) + ' ' + (pl.Y(6.3 - q[1]) - 11) + ' l3.5 7 l7 1 l-5 5 l1.5 7 l-7 -4 l-7 4 l1.5 -7 l-5 -5 l7 -1 z', style: 'fill:var(--s2)' }));
    svg.appendChild(s('text', { x: pl.X(q[0] + 0.3) + 12, y: pl.Y(6.3 - q[1]) + 4, style: 'fill:var(--s2);font-weight:700' }, 'q'));
    var coords = '<tr><th>node</th><th>(x, y)</th><th>neighbours</th><th class="n">d² to q</th></tr>';
    P.forEach(function (p, id) { coords += '<tr><td>' + id + '</td><td>(' + p[0] + ', ' + p[1] + ')</td><td>' + adj[id].join(', ') + '</td><td class="n dd" data-id="' + id + '">?</td></tr>'; });
    var tbl = h('table', { class: 't', html: coords }), showD = h('button', { class: 'btn small', onclick: function () { Array.prototype.forEach.call(tbl.querySelectorAll('.dd'), function (c) { c.textContent = L.sqdist(q, P[+c.getAttribute('data-id')]); }); } }, 'Reveal squared distances');
    body.appendChild(h('p', null, 'One layer, ten nodes, query q = (1, 1), entry point 0, ef = 3. Distances are squared Euclidean (same ordering as Euclidean). Run Algorithm 2 by hand and check each step.'));
    body.appendChild(h('div', { class: 'cols2' }, h('div', { class: 'svgwrap' }, svg), h('div', null, tbl, showD)));
    body.appendChild(h('p', { class: 'note' }, 'Start state: C = {0}, W = {0}, visited = {0}. Within one step, examine neighbours in the order listed in the table.'));
    var stepsBox = h('div'); body.appendChild(stepsBox);
    function parseList(t) { return t.split(/[\s,;]+/).filter(Boolean).map(function (x) { return parseInt(x, 10); }); }
    function mkStep(k) {
      var st = T.steps[k], box = h('div', { class: 'trace-step' }), done = false;
      box.appendChild(h('h4', null, 'Step ' + (k + 1)));
      var cIn = h('input', { type: 'text', inputmode: 'numeric', 'aria-label': 'c' }), wIn = h('input', { type: 'text', style: 'width:170px', placeholder: 'e.g. 4, 2, 7', 'aria-label': 'W after' }), sel = h('select', { 'aria-label': 'stop?' }, h('option', { value: '' }, 'choose…'), h('option', { value: 'stop' }, 'yes, stop'), h('option', { value: 'go' }, 'no, continue'));
      box.appendChild(h('div', { class: 'row' }, 'Extract the nearest candidate c from C. c =', cIn));
      if (!st.stop) box.appendChild(h('div', { class: 'row' }, 'After examining all unvisited neighbours of c, W (nearest first) =', wIn));
      else box.appendChild(h('div', { class: 'row' }, 'Is d(c, q) > d(f, q), where f is the furthest element of W?', sel));
      var fb = h('div', { class: 'status' });
      function reveal(prefix) {
        done = true; box.className = 'trace-step ok';
        var det = st.stop ? 'c = ' + st.c + ' has d² = ' + st.dc + ' and the furthest element of W is ' + st.f + ' with d² = ' + st.df + '. Since ' + st.dc + ' > ' + st.df + ', every element of W has been evaluated: stop.' :
          'c = ' + st.c + ' (d² = ' + st.dc + '; furthest in W is ' + st.f + ' at ' + st.df + '). ' + st.evaluated.map(function (e) {
            return e.seen ? 'Neighbour ' + e.e + ' already visited.' : 'Neighbour ' + e.e + ' (d² = ' + e.d + '): ' + (e.added ? 'added' + (e.evicted !== null ? ', evicting ' + e.evicted : '') : 'rejected (not closer than the furthest, W full)') + '.';
          }).join(' ') + ' Now C = {' + st.C.join(', ') + '}, W = [' + st.W.join(', ') + '].';
        fb.innerHTML = '<b>' + prefix + '</b> ' + det;
        if (k + 1 < T.steps.length) { if (!box.nextStepMade) { box.nextStepMade = true; stepsBox.appendChild(mkStep(k + 1)); } }
        else stepsBox.appendChild(h('div', { class: 'callout' }, h('b', null, 'Result'), h('p', null, 'The search returns W = [' + T.W.join(', ') + '] after evaluating ' + T.visited.length + ' distances (every node, because the graph has only ' + P.length + ' nodes). The true 3 nearest neighbours of q are ' + L.bruteForce(P, q, 3).join(', ') + '.')));
      }
      function check() {
        if (done) return;
        var ok = parseInt(cIn.value, 10) === st.c, msg = [];
        if (!ok) msg.push('c is wrong: C is a priority queue ordered by distance to q.');
        if (!st.stop) { var w = parseList(wIn.value); if (w.join(',') !== st.W.join(',')) { ok = false; msg.push('W is not right yet (nearest first, at most ef = 3 items).'); } }
        else if (sel.value !== 'stop') { ok = false; msg.push('Compare d²(c, q) with d²(f, q).'); }
        if (ok) reveal('Correct.'); else fb.textContent = msg.join(' ');
      }
      box.appendChild(h('div', { class: 'row' }, h('button', { class: 'btn primary small', onclick: check }, 'Check'), h('button', { class: 'btn small', onclick: function () { if (!done) reveal('Revealed.'); } }, 'Show the step')));
      box.appendChild(fb); return box;
    }
    stepsBox.appendChild(mkStep(0));
  };

  /* =====================================================================
     Capstone: scenario search, synthetic risk-factor vectors (module 11)
     ===================================================================== */
  W.capstone = function (root, o) {
    var body = shell(root, o);
    var st = { d: 12, N: 4000, M: 12, efC: 100, ef: 30, heur: 'yes', target: 0.95 }, out = h('div'), status = h('div', { class: 'status' }), cache = {}, busy = false;
    function data() {
      var key = st.d + '|' + st.N;
      if (cache[key]) return cache[key];
      var rng = L.mulberry32(5), d = st.d, N = st.N, nCalm = Math.round(N * 0.9), D = [], i, c;
      for (i = 0; i < nCalm; i++) D.push(Float64Array.from({ length: d }, function () { return 0.5 + 0.12 * L.gauss(rng); }));
      var per = Math.round((N - nCalm) / 8);
      for (c = 0; c < 8; c++) { var ctr = Float64Array.from({ length: d }, function () { return 0.15 + 0.7 * rng(); }); for (i = 0; i < per; i++) D.push(Float64Array.from(ctr, function (x) { return x + 0.015 * L.gauss(rng); })); }
      var qc = [], qs = [], r2 = L.mulberry32(9);
      for (i = 0; i < 60; i++) qc.push(Float64Array.from({ length: d }, function () { return 0.5 + 0.12 * L.gauss(r2); }));
      for (i = 0; i < 60; i++) { var b = D[nCalm + Math.floor(r2() * (D.length - nCalm))]; qs.push(Float64Array.from(b, function (x) { return x + 0.005 * L.gauss(r2); })); }
      cache[key] = { D: D, qc: qc, qs: qs, tc: qc.map(function (q) { return L.bruteForce(D, q, 10); }), ts: qs.map(function (q) { return L.bruteForce(D, q, 10); }), idx: {} };
      return cache[key];
    }
    function index(ds) {
      var key = [st.M, st.efC, st.heur].join('|');
      if (!ds.idx[key]) { var t0 = Date.now(); var ix = L.buildIndex(ds.D, { M: st.M, Mmax0: 2 * st.M, efConstruction: st.efC, heuristic: st.heur === 'yes', seed: 3 }); ds.idx[key] = { ix: ix, ms: Date.now() - t0 }; }
      return ds.idx[key];
    }
    function report(ds, bi, ef) {
      var a = L.evaluate(bi.ix, ds.qc, 10, ef, ds.tc), b = L.evaluate(bi.ix, ds.qs, 10, ef, ds.ts);
      var per = L.theory.memPerElementPaper(st.M, 2 * st.M, st.M, L.theory.autoMl(st.M), 4), mem = (per + st.d * 4) * st.N / 1e6;
      var nd = (a.ndist + b.ndist) / 2;
      return { calm: a, stress: b, nd: nd, mem: mem, per: per, ef: ef, minRec: Math.min(a.recall, b.recall) };
    }
    function show(r, bi) {
      out.innerHTML = '';
      var html = '<tr><th>Query regime</th><th class="n">recall@10</th><th class="n">distance computations / query</th></tr>' +
        '<tr><td>Calm (like the bulk of history)</td><td class="n">' + fmtN(r.calm.recall, 3) + '</td><td class="n">' + fmtN(r.calm.ndist, 0) + '</td></tr>' +
        '<tr><td>Stress (like a past crisis cluster)</td><td class="n">' + fmtN(r.stress.recall, 3) + '</td><td class="n">' + fmtN(r.stress.ndist, 0) + '</td></tr>';
      out.appendChild(h('table', { class: 't', html: html }));
      out.appendChild(h('div', { class: 'readout' },
        h('div', null, 'Search cost vs brute force', h('b', null, fmtN(st.N / r.nd, 1) + '× fewer')),
        h('div', null, 'Build time (this browser)', h('b', null, fmtN(bi.ms / 1000, 2) + ' s')),
        h('div', null, 'Memory estimate', h('b', null, fmtN(r.mem, 2) + ' MB')),
        h('div', null, 'Links per element (paper formula)', h('b', null, fmtN(r.per, 0) + ' bytes'))));
      var txt = 'Scenario-search index report\nData: synthetic, N=' + st.N + ', d=' + st.d + ' (90% calm cloud, 10% in 8 tight stress clusters); 120 queries (60 calm, 60 stress); K=10.\nSettings: M=' + st.M + ', Mmax0=' + 2 * st.M + ', efConstruction=' + st.efC + ', ef=' + r.ef + ', neighbour selection=' + (st.heur === 'yes' ? 'Alg. 4' : 'Alg. 3') + '.\nRecall@10: calm ' + fmtN(r.calm.recall, 3) + ', stress ' + fmtN(r.stress.recall, 3) + '.\nDistance computations per query: ' + fmtN(r.nd, 0) + ' (brute force ' + st.N + ').\nBuild: ' + fmtN(bi.ms / 1000, 2) + ' s single-threaded in a browser. Memory: about ' + fmtN(r.mem, 2) + ' MB including float32 vectors.\n';
      out.appendChild(h('details', null, h('summary', { class: 'note' }, 'Copyable report card'), h('pre', { class: 'code' }, txt)));
    }
    function go(findMin) {
      if (busy) return; busy = true; status.textContent = 'Building the index…';
      setTimeout(function () {
        var ds = data(), bi = index(ds), r;
        if (findMin) {
          var lad = [10, 12, 16, 20, 30, 40, 60, 80, 120, 160, 240, 400], k;
          for (k = 0; k < lad.length; k++) { r = report(ds, bi, lad[k]); if (r.minRec >= st.target) break; }
          st.ef = r.ef; efc.set(Math.min(240, r.ef)); status.textContent = r.minRec >= st.target ? 'Smallest ef on the ladder with both regimes at or above ' + st.target + ': ' + r.ef : 'Target not reached even at ef = ' + r.ef + '; raise M or efConstruction.';
        } else { r = report(ds, bi, st.ef); status.textContent = ''; }
        show(r, bi); busy = false;
      }, 20);
    }
    var efc = ctrl('Search ef', 10, 240, 10, st.ef, null, function (v) { st.ef = v; });
    body.appendChild(h('div', { class: 'ctrls' },
      select('Risk factors (d)', [[6, '6'], [12, '12'], [24, '24']], st.d, function (v) { st.d = parseInt(v, 10); }),
      select('Scenarios stored (N)', [[2000, '2,000'], [4000, '4,000'], [6000, '6,000']], st.N, function (v) { st.N = parseInt(v, 10); }),
      ctrl('M', 4, 32, 2, st.M, null, function (v) { st.M = v; }),
      ctrl('efConstruction', 20, 200, 20, st.efC, null, function (v) { st.efC = v; }),
      select('Neighbour selection', [['yes', 'Alg. 4 heuristic'], ['no', 'Alg. 3 simple']], st.heur, function (v) { st.heur = v; }),
      efc,
      ctrl('Recall target', 0.8, 0.99, 0.01, st.target, function (v) { return v.toFixed(2); }, function (v) { st.target = v; }),
      h('button', { class: 'btn primary', onclick: function () { go(false); } }, 'Measure'),
      h('button', { class: 'btn', onclick: function () { go(true); } }, 'Find smallest ef for target')));
    body.appendChild(status); body.appendChild(out);
  };
})();
