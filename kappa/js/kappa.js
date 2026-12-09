/* kappa.js — math for Cohen (1960), "A Coefficient of Agreement for Nominal Scales".
 * Convention follows the paper's tables: m[b][a] = count of units Judge B put in
 * category b and Judge A put in category a (rows = Judge B, columns = Judge A).
 */
(function (g) {
  'use strict';
  var K = {};

  K.sum = function (a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; };

  K.rowTotals = function (m) { return m.map(function (r) { return K.sum(r); }); };
  K.colTotals = function (m) {
    var k = m.length, c = [];
    for (var j = 0; j < k; j++) { var s = 0; for (var i = 0; i < k; i++) s += m[i][j]; c.push(s); }
    return c;
  };

  /* Normal CDF via Abramowitz & Stegun 7.1.26 (|error| < 1.5e-7). */
  K.erf = function (x) {
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  };
  K.normCdf = function (z) { return 0.5 * (1 + K.erf(z / Math.SQRT2)); };
  K.pTwoSided = function (z) { return 2 * (1 - K.normCdf(Math.abs(z))); };

  /* All statistics the paper defines, from a k x k table of counts. */
  K.stats = function (m) {
    var k = m.length;
    var rowT = K.rowTotals(m), colT = K.colTotals(m);
    var N = K.sum(rowT);
    var o = { k: k, N: N, rowT: rowT, colT: colT };
    if (N <= 0) { o.valid = false; return o; }
    var fo = 0, fc = 0, i, j;
    for (i = 0; i < k; i++) { fo += m[i][i]; fc += rowT[i] * colT[i] / N; }
    o.fo = fo; o.fc = fc; o.po = fo / N; o.pc = fc / N;
    o.pA = colT.map(function (x) { return x / N; });   // Judge A = columns
    o.pB = rowT.map(function (x) { return x / N; });   // Judge B = rows
    o.valid = o.pc < 1;
    o.kappa = o.valid ? (fo - fc) / (N - fc) : NaN;                       // Eq. 1 / 2
    var poM = 0; for (i = 0; i < k; i++) poM += Math.min(o.pA[i], o.pB[i]);
    o.poM = poM;
    o.kappaMax = o.valid ? (poM - o.pc) / (1 - o.pc) : NaN;               // Eq. 6
    o.kappaOverMax = o.valid ? o.kappa / o.kappaMax : NaN;
    o.se = o.valid ? Math.sqrt(o.po * (1 - o.po) / (N * Math.pow(1 - o.pc, 2))) : NaN;   // Eq. 7
    o.ci95 = [o.kappa - 1.96 * o.se, o.kappa + 1.96 * o.se];
    o.ci99 = [o.kappa - 2.58 * o.se, o.kappa + 2.58 * o.se];
    o.se0 = o.valid ? Math.sqrt(o.pc / (N * (1 - o.pc))) : NaN;            // Eq. 10
    o.z0 = o.kappa / o.se0;
    o.p0 = K.pTwoSided(o.z0);
    o.lower0 = -1 / (k - 1);                                              // Eq. 3
    o.lowerMarg = o.valid ? -o.pc / (1 - o.pc) : NaN;                     // Eq. 1 with po = 0
    // chi-square for association (what the paper argues against using)
    var chi2 = 0, e;
    for (i = 0; i < k; i++) for (j = 0; j < k; j++) {
      e = rowT[i] * colT[j] / N;
      if (e > 0) chi2 += Math.pow(m[i][j] - e, 2) / e;
    }
    o.chi2 = chi2; o.df = (k - 1) * (k - 1);
    o.C = Math.sqrt(chi2 / (chi2 + N));
    // Scott's pi and the Goodman-Kruskal style "modal" chance term (Cohen, p. 40)
    var pcS = 0; for (i = 0; i < k; i++) pcS += Math.pow((o.pA[i] + o.pB[i]) / 2, 2);
    o.pcScott = pcS; o.pi = (o.po - pcS) / (1 - pcS);
    o.pcModal = (Math.max.apply(null, o.pA) + Math.max.apply(null, o.pB)) / 2;
    o.lambda = (o.po - o.pcModal) / (1 - o.pcModal);
    if (k === 2) o.phi = K.phi(m);
    return o;
  };

  /* Product-moment correlation of two dichotomies (phi) from a 2x2 count table. */
  K.phi = function (m) {
    var a = m[0][0], b = m[0][1], c = m[1][0], d = m[1][1];
    var den = Math.sqrt((a + b) * (c + d) * (a + c) * (b + d));
    return den > 0 ? (a * d - b * c) / den : NaN;
  };

  /* Eq. 9: z test for the difference of two independent kappas. */
  K.zDiff = function (k1, s1, k2, s2) { return (k1 - k2) / Math.sqrt(s1 * s1 + s2 * s2); };

  /* Table with the highest agreement the marginals allow: diagonal = min(pA, pB). Returns proportions. */
  K.bestCase = function (pA, pB) {
    var k = pA.length, i, j, t = [];
    for (i = 0; i < k; i++) { t.push([]); for (j = 0; j < k; j++) t[i].push(0); }
    var ra = pA.slice(), rb = pB.slice();
    for (i = 0; i < k; i++) { var d = Math.min(ra[i], rb[i]); t[i][i] = d; ra[i] -= d; rb[i] -= d; }
    // spread leftover mass (rows = B, cols = A) proportionally
    var left = K.sum(ra);
    if (left > 1e-12) for (i = 0; i < k; i++) for (j = 0; j < k; j++) if (i !== j) t[i][j] += rb[i] * ra[j] / left;
    return t;
  };

  /* Seeded RNG so a "draw again" button is reproducible within a session. */
  K.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* Draw N units from a k x k table of cell probabilities; returns counts. */
  K.sampleTable = function (probs, N, rng) {
    var k = probs.length, flat = [], i, j, cum = 0, cdf = [];
    for (i = 0; i < k; i++) for (j = 0; j < k; j++) { cum += probs[i][j]; cdf.push(cum); }
    var out = []; for (i = 0; i < k; i++) { out.push([]); for (j = 0; j < k; j++) out[i].push(0); }
    for (var n = 0; n < N; n++) {
      var u = rng() * cum, lo = 0, hi = cdf.length - 1;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid; }
      out[Math.floor(lo / k)][lo % k]++;
    }
    return out;
  };

  K.kappaOf = function (m) { return K.stats(m).kappa; };

  /* Percentile bootstrap of kappa: resample units from the observed table. */
  K.bootstrap = function (m, B, rng) {
    var k = m.length, N = K.sum(K.rowTotals(m)), probs = m.map(function (r) { return r.map(function (x) { return x / N; }); });
    var ks = [];
    for (var b = 0; b < B; b++) { var kk = K.kappaOf(K.sampleTable(probs, N, rng)); if (isFinite(kk)) ks.push(kk); }
    ks.sort(function (x, y) { return x - y; });
    var q = function (p) { return ks[Math.min(ks.length - 1, Math.max(0, Math.floor(p * ks.length)))]; };
    return { lo: q(0.025), hi: q(0.975), draws: ks };
  };

  /* Cell probabilities when two independent judges label units of known true class.
   * prev: true-class prevalences; aA, aB: P(correct label); errors spread evenly over other classes. */
  K.modelProbs = function (prev, aA, aB) {
    var k = prev.length, t = [], i, j, c;
    for (i = 0; i < k; i++) { t.push([]); for (j = 0; j < k; j++) t[i].push(0); }
    var pr = function (a, label, truth) { return label === truth ? a : (1 - a) / (k - 1); };
    for (c = 0; c < k; c++) for (i = 0; i < k; i++) for (j = 0; j < k; j++)
      t[i][j] += prev[c] * pr(aB, i, c) * pr(aA, j, c);   // i = Judge B (row), j = Judge A (col)
    return t;
  };

  K.fmt = function (x, d) {
    if (d === undefined) d = 3;
    if (x === undefined || x === null || !isFinite(x)) return '—';
    return (Math.abs(x) < 0.0005 && x !== 0 ? 0 : x).toFixed(d).replace('-0.000', '0.000');
  };

  g.K = K;
  if (typeof module !== 'undefined') module.exports = K;
})(typeof window !== 'undefined' ? window : globalThis);
