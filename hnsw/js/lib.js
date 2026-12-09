/* lib.js - dependency-free implementation of Malkov & Yashunin (2016/2018), HNSW.
   Runs in the browser (window.HNSWLib) and in Node (module.exports).
   Algorithm numbers refer to the paper: Alg.1 INSERT, Alg.2 SEARCH-LAYER,
   Alg.3 SELECT-NEIGHBORS-SIMPLE, Alg.4 SELECT-NEIGHBORS-HEURISTIC, Alg.5 K-NN-SEARCH.
   Distances are SQUARED Euclidean internally: same ordering as L2, so every
   comparison in the algorithms is unchanged. */
(function (root) {
  'use strict';

  /* ---------- random numbers ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rng) {
    var u = 1 - rng(), v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* ---------- data generators ---------- */
  function uniformData(n, d, rng) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var v = new Float64Array(d);
      for (var j = 0; j < d; j++) v[j] = rng();
      out.push(v);
    }
    return out;
  }
  /* isolated Gaussian clusters, centres uniform in the unit cube */
  function clusteredData(nClusters, perCluster, d, sigma, rng) {
    var out = [], labels = [];
    for (var c = 0; c < nClusters; c++) {
      var ctr = new Float64Array(d);
      for (var j = 0; j < d; j++) ctr[j] = rng();
      for (var i = 0; i < perCluster; i++) {
        var v = new Float64Array(d);
        for (j = 0; j < d; j++) v[j] = ctr[j] + sigma * gauss(rng);
        out.push(v); labels.push(c);
      }
    }
    return { data: out, labels: labels };
  }

  function sqdist(a, b) {
    var s = 0;
    for (var i = 0; i < a.length; i++) { var t = a[i] - b[i]; s += t * t; }
    return s;
  }

  /* ---------- binary heap keyed by distance ---------- */
  function Heap(isMax) {
    this.d = []; this.id = []; this.max = !!isMax;
  }
  Heap.prototype.size = function () { return this.d.length; };
  Heap.prototype._less = function (i, j) {
    return this.max ? this.d[i] > this.d[j] : this.d[i] < this.d[j];
  };
  Heap.prototype._swap = function (i, j) {
    var t = this.d[i]; this.d[i] = this.d[j]; this.d[j] = t;
    t = this.id[i]; this.id[i] = this.id[j]; this.id[j] = t;
  };
  Heap.prototype.push = function (d, id) {
    this.d.push(d); this.id.push(id);
    var i = this.d.length - 1;
    while (i > 0) {
      var p = (i - 1) >> 1;
      if (this._less(i, p)) { this._swap(i, p); i = p; } else break;
    }
  };
  Heap.prototype.topD = function () { return this.d[0]; };
  Heap.prototype.topId = function () { return this.id[0]; };
  Heap.prototype.pop = function () {
    var n = this.d.length - 1;
    var rd = this.d[0], rid = this.id[0];
    this._swap(0, n); this.d.pop(); this.id.pop();
    var i = 0;
    for (;;) {
      var l = 2 * i + 1, r = l + 1, m = i;
      if (l < n && this._less(l, m)) m = l;
      if (r < n && this._less(r, m)) m = r;
      if (m === i) break;
      this._swap(i, m); i = m;
    }
    return { d: rd, id: rid };
  };

  /* ---------- theory helpers (formulas of the paper, plus exact versions) ---------- */
  var theory = {
    /* section 4.1: simple choice of mL */
    autoMl: function (M) { return 1 / Math.log(M); },
    /* P(l >= 1) for l = floor(-ln(U) * mL):  U < exp(-1/mL)  */
    pUp: function (mL) { return mL > 0 ? Math.exp(-1 / mL) : 0; },
    /* exact E[l] for the floor'ed level: p/(1-p) */
    meanLevelExact: function (mL) { var p = theory.pUp(mL); return p / (1 - p); },
    /* eq. (1) as printed: E[l]+1 = mL + 1 (floor ignored) */
    layersPerElementPaper: function (mL) { return mL + 1; },
    layersPerElementExact: function (mL) { return 1 + theory.meanLevelExact(mL); },
    /* section 4.2.1 as printed: S = 1/(1-exp(-mL)) */
    stepsBoundPaper: function (mL) { return 1 / (1 - Math.exp(-mL)); },
    /* the same bound with the layer-promotion probability p = exp(-1/mL) = 1/M used instead */
    stepsBoundWithP: function (mL) { var p = theory.pUp(mL); return 1 / (1 - p); },
    /* section 4.2.3: (Mmax0 + mL*Mmax) * bytes_per_link */
    memPerElementPaper: function (M, Mmax0, Mmax, mL, bytes) {
      return (Mmax0 + mL * Mmax) * bytes;
    },
    /* same with the exact expected number of upper-layer memberships E[l] */
    memPerElementExact: function (M, Mmax0, Mmax, mL, bytes) {
      return (Mmax0 + theory.meanLevelExact(mL) * Mmax) * bytes;
    },
    /* expected number of elements on layer l out of N: N * p^l  (p = exp(-1/mL)) */
    expectedLayerSize: function (N, mL, l) { return N * Math.pow(theory.pUp(mL), l); },
    /* expected top layer: roughly ln(N) * mL */
    expectedTopLayer: function (N, mL) { return Math.log(N) * mL; }
  };

  /* ---------- HNSW ---------- */
  function HNSW(opts) {
    opts = opts || {};
    this.M = opts.M || 16;
    this.Mmax = opts.Mmax || this.M;
    this.Mmax0 = opts.Mmax0 === undefined ? 2 * this.M : opts.Mmax0;
    this.efConstruction = opts.efConstruction || 100;
    this.mL = opts.mL === undefined ? 1 / Math.log(this.M) : opts.mL;
    this.heuristic = opts.heuristic === undefined ? true : !!opts.heuristic;
    this.extendCandidates = !!opts.extendCandidates;
    this.keepPruned = !!opts.keepPruned;
    this.rng = opts.rng || mulberry32(opts.seed === undefined ? 1 : opts.seed);
    this.data = [];
    this.level = [];
    this.nbrs = [];          // nbrs[id][layer] = array of ids
    this.ep = -1;
    this.maxLevel = -1;
    this.ndist = 0;          // running distance counter
  }

  HNSW.prototype.size = function () { return this.data.length; };

  HNSW.prototype._d = function (a, b) { this.ndist++; return sqdist(a, b); };

  HNSW.prototype.randomLevel = function () {
    // Alg.1 line 4:  floor(-ln(unif(0..1)) * mL)
    var u = 1 - this.rng();            // in (0,1]
    return Math.floor(-Math.log(u) * this.mL);
  };

  /* Alg.2. eps: array of entry ids. Returns array of {id,d} sorted nearest first.
     trace (optional array) receives {layer,id} for every node whose neighbourhood is expanded. */
  HNSW.prototype.searchLayer = function (q, eps, ef, lc, trace) {
    var visited = new Set(), C = new Heap(false), W = new Heap(true), i;
    for (i = 0; i < eps.length; i++) {
      var e0 = eps[i];
      visited.add(e0);
      var d0 = this._d(q, this.data[e0]);
      C.push(d0, e0); W.push(d0, e0);
    }
    while (C.size() > 0) {
      var c = C.pop();
      var fd = W.topD();
      if (c.d > fd) break;                              // line 7-8
      if (trace) trace.push({ layer: lc, id: c.id });
      var nb = this.nbrs[c.id][lc];
      if (!nb) continue;
      for (var k = 0; k < nb.length; k++) {
        var e = nb[k];
        if (visited.has(e)) continue;
        visited.add(e);
        var de = this._d(q, this.data[e]);
        fd = W.topD();
        if (de < fd || W.size() < ef) {
          C.push(de, e); W.push(de, e);
          if (W.size() > ef) W.pop();
        }
      }
    }
    var out = [];
    while (W.size() > 0) out.push(W.pop());
    out.reverse();
    return out;
  };

  /* Alg.3 - input cands sorted ascending by distance to q */
  HNSW.prototype.selectSimple = function (cands, M) {
    var out = [];
    for (var i = 0; i < cands.length && i < M; i++) out.push(cands[i].id);
    return out;
  };

  /* Alg.4. q: vector. cands: array of {id,d} (d = distance to q). */
  HNSW.prototype.selectHeuristic = function (q, cands, M, lc, selfId) {
    var W = cands.slice(), self = this, i, k;
    if (this.extendCandidates) {
      var seen = new Set(W.map(function (x) { return x.id; }));
      var base = cands.slice();
      for (i = 0; i < base.length; i++) {
        var adj = this.nbrs[base[i].id][lc] || [];
        for (k = 0; k < adj.length; k++) {
          if (adj[k] !== selfId && !seen.has(adj[k])) {
            seen.add(adj[k]);
            W.push({ id: adj[k], d: this._d(q, this.data[adj[k]]) });
          }
        }
      }
    }
    W.sort(function (a, b) { return a.d - b.d; });
    var R = [], Wd = [];
    for (i = 0; i < W.length && R.length < M; i++) {
      var e = W[i], good = true;
      for (k = 0; k < R.length; k++) {
        // e must be closer to q than to every element already in R
        if (self._d(self.data[e.id], self.data[R[k].id]) <= e.d) { good = false; break; }
      }
      if (good) R.push(e); else Wd.push(e);
    }
    if (this.keepPruned) {
      for (i = 0; i < Wd.length && R.length < M; i++) R.push(Wd[i]);
    }
    return R.map(function (x) { return x.id; });
  };

  HNSW.prototype._select = function (q, cands, M, lc, selfId) {
    return this.heuristic ? this.selectHeuristic(q, cands, M, lc, selfId) : this.selectSimple(cands, M);
  };

  /* Alg.1 */
  HNSW.prototype.add = function (vec) {
    var id = this.data.length;
    var l = this.randomLevel();
    this.data.push(vec); this.level.push(l);
    var layers = [];
    for (var i = 0; i <= l; i++) layers.push([]);
    this.nbrs.push(layers);
    if (this.ep < 0) { this.ep = id; this.maxLevel = l; return id; }
    var L = this.maxLevel, eps = [this.ep], W, lc;
    for (lc = L; lc > l; lc--) {                         // lines 5-7
      W = this.searchLayer(vec, eps, 1, lc);
      eps = [W[0].id];
    }
    for (lc = Math.min(L, l); lc >= 0; lc--) {           // lines 8-17
      W = this.searchLayer(vec, eps, this.efConstruction, lc);
      var neighbors = this._select(vec, W, this.M, lc, id);
      this.nbrs[id][lc] = neighbors.slice();
      var Mm = lc === 0 ? this.Mmax0 : this.Mmax;
      for (var k = 0; k < neighbors.length; k++) {
        var e = neighbors[k], conn = this.nbrs[e][lc];
        conn.push(id);
        if (conn.length > Mm) {                          // shrink
          var ev = this.data[e], cd = [];
          for (var j = 0; j < conn.length; j++) cd.push({ id: conn[j], d: this._d(ev, this.data[conn[j]]) });
          cd.sort(function (a, b) { return a.d - b.d; });
          this.nbrs[e][lc] = this._select(ev, cd, Mm, lc, e);
        }
      }
      eps = W.map(function (x) { return x.id; });
    }
    if (l > L) { this.ep = id; this.maxLevel = l; }
    return id;
  };

  /* Alg.5. Returns {ids, dists, ndist, hops, trace}. */
  HNSW.prototype.search = function (q, K, ef, wantTrace) {
    ef = Math.max(ef || K, K);
    var before = this.ndist, trace = wantTrace ? [] : null;
    var eps = [this.ep], W, lc;
    for (lc = this.maxLevel; lc >= 1; lc--) {
      W = this.searchLayer(q, eps, 1, lc, trace);
      eps = [W[0].id];
    }
    W = this.searchLayer(q, eps, ef, 0, trace);
    var res = W.slice(0, K);
    return {
      ids: res.map(function (x) { return x.id; }),
      dists: res.map(function (x) { return x.d; }),
      ndist: this.ndist - before,
      trace: trace
    };
  };

  /* ---------- evaluation helpers ---------- */
  function bruteForce(data, q, K) {
    var arr = [];
    for (var i = 0; i < data.length; i++) arr.push({ id: i, d: sqdist(q, data[i]) });
    arr.sort(function (a, b) { return a.d - b.d; });
    return arr.slice(0, K).map(function (x) { return x.id; });
  }
  function recallOf(found, truth) {
    var s = new Set(truth), hit = 0;
    for (var i = 0; i < found.length; i++) if (s.has(found[i])) hit++;
    return hit / truth.length;
  }
  /* average recall + distance computations over a query set.
     truths: precomputed brute-force ids per query (optional). */
  function evaluate(index, queries, K, ef, truths) {
    var rsum = 0, dsum = 0;
    for (var i = 0; i < queries.length; i++) {
      var t = truths ? truths[i] : bruteForce(index.data, queries[i], K);
      var r = index.search(queries[i], K, ef);
      rsum += recallOf(r.ids, t); dsum += r.ndist;
    }
    return { recall: rsum / queries.length, ndist: dsum / queries.length };
  }
  /* smallest ef from a ladder that reaches the target recall */
  function efForRecall(index, queries, K, target, truths, ladder) {
    ladder = ladder || [K, 12, 16, 20, 30, 40, 60, 80, 120, 160, 240, 400, 800, 1600];
    var last = null;
    for (var i = 0; i < ladder.length; i++) {
      if (ladder[i] < K) continue;
      last = evaluate(index, queries, K, ladder[i], truths);
      last.ef = ladder[i];
      if (last.recall >= target) return last;
    }
    return last;
  }
  function buildIndex(data, opts) {
    var h = new HNSW(opts);
    for (var i = 0; i < data.length; i++) h.add(data[i]);
    return h;
  }
  /* layer statistics of a built index */
  function layerStats(h) {
    var counts = [], i;
    for (i = 0; i < h.level.length; i++) {
      for (var l = 0; l <= h.level[i]; l++) counts[l] = (counts[l] || 0) + 1;
    }
    var deg0 = 0, n0 = h.nbrs.length;
    for (i = 0; i < n0; i++) deg0 += h.nbrs[i][0].length;
    var links = 0;
    for (i = 0; i < n0; i++) for (var ll = 0; ll < h.nbrs[i].length; ll++) links += h.nbrs[i][ll].length;
    return { counts: counts, meanDeg0: deg0 / n0, totalLinks: links, linksPerElement: links / n0 };
  }
  /* number of connected components of the layer-0 graph, treating links as undirected */
  function components0(h) {
    var n = h.size(), seen = new Uint8Array(n), comps = 0, adj = [], i, k;
    for (i = 0; i < n; i++) adj.push([]);
    for (i = 0; i < n; i++) {
      var nb = h.nbrs[i][0];
      for (k = 0; k < nb.length; k++) { adj[i].push(nb[k]); adj[nb[k]].push(i); }
    }
    for (i = 0; i < n; i++) {
      if (seen[i]) continue;
      comps++;
      var st = [i]; seen[i] = 1;
      while (st.length) {
        var u = st.pop();
        for (k = 0; k < adj[u].length; k++) if (!seen[adj[u][k]]) { seen[adj[u][k]] = 1; st.push(adj[u][k]); }
      }
    }
    return comps;
  }


  /* ---------- plain-graph helpers used by the first labs ---------- */
  /* directed k-NN graph: adj[i] = ids of the k nearest other points of i */
  function knnGraph(data, k) {
    var adj = [];
    for (var i = 0; i < data.length; i++) {
      var arr = [];
      for (var j = 0; j < data.length; j++) if (j !== i) arr.push({ id: j, d: sqdist(data[i], data[j]) });
      arr.sort(function (a, b) { return a.d - b.d; });
      adj.push(arr.slice(0, k).map(function (x) { return x.id; }));
    }
    return adj;
  }
  /* basic greedy routing (section 2.1): move to the neighbour closest to q while that improves */
  function greedyWalk(adj, data, q, start) {
    var cur = start, dcur = sqdist(q, data[cur]), path = [cur], ndist = 1;
    for (;;) {
      var best = -1, db = dcur;
      for (var k = 0; k < adj[cur].length; k++) {
        var e = adj[cur][k], de = sqdist(q, data[e]); ndist++;
        if (de < db) { db = de; best = e; }
      }
      if (best < 0) break;
      cur = best; dcur = db; path.push(cur);
    }
    return { path: path, end: cur, d: dcur, ndist: ndist };
  }
  /* Alg.2 on a plain single-layer graph, logging every step (used for the hand-trace exercise). */
  function traceSearchLayer(points, adj, q, eps, ef) {
    var D = function (i) { return sqdist(q, points[i]); };
    var visited = new Set(eps), C = eps.slice(), W = eps.slice(), steps = [], i;
    var byD = function (a, b) { return D(a) - D(b) || a - b; };
    C.sort(byD); W.sort(byD);
    while (C.length > 0) {
      var c = C.shift();
      var f = W[W.length - 1];
      var step = { c: c, dc: D(c), f: f, df: D(f), stop: false, evaluated: [] };
      if (D(c) > D(f)) { step.stop = true; steps.push(step); break; }
      for (i = 0; i < adj[c].length; i++) {
        var e = adj[c][i];
        if (visited.has(e)) { step.evaluated.push({ e: e, d: D(e), seen: true }); continue; }
        visited.add(e);
        f = W[W.length - 1];
        var rec = { e: e, d: D(e), seen: false, added: false, evicted: null };
        if (D(e) < D(f) || W.length < ef) {
          C.push(e); W.push(e); C.sort(byD); W.sort(byD); rec.added = true;
          if (W.length > ef) { rec.evicted = W.pop(); }
        }
        step.evaluated.push(rec);
      }
      step.C = C.slice(); step.W = W.slice();
      steps.push(step);
    }
    return { steps: steps, W: W.slice(), visited: Array.from(visited) };
  }

  var api = {
    mulberry32: mulberry32, gauss: gauss, uniformData: uniformData, clusteredData: clusteredData,
    sqdist: sqdist, Heap: Heap, HNSW: HNSW, theory: theory,
    bruteForce: bruteForce, recallOf: recallOf, evaluate: evaluate, efForRecall: efForRecall,
    buildIndex: buildIndex, layerStats: layerStats, components0: components0,
    knnGraph: knnGraph, greedyWalk: greedyWalk, traceSearchLayer: traceSearchLayer
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HNSWLib = api;
})(typeof window !== 'undefined' ? window : this);
