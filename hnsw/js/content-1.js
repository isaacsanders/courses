/* content-1.js - helpers + modules 0-4 */
(function () {
  'use strict';
  var L = window.HNSWLib, T = L.theory;
  var C = window.COURSE = { modules: [], exam: null, reference: null };
  var CH = window.CH = {
    fr: function (n, d) { return '<span class="frac"><span>' + n + '</span><span>' + d + '</span></span>'; },
    pg: function (s) { return '<span class="pg">(paper p. ' + s + ')</span>'; },
    paper: function (html) { return '<div class="callout"><b>In the paper</b>' + html + '</div>'; },
    risk: function (html) { return '<div class="callout risk"><b>Risk-desk translation</b>' + html + '</div>'; },
    beyond: function (html) { return '<div class="callout beyond"><b>Beyond the paper</b>' + html + '</div>'; },
    derived: function (html) { return '<div class="callout derived"><b>Derived here, not printed in the paper</b>' + html + '</div>'; },
    lab: function (name, opts) { return '<div data-w="' + name + '" data-opts=\'' + JSON.stringify(opts || {}).replace(/'/g, '&#39;') + '\'></div>'; },
    math: function (html) { return '<div class="math">' + html + '</div>'; }
  };
  var fr = CH.fr, pg = CH.pg, paper = CH.paper, risk = CH.risk, beyond = CH.beyond, derived = CH.derived, lab = CH.lab, math = CH.math;

  /* ================= MODULE 0 ================= */
  C.modules.push({
    id: 'm0', nav: '0. Start here', title: 'Start here: the problem, the map, the notation', mins: 15, paper: 'whole paper',
    objectives: [
      'say in two sentences what HNSW is for and what it trades away',
      'find any idea in the course in the paper, and any paper section in the course',
      'read the notation the rest of the course uses'
    ],
    body: function () {
      return `
<p class="lead">The paper is Malkov and Yashunin, <i>Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs</i> (the arXiv v4 PDF, 13 pages). By the end you should be able to reproduce its numbers, explain why each ingredient is there, and decide how to use the method on your own data.</p>

<h2>The problem</h2>
<p>You have <i>N</i> vectors and a distance function. Given a query vector <i>q</i>, you want the <i>K</i> stored vectors closest to it. The obvious method computes <i>N</i> distances per query. That is exact, simple, and linear in <i>N</i>. Exact tree-based methods help in low dimensions, but the paper notes they lose their advantage as dimension grows ${pg('1')}.</p>
<p>Approximate search gives up a little accuracy for a lot of speed. Accuracy is measured by <b>recall</b>: of the true <i>K</i> nearest neighbours, what fraction did the search return? HNSW is a graph index: it stores, for every vector, links to a few other vectors, and answers a query by walking through those links. Its central idea is to keep several graphs at different length scales and to start the walk at the coarsest one.</p>

${risk(`<p>Think of a store of historical risk-factor snapshots (rate, vol and spread moves for each past day, say 12 to 200 numbers per day). "What past days looked most like today?" is a nearest-neighbour query. Scanning every day on every query is fine for 5,000 days and painful for hundreds of millions of position or scenario vectors. Recall is your hit rate on the true closest scenarios; the search budget <i>ef</i> you will meet later is your accuracy-versus-latency dial. Each lesson has one of these boxes, kept short.</p>`)}

<h2>How the course is built</h2>
<table class="t">
<tr><th>Box</th><th>What it contains</th></tr>
<tr><td><div class="callout" style="margin:0"><b>In the paper</b></div></td><td>What the source says, with page numbers, paraphrased.</td></tr>
<tr><td><div class="callout risk" style="margin:0"><b>Risk-desk translation</b></div></td><td>How the idea maps onto your work.</td></tr>
<tr><td><div class="callout beyond" style="margin:0"><b>Beyond the paper</b></div></td><td>Later work, criticism, extensions. Never mixed into the paper's claims.</td></tr>
<tr><td><div class="callout derived" style="margin:0"><b>Derived here</b></div></td><td>Numbers or results I computed that the paper does not print, including two places where I could not match the paper's formulas.</td></tr>
</table>
<p>Every number in a quiz or lab comes from one small JavaScript library (<code>lib.js</code>) that implements the paper's Algorithms 1 to 5 and was tested against the paper's printed figures. Wrong answers can be retried, and every question has a "show the answer" button. Progress is saved in your browser if it allows storage.</p>

<h2>Map: paper section to module</h2>
<table class="t">
<tr><th>Paper</th><th>Pages</th><th>Module</th></tr>
<tr><td>1 Introduction, 2.1 Proximity graph techniques</td><td class="n">1–2</td><td>1. Nearest neighbours and why graphs</td></tr>
<tr><td>2.2 Navigable small worlds, 3 Motivation</td><td class="n">2–4</td><td>2. From NSW to layers</td></tr>
<tr><td>4 Algorithm description: level selection, eq. (1)</td><td class="n">4–5</td><td>3. Levels</td></tr>
<tr><td>Algorithms 2 and 5 (search)</td><td class="n">4–5</td><td>4. Searching</td></tr>
<tr><td>Algorithm 1 (insert)</td><td class="n">4</td><td>5. Building the graph</td></tr>
<tr><td>Algorithms 3 and 4, Fig. 2 and 7</td><td class="n">3–6</td><td>6. Choosing neighbours</td></tr>
<tr><td>4.1 Influence of the construction parameters, Fig. 3–10</td><td class="n">5–7</td><td>7. Parameters in practice</td></tr>
<tr><td>4.2 Complexity analysis, Fig. 11</td><td class="n">7–8</td><td>8. Complexity and memory</td></tr>
<tr><td>5 Performance evaluation, Tables 1–3, Fig. 12–15</td><td class="n">8–11</td><td>9. Reading the evaluation</td></tr>
<tr><td>Worked numbers</td><td class="n">various</td><td>10. Trace it by hand</td></tr>
<tr><td>6 Discussion</td><td class="n">11</td><td>11. In practice, and the capstone</td></tr>
</table>

<h2>Notation</h2>
<table class="t">
<tr><th>Symbol</th><th>Meaning</th></tr>
<tr><td><i>N</i>, <i>d</i></td><td>number of stored elements, dimension of each</td></tr>
<tr><td><i>q</i>, <i>K</i></td><td>the query element, number of neighbours wanted</td></tr>
<tr><td><i>M</i></td><td>number of links a new element tries to make on each layer</td></tr>
<tr><td><i>M</i><sub>max</sub>, <i>M</i><sub>max0</sub></td><td>cap on links per element on layers above 0, and on layer 0</td></tr>
<tr><td><i>m</i><sub>L</sub></td><td>level-normalisation factor in the random level formula</td></tr>
<tr><td><i>l</i>, <i>L</i></td><td>top layer of one element; top layer of the whole structure</td></tr>
<tr><td><i>ef</i>, <i>efConstruction</i></td><td>size of the dynamic candidate list when searching, and when inserting</td></tr>
<tr><td><i>ep</i></td><td>entry point(s) of a search</td></tr>
<tr><td><i>C</i>, <i>W</i>, <i>v</i></td><td>in Algorithm 2: candidate queue, list of best found so far, set of visited elements</td></tr>
<tr><td>recall</td><td>(true neighbours found) / <i>K</i></td></tr>
</table>
${paper(`<p>The paper's abstract lists three ingredients: a multi-layer structure, an exponentially decaying random choice of each element's top layer, and a heuristic for choosing neighbours. Remember these three; the lessons take them in turn ${pg('1')}.</p>`)}
${beyond(`<p>HNSW was released as open source with the paper (the authors point to nmslib and a separate header-only C++ library) and was later added to other systems. The paper itself notes that Faiss has had its own implementation since 2018 ${pg('10')}. Other libraries and databases have adopted it since; I am not going to list them from memory here.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'A search for the 10 true nearest neighbours returns 10 items, of which 8 are among the true 10. What is the recall?', answer: 0.8, rtol: 0.001, explain: 'Recall = found true neighbours / K = 8 / 10 = 0.8.' },
      { type: 'num', q: 'A brute-force scan computes one distance per stored vector. How many distance computations does one exact query cost over N = 2,000,000 vectors?', answer: 2000000, rtol: 0, atol: 0.5, explain: 'One per vector: 2,000,000.' },
      { type: 'num', q: 'Suppose a search costs c·log<sub>2</sub>(N) distance computations. By what factor does the cost grow when N goes from 1,000 to 1,000,000? (Use log<sub>2</sub> 1,000 ≈ 9.966 and log<sub>2</sub> 1,000,000 ≈ 19.932.)', answer: function () { return Math.log2(1e6) / Math.log2(1e3); }, rtol: 0.01, explain: 'log(10<sup>6</sup>)/log(10<sup>3</sup>) = 6/3 = 2. A thousand times more data costs only twice as much: this is what "logarithmic scaling" buys.' },
      { type: 'mc', q: 'Which statement best describes what an approximate nearest neighbour index gives up?', options: ['The guarantee that every true neighbour is returned', 'The ability to insert new vectors', 'Any dependence on a distance function', 'Correctness of the distances it reports'], correct: 0, explain: 'The returned items are real stored vectors with real distances. What is relaxed is completeness: a few true neighbours may be missed (recall below 1).' }
    ]
  });

  /* ================= MODULE 1 ================= */
  C.modules.push({
    id: 'm1', nav: '1. Neighbours and graphs', title: 'Nearest-neighbour search and why graphs', mins: 30, paper: 'Sections 1 and 2.1, pages 1–2',
    objectives: [
      'define K-NNS, K-ANNS and recall, and name the main families of approximate methods',
      'describe greedy routing on a proximity graph and say when it fails',
      'explain why the paper calls the k-NN graph an approximation of the Delaunay graph'
    ],
    body: function () {
      return `
<h2>K-NNS and its approximate version</h2>
<p>K-NNS needs only a distance function between elements. The exact answer by scanning costs time proportional to <i>N</i>. Exact methods that beat the scan mostly work in low dimensions, because of the "curse of dimensionality". K-ANNS allows a few errors, and quality is measured by recall ${pg('1')}.</p>
${paper(`<p>The paper groups approximate methods into: approximated tree algorithms, locality-sensitive hashing, product quantization (compressing the vectors), and <b>proximity graph</b> algorithms. It says graphs have recently become popular because they do better on high-dimensional data, but that routing on a plain proximity graph degrades badly on low-dimensional or clustered data ${pg('1')}. HNSW is the paper's answer to that last problem.</p>`)}

<h2>Greedy routing on a proximity graph</h2>
<p>A proximity graph links each element to elements near it. To search: pick an entry node, look at its neighbours' distances to <i>q</i>, move to the closest one, and repeat. Stop when no neighbour is closer than where you are. The paper adds that real searches also keep track of the best neighbours found so far, and stop on some condition such as a distance-computation budget ${pg('2')}.</p>
<p>The simplest proximity graph links every element to its <i>k</i> closest elements (a k-NN graph). The paper says this is a cheap approximation of the <b>Delaunay graph</b>, the graph for which plain greedy routing always finds the exact nearest neighbour. The Delaunay graph cannot be built from distances alone without knowing the structure of the space, but its approximation by nearest neighbours can ${pg('2')}.</p>

${lab('knnGreedy', { title: 'Greedy routing on a k-NN graph', tryit: 'Set k to 2 and look at the success rate over 300 random (query, start) pairs, then raise k step by step. Then switch the data to two separated clusters and press New random start until the walk is trapped in the wrong cluster: raising k will not rescue it, because no link leaves the cluster.' })}

<h2>The two drawbacks the paper names</h2>
<ol>
<li><b>Power-law scaling.</b> The number of steps grows like a power of the dataset size, not like its logarithm ${pg('2')}.</li>
<li><b>Lost global connectivity.</b> A k-NN graph can split into pieces when the data is clustered, so a search that starts in the wrong piece cannot reach the answer ${pg('2')}.</li>
</ol>
<p>Many earlier systems patched this by using a separate coarse structure (for example kd-trees or product quantization) to choose a good entry node. That only works for vector data. The paper's goal is a fully graph-based fix that works for any metric space.</p>

${risk(`<p>Greedy routing is hill-climbing on the distance to <i>q</i>. If you have ever calibrated a model with a local optimiser, you know the failure: you converge to a local minimum that is not the global one. A start in a calm-regime scenario and a query that looks like a crisis day is exactly a start in the wrong cluster.</p>`)}
${beyond(`<p>"Delaunay graph" and "k-NN graph" are standard computational-geometry and graph-construction terms; nothing in this lesson relies on later work. The lab uses 150 points in two dimensions, which is far easier than real data, so treat its success rates as illustrations of the mechanism, not of HNSW itself.</p>`)}
`;
    },
    quiz: [
      { type: 'mc', q: 'Why does plain greedy routing on a k-NN graph fail on two well-separated clusters?', options: ['The distance function stops being a metric', 'Every element links to near neighbours, so no link crosses between the clusters and a walk from one cannot reach the other', 'Greedy routing only works in one dimension', 'The graph has too many links'], correct: 1, explain: 'Links go to the closest elements, and all of those are inside the same cluster. The graph is effectively disconnected, which is the paper’s second drawback.' },
      { type: 'num', q: 'In Table 1 (p. 9), the brute-force time for 30,000,000 random 4-dimensional vectors is 590 ms. What is the implied time per distance computation, in nanoseconds?', answer: function () { return 590e-3 / 30e6 * 1e9; }, rtol: 0.01, unit: 'ns', explain: '0.590 s / 30,000,000 = 1.97 × 10<sup>−8</sup> s ≈ 19.7 ns. (Derived arithmetic; the table prints only the 590 ms.)' },
      { type: 'mc', q: 'Which pair of statements matches the paper’s two main drawbacks of k-NN graph search?', options: ['High memory use and slow construction', 'Power-law growth of search steps with N, and possible loss of global connectivity on clustered data', 'Inability to handle cosine similarity and inability to run on GPUs', 'Dependence on random numbers and dependence on a fixed entry point'], correct: 1, explain: 'See page 2: power-law scaling of the number of routing steps, and possible disconnection on clustered data.' },
      { type: 'mc', q: 'What does the paper say distinguishes the Delaunay graph?', options: ['It is the sparsest possible graph', 'A basic greedy traversal on it always finds the exact nearest neighbour', 'It can be built cheaply from distances alone', 'It has logarithmic degree'], correct: 1, explain: 'That guarantee is its defining property here. The paper adds that it cannot be built efficiently from distances alone, which is why a nearest-neighbour approximation is used.' },
      { type: 'mc', q: 'Which of these is NOT one of the approximate-search families the introduction lists?', options: ['Locality-sensitive hashing', 'Product quantization', 'Approximated tree algorithms', 'Gradient-boosted regression'], correct: 3, explain: 'Trees, LSH, product quantization and proximity graphs are the four named on page 1.' }
    ]
  });

  /* ================= MODULE 2 ================= */
  C.modules.push({
    id: 'm2', nav: '2. From NSW to layers', title: 'From navigable small worlds to layers', mins: 30, paper: 'Sections 2.2 and 3, pages 2–4',
    objectives: [
      'explain what makes a graph a navigable small world and why NSW search is only polylogarithmic',
      'describe the zoom-out and zoom-in phases of greedy routing',
      'state the HNSW idea and its link to the skip list'
    ],
    body: function () {
      return `
<h2>Navigable small worlds</h2>
<p>A network is <b>navigable</b> if greedy routing reaches a target in a number of hops that is logarithmic, or at worst polylogarithmic, in the network size. The paper recounts Kleinberg's lattice models (long-range links with a specific length distribution) and scale-free models, and points out that both need global knowledge of the data distribution, so they cannot be used for search in arbitrary data ${pg('2')}.</p>
${paper(`<p>The earlier <b>NSW</b> algorithm of the same authors avoids this: insert elements one after another in random order, and connect each new element to its <i>M</i> closest already-inserted elements, found with the structure's own search. Early elements then become long-range bridges between hubs. Construction can be parallelised and distributed, but search is still polylogarithmic ${pg('2')}.</p>`)}

<h2>Why NSW is polylogarithmic: zoom-out, zoom-in</h2>
<p>The paper splits greedy routing into two phases. Starting from a low-degree node, the walk first <b>zooms out</b>: it climbs through nodes of increasing degree (hubs) until the typical link length matches the distance to the query. Then it <b>zooms in</b>, using ever shorter links. While zooming out, the walk is on low-degree nodes and can get stuck in a distant false local minimum ${pg('2–3')}.</p>
<p>Starting from a hub skips the zoom-out. The paper reports that this helps substantially on low-dimensional data, but the cost stays polylogarithmic ${pg('3')}. The reason is a product of two terms: the number of hops grows like log <i>N</i>, and so does the average degree of the nodes on the path, because greedy search keeps passing through the same hubs and hub degree grows with log <i>N</i>. Cost is roughly hops × degree, hence (log <i>N</i>)<sup>2</sup> ${pg('3')}.</p>

<h2>The HNSW idea</h2>
<p>Split the links by <b>length scale</b> into layers. Every element lives in layer 0, a sparse random subset lives in layer 1, a sparser subset in layer 2, and so on. Each layer is its own proximity graph over its elements. Search starts at the top layer, where there are few elements and links are long, walks greedily to a local minimum, drops to the next layer from that element, and repeats down to layer 0 ${pg('3')}.</p>
<p>The decisive property: the number of links per element can be capped by a constant on every layer, and the expected number of layers grows only like log <i>N</i>, so the cost is logarithmic ${pg('3')}. Merging all layers gives something resembling NSW, with the element's top layer playing the role of its degree. Because randomness now comes from the random layer choice, elements need not be shuffled before insertion, which makes incremental indexing possible ${pg('3')}.</p>
${paper(`<p>The paper stresses the likeness to a one-dimensional <b>probabilistic skip list</b>: HNSW replaces the linked list with a proximity graph. In 1D, the neighbour-selection heuristic of module 6 gives exactly the skip list's links ${pg('3–4')}.</p>`)}

${lab('layers1d', { title: 'A one-dimensional HNSW is a skip list', tryit: 'With the hierarchy on, click at several places and watch how few nodes are expanded compared with N. Then choose the single-layer option and click the same places: the walk must creep along layer 0. Increase N to 90 and repeat.' })}

${risk(`<p>If you keep sorted data in a skip list (the usual structure behind sorted sets), you already know this idea: a few "express lanes" let you jump far, then you drop to finer lanes. HNSW is the same trick with distances in many dimensions instead of one sort key.</p>`)}
${beyond(`<p>A later line of work questions how much the hierarchy matters on high-dimensional data. Lin and Zhao (2019) and Munyampirwa and co-authors (2024) report that flat proximity graphs can match HNSW there; check those papers for their exact setups before relying on them. In my own experiment in module 8 the hierarchy matters a great deal in 2 dimensions and barely at all in 8, which is consistent with that picture but is far smaller than their experiments.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'Suppose NSW search cost is proportional to (log N)², because hops and mean degree each grow like log N. By what factor does cost grow when N goes from 1,000 to 1,000,000?', answer: function () { return Math.pow(Math.log(1e6) / Math.log(1e3), 2); }, rtol: 0.01, explain: '(log 10<sup>6</sup> / log 10<sup>3</sup>)<sup>2</sup> = 2<sup>2</sup> = 4. Compare 2× for a single log factor: the hierarchy removes one log.' },
      { type: 'mc', q: 'What happens in the "zoom-out" phase?', options: ['The walk follows the shortest links to refine the answer', 'The walk climbs through higher-degree nodes until link length matches the distance to the query', 'The query vector is projected to fewer dimensions', 'The graph is rebuilt with more layers'], correct: 1, explain: 'Zoom-out raises node degree (and typical link length) until it reaches the scale of the distance to the query; then zoom-in refines.' },
      { type: 'mc', q: 'Why does HNSW cap the number of links per element by a constant on every layer?', options: ['So that the cost per hop does not grow with N, giving logarithmic total cost', 'To make the graph undirected', 'So that all elements have the same level', 'To avoid using random numbers'], correct: 0, explain: 'A fixed number of links to inspect per node, times a number of hops per layer bounded independently of N, times log N layers, gives logarithmic cost.' },
      { type: 'mc', q: 'In what sense does HNSW generalise the skip list?', options: ['It replaces the linked list in each layer with a proximity graph', 'It stores data in sorted order', 'It uses hashing to find the top layer', 'It forbids insertions'], correct: 0, explain: 'The paper says the major difference is that the linked list is replaced by proximity graphs.' },
      { type: 'mc', q: 'Why can HNSW insert elements in any order, while NSW needed them shuffled?', options: ['HNSW never revisits earlier elements', 'The stochasticity now comes from random layer choice, not from insertion order', 'HNSW stores every distance', 'HNSW has no entry point'], correct: 1, explain: 'Page 3: randomisation is achieved with level randomisation. Order still changes performance slightly because construction is only partly deterministic.' }
    ]
  });

  /* ================= MODULE 3 ================= */
  C.modules.push({
    id: 'm3', nav: '3. Levels', title: 'Levels: how an element picks its layer', mins: 25, paper: 'Section 4 and 4.1 (mL), eq. (1), pages 4–5',
    objectives: [
      'compute an element’s level from a uniform random number',
      'derive the probability of reaching each layer and the expected size of each layer',
      'explain the choice mL = 1/ln(M) and spot where the paper’s formulas are approximations'
    ],
    body: function () {
      return `
<h2>The level formula</h2>
<p>Line 4 of Algorithm 1 draws a uniform random number <i>U</i> in (0,1) and sets the element's top layer to</p>
${math('<i>l</i> = ⌊ −ln(<i>U</i>) · <i>m</i><sub>L</sub> ⌋')}
<p>The element then lives in layers 0 through <i>l</i>. Since −ln <i>U</i> follows an exponential distribution, <i>l</i> is a rounded-down exponential variable, i.e. geometric. Work out the probability of reaching layer 1 or higher: it is the chance that −ln <i>U</i> · <i>m</i><sub>L</sub> ≥ 1, that is <i>U</i> ≤ exp(−1/<i>m</i><sub>L</sub>). Call that <i>p</i>:</p>
${math('<i>p</i> = P(<i>l</i> ≥ 1) = exp(− ' + fr('1', '<i>m</i><sub>L</sub>') + ')    and   P(<i>l</i> ≥ <i>k</i>) = <i>p</i><sup><i>k</i></sup>')}
<p>So out of <i>N</i> elements, about <i>N</i>·<i>p</i><sup><i>k</i></sup> reach layer <i>k</i>. The top layer is where this expectation falls to about one element, so it sits near ln(<i>N</i>)·<i>m</i><sub>L</sub>: logarithmic in <i>N</i>.</p>

<h2>Why mL = 1/ln(M)</h2>
${paper(`<p>The paper's simple choice is <i>m</i><sub>L</sub> = 1/ln(<i>M</i>), which corresponds to a skip-list promotion probability <i>p</i> = 1/<i>M</i> and an average of one element of overlap between layers. A smaller <i>m</i><sub>L</sub> reduces the overlap between layers (good) but lengthens the greedy path inside each layer (bad), so an optimum exists ${pg('5')}. Setting <i>m</i><sub>L</sub> = 0 gives a single layer.</p>`)}
<p>Check with the formula: with <i>m</i><sub>L</sub> = 1/ln <i>M</i>, exp(−1/<i>m</i><sub>L</sub>) = exp(−ln <i>M</i>) = 1/<i>M</i>. For <i>M</i> = 16, one element in sixteen has a layer-1 presence, one in 256 has layer 2, and so on.</p>

${lab('levelSampler', { title: 'Sample levels and compare with theory', tryit: 'Leave M at 16 and the multiplier at 1×: the observed share on layer 1 is close to 1/16. Then set the multiplier to 4× and see how much taller the structure becomes. Finally compare the three "layers per element" numbers at a large multiplier and at a small one.' })}

${derived(`<p><b>Two places where the printed formulas are approximations or look inconsistent.</b> I checked both by simulation with the library.</p>
<p>1. Equation (1) on page 7 gives the average number of layers an element joins as <i>m</i><sub>L</sub> + 1. That drops the rounding-down in the level formula. The exact value is 1 + <i>p</i>/(1−<i>p</i>). For <i>M</i> = 16 the exact value is ${T.layersPerElementExact(T.autoMl(16)).toFixed(4)} while eq. (1) gives ${T.layersPerElementPaper(T.autoMl(16)).toFixed(4)}; for large <i>m</i><sub>L</sub> they agree to about 0.5. The scaling argument (a constant) is unaffected.</p>
<p>2. Section 4.2.1 (page 7) writes the promotion probability as <i>p</i> = exp(−<i>m</i><sub>L</sub>), and the step bound as <i>S</i> = 1/(1−exp(−<i>m</i><sub>L</sub>)). With <i>m</i><sub>L</sub> = 1/ln 16 that gives <i>p</i> ≈ ${Math.exp(-T.autoMl(16)).toFixed(2)}, but section 4.1 says <i>p</i> = 1/<i>M</i> = 0.0625, and the simulation agrees with 4.1. The consistent expression is exp(−1/<i>m</i><sub>L</sub>). Either way the bound is a constant independent of <i>N</i>, so the conclusion survives; I read it as a notation slip.</p>`)}

${risk(`<p>Layer membership is a lottery with a fixed hit rate, independent of the data, like drawing a random subsample of scenarios to act as a coarse "index set". New data arriving daily just draws its own ticket.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'With M = 16 and m<sub>L</sub> = 1/ln(16), what is the probability that a new element is placed on layer 1 or above?', answer: function () { return T.pUp(T.autoMl(16)); }, rtol: 0.001, explain: 'p = exp(−ln 16) = 1/16 = 0.0625.' },
      { type: 'num', q: 'N = 1,000,000 elements, M = 16, m<sub>L</sub> = 1/ln M. About how many elements are expected on layer 2 (that is, with l ≥ 2)?', answer: function () { return T.expectedLayerSize(1e6, T.autoMl(16), 2); }, rtol: 0.005, explain: 'N·p<sup>2</sup> = 10<sup>6</sup>/256 = 3906.25.' },
      { type: 'num', q: 'Using the estimate ln(N)·m<sub>L</sub>, roughly what top layer do you expect for N = 1,000,000 and M = 16?', answer: function () { return T.expectedTopLayer(1e6, T.autoMl(16)); }, rtol: 0.01, explain: 'ln(10<sup>6</sup>) / ln(16) = 13.816 / 2.773 = 4.98. That is log<sub>16</sub> N: about five layers hold a million elements.' },
      { type: 'num', q: 'Exact expected number of layers per element (1 + E[l]) for M = 16, m<sub>L</sub> = 1/ln M. (Eq. (1) in the paper would print 1.36.)', answer: function () { return T.layersPerElementExact(T.autoMl(16)); }, rtol: 0.002, hint: 'E[l] = p/(1−p) with p = 1/16.', explain: 'E[l] = p/(1−p) = (1/16)/(15/16) = 1/15, so 1 + E[l] = 1.0667. The paper’s m<sub>L</sub> + 1 = 1.36 ignores the floor in the level formula.' },
      { type: 'mc', q: 'What does setting m<sub>L</sub> = 0 do?', options: ['Every element gets level 0, so the structure has a single layer', 'Every element gets the maximum level', 'The index cannot be built', 'It doubles M'], correct: 0, explain: '⌊−ln(U)·0⌋ = 0 for every U, so there is only layer 0. The paper says that with M<sub>max0</sub> = M this gives directed k-NN graphs, and with M<sub>max0</sub> infinite it gives NSW.' },
      { type: 'mc', q: 'Why not make m<sub>L</sub> as small as possible?', options: ['Fewer layers always means a smaller index, so it is the right goal', 'Smaller m<sub>L</sub> reduces overlap between layers but lengthens greedy paths in each layer, so there is an optimum', 'Smaller m<sub>L</sub> breaks the exponential distribution', 'The random number generator needs it positive'], correct: 1, explain: 'This trade-off is exactly what the paper describes in section 4.1.' }
    ]
  });

  /* ================= MODULE 4 ================= */
  C.modules.push({
    id: 'm4', nav: '4. Searching', title: 'Searching: SEARCH-LAYER and K-NN-SEARCH', mins: 40, paper: 'Algorithms 2 and 5, pages 4–5',
    objectives: [
      'run Algorithm 2 (SEARCH-LAYER) in your head: candidates C, results W, visited v',
      'explain what the stop condition buys and what ef controls',
      'describe the two-phase K-NN-SEARCH (Algorithm 5) and count its calls'
    ],
    body: function () {
      return `
<h2>One layer: Algorithm 2</h2>
<p>SEARCH-LAYER finds approximately the <i>ef</i> closest elements to <i>q</i> on one layer. It keeps three things:</p>
<ul>
<li><b>C</b>, a priority queue of candidates still to expand, nearest to <i>q</i> first;</li>
<li><b>W</b>, the <i>ef</i> best elements found so far (the dynamic list);</li>
<li><b>v</b>, the set of elements already evaluated, so nothing is scored twice.</li>
</ul>
<p>Start with the entry points in all three. Loop: take the nearest candidate <i>c</i> out of C. Let <i>f</i> be the furthest element of W. If <i>c</i> is further from <i>q</i> than <i>f</i>, stop: nothing left in C can improve W. Otherwise, evaluate each unvisited neighbour <i>e</i> of <i>c</i>. If <i>e</i> is closer than <i>f</i>, or W is not yet full, add <i>e</i> to both C and W, and if W exceeds <i>ef</i>, drop its furthest element.</p>
${paper(`<p>The paper contrasts this stop rule with capping the number of distance computations: here candidates farther than the current worst result are discarded, which stops the search structures from bloating. The list is implemented with two priority queues. Differences from NSW: the entry point is a fixed parameter, and quality is controlled by <i>ef</i> (set to <i>K</i> in NSW) rather than by the number of multi-searches ${pg('4')}.</p>`)}

<h2>Whole search: Algorithm 5</h2>
<ol>
<li>Start at the global entry point, on the top layer <i>L</i>.</li>
<li>For layers <i>L</i> down to 1, run SEARCH-LAYER with <i>ef</i> = 1 (a plain greedy search) and use the single nearest result as the entry point for the next layer.</li>
<li>On layer 0, run SEARCH-LAYER with the user's <i>ef</i>, starting from that entry point.</li>
<li>Return the <i>K</i> nearest elements of W. This needs <i>ef</i> ≥ <i>K</i>.</li>
</ol>
<p>The paper sets <i>ef</i> = 1 on upper layers to avoid introducing another parameter ${pg('5')}. The only search-time knob is therefore <i>ef</i>: larger means more recall and more distance computations.</p>

${lab('hnsw2d', { title: 'Watch a search descend through the layers', n: 350, M: 5, ef: 1, K: 1, mode: 'query', tryit: 'Click different places with ef = 1 and K = 1: the black dots show the descent, a few hops per layer. Then set K = 10 and ef = 10 and watch recall. Raise ef to 40 and compare the number of distance computations with the recall you gained.' })}

${risk(`<p><i>ef</i> is your search budget. A risk system with a latency target picks the smallest <i>ef</i> that meets a recall target on a validation set of past queries, the same way you would pick a Monte Carlo path count for a tolerance.</p>`)}
${derived(`<p>The library compares squared Euclidean distances. Squaring preserves the order of distances, so every comparison in Algorithms 2 to 4 gives the same outcome; it only saves a square root.</p>`)}
`;
    },
    quiz: [
      { type: 'num', q: 'The structure’s top layer is L = 4. How many calls to SEARCH-LAYER does one K-NN-SEARCH make in total (upper-layer calls plus the layer-0 call)?', answer: 5, atol: 0.01, rtol: 0, explain: 'Layers 4, 3, 2, 1 each get one call with ef = 1, then layer 0 gets one call with the user’s ef: 5 calls.' },
      { type: 'mc', q: 'Inside SEARCH-LAYER, when does the loop stop?', options: ['When C is empty or the nearest candidate is further from q than the furthest element of W', 'After exactly ef iterations', 'When every element has been visited', 'When W reaches size K'], correct: 0, explain: 'Lines 4 and 7–8 of Algorithm 2. In the common case the second condition fires first.' },
      { type: 'mc', q: 'What happens if you call K-NN-SEARCH with K = 10 and ef = 5?', options: ['It works and returns 5 elements', 'The list W holds at most ef = 5 items, so it cannot supply K = 10 results; ef must be at least K', 'It returns the 10 nearest exactly', 'ef is ignored'], correct: 1, explain: 'W never holds more than ef elements, so ef must be at least K to return K results.' },
      { type: 'mc', q: 'Why does the upper-layer phase use ef = 1?', options: ['It only needs a good entry point for the next layer, and a plain greedy search is enough; it also avoids an extra parameter', 'Upper layers contain only one element', 'ef = 1 guarantees the exact nearest neighbour', 'The paper never explains it'], correct: 0, explain: 'The paper says ef is set to 1 in the first phase to avoid introducing additional parameters, and the result there is only a starting point for layer 0.' },
      { type: 'mc', q: 'What does the visited set v prevent?', options: ['Evaluating the same element’s distance more than once', 'Inserting duplicates in the index', 'The query from changing', 'Cycles in the layer structure'], correct: 0, explain: 'An element is scored when first met; later encounters via other neighbours are skipped.' }
    ]
  });
})();
