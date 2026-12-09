/* content-2.js - modules 5-8 */
(function () {
  'use strict';
  var L = window.HNSWLib, T = L.theory, C = window.COURSE, CH = window.CH;
  var fr = CH.fr, pg = CH.pg, paper = CH.paper, risk = CH.risk, beyond = CH.beyond, derived = CH.derived, lab = CH.lab, math = CH.math;

  /* tiny fixed example for the neighbour-selection question */
  function tinySelect(M, keep) {
    var pts = [[1, 0], [2, 0.3], [-1.5, 0], [0, 2], [1.2, 1.1]].map(function (p) { return Float64Array.from(p); });
    var q = Float64Array.from([0, 0]), idx = new L.HNSW({ M: M, keepPruned: !!keep });
    idx.data = pts; idx.nbrs = pts.map(function () { return [[]]; });
    var c = pts.map(function (p, i) { return { id: i, d: L.sqdist(q, p) }; }).sort(function (a, b) { return a.d - b.d; });
    return { heur: idx.selectHeuristic(q, c, M, 0), order: c.map(function (x) { return x.id; }) };
  }
  window.tinySelect = tinySelect;

  /* ================= MODULE 5 ================= */
  C.modules.push({
    id: 'm5', nav: '5. Building the graph', title: 'Building the graph: Algorithm 1 (INSERT)', mins: 35, paper: 'Algorithm 1 and the text of section 4, pages 4–5',
    objectives: [
      'walk through the two phases of an insertion and say which layers each phase touches',
      'distinguish M, Mmax and Mmax0, and say what happens when a node is full',
      'explain how the entry point changes and why insertions can be incremental'
    ],
    body: function () {
      return `
<h2>Insertion in two phases</h2>
<p>To insert a new element <i>q</i>, the algorithm first draws its level <i>l</i> (module 3). Let <i>L</i> be the current top layer and <i>ep</i> the current entry point.</p>
<ol>
<li><b>Descend.</b> For layers <i>L</i> down to <i>l</i>+1, run a greedy search (SEARCH-LAYER with <i>ef</i> = 1) for <i>q</i>, passing the nearest result down as the next entry point. Nothing is linked yet. These are the layers where <i>q</i> does not live.</li>
<li><b>Link.</b> For layers min(<i>L</i>, <i>l</i>) down to 0: run SEARCH-LAYER with the larger <i>efConstruction</i> to get a candidate list <i>W</i>, choose <i>M</i> neighbours from it (Algorithm 3 or 4, next lesson), and add links in <b>both</b> directions. If a chosen neighbour now exceeds its cap, re-select its links down to the cap with the same selection method. Pass all of <i>W</i> down as the entry points for the next layer.</li>
</ol>
<p>Finally, if <i>l</i> > <i>L</i>, the new element becomes the global entry point and the structure grows a layer ${pg('4')}.</p>
${paper(`<p>Insertion is almost the search procedure with a larger <i>ef</i>: search with <i>efConstruction</i> instead of <i>ef</i>, and use the neighbours found on each layer as candidates for links. The paper says Algorithm 5 is roughly equivalent to inserting an element with level 0 ${pg('5')}. The cap per element is <i>M</i><sub>max</sub> on every layer above zero and a separate <i>M</i><sub>max0</sub> on layer 0 ${pg('5')}.</p>`)}

<pre class="code">insert(q, M, Mmax, Mmax0, efC, mL):
  l = floor(-ln(U) * mL)                 # q's top layer
  ep, L = entry point, its layer
  for layer in L .. l+1:  ep = nearest( search_layer(q, ep, ef=1, layer) )
  for layer in min(L,l) .. 0:
      W = search_layer(q, ep, efC, layer)
      nbrs = select(q, W, M)             # Alg 3 or Alg 4
      link q  &lt;-&gt;  nbrs  on this layer
      for e in nbrs: if degree(e) > cap(layer): re-select e's links down to cap
      ep = W
  if l > L: entry point = q</pre>
<p class="note">This is my paraphrase of Algorithm 1 in pseudocode.</p>

<h2>Three different numbers for "how many links"</h2>
<table class="t">
<tr><th>Symbol</th><th>Meaning</th><th>Paper's guidance</th></tr>
<tr><td><i>M</i></td><td>links a <i>new</i> element creates per layer</td><td>the one parameter left for the user; sensible range 5 to 48 ${pg('6')}</td></tr>
<tr><td><i>M</i><sub>max</sub></td><td>cap per element on layers above 0</td><td>no separate recommendation; the paper's 60\u2013450 byte memory range is consistent with <i>M</i><sub>max</sub> = <i>M</i> (checked in module 8) ${pg('5, 8')}</td></tr>
<tr><td><i>M</i><sub>max0</sub></td><td>cap on layer 0</td><td>about 2·<i>M</i> ${pg('5')}</td></tr>
</table>
<p>Because links are bidirectional, popular elements receive more links than they create. The cap with re-selection stops hubs growing without limit.</p>

${lab('hnsw2d', { title: 'Insert elements and watch the layers change', n: 150, M: 4, ef: 10, K: 3, mode: 'insert', tryit: 'The action selector is already on "Insert a new element". Click a few times anywhere and read the message under the plot: most insertions are level 0, and now and then one is promoted. Magenta edges are the new element’s links. Press New data and insert 30 points to see layers 1 and 2 gain elements slowly.' })}

<h2>Why incremental indexing works</h2>
<p>Nothing in the insertion requires the whole dataset: each element is placed using only the structure built so far, and the random level removes the need to shuffle. The paper says this makes truly incremental indexing possible even if the data distribution drifts, though insertion order still slightly changes performance ${pg('3')}. It also says parallel construction needs only a few synchronisation points ${pg('7')}.</p>
${risk(`<p>A store of daily snapshots that grows every day fits incremental insertion: you add today's vector instead of rebuilding. If the market regime shifts, the layers adapt because the structure never depended on seeing the data in advance.</p>`)}
${beyond(`<p>The paper lists support for element updates and removal as future work ${pg('11')}. How deletion is handled today depends on the implementation you use (some mark elements as deleted and skip them), so check its documentation instead of assuming it matches the paper.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'The structure’s top layer is L = 3 and a new element draws l = 1. On how many layers is the greedy ef = 1 descent used before linking begins?', answer: 2, atol: 0.01, rtol: 0, explain: 'Layers L down to l+1, i.e. layers 3 and 2: two layers.' },
      { type: 'num', q: 'Same situation (L = 3, l = 1). On how many layers is the new element linked (efConstruction search plus link creation)?', answer: 2, atol: 0.01, rtol: 0, explain: 'min(L, l) down to 0 = layers 1 and 0: two layers.' },
      { type: 'num', q: 'A new element draws l = 5 while the structure’s top layer is L = 3. On how many layers is it linked?', answer: 4, atol: 0.01, rtol: 0, explain: 'min(3, 5) = 3, so layers 3, 2, 1, 0: four layers. Layers 4 and 5 are created with only the new element, which becomes the entry point.' },
      { type: 'num', q: 'With M = 16, M<sub>max</sub> = M and M<sub>max0</sub> = 2M, what is the largest total number of links one element with level 2 can hold, summed over its three layers (0, 1, 2)?', answer: 64, atol: 0.01, rtol: 0, explain: '32 on layer 0, plus 16 on layer 1, plus 16 on layer 2 = 64.' },
      { type: 'mc', q: 'A chosen neighbour already has M<sub>max0</sub> links on layer 0 when the new bidirectional link is added. What does Algorithm 1 do?', options: ['Refuses to link to it', 'Re-selects that neighbour’s links with the neighbour-selection method, down to M<sub>max0</sub>', 'Deletes the oldest link', 'Raises M<sub>max0</sub> for the whole index'], correct: 1, explain: 'Lines 12–16: if the connection list exceeds its cap, it is shrunk by the same selection algorithm (3 or 4). The newly added link may itself be dropped by that re-selection.' },
      { type: 'mc', q: 'Which statement about the first phase of insertion is correct?', options: ['It uses efConstruction on every layer', 'It creates links on the layers above the new element’s top layer', 'It only locates a good entry point for the layers where the element will live, using ef = 1', 'It is skipped when l = 0'], correct: 2, explain: 'Layers above l receive no links from q. The ef = 1 descent just finds the entry point. It runs whenever L > l, which includes l = 0 in a multi-layer structure.' }
    ]
  });

  /* ================= MODULE 6 ================= */
  C.modules.push({
    id: 'm6', nav: '6. Choosing neighbours', title: 'Choosing neighbours: Algorithm 3 versus the heuristic of Algorithm 4', mins: 40, paper: 'Section 3 (heuristic), Algorithms 3–4, Figures 2 and 7, pages 3–6',
    objectives: [
      'run the neighbour-selection heuristic on a small example',
      'explain why it keeps clusters connected and what extendCandidates and keepPrunedConnections add',
      'predict where the heuristic matters most and where it barely matters'
    ],
    body: function () {
      return `
<h2>The simple rule and its flaw</h2>
<p>Algorithm 3 picks the <i>M</i> candidates nearest to the new element. Now put the new element on the edge of one cluster, with a second isolated cluster nearby. Its <i>M</i> nearest candidates are all in its own cluster, so no link crosses to the other. The structure loses exactly the edges that tie clusters together (the paper's Figure 2).</p>

<h2>The heuristic</h2>
<p>Algorithm 4 examines candidates from nearest to furthest and keeps a candidate only if it is <b>closer to the new element than it is to every neighbour already kept</b>. A candidate hiding "behind" an already-chosen neighbour is skipped, because the walk could reach it through that neighbour. A candidate in a different direction, or in a different cluster, survives ${pg('3–5')}.</p>
${paper(`<p>With enough candidates the heuristic yields the exact <b>relative neighbourhood graph</b> as a subgraph, a minimal subgraph of the Delaunay graph deducible from distances alone, which keeps the global connected component even for highly clustered data. It creates extra edges beyond the exact graph, which lets the number of links be controlled. In 1D it gives exactly the Delaunay subgraph, the skip list's links ${pg('4')}.</p>
<p>Two options: <i>extendCandidates</i> (default false) adds the candidates' own neighbours to the pool and is "useful only for extremely clustered data"; <i>keepPrunedConnections</i> tops the result up with discarded candidates so every element gets a fixed number of links ${pg('5')}.</p>`)}

${lab('selectDemo', { title: 'Which neighbours does each algorithm pick?', tryit: 'Start with "Two clusters, q on the edge" and M = 4. Algorithm 3 picks four points from one cluster; Algorithm 4 usually reaches into the second. Click to drag q deep into the left cluster and watch the cross-cluster link disappear. Then tick keepPrunedConnections and notice how Algorithm 4 now always returns M items.' })}

<h2>What the paper measured</h2>
<p>In every case the paper tested, the heuristic gave higher or similar search performance than simple selection. The gain is largest on low-dimensional data, at high recall on mid-dimensional data, and on clustered data. On clustered data, simple selection could not reach high recall at all because searches got stuck at cluster boundaries, whereas the heuristic with candidate extension did even better than on non-clustered data. For uniform, very high-dimensional data (d = 1024) there was little difference ${pg('6')}.</p>

${lab('clusterLab', { title: 'Reproduce the clustered-data experiment (Figure 7, scaled down)', tryit: 'Press Run with the defaults, then reduce the cluster spread σ or raise the number of clusters and run again. Compare recall and the number of layer-0 components for the three methods. (Layer-0 components are counted with links read as undirected, so a count of 1 does not mean every query can reach every point.)' })}

${derived(`<p>The experiment here is a scaled-down analogue of the paper's Figure 7: thousands of points instead of 10 million, d = 10 as in the paper, but built by my own implementation and tuned only lightly. Absolute numbers will not match the paper. While testing I fixed a bug of mine in <i>extendCandidates</i>: an element could appear among its own candidates when its link list was re-selected. If you implement the algorithm, watch for that.</p>`)}
${risk(`<p>Treat market regimes as clusters. A new scenario that sits on the boundary of "normal" should still keep one link into the nearest "stress" cluster; otherwise a query that resembles a past crisis, entered from the calm side, never finds it. The heuristic is the mechanism that preserves such bridging links.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'Run Algorithm 4 by hand. The new element is q = (0, 0); the candidates are a = (1, 0), b = (2, 0.3), c = (−1.5, 0), e = (0, 2), f = (1.2, 1.1). With M = 4 and keepPrunedConnections off, how many neighbours does the heuristic return?', answer: function () { return tinySelect(4, false).heur.length; }, atol: 0.01, rtol: 0, hint: 'Order by distance to q, then test each candidate against those already kept.', explain: function () { var r = tinySelect(4, false); var nm = ['a', 'b', 'c', 'e', 'f']; return 'Order by distance: a, c, f, e, b. Keep a. c is nearer to q than to a: keep. f is nearer to a (d² 1.25) than to q (2.65): reject. e is nearer to q (4) than to a (5) or c (6.25): keep. b is nearer to a (1.09) than to q (4.09): reject. Result: ' + r.heur.map(function (i) { return nm[i]; }).join(', ') + ' (' + r.heur.length + ').'; } },
      { type: 'num', q: 'Same setup, but keepPrunedConnections is on. How many neighbours are returned now?', answer: function () { return tinySelect(4, true).heur.length; }, atol: 0.01, rtol: 0, explain: 'After the three kept elements, the nearest discarded candidate (f) is added until M = 4 is reached: 4 neighbours.' },
      { type: 'mc', q: 'In the same example, which candidate is the first to be rejected by the heuristic?', options: ['a', 'c', 'f', 'e'], correct: 2, explain: 'Candidates are examined in order a, c, f, e, b. f is the first one that is closer to an already-kept element (a) than to q.' },
      { type: 'mc', q: 'On which data does the paper find the heuristic matters least?', options: ['Strongly clustered data', 'Low-dimensional data', 'Uniform, very high-dimensional data (d = 1024)', 'One-dimensional data'], correct: 2, explain: 'Page 6: on uniform very high-dimensional data there is little difference; the effect is largest for low-dimensional, clustered, and high-recall mid-dimensional cases.' },
      { type: 'mc', q: 'What does extendCandidates do?', options: ['Adds the candidates’ neighbours to the candidate pool before selection', 'Doubles M', 'Keeps rejected candidates as extra links', 'Extends the search to more layers'], correct: 0, explain: 'Line 3–7 of Algorithm 4. Keeping rejected candidates is keepPrunedConnections.' }
    ]
  });

  /* ================= MODULE 7 ================= */
  C.modules.push({
    id: 'm7', nav: '7. Parameters', title: 'Parameters in practice', mins: 35, paper: 'Section 4.1, Figures 3–10, pages 5–7',
    objectives: [
      'apply the paper’s guidance for mL, Mmax0, M and efConstruction',
      'predict how each parameter moves the recall-versus-cost curve',
      'run your own experiments and read recall-versus-cost plots'
    ],
    body: function () {
      return `
<h2>The paper’s guidance</h2>
<table class="t">
<tr><th>Parameter</th><th>What the paper says</th><th>Page</th></tr>
<tr><td><i>m</i><sub>L</sub></td><td>Use 1/ln(<i>M</i>). With low-dimensional data, raising it from zero gives a large speedup; on 1024-dimensional random data it gives a measurable speedup and no penalty.</td><td class="n">5–6</td></tr>
<tr><td><i>M</i><sub>max0</sub></td><td>Use about 2·<i>M</i>. Setting it equal to <i>M</i> strongly penalises high-recall search; setting it higher costs performance and memory.</td><td class="n">6</td></tr>
<tr><td><i>M</i></td><td>The only meaningful construction parameter left; 5 to 48 is reasonable. Smaller suits lower recall or low dimension, larger suits high recall or high dimension. Memory is proportional to <i>M</i>.</td><td class="n">6</td></tr>
<tr><td><i>efConstruction</i></td><td>Large enough that search during construction reaches recall near 1 (0.95 is enough in most cases); can be auto-configured from a sample. More brings little gain for much longer build.</td><td class="n">6–7</td></tr>
<tr><td><i>ef</i> (search)</td><td>Trades accuracy for time at query time; at least <i>K</i>.</td><td class="n">5</td></tr>
</table>
${paper(`<p>For the 10M SIFT dataset the paper reports that a reasonable index (<i>efConstruction</i> = 100) was built in about 3 minutes on a server with four 10-core Xeon processors, and that construction parallelises well (Figures 9 and 10) ${pg('7')}.</p>`)}

<h2>Run the paper’s three parameter studies yourself</h2>
<p>The presets below mimic Figures 3, 6 and 8 on small uniform datasets. Each one runs a few builds, so give it several seconds.</p>
${lab('paramLab', {
        title: 'Recall versus cost for different parameters',
        tryit: 'Run the three presets one at a time (they clear the chart). A curve that is up and to the left is better: higher recall for fewer distance computations. Then change one control yourself, for example the neighbour selection or efConstruction, and press Run this setting to add a fifth curve.',
        presets: [
          { name: 'Layers: mL = 0, 1/ln M, 2/ln M (d = 2)', cfgs: [{ d: 2, N: 6000, M: 6, f: 2, mode: 'flat' }, { d: 2, N: 6000, M: 6, f: 2, mode: 'auto' }, { d: 2, N: 6000, M: 6, f: 2, mode: 'double' }] },
          { name: 'Mmax0 = M, 2M, 4M (d = 16)', cfgs: [{ d: 16, N: 4000, M: 8, f: 1, mode: 'auto' }, { d: 16, N: 4000, M: 8, f: 2, mode: 'auto' }, { d: 16, N: 4000, M: 8, f: 4, mode: 'auto' }] },
          { name: 'M = 4, 8, 16 (d = 16)', cfgs: [{ d: 16, N: 4000, M: 4, f: 2, mode: 'auto' }, { d: 16, N: 4000, M: 8, f: 2, mode: 'auto' }, { d: 16, N: 4000, M: 16, f: 2, mode: 'auto' }] }
        ]
      })}
${derived(`<p>What I saw in my runs of these presets, before writing this text: in 2D, any hierarchy roughly halves the distance computations at a given recall compared with a single layer, and the doubled <i>m</i><sub>L</sub> is a little worse than 1/ln <i>M</i> (the paper's Figure 3 shows the same shape, with the auto-selected value near the optimum). At d = 16, <i>M</i><sub>max0</sub> = <i>M</i> loses a lot of recall at moderate cost, while 4·<i>M</i> buys slightly more recall for noticeably more computations than 2·<i>M</i>. Larger <i>M</i> helps most at high recall. These are small uniform datasets, so use them to understand directions, not to choose production values.</p>`)}
${risk(`<p>Tuning recipe that follows from the paper: fix <i>M</i> from your recall target and dimension, take <i>M</i><sub>max0</sub> = 2<i>M</i> and <i>m</i><sub>L</sub> = 1/ln <i>M</i>, set <i>efConstruction</i> high enough that a sample reaches about 0.95 recall during construction, then choose search <i>ef</i> as the smallest value that meets your recall target on held-out queries.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'Following the paper’s suggestion, what M<sub>max0</sub> would you use for M = 24?', answer: 48, atol: 0.01, rtol: 0, explain: 'About 2·M = 48.' },
      { type: 'num', q: 'Compute m<sub>L</sub> = 1/ln(M) for M = 48, the top of the paper’s suggested M range.', answer: function () { return T.autoMl(48); }, rtol: 0.005, explain: 'ln 48 = 3.871, so m<sub>L</sub> = 0.2583.' },
      { type: 'mc', q: 'The paper says setting M<sub>max0</sub> equal to M causes a performance problem. When is it worst?', options: ['At low recall', 'At high recall', 'Only for clustered data', 'Only during construction'], correct: 1, explain: 'Page 6: a very strong performance penalty at high recall.' },
      { type: 'mc', q: 'What is the paper’s criterion for choosing efConstruction?', options: ['As small as possible', 'Equal to M', 'Large enough that the search during construction has recall near one (0.95 is enough for most uses)', 'Exactly 100'], correct: 2, explain: 'Pages 6–7. The value 100 appears only as the example used for 10M SIFT.' },
      { type: 'mc', q: 'Which statement about M matches the paper?', options: ['Memory use is independent of M', 'Larger M tends to help at high recall or high dimension; smaller M at low recall or low dimension', 'M must be at least 100', 'M only affects search, not memory'], correct: 1, explain: 'Page 6, with memory proportional to M.' }
    ]
  });

  /* ================= MODULE 8 ================= */
  C.modules.push({
    id: 'm8', nav: '8. Complexity and memory', title: 'Complexity and memory', mins: 35, paper: 'Section 4.2 and Figure 11, pages 7–8',
    objectives: [
      'reproduce the argument that search is O(log N) under the paper’s assumptions, and name those assumptions',
      'say why the argument is only evidence in high dimensions',
      'compute memory per element from M, Mmax0 and link size'
    ],
    body: function () {
      return `
<h2>Search: why logarithmic?</h2>
<p>The paper first assumes each layer holds an <b>exact Delaunay graph</b>. Then a greedy walk on a layer is guaranteed to land on the nearest element of that layer, and the question is how many steps it takes after descending from the layer above.</p>
<ol>
<li>At each step of the walk, the next node belongs to the upper layer with some fixed probability <i>p</i>. But the walk on a layer always ends before it reaches an element that also lives on the layer above (otherwise the search there would have stopped at a different element). So the chance of still walking after <i>s</i> steps decays geometrically, and the expected number of steps per layer is bounded by a constant <i>S</i> that does not depend on <i>N</i>.</li>
<li>If the average Delaunay degree is bounded by a constant <i>C</i> (true for random Euclidean data), the distance computations per layer are bounded by <i>C</i>·<i>S</i>.</li>
<li>The expected top layer grows like log <i>N</i>, so the total is O(log <i>N</i>) ${pg('7')}.</li>
</ol>
${paper(`<p>Real HNSW only approximates the Delaunay graph (fixed link count, heuristic selection), so the walk may stall at a local minimum. The backtracking in layer 0, controlled by <i>ef</i>, handles this. Figure 11 shows that for 4-dimensional random data the <i>ef</i> needed for recall 0.9, 0.99 and 0.999 flattens out as the dataset grows, so the backtracking cost behaves like an additive constant ${pg('7')}. Reading the plot, the plateaus are roughly 2, 6 and 11 (my approximate reading).</p>
<p>The paper is explicit about the limit: the average Delaunay degree grows exponentially with dimension, so for d = 128 the experiment would need an unfeasibly large dataset, and further analysis is needed to know whether the resilience extends to high dimensions ${pg('7')}. In Figure 15's inset the query time deviates from a pure logarithm on 200M SIFT vectors, "possibly" due to dimensionality ${pg('11')}.</p>`)}

${lab('scaleLab', { title: 'Does the hierarchy flatten the cost curve?', tryit: 'Run d = 2 first. The hierarchy keeps the number of distance computations nearly flat as N grows, while the single layer keeps climbing. Then run d = 8: the gap mostly disappears at these sizes. Think about what that means for the claim that the hierarchy is what gives the logarithmic scaling.' })}

<h2>Construction and memory</h2>
<p>An insertion is a sequence of searches plus a fixed-cost selection, and the average number of layers an element joins is a constant (eq. 1), so building is O(<i>N</i> log <i>N</i>) for relatively low-dimensional data ${pg('7–8')}.</p>
<p>Memory is dominated by links: layer 0 holds up to <i>M</i><sub>max0</sub> per element and higher layers add on average <i>m</i><sub>L</sub> extra memberships of <i>M</i><sub>max</sub> each:</p>
${math('bytes per element ≈ (<i>M</i><sub>max0</sub> + <i>m</i><sub>L</sub>·<i>M</i><sub>max</sub>) · bytes_per_link')}
<p>With 4-byte unsigned integer ids the structure can address about four billion elements, and the paper puts the index overhead at roughly 60 to 450 bytes per object for <i>M</i> between 6 and 48, excluding the vectors themselves ${pg('8')}.</p>

${lab('memCalc', { title: 'Memory calculator', tryit: 'Set M = 6 and then M = 48 with Mmax0 = 2× M and 4 bytes per link, and compare with the paper’s 60 to 450 byte range. Then set N to 1000 million with 128-dimensional uint8 vectors and see how links compare with the raw data.' })}

${derived(`<p>With 4-byte links, <i>M</i><sub>max0</sub> = 2<i>M</i>, <i>M</i><sub>max</sub> = <i>M</i> and <i>m</i><sub>L</sub> = 1/ln <i>M</i>, the formula gives ${T.memPerElementPaper(6, 12, 6, T.autoMl(6), 4).toFixed(1)} bytes at <i>M</i> = 6 (the paper says about 60) and ${T.memPerElementPaper(48, 96, 48, T.autoMl(48), 4).toFixed(1)} bytes at <i>M</i> = 48 (the paper says about 450, a round figure). Separately, the mean number of upper-layer memberships is not <i>m</i><sub>L</sub> but 1/(<i>M</i>−1), so using it gives ${T.memPerElementExact(16, 32, 16, T.autoMl(16), 4).toFixed(1)} bytes at <i>M</i> = 16 instead of ${T.memPerElementPaper(16, 32, 16, T.autoMl(16), 4).toFixed(1)}: the paper's formula slightly overestimates. The overall range is unaffected.</p>`)}
${risk(`<p>Budget memory as vectors plus links. For 100 million 96-dimensional float32 vectors, the vectors alone are 38.4 GB; at <i>M</i> = 16 the links add about 15 GB. Per-element link memory is a fixed overhead that does not shrink if the vectors are compressed elsewhere.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'Memory per element in bytes (the paper’s formula) for M = 16, M<sub>max0</sub> = 32, M<sub>max</sub> = 16, m<sub>L</sub> = 1/ln 16 and 4-byte links?', answer: function () { return T.memPerElementPaper(16, 32, 16, T.autoMl(16), 4); }, rtol: 0.005, explain: '(32 + 0.3607 · 16) · 4 = (32 + 5.77) · 4 = 151.1 bytes.' },
      { type: 'num', q: 'Using that per-element figure (151.1 bytes), how many gigabytes (10<sup>9</sup> bytes) do the links of an index with N = 100 million elements need?', answer: function () { return T.memPerElementPaper(16, 32, 16, T.autoMl(16), 4) * 1e8 / 1e9; }, rtol: 0.005, unit: 'GB', explain: '151.1 × 10<sup>8</sup> bytes = 15.11 GB.' },
      { type: 'num', q: 'In the geometric-series argument, suppose the chance that the next node on a layer also belongs to the layer above is p = 1/16. The expected number of steps on a layer is bounded by S = 1/(1−p). Compute S.', answer: function () { return 1 / (1 - 1 / 16); }, rtol: 0.002, explain: '1/(1 − 0.0625) = 1.0667. Nearly all of the time, descending to the next layer needs about one step.' },
      { type: 'mc', q: 'Which assumption does the clean O(log N) search argument rely on?', options: ['The data is one-dimensional', 'Each layer contains an exact Delaunay graph whose average degree is bounded by a constant', 'ef is proportional to N', 'All elements have the same level'], correct: 1, explain: 'Section 4.2.1. The paper then argues empirically (Figure 11) that the approximation error does not change the scaling in 4D.' },
      { type: 'mc', q: 'Why can the paper not test its scaling argument on d = 128 data?', options: ['No d = 128 data exists', 'The average Delaunay degree grows exponentially with dimension, so the needed dataset would be impractically large', 'HNSW does not support d > 100', 'Query time is not measurable there'], correct: 1, explain: 'Page 7: the test requires a roughly constant Delaunay degree, which only holds for datasets far too large in high dimension.' },
      { type: 'mc', q: 'Which construction cost does the paper claim for relatively low-dimensional data?', options: ['O(N)', 'O(N log N)', 'O(N²)', 'O(log N)'], correct: 1, explain: 'N insertions, each costing O(log N) (eq. 1 and the search analysis).' }
    ]
  });
})();
