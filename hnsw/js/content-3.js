/* content-3.js - modules 9-11, final exam, reference */
(function () {
  'use strict';
  var L = window.HNSWLib, T = L.theory, C = window.COURSE, CH = window.CH;
  var pg = CH.pg, paper = CH.paper, risk = CH.risk, beyond = CH.beyond, derived = CH.derived, lab = CH.lab, math = CH.math;

  /* hand-trace data shared with the widget (same graph as widgets2.js) */
  var HP = [[6, 5], [4, 6], [5, 2], [3, 3], [7, 1], [2, 6], [1, 3], [8, 4], [2, 0], [0, 4]].map(function (p) { return Float64Array.from(p); });
  var HA = [[1, 2, 7], [0, 3, 5], [0, 3, 4, 8], [1, 2, 6, 8], [2, 7], [1, 6, 9], [3, 5, 8, 9], [0, 4], [2, 3, 6], [5, 6]];
  var HQ = Float64Array.from([1, 1]);
  function trace() { return L.traceSearchLayer(HP, HA, HQ, [0], 3); }

  /* ================= MODULE 9 ================= */
  C.modules.push({
    id: 'm9', nav: '9. Reading the evaluation', title: 'Reading the evaluation critically', mins: 35, paper: 'Section 5, Tables 1–3, Figures 12–15, pages 8–11',
    objectives: [
      'state what was compared, how, and on what hardware',
      'extract the headline claims and tell which are measured and which are inferred',
      'compute the derived ratios from Table 3 and say what they do and do not show'
    ],
    body: function () {
      return `
<h2>The setup</h2>
<p>HNSW was implemented in C++ inside the Non-Metric Space Library (nmslib), with custom distance functions and C-style memory management so that traversal can use hardware prefetching ${pg('8')}. Comparisons used the ann-benchmark testbed in single-thread mode: for each algorithm, 1000 queries randomly extracted from the dataset are run with preset parameters, producing recall and the average time of a single search. Hardware: four Xeon E5-4650 v2 CPUs with 128 GB RAM, GCC 5.3 with -Ofast. For each algorithm, the authors say they chose the best results at each recall range to show best possible performance ${pg('8–9')}.</p>
<p>Baselines in Euclidean spaces: baseline NSW (nmslib 1.1 "sw-graph"), FLANN 1.8.4, Annoy (2 February 2016 build), a VP-tree from nmslib 1.1, and FALCONN 1.2 for cosine data ${pg('8–9')}. All searches are 10-NN except where Figure 15 uses 1-NN.</p>

<h3>Table 1: vector datasets (page 9)</h3>
<table class="t">
<tr><th>Dataset</th><th class="n">Size</th><th class="n">d</th><th class="n">Brute-force time</th><th>Space</th></tr>
<tr><td>SIFT</td><td class="n">1M</td><td class="n">128</td><td class="n">94 ms</td><td>L2</td></tr>
<tr><td>GloVe</td><td class="n">1.2M</td><td class="n">100</td><td class="n">95 ms</td><td>cosine</td></tr>
<tr><td>CoPhIR</td><td class="n">2M</td><td class="n">272</td><td class="n">370 ms</td><td>L2</td></tr>
<tr><td>Random vectors</td><td class="n">30M</td><td class="n">4</td><td class="n">590 ms</td><td>L2</td></tr>
<tr><td>DEEP</td><td class="n">1M</td><td class="n">96</td><td class="n">60 ms</td><td>L2</td></tr>
<tr><td>MNIST</td><td class="n">60k</td><td class="n">784</td><td class="n">22 ms</td><td>L2</td></tr>
</table>
<h3>Table 2: general-space datasets (page 9)</h3>
<table class="t">
<tr><th>Dataset</th><th class="n">Size</th><th class="n">d</th><th class="n">Brute-force time</th><th>Distance</th></tr>
<tr><td>Wiki-sparse</td><td class="n">4M</td><td class="n">10<sup>5</sup> (sparse)</td><td class="n">5.9 s</td><td>sparse cosine</td></tr>
<tr><td>Wiki-8</td><td class="n">2M</td><td class="n">8</td><td class="n">–</td><td>Jensen–Shannon divergence</td></tr>
<tr><td>Wiki-128</td><td class="n">2M</td><td class="n">128</td><td class="n">1.17 s</td><td>Jensen–Shannon divergence</td></tr>
<tr><td>ImageNet</td><td class="n">1M</td><td class="n">272</td><td class="n">18.3 s</td><td>SQFD</td></tr>
<tr><td>DNA</td><td class="n">1M</td><td class="n">–</td><td class="n">2.4 s</td><td>Levenshtein</td></tr>
</table>
<p class="note">Table 2 prints the Wiki-sparse dimension as "10<sup>5</sup>"; the extracted text shows the exponent only, so treat that cell as approximate.</p>

<h2>The claims, in order</h2>
<ol>
<li><b>Versus NSW (Figure 12, p. 8):</b> far fewer distance computations, especially at high recall; on d = 8 data the scaling is no worse than logarithmic.</li>
<li><b>Euclidean spaces (Figure 13):</b> a clear lead over the rivals on SIFT, GloVe, DEEP and CoPhIR; on 4-dimensional data only slightly faster than Annoy at high recall ${pg('8–9')}.</li>
<li><b>General metric spaces (Figure 14):</b> best on every tested dataset, with the biggest improvement over NSW, almost three orders of magnitude, on the lowest-dimensional one (Wiki-8). For that dataset the results are given in distance computations rather than time to remove implementation effects ${pg('10')}.</li>
<li><b>Versus product quantization (Table 3, Figure 15):</b> on a 200M-vector SIFT subset, HNSW needs significantly more RAM but achieves much higher accuracy, a large speed advantage and much faster construction ${pg('10–11')}.</li>
</ol>

${lab('table3', { title: 'Table 3 with derived columns', tryit: 'Compare the two HNSW rows: only efConstruction changed (500 versus 40), with the same M and the same memory. Then compare memory per vector across the algorithms before reading the paper’s claim about RAM.' })}

<h2>What to look for when reading a benchmark</h2>
<ul>
<li><b>Same conditions?</b> Single thread, same machine, same recall definition: yes here. But for 5.4 HNSW ran in a special small-footprint build outside nmslib, and Faiss was a May 2017 build.</li>
<li><b>Tuning effort.</b> Parameters were chosen to show each method's best results. Good practice, but it still leaves room for unequal tuning.</li>
<li><b>Query set.</b> Queries are extracted from the dataset. Check whether they were removed from the indexed data; if not, recall is easier than for truly new queries.</li>
<li><b>What is on the axes.</b> Recall against time or against distance computations answer different questions: time includes implementation quality, computations do not.</li>
<li><b>Versions.</b> All baselines are 2016–2017 releases; later versions may behave differently.</li>
</ul>
${beyond(`<p>The paper was submitted in 2016 and its libraries and hardware are dated. Later benchmark suites (for example the ann-benchmarks project the authors used) have been rerun many times with newer libraries; consult those for current comparisons rather than treating this paper's plots as the present state of the art.</p>`)}
${risk(`<p>When a vendor shows you a recall-versus-latency plot, ask the same questions: which hardware, how many threads, which parameters per point, were queries held out, and what is the memory bill. A method that is 10× faster but uses 2× the RAM may or may not be the right trade for your deployment.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'Using Table 3, how many times longer is the Faiss (2) build (11 hours) than the HNSW (2) build (42 minutes)?', answer: function () { return 660 / 42; }, rtol: 0.01, explain: '11 × 60 = 660 minutes; 660 / 42 = 15.7. (Derived arithmetic; the paper says "much faster construction" without printing a ratio.)' },
      { type: 'num', q: 'How many times longer is the HNSW (1) build (5.6 hours, efConstruction = 500) than the HNSW (2) build (42 minutes, efConstruction = 40)?', answer: function () { return 5.6 * 60 / 42; }, rtol: 0.01, explain: '5.6 × 60 = 336 minutes; 336 / 42 = 8. A twelve-fold increase in efConstruction cost about eight times the build time.' },
      { type: 'num', q: 'HNSW’s peak memory in Table 3 is 64 Gb for 200 million vectors. Treating 1 Gb as 10<sup>9</sup> bytes, how many bytes per vector is that?', answer: function () { return 64e9 / 200e6; }, rtol: 0.01, unit: 'bytes', explain: '64 × 10<sup>9</sup> / 2 × 10<sup>8</sup> = 320 bytes per vector, including the vector itself (128 bytes if stored as 8-bit values).' },
      { type: 'num', q: 'From Table 1, SIFT has 1 million vectors and a brute-force time of 94 ms. What is the implied time per distance computation (in nanoseconds)?', answer: function () { return 94e-3 / 1e6 * 1e9; }, rtol: 0.01, unit: 'ns', explain: '94 ms / 10<sup>6</sup> = 94 ns for a 128-dimensional distance. (Derived.)' },
      { type: 'mc', q: 'Why does the paper report Wiki-8 results as numbers of distance computations rather than time?', options: ['Wiki-8 has no brute-force baseline', 'To remove the effect of implementation differences, since generic distance code is slow for that space', 'HNSW cannot be timed on it', 'Time was too noisy on a 128-core machine'], correct: 1, explain: 'Page 10: results for Wiki-8 use distance computations to nullify the effect of implementation.' },
      { type: 'mc', q: 'Which statement about the comparison with Faiss (product quantization) does the paper support?', options: ['HNSW uses less memory than Faiss', 'HNSW needs significantly more RAM but offers much higher accuracy, faster search and faster construction', 'Faiss is more accurate but slower to build', 'The two use the same memory'], correct: 1, explain: 'Page 11. Table 3 shows 64 Gb for HNSW versus 30 and 23.5 Gb for Faiss.' },
      { type: 'mc', q: 'Which limitation of the evaluation is stated or directly visible in the text?', options: ['Only single-thread runs were compared', 'No datasets with more than 100 dimensions were used', 'The code was never released', 'Only L2 distance was tested'], correct: 0, explain: 'All tests were done in a single-thread regime (page 9). The others are false: d up to 784 was used, the code was released, and non-L2 spaces were tested.' }
    ]
  });

  /* ================= MODULE 10 ================= */
  C.modules.push({
    id: 'm10', nav: '10. Trace it by hand', title: 'Worked example: trace Algorithm 2 by hand', mins: 30, paper: 'Algorithm 2 (page 4) and the memory figures (page 8)',
    objectives: [
      'execute SEARCH-LAYER step by step on a ten-node graph and match the library’s trace',
      'reproduce the paper’s memory estimates for M = 6 and M = 48'
    ],
    body: function () {
      return `
<p class="lead">The paper does not print a worked search, so this module supplies one. The graph is small enough to do by hand, and the library has already produced the answer for every step, so each of your steps is checked against it.</p>
<h2>Part 1: SEARCH-LAYER</h2>
<p>Keep three objects in mind: <b>C</b> (candidates, nearest first), <b>W</b> (best <i>ef</i> found, nearest first) and <b>v</b> (visited). Each loop iteration does this:</p>
<ol>
<li>Take the nearest <i>c</i> from C. Look at <i>f</i>, the furthest element in W.</li>
<li>If d(<i>c</i>, <i>q</i>) &gt; d(<i>f</i>, <i>q</i>), stop.</li>
<li>Otherwise, for each neighbour <i>e</i> of <i>c</i> not yet visited: mark it visited and compute d(<i>e</i>, <i>q</i>). If it is closer than <i>f</i> or W has fewer than <i>ef</i> items, add it to C and W; if W now has more than <i>ef</i> items, remove its furthest.</li>
</ol>
${lab('handTrace', { title: 'Run Algorithm 2 yourself', tryit: 'Use "Reveal squared distances" only if you get stuck. Pay attention to step 2, where W is full and an element is added only by evicting another, and to the last step, where C is not empty yet the search stops.' })}
<h2>Part 2: the paper’s memory numbers</h2>
<p>The memory formula of page 8 should reproduce the paper’s printed range of about 60 to 450 bytes per object for <i>M</i> between 6 and 48. Use the questions below to do it with your own arithmetic: <i>m</i><sub>L</sub> = 1/ln <i>M</i>, <i>M</i><sub>max0</sub> = 2<i>M</i>, <i>M</i><sub>max</sub> = <i>M</i>, 4 bytes per link.</p>
${derived(`<p>The formula gives 61.4 bytes at <i>M</i> = 6, close to the paper's 60, and 433.6 at <i>M</i> = 48, which the paper rounds to 450. Treat "450" as a rounded upper bound.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'How many times does the outer loop extract a candidate c from C, counting the final extraction that triggers the stop?', answer: function () { return trace().steps.length; }, atol: 0.01, rtol: 0, explain: 'The trace has six extractions: c = 0, 2, 8, 6, 3 and finally 1, which triggers the stop.' },
      { type: 'num', q: 'How many distance computations (to q) does this search perform in total? Each element is evaluated once, including the entry point.', answer: function () { return trace().visited.length; }, atol: 0.01, rtol: 0, explain: 'All 10 nodes get visited, so 10 distance computations. On a graph this tiny, that is a full scan; on a big graph the visited set is a small fraction of N.' },
      { type: 'num', q: 'How many times is an unvisited neighbour evaluated and then rejected (not added to C and W)?', answer: function () { var n = 0; trace().steps.forEach(function (s) { s.evaluated.forEach(function (e) { if (!e.seen && !e.added) n++; }); }); return n; }, atol: 0.01, rtol: 0, explain: 'Nodes 7 and 4 (steps 1 and 2) and nodes 5 and 9 (step 4) were evaluated and rejected because W was full and they were no closer than its furthest element: 4 rejections.' },
      { type: 'num', q: 'What is the squared distance from q to the nearest element of the final W?', answer: function () { return L.sqdist(HQ, HP[trace().W[0]]); }, atol: 0.01, rtol: 0, explain: 'The nearest element is node 8 at (2, 0): (2−1)<sup>2</sup> + (0−1)<sup>2</sup> = 2.' },
      { type: 'num', q: 'Memory per element (bytes) at M = 6 with M<sub>max0</sub> = 12, M<sub>max</sub> = 6, m<sub>L</sub> = 1/ln 6, 4-byte links. (The paper says about 60.)', answer: function () { return T.memPerElementPaper(6, 12, 6, T.autoMl(6), 4); }, rtol: 0.003, explain: 'm<sub>L</sub> = 0.558; (12 + 0.558·6) · 4 = 15.35 · 4 = 61.4 bytes.' },
      { type: 'num', q: 'Memory per element (bytes) at M = 48 with M<sub>max0</sub> = 96, M<sub>max</sub> = 48, 4-byte links. (The paper says about 450.)', answer: function () { return T.memPerElementPaper(48, 96, 48, T.autoMl(48), 4); }, rtol: 0.003, explain: 'm<sub>L</sub> = 0.2583; (96 + 0.2583·48) · 4 = 108.4 · 4 = 433.6 bytes. The paper’s "450" is a round upper figure.' },
      { type: 'mc', q: 'Why does the search stop when c = 1 is extracted, even though C still contained it and other nodes could be reached through it?', options: ['Node 1 has no neighbours', 'd²(1, q) = 34 is larger than the furthest element in W (d² = 8), so no further candidate can improve W', 'The visited set is full', 'ef steps have been used'], correct: 1, explain: 'This is the stop condition of lines 7–8: the best remaining candidate is already worse than everything in W.' }
    ]
  });

  /* ================= MODULE 11 ================= */
  C.modules.push({
    id: 'm11', nav: '11. In practice + capstone', title: 'In practice: what the paper leaves out, and a capstone', mins: 45, paper: 'Section 6 (page 11) plus material outside the paper',
    objectives: [
      'list the limitations the paper states itself',
      'write a recall-versus-cost report that another person could reproduce',
      'tune an index for a recall target on a regime-structured dataset'
    ],
    body: function () {
      return `
<h2>Limitations the paper states</h2>
${paper(`<ul>
<li><b>No deletions or updates.</b> Support for element updates and removal is listed as future work ${pg('11')}.</li>
<li><b>No simple distribution.</b> Search always starts at the top layer, so the techniques that let NSW be distributed no longer apply, because of congestion at the higher-layer elements. Partitioning the data across nodes works, but throughput does not scale well with the number of nodes; skip-list distribution techniques are suggested as a possible route ${pg('11')}.</li>
<li><b>More memory than product-quantization methods.</b> The index stores the vectors and the graph (Table 3) ${pg('10–11')}.</li>
<li><b>An analysis resting on assumptions.</b> The logarithmic scaling is derived for exact Delaunay graphs and checked empirically only at low dimension ${pg('7')}.</li>
<li><b>Robustness is the selling point.</b> Because data can have different effective dimension at different scales, the authors argue an index must work at both low and high dimension, and report it performed best on every dataset they tested ${pg('11')}.</li>
</ul>`)}

<h2>Implementation points that follow from the paper</h2>
<ul>
<li>Store links as 4-byte unsigned integers up to about four billion elements ${pg('8')}.</li>
<li>Cosine similarity is equivalent to L2 after normalising the vectors, which is how the paper handled GloVe ${pg('9')}.</li>
<li>The authors' fast build used custom distance functions and C-style memory management for prefetching ${pg('8')}.</li>
<li>Parallel construction needs few synchronisation points and no measurable effect on index quality ${pg('7')}.</li>
<li>From my own experience of the algorithm (not claimed by the paper): compare squared distances, reuse a visited marker array per thread instead of allocating a set per search, and test recall on held-out queries.</li>
</ul>

<h2>What to report</h2>
<p>A recall number alone is not reproducible. State: dataset (N, d, distance, how vectors were normalised), the K and the recall definition, whether queries were held out, every parameter (<i>M</i>, <i>M</i><sub>max0</sub>, <i>m</i><sub>L</sub>, <i>efConstruction</i>, <i>ef</i>, neighbour selection), recall together with a cost (time per query and distance computations), build time and threads, hardware, and memory split into vectors and links. A recall-versus-cost curve is more honest than a single point; the paper uses curves throughout.</p>

${beyond(`<p>Later work and tooling to follow up on, named without detail so you can look them up: Lin and Zhao (2019) and Munyampirwa and co-authors (2024) on how much the hierarchy contributes in high dimension; the DiskANN line of work (Subramanya and co-authors, 2019) on graph indexes that live partly on SSD; and the HNSW implementations in Faiss, hnswlib and several search engines and databases. The authors' own journal version appeared in IEEE TPAMI in 2020. Read those sources before relying on any claim about them.</p>`)}

<h2>Capstone: a scenario-search index</h2>
<p>You are indexing synthetic "risk-factor snapshots". Ninety percent are a broad calm cloud, and ten percent sit in eight tight stress clusters (past crises). Queries come in two regimes: calm days and stress days resembling a past crisis. Your job: find settings that reach a recall target on <b>both</b> regimes at the lowest cost, and write the report card.</p>
${lab('capstone', { title: 'Tune the index and write the report', tryit: 'Press Measure with the defaults, then Find smallest ef for target at a recall of 0.95. Next lower M to 6 and see what ef is needed. Then switch to simple neighbour selection (Alg. 3) and compare. Finally pick the cheapest settings that meet 0.95 on both regimes and copy the report card.' })}
${derived(`<p>In the data I built here, the stress clusters sit in the same space as the calm cloud, and in my tests the simple and heuristic selections behave almost identically on it. The heuristic mattered in the clustered lab of module 6, where clusters are fully isolated, not here. Whether it matters for your own data is an empirical question, which is the point of reporting recall per regime.</p>`)}
${risk(`<p>Report recall separately for the regimes you care about. A good average can hide a poor recall on the rare stress queries that matter most to a risk desk.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'Index memory estimate: N = 100 million vectors, d = 96 float32 coordinates (4 bytes each), M = 16 with M<sub>max0</sub> = 32, 4-byte links, m<sub>L</sub> = 1/ln 16 (paper’s formula). Total in GB (10<sup>9</sup> bytes), vectors plus links?', answer: function () { return (T.memPerElementPaper(16, 32, 16, T.autoMl(16), 4) + 96 * 4) * 1e8 / 1e9; }, rtol: 0.005, unit: 'GB', explain: 'Links 151.1 B + vector 384 B = 535.1 B per element; × 10<sup>8</sup> = 53.5 GB.' },
      { type: 'mc', q: 'Which item is an explicit limitation stated in the paper?', options: ['It cannot handle cosine similarity', 'Support for element updates and removal is not provided and is left as future work', 'It only works for d ≤ 128', 'It needs a GPU'], correct: 1, explain: 'Page 11. Cosine is handled by normalising vectors; there is no d limit or GPU requirement.' },
      { type: 'mc', q: 'You report recall 0.97 using queries that are exact copies of vectors in the index. What is the main weakness of that number?', options: ['It is too low', 'Queries identical to stored vectors make the nearest neighbour trivial (distance 0), so recall is likely overstated for new queries', 'Recall cannot be measured on cosine data', 'It ignores M'], correct: 1, explain: 'A held-out query set is the honest measure. The paper extracts queries from the dataset; checking whether they were removed from the index is part of reading it critically.' },
      { type: 'mc', q: 'Which report is most reproducible?', options: ['"Recall 0.95."', '"Recall 0.95 at ef = 60, M = 16, efConstruction = 200 on N = 1M, d = 128 L2 vectors, 8-core machine, 1 thread, held-out queries, 0.4 ms per query, 1.3 GB"', '"HNSW is fast."', '"Recall 0.95 and speedup 50×."'], correct: 1, explain: 'It lists the parameters, data, hardware, query protocol, a cost, and memory.' },
      { type: 'mc', q: 'How does the paper handle cosine similarity for GloVe?', options: ['A dedicated cosine index', 'Using cosine, noting it is equivalent to L2 after vector normalisation', 'It excludes GloVe', 'It converts to Jaccard'], correct: 1, explain: 'Page 9.' }
    ]
  });

  /* ================= EXAM ================= */
  C.exam = {
    intro: 'Fifteen mixed questions across the course. Numeric answers allow a small tolerance. Retry freely; reveal an answer if you are stuck.',
    questions: [
      { type: 'num', q: 'A search for the 20 true nearest neighbours returns 20 items, 17 of which are true neighbours. What is the recall?', answer: 0.85, rtol: 0.001, explain: '17/20 = 0.85.' },
      { type: 'num', q: 'With M = 32 and m<sub>L</sub> = 1/ln M, what is the probability that a new element reaches layer 1 or higher?', answer: function () { return T.pUp(T.autoMl(32)); }, rtol: 0.001, explain: '1/M = 1/32 = 0.03125.' },
      { type: 'num', q: 'N = 10,000,000 and M = 16. About how many elements do you expect on layer 3 (l ≥ 3)?', answer: function () { return T.expectedLayerSize(1e7, T.autoMl(16), 3); }, rtol: 0.005, explain: 'N·p<sup>3</sup> = 10<sup>7</sup>/4096 = 2441.4.' },
      { type: 'num', q: 'Exact expected number of layers per element, 1 + E[l], when M = 8 and m<sub>L</sub> = 1/ln 8.', answer: function () { return T.layersPerElementExact(T.autoMl(8)); }, rtol: 0.002, explain: 'p = 1/8, E[l] = p/(1−p) = 1/7, so 1.1429.' },
      { type: 'num', q: 'Recommended M<sub>max0</sub> for M = 12 (the paper’s rule of thumb)?', answer: 24, atol: 0.01, rtol: 0, explain: 'About 2·M.' },
      { type: 'num', q: 'Links memory per element (bytes), paper’s formula, for M = 32, M<sub>max0</sub> = 64, M<sub>max</sub> = 32, m<sub>L</sub> = 1/ln 32, 4-byte links.', answer: function () { return T.memPerElementPaper(32, 64, 32, T.autoMl(32), 4); }, rtol: 0.005, explain: 'm<sub>L</sub> = 0.2885; (64 + 0.2885·32)·4 = (64 + 9.23)·4 = 292.9 bytes.' },
      { type: 'num', q: 'The top layer of the structure is L = 6. How many SEARCH-LAYER calls with ef = 1 does one K-NN-SEARCH make before the layer-0 search?', answer: 6, atol: 0.01, rtol: 0, explain: 'Layers 6 down to 1: six calls.' },
      { type: 'num', q: 'Table 3: how many times longer is the Faiss (1) build (12 hours) than the HNSW (1) build (5.6 hours)?', answer: function () { return 720 / 336; }, rtol: 0.01, explain: '720/336 = 2.14.' },
      { type: 'num', q: 'Expected top layer, using ln(N)·m<sub>L</sub>, for N = 10<sup>9</sup> and M = 16.', answer: function () { return T.expectedTopLayer(1e9, T.autoMl(16)); }, rtol: 0.01, explain: 'ln(10<sup>9</sup>) / ln 16 = 20.72 / 2.773 = 7.47.' },
      { type: 'mc', q: 'Which three changes does the paper present as the main contributions over NSW?', options: ['Explicit choice of the entry point, separation of links by scale (layers), and a neighbour-selection heuristic', 'Product quantization, kd-trees and hashing', 'GPU search, compression and distributed hashing', 'Bigger M, bigger ef and random restarts'], correct: 0, explain: 'Page 1, final paragraph of the introduction.' },
      { type: 'mc', q: 'Setting m<sub>L</sub> = 0 and M<sub>max0</sub> = infinity yields, according to the paper:', options: ['A directed k-NN graph with power-law complexity', 'NSW-like graphs with polylogarithmic complexity', 'A skip list', 'An exact Delaunay graph'], correct: 1, explain: 'Page 5: m<sub>L</sub> = 0 with M<sub>max0</sub> = M gives k-NN graphs; with M<sub>max0</sub> infinite it gives NSW graphs.' },
      { type: 'mc', q: 'In Algorithm 4, a candidate e is kept only if:', options: ['it is among the M nearest to q', 'it is closer to q than to every element already kept', 'it has the highest degree', 'it lies in the same cluster as q'], correct: 1, explain: 'Line 11 of Algorithm 4.' },
      { type: 'mc', q: 'Which scenario is most likely to show a large difference between hierarchy and single-layer HNSW in this course’s experiments?', options: ['d = 2 with thousands of points', 'd = 8 with thousands of points', 'Both show identical behaviour', 'Neither can be tested'], correct: 0, explain: 'In module 8’s lab, the hierarchy flattens the cost curve at d = 2 and barely helps at d = 8 on those sizes.' },
      { type: 'mc', q: 'Which statement about the O(log N) search claim is accurate?', options: ['It was proved for all dimensions', 'It is derived for exact Delaunay graphs with bounded degree and supported empirically at d = 4; the paper says high-dimensional confirmation needs further analysis', 'It holds only for N below 10<sup>6</sup>', 'It does not depend on the layer structure'], correct: 1, explain: 'Section 4.2.1, page 7.' },
      { type: 'mc', q: 'In the paper’s text, which of these correctly describes M<sub>max0</sub> = M?', options: ['It is the optimal setting', 'It gives a strong performance penalty at high recall', 'It improves memory use with no cost', 'It only changes build time'], correct: 1, explain: 'Page 6.' }
    ]
  };

  /* ================= REFERENCE ================= */
  C.reference = {
    html: `
<h2>Formulas</h2>
<table class="t">
<tr><th>Item</th><th>Formula</th><th>Page</th></tr>
<tr><td>Level of a new element</td><td><i>l</i> = ⌊ −ln(<i>U</i>)·<i>m</i><sub>L</sub> ⌋, <i>U</i> uniform on (0,1)</td><td class="n">4</td></tr>
<tr><td>Simple choice of <i>m</i><sub>L</sub></td><td><i>m</i><sub>L</sub> = 1/ln <i>M</i>, which corresponds to skip-list <i>p</i> = 1/<i>M</i></td><td class="n">5</td></tr>
<tr><td>Layer promotion probability</td><td><i>p</i> = exp(−1/<i>m</i><sub>L</sub>); P(<i>l</i> ≥ <i>k</i>) = <i>p</i><sup><i>k</i></sup> <span class="note">(derived; see module 3)</span></td><td class="n">–</td></tr>
<tr><td>Expected elements on layer <i>k</i></td><td><i>N</i>·<i>p</i><sup><i>k</i></sup> <span class="note">(derived)</span></td><td class="n">–</td></tr>
<tr><td>Layers per element, as printed</td><td><i>E</i>[<i>l</i>] + 1 = <i>m</i><sub>L</sub> + 1 (eq. 1)</td><td class="n">7</td></tr>
<tr><td>Layers per element, exact</td><td>1 + <i>p</i>/(1−<i>p</i>) <span class="note">(derived)</span></td><td class="n">–</td></tr>
<tr><td>Step bound per layer, as printed</td><td><i>S</i> = 1/(1 − exp(−<i>m</i><sub>L</sub>)) <span class="note">(notation inconsistent with 4.1; see module 3)</span></td><td class="n">7</td></tr>
<tr><td>Memory per element</td><td>(<i>M</i><sub>max0</sub> + <i>m</i><sub>L</sub>·<i>M</i><sub>max</sub>)·bytes_per_link</td><td class="n">8</td></tr>
<tr><td>Suggested settings</td><td><i>M</i><sub>max0</sub> ≈ 2<i>M</i>; <i>M</i> in 5–48; <i>efConstruction</i> large enough for recall ≈ 0.95 at construction</td><td class="n">5–7</td></tr>
<tr><td>Recall</td><td>(true neighbours found)/<i>K</i></td><td class="n">1</td></tr>
</table>

<h2>Numbers printed in the paper</h2>
<table class="t">
<tr><th>Number</th><th>Where</th></tr>
<tr><td>Index overhead roughly 60–450 bytes per object for M from 6 to 48, 4-byte links</td><td>4.2.3, p. 8</td></tr>
<tr><td>10M SIFT, efConstruction = 100, about 3 minutes on 4× Xeon E5-4650 v2</td><td>4.1, p. 7</td></tr>
<tr><td>Table 3: HNSW (1) 5.6 h, 64 Gb; HNSW (2) 42 min, 64 Gb; Faiss (1) 12 h, 30 Gb; Faiss (2) 11 h, 23.5 Gb</td><td>p. 10</td></tr>
<tr><td>Table 1 brute-force times: SIFT 94 ms, GloVe 95 ms, CoPhIR 370 ms, random d=4 590 ms, DEEP 60 ms, MNIST 22 ms</td><td>p. 9</td></tr>
<tr><td>Table 2 brute-force times: Wiki-sparse 5.9 s, Wiki-128 1.17 s, ImageNet 18.3 s, DNA 2.4 s</td><td>p. 9</td></tr>
<tr><td>Strongest gain over NSW: almost three orders of magnitude on Wiki-8</td><td>5.3, p. 10</td></tr>
</table>

<h2>Derived in this course (not printed in the paper)</h2>
<ul>
<li>Exact layers per element 1 + <i>p</i>/(1−<i>p</i>), versus eq. (1)’s <i>m</i><sub>L</sub> + 1 (module 3).</li>
<li>Consistent promotion probability exp(−1/<i>m</i><sub>L</sub>) = 1/<i>M</i> in place of exp(−<i>m</i><sub>L</sub>) in section 4.2.1 (module 3).</li>
<li>Memory formula values 61.4 bytes (M = 6) and 433.6 bytes (M = 48) versus the paper’s rounded 60 and 450; exact-<i>E</i>[<i>l</i>] version about 12% lower at M = 16 (module 8).</li>
<li>Table 3 ratios (8×, 15.7×, 2.1×) and per-vector bytes (module 9).</li>
</ul>

<h2>Glossary</h2>
<dl class="gl">
<dt>Approximate nearest neighbour search (K-ANNS)</dt><dd>Find K elements close to the query, allowing a few true neighbours to be missed.</dd>
<dt>Recall</dt><dd>Fraction of the true K nearest neighbours that the search returns.</dd>
<dt>Proximity graph</dt><dd>A graph linking each element to nearby elements, searched by greedy routing.</dd>
<dt>Delaunay graph</dt><dd>The graph on which greedy routing always reaches the exact nearest neighbour; hard to build from distances alone.</dd>
<dt>Relative neighbourhood graph</dt><dd>A minimal subgraph of the Delaunay graph that can be deduced from distances only; the heuristic of Algorithm 4 yields it as a subgraph given enough candidates.</dd>
<dt>Navigable small world (NSW)</dt><dd>Graph with logarithmic or polylogarithmic greedy-routing cost; also the name of the predecessor algorithm.</dd>
<dt>Layer / level</dt><dd>A proximity graph over a random subset of elements; an element’s level is the highest layer it appears in.</dd>
<dt>Entry point</dt><dd>The element where search starts; in HNSW the element with the highest level.</dd>
<dt>ef</dt><dd>Size of the dynamic list of best candidates during a search; the accuracy-versus-cost dial.</dd>
<dt>efConstruction</dt><dd>The same, used while inserting elements.</dd>
<dt>M, Mmax, Mmax0</dt><dd>Links created per insertion, and per-element link caps above and on layer 0.</dd>
<dt>mL</dt><dd>Level normalisation factor; 1/ln M is the simple choice.</dd>
<dt>Brute force</dt><dd>Compute the distance to every stored element; exact, cost proportional to N.</dd>
<dt>Product quantization (PQ)</dt><dd>Compress vectors into short codes to save memory; the main alternative the paper compares to at billion scale.</dd>
</dl>
`
  };
})();
