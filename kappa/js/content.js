/* content.js — course text, quizzes, exam. Math is hand-built HTML (fractions, radicals) so the page needs no outside libraries. */
(function (g) {
  'use strict';
  var F = function (n, d) { return '<span class="frac"><span>' + n + '</span><span>' + d + '</span></span>'; };
  var R = function (x) { return '<span class="rad"><span>' + x + '</span></span>'; };
  var EQ = function (b, t) { return '<div class="eq"><div class="body">' + b + '</div><span class="tag">' + (t || '') + '</span></div>'; };
  var po = '<var>p</var><sub>o</sub>', pc = '<var>p</var><sub>c</sub>', kap = '<var>κ</var>', fo = '<var>f</var><sub>o</sub>', fc = '<var>f</var><sub>c</sub>';
  var kM = '<var>κ</var><sub>M</sub>', poM = '<var>p</var><sub>oM</sub>', sk = '<var>σ</var><sub>κ</sub>', sk0 = '<var>σ</var><sub>κ0</sub>';
  var pg = function (n) { return '<span class="pg">paper p. ' + n + '</span>'; };
  var PAPER = function (t, body) { return '<div class="callout paper"><span class="ct">In the paper · ' + t + '</span>' + body + '</div>'; };
  var DESK = function (body) { return '<div class="callout desk"><span class="ct">Risk-desk translation</span>' + body + '</div>'; };
  var BEYOND = function (body) { return '<div class="callout beyond"><span class="ct">Beyond the paper</span>' + body + '</div>'; };
  var TRY = function (body) { return '<div class="callout try"><span class="ct">Try this</span>' + body + '</div>'; };
  var WID = function (name, opts) { return '<div data-w="' + name + '" data-opts=\'' + JSON.stringify(opts || {}) + '\'></div>'; };

  var M = [];

  /* ================= 0 ================= */
  M.push({
    id: 'm0', n: 0, title: 'Orientation and notation', time: '15 min',
    summary: 'What the paper claims, how this course is organised, and the symbols you will see throughout.',
    objectives: ['State the problem Cohen (1960) set out to solve in one sentence', 'Read the paper’s notation without a lookup', 'Know which module covers which pages of the paper'],
    html: '' +
      '<div class="prose">' +
      '<p>Jacob Cohen’s 1960 paper is ten pages long and introduces <b>κ (kappa)</b>, the standard coefficient for measuring how well two raters agree when they sort things into unordered categories. It is cited in medicine, machine learning, content analysis and anywhere else that two people (or two systems) label the same items.</p>' +
      '<p>You already know most of the ingredients. A contingency table is a joint distribution, chance agreement is a product of marginals, and a standard error is a standard error. The paper’s contribution is a specific, defensible way to put them together, plus an argument for why the common alternatives are wrong.</p>' +
      '<h2>The paper in three sentences</h2>' +
      '<ol><li>Raw percent agreement overstates reliability because some agreement happens by chance, and how much depends on how each rater spreads labels across categories.</li>' +
      '<li>The usual fix, a χ² test or contingency coefficient C, measures association, not agreement, so it cannot tell agreement from systematic disagreement.</li>' +
      '<li>κ = (p₀ − p꜀) ÷ (1 − p꜀) is the share of chance-expected disagreement that did not happen. It has a known ceiling, a standard error, and a significance test.</li></ol>' +
      '<h2>How to use this course</h2>' +
      '<p>Each module pairs a reading with a live lab. The labs run the paper’s own numbers, so you can check yourself against Table 1 and Table 2. Every module ends with questions that test whether you can <i>use</i> the idea, not repeat it. Progress is saved in this browser.</p>' +
      '<p>Three kinds of callout appear throughout. <b>In the paper</b> points to the exact pages. <b>Risk-desk translation</b> maps the idea to work you do. <b>Beyond the paper</b> marks material that is not in Cohen (1960): extensions and criticisms that came later. Keep those separate in your head, because the paper’s claims are narrower than the way κ is often used today.</p>' +
      PAPER('map', '<div class="tbl-wrap"><table class="t"><tr><th>Paper section</th><th>Pages</th><th>Module</th></tr>' +
        '<tr><td>Setup, Table 1, assumptions</td><td>37–38</td><td>1</td></tr>' +
        '<tr><td>Raw agreement, chance agreement</td><td>38</td><td>2</td></tr>' +
        '<tr><td>Why χ² and C are indefensible</td><td>38–39</td><td>3</td></tr>' +
        '<tr><td>The coefficient, Eq. 1 and 2</td><td>39–40</td><td>4</td></tr>' +
        '<tr><td>Limits, maximum κ, κ and φ</td><td>41–43</td><td>5</td></tr>' +
        '<tr><td>Sampling characteristics, Eq. 7 to 11</td><td>43–44</td><td>6</td></tr>' +
        '<tr><td>Guttman and Scott compared</td><td>40–41</td><td>7</td></tr>' +
        '<tr><td>Illustrative example, Table 2</td><td>44–46</td><td>7</td></tr></table></div>') +
      '<h2>Notation</h2>' +
      '<div class="tbl-wrap"><table class="t"><tr><th>Symbol</th><th>Meaning</th></tr>' +
        '<tr><td><var>k</var></td><td>number of categories</td></tr>' +
        '<tr><td><var>N</var></td><td>number of units rated by both judges</td></tr>' +
        '<tr><td><var>p</var><sub><var>i</var>A</sub>, <var>p</var><sub><var>i</var>B</sub></td><td>share of units Judge A (or B) put in category <var>i</var>: the marginals</td></tr>' +
        '<tr><td>' + po + '</td><td>observed proportion of units on which the judges agreed</td></tr>' +
        '<tr><td>' + pc + '</td><td>proportion expected to agree by chance</td></tr>' +
        '<tr><td>' + fo + ', ' + fc + '</td><td>the same two quantities as counts, not proportions</td></tr>' +
        '<tr><td>' + kap + '</td><td>the coefficient of agreement</td></tr>' +
        '<tr><td>' + kM + ', ' + poM + '</td><td>highest κ and p₀ the two judges’ marginals allow</td></tr>' +
        '<tr><td>' + sk + ', ' + sk0 + '</td><td>standard error of κ in general, and when the true κ is 0</td></tr>' +
        '<tr><td><var>φ</var></td><td>product-moment correlation for two dichotomies</td></tr></table></div>' +
      '<p>One convention matters for the labs. Cohen’s tables put <b>Judge A in the columns and Judge B in the rows</b>, so a cell is “B said row, A said column”. The labs follow it.</p>' +
      '</div>' +
      '<div class="quiz" data-quiz="m0"></div>',
    quiz: [
      { id: 'm0q1', type: 'num', q: 'Judge A puts 40% of units in category 1 and Judge B puts 50% there, and the two judges work independently. What proportion of units do you expect both to put in category 1?', a: 0.2, tol: 0.005, explain: 'Independence means the joint probability is the product of the marginals: .40 × .50 = .20. This is exactly the calculation the paper uses for chance agreement.' },
      { id: 'm0q2', type: 'mc', q: 'A risk analyst labels 97% of limit alerts “benign” and the labelling model also says “benign” for every alert. Their agreement is 97%. What is wrong with reading that as high reliability?', opts: ['Nothing. 97% is high.', 'Chance alone would produce nearly that much agreement when both mostly use one label.', 'The sample is too small to say.', 'Nominal data cannot be compared across raters.'], a: 1, explain: 'If both raters lean heavily on one category, the product of their marginals is already close to 1. The whole paper is about removing that built-in agreement before judging reliability.' }
    ]
  });

  /* ================= 1 ================= */
  M.push({
    id: 'm1', n: 1, title: 'The measurement problem', time: '20 min',
    summary: 'Nominal scales, the “two-legged meter”, and the three assumptions the coefficient depends on.',
    objectives: ['Define a nominal scale and say why reliability needs an agreement measure', 'List the three assumptions and spot a violation in a real setup', 'Explain why all disagreements count equally in this framework'],
    html: '' +
      '<div class="prose">' +
      '<h2>Sorting without a ruler</h2>' +
      '<p>Cohen starts from a situation common in clinical and social psychology: the only usable measurement is <b>nominal</b>. A unit goes into one of <var>k</var> categories with no order and no distance between them. A protocol is “schizophrenic”, “neurotic” or “brain-damaged”. A small group has one of several leadership styles. Each placement is the result of human judgment, which Cohen, quoting S. S. Stevens, calls a “two-legged meter”. ' + pg(37) + '</p>' +
      '<p>A meter that is a person needs calibration like any instrument. The check that suggests itself is to have two judges categorise the same sample independently and measure how reproducible their placements are. Cohen compares the judges to alternate forms of a test and the nominal placements to scores: this is the same logic as a coefficient of equivalence.</p>' +
      DESK('<p>You see this constantly. Two analysts tag the same 200 P&amp;L breaks as <i>market data</i>, <i>booking</i> or <i>model</i>. A desk and a risk reviewer sort limit alerts into <i>true breach</i>, <i>data issue</i> or <i>benign</i>. A rules engine and a human both assign a vol regime. Whenever the output is a label from an unordered list, and two sources produced it, this paper applies.</p>') +
      '<h2>Three assumptions</h2>' +
      PAPER('assumptions', '<p>The coefficient takes these as given. ' + pg(38) + '</p><ol><li>The <b>units are independent</b> of one another.</li><li>The <b>categories are independent, mutually exclusive and exhaustive</b>.</li><li>The <b>judges operate independently</b>.</li></ol>') +
      '<p>Two further conditions describe the setting rather than the maths. There is <b>no criterion for correctness</b>: neither judge is the gold standard, and both are deemed equally competent in advance. And there is <b>no restriction on how each judge distributes units</b> over categories. A judge who uses category 2 twice as often as the other is allowed to; that habit will simply cost agreement later.</p>' +
      '<h2>All disagreements are equal</h2>' +
      '<p>Because the categories are unordered, a psychoneurotic-versus-schizophrenic miss counts exactly the same as a psychoneurotic-versus-brain-damaged miss. Only two outcomes exist for each unit: the judges matched or they did not. If your categories do have an order (Calm, Elevated, Stress), the framework throws away the fact that Calm-versus-Stress is a bigger miss than Calm-versus-Elevated. The paper accepts that cost for simplicity; module 8 points to the later fix.</p>' +
      '<h2>Look at a table</h2>' +
      '<p>The lab below holds Cohen’s Table 1 as counts out of 200 units. Switch the label set to see the same numbers as an analyst-versus-analyst break tagging exercise. Nothing about the maths changes; only the names do.</p>' +
      WID('matrix', { preset: 'table1', scenario: true, stats: ['N', 'po', 'pc'], presets: ['table1', 'table2'], title: 'Table 1 as a contingency table', hint: 'Edit counts, switch the label set.' }) +
      '</div>' +
      '<div class="quiz" data-quiz="m1"></div>',
    quiz: [
      { id: 'm1q1', type: 'mc', q: 'Analyst B reads Analyst A’s tag in the ticket before choosing her own. Which assumption fails?', opts: ['Units are independent', 'Categories are exhaustive', 'Judges operate independently', 'Categories are unordered'], a: 2, explain: 'Seeing the other judge’s answer makes the two placements dependent, which inflates agreement and breaks the logic of the chance calculation.' },
      { id: 'm1q2', type: 'mc', q: 'A taxonomy has the categories “Stale price” and “Market data issue”, and many breaks fit both. Which assumption fails?', opts: ['Units are independent', 'Categories are mutually exclusive', 'Judges operate independently', 'There is no criterion for correctness'], a: 1, explain: 'Overlapping categories mean one unit can legitimately belong to two. Judges will split arbitrarily between them, so disagreement is partly a taxonomy defect, not a judge defect.' },
      { id: 'm1q3', type: 'mc', q: 'The 200 sampled breaks include 40 that all stem from the same bad curve file and were tagged one after another. Which assumption is most at risk?', opts: ['Units are independent', 'Categories are exhaustive', 'Judges operate independently', 'The categories are nominal'], a: 0, explain: 'Units that share a cause are not independent draws. The sample behaves like fewer than 200 units, and every standard error later in the course would be too small.' },
      { id: 'm1q4', type: 'mc', q: 'Why does the paper treat a “neurotic vs. schizophrenic” disagreement as equal to “neurotic vs. brain-damaged”?', opts: ['Because it is always clinically true', 'Because nominal categories carry no order or distance, so a miss is a miss', 'Because the judges are assumed equally competent', 'Because the chance calculation requires it'], a: 1, explain: 'With unordered categories there is no principled way to say one miss is larger than another, so the coefficient counts only match versus no match.' }
    ]
  });

  /* ================= 2 ================= */
  M.push({
    id: 'm2', n: 2, title: 'Raw agreement and chance', time: '25 min',
    summary: 'Why the proportion of matches is not enough, and how marginals produce chance agreement.',
    objectives: ['Compute p₀ and p꜀ from a table', 'Explain why p꜀ depends on each judge’s marginal distribution', 'Read Table 1 as a case where p₀ is below p꜀'],
    html: '' +
      '<div class="prose">' +
      '<h2>The primitive approach</h2>' +
      '<p>The simplest measure is the proportion of units on which the judges agreed, ' + po + ': add the diagonal of the table and divide by <var>N</var>. For Cohen’s Table 1 the diagonal proportions are .25, .02 and .02, so ' + po + ' = .29. ' + pg(38) + '</p>' +
      '<p>Cohen’s objection is short: a certain amount of agreement is expected by chance. How much? Take the judges’ marginals and treat them as independent. Judge A put .40 of the units in category 1; Judge B put .50 there. If they worked independently, the chance that a unit lands in category 1 for both is .40 × .50 = .20.</p>' +
      EQ(pc + ' = ' + '<span style="font-size:1.3em">Σ</span><sub><var>i</var></sub> <var>p</var><sub><var>i</var>A</sub> · <var>p</var><sub><var>i</var>B</sub>', 'chance agreement') +
      '<p>For Table 1 that is .20 + .09 + .06 = <b>.35</b>. Observed agreement was .29. The judges agree <i>less</i> than independent guessing from the same marginals would produce.</p>' +
      PAPER('Table 1', '<p>The parenthetical numbers in each diagonal cell of Table 1 are exactly these products. The row of the paper that reads “p<sub>c</sub> = .20 + .09 + .06 = .35” is the whole chance calculation. ' + pg(37) + '</p>') +
      '<h2>Chance depends on how each judge spreads labels</h2>' +
      '<p>The important property of ' + pc + ' is that it moves with the marginals. Two judges who both use one category 90% of the time will agree about 82% of the time by sheer habit. Two judges who split evenly across two categories agree 50% of the time by chance. The same observed agreement means very different things in those two worlds.</p>' +
      WID('chance', {}) +
      DESK('<p>Limit alerts are 95% benign. A reviewer who stamps “benign” on everything and a model that does the same have 90%+ raw agreement and have told you nothing about whether either can find a breach. Raw agreement is a bad risk metric for the same reason accuracy is a bad metric on imbalanced classes. Module 8 returns to this.</p>') +
      TRY('<p>Set both judges to .90 in category 1. Note p꜀. Now drag p₀ across its allowed range and watch κ go from negative to positive. At what p₀ does κ cross zero?</p>') +
      '</div>' +
      '<div class="quiz" data-quiz="m2"></div>',
    quiz: [
      { id: 'm2q1', type: 'num', q: 'Judge A: 60% category 1, 40% category 2. Judge B: 70% category 1, 30% category 2. Chance agreement p꜀?', a: 0.54, tol: 0.005, explain: '.60 × .70 + .40 × .30 = .42 + .12 = .54.' },
      { id: 'm2q2', type: 'num', q: 'Both judges use category 1 on 90% of units and category 2 on 10%. What is p꜀?', a: 0.82, tol: 0.005, explain: '.90 × .90 + .10 × .10 = .81 + .01 = .82. Heavy use of one category pushes chance agreement toward 1.' },
      { id: 'm2q3', type: 'mc', q: 'In Table 1, p₀ = .29 and p꜀ = .35. What does that say?', opts: ['The judges agree more than chance, but modestly', 'The judges agree less than chance, so something systematic pulls them apart', 'The sample is too small to say', 'Chance agreement cannot exceed observed agreement'], a: 1, explain: 'Observed agreement below chance is possible. It points to a systematic difference in how the judges map units to categories, not just noise.' },
      { id: 'm2q4', type: 'mc', q: 'Two raters have identical p₀ in two studies. In study 1 their marginals are even, in study 2 both strongly favour one category. In which study is the raters’ reliability more impressive?', opts: ['Study 1', 'Study 2', 'Identical', 'Cannot be compared at all'], a: 0, explain: 'Study 1 has lower chance agreement, so the same p₀ is a bigger step above what chance would deliver.' }
    ]
  });

  /* ================= 3 ================= */
  M.push({
    id: 'm3', n: 3, title: 'Why χ² and C are the wrong tools', time: '25 min',
    summary: 'Association is not agreement. A systematic swap earns a perfect χ² and the worst possible κ.',
    objectives: ['Explain what χ² tests and what it does not', 'Reproduce the paper’s χ² and C for Table 1', 'Show that relabelling one judge’s categories changes agreement but not χ²'],
    html: '' +
      '<div class="prose">' +
      '<h2>The common practice</h2>' +
      '<p>Before κ, many researchers put the agreement table through a χ² test of independence and, to get a degree of agreement, computed the contingency coefficient <var>C</var> from it. For Table 1 with <var>N</var> = 200, χ² = 64.59 on 4 degrees of freedom, a highly significant result, and <var>C</var> = .49. ' + pg(39) + '</p>' +
      EQ('<var>C</var> = ' + R(F('χ²', 'χ² + <var>N</var>')), 'contingency coefficient') +
      '<p>Reading that as “significant, and C is .49, so agreement is moderate” would be a serious error, and Cohen explains why. χ² tests the null hypothesis of <b>no association</b> between the two judges. Any departure from independence, in either direction, inflates it.</p>' +
      PAPER('the large cell', '<p>The biggest contributor to χ² in Table 1 is the cell where Judge A said 2 and Judge B said 3. Observed .15, expected .06: ((.15 − .06)² ÷ .06) × 200 = <b>27.00</b>. That is the judges disagreeing far more than chance, and it is counted as evidence of “association”. ' + pg(39) + '</p>') +
      '<p>So the significant χ² in Table 1 says the judgments are related, but not in the direction of agreement. Observed agreement .29 is below chance agreement .35.</p>' +
      '<h2>See it directly</h2>' +
      '<p>The lab keeps the same counts but lets you rotate Judge B’s labels: B’s “1” becomes “2”, “2” becomes “3”, and “3” becomes “1”. The information in the table has not changed, only the names. Watch which statistics move.</p>' +
      WID('matrix', { preset: 'table1', permute: true, stats: ['chi2', 'C', 'po', 'pc', 'kappa'], presets: ['table1', 'swap', 'perfect', 'none'], title: 'Association versus agreement', hint: 'Try “Systematic swap”: every unit disagrees, yet χ² is as large as it can get.' }) +
      '<p>χ² and C are blind to labels because they only compare each cell with its row-and-column expectation. Agreement needs to know <i>which</i> cells are on the diagonal. κ does; χ² does not.</p>' +
      DESK('<p>This is the difference between correlation and agreement, and you have met it before. A hedge whose P&amp;L is perfectly <i>negatively</i> correlated with the book it hedges has a correlation of −1 and that is a feature. In classification the analogue is a labeller that systematically calls Calm “Stress” and Stress “Calm”. Association is perfect. Agreement is zero. A reliability check built on association would pass it.</p>') +
      '</div>' +
      '<div class="quiz" data-quiz="m3"></div>',
    quiz: [
      { id: 'm3q1', type: 'mc', q: 'What null hypothesis does χ² test when applied to an agreement table?', opts: ['The judges agree perfectly', 'The judges’ placements are unassociated', 'The judges agree no more than chance', 'The categories are exhaustive'], a: 1, explain: 'χ² tests independence. It cannot distinguish association through agreement from association through systematic disagreement.' },
      { id: 'm3q2', type: 'num', q: 'Compute C for χ² = 64.59 and N = 200 (two decimals).', a: 0.49, tol: 0.01, explain: 'C = √(64.59 ÷ (64.59 + 200)) = √0.2441 = .494.' },
      { id: 'm3q3', type: 'mc', q: 'You rotate one judge’s category labels in the table. Which statistic changes?', opts: ['χ²', 'C', 'p₀ and κ', 'None of them'], a: 2, explain: 'χ² and C depend only on the pattern of cell counts relative to expectations, which a relabelling preserves. p₀ and κ depend on which cells sit on the diagonal.' },
      { id: 'm3q4', type: 'mc', q: 'Table X shows perfect agreement. Table Y is Table X after Judge B’s labels are cyclically rotated, so every unit now disagrees. How do their χ² values compare?', opts: ['X is larger', 'Y is larger', 'They are identical', 'It depends on N only for Y'], a: 2, explain: 'Rotating labels permutes rows of the table, which leaves χ² untouched. One table has κ = 1 and the other has a negative κ, with the same χ². That is why χ² cannot measure agreement.' }
    ]
  });

  /* ================= 4 ================= */
  M.push({
    id: 'm4', n: 4, title: 'The coefficient κ', time: '30 min',
    summary: 'Build κ from the two quantities that matter, then interpret it.',
    objectives: ['Write κ in proportion and frequency form and compute it by hand', 'Interpret κ as the share of chance-expected disagreement that did not occur', 'Locate p₀ and p꜀ on the 0 to 1 scale and read κ off the picture'],
    html: '' +
      '<div class="prose">' +
      '<h2>Only two quantities matter</h2>' +
      '<p>Cohen argues that for two judges there are only two relevant numbers: ' + po + ', the observed agreement, and ' + pc + ', the agreement expected by chance. Chance leaves a fraction <b>1 − ' + pc + '</b> of units on which independent judges would be expected to disagree. That is the denominator, the room available for real, beyond-chance agreement. ' + pg('39–40') + '</p>' +
      '<p>The numerator is how much of that room was used: ' + po + ' − ' + pc + ', the proportion of cases with beyond-chance agreement.</p>' +
      EQ(kap + ' = ' + F(po + ' − ' + pc, '1 − ' + pc), 'Eq. 1') +
      '<p>In counts, which is easier to compute from a table:</p>' +
      EQ(kap + ' = ' + F(fo + ' − ' + fc, '<var>N</var> − ' + fc), 'Eq. 2') +
      '<p>Here ' + fo + ' is the sum of the diagonal and ' + fc + ' is the sum of (row total × column total ÷ <var>N</var>) over the diagonal cells.</p>' +
      '<h2>Reading κ</h2>' +
      '<p>Cohen gives two equivalent readings. κ is <b>the proportion of chance-expected disagreements which do not occur</b>, or <b>the proportion of agreement after chance agreement is removed from consideration</b>. At ' + kap + ' = .49 just under half of the possible beyond-chance agreement was achieved. κ = 0 means the judges agree exactly as much as independent guessing would. Negative values mean they agree less than that.</p>' +
      '<p>The picture below makes this literal. The bar runs from 0 to 1 in raw agreement. Chance agreement takes the first stretch for free. The grey segment is what is left to earn; the blue is what the judges earned. κ is the blue share of blue plus grey.</p>' +
      WID('matrix', { preset: 'table2', kSelect: true, scenario: true, ruler: true, stats: ['N', 'fo', 'fc', 'po', 'pc', 'kappa'], presets: ['table1', 'table2', 'bal2', 'skew', 'perfect', 'none'], title: 'Compute κ', hint: 'Start from Table 2, then edit counts or load another example.' }) +
      TRY('<p>Load the rare-event 2×2 example. Raw agreement is 93%, which sounds excellent. Read p꜀ on the ruler and see how little of the grey stretch is covered. Then load the balanced 2×2: p₀ is lower but κ is higher.</p>') +
      PAPER('Table 1, finished', '<p>For Table 1, κ = (.29 − .35) ÷ (1 − .35) = −.092. Negative, as the p₀ &lt; p꜀ observation predicted. Cohen does not print this number; it follows directly from Eq. 1.</p>') +
      DESK('<p>κ has the same shape as a <b>skill score</b>: (achieved − baseline) ÷ (perfect − baseline). Quant developers see it in forecast verification and in comparing a strategy to a benchmark. The baseline here is the best a rater could do ignoring the unit, given the way they spread labels.</p>') +
      '<h2>Work one by hand</h2>' +
      '<p>Take the 2×2 table with counts 45, 5 / 10, 40 (rows are Judge B, columns Judge A, <var>N</var> = 100). Diagonal: 45 + 40 = 85. Row totals 50 and 50, column totals 55 and 45. Chance: 50·55/100 + 50·45/100 = 27.5 + 22.5 = 50. So κ = (85 − 50) ÷ (100 − 50) = <b>.70</b>.</p>' +
      '</div>' +
      '<div class="quiz" data-quiz="m4"></div>',
    quiz: [
      { id: 'm4q1', type: 'num', q: 'p₀ = .90 and p꜀ = .50. What is κ?', a: 0.8, tol: 0.005, explain: '(.90 − .50) ÷ (1 − .50) = .40 ÷ .50 = .80.' },
      { id: 'm4q2', type: 'num', q: 'N = 200, f₀ = 150, f꜀ = 80. What is κ (three decimals)?', a: 0.583, tol: 0.003, explain: '(150 − 80) ÷ (200 − 80) = 70 ÷ 120 = .583.' },
      { id: 'm4q3', type: 'num', q: 'Rare-event table: counts 90, 3 / 4, 3 (rows B, columns A; N = 100). Compute κ. Round to two decimals.', a: 0.42, tol: 0.02, explain: 'f₀ = 93. Row totals 93 and 7, column totals 94 and 6. f꜀ = 93·94/100 + 7·6/100 = 87.42 + 0.42 = 87.84. κ = (93 − 87.84) ÷ (100 − 87.84) = .424.' },
      { id: 'm4q4', type: 'mc', q: 'p₀ equals p꜀ exactly. What is κ?', opts: ['1', '0', '−1', 'Undefined'], a: 1, explain: 'The numerator p₀ − p꜀ is zero: the judges did exactly as well as independent guessing.' },
      { id: 'm4q5', type: 'mc', q: 'Which sentence best matches Cohen’s interpretation of κ = .60?', opts: ['60% of units were classified correctly', 'The judges agreed on 60% of units', 'Of the agreement possible beyond chance, 60% was achieved', 'There is a 60% chance the judges agree on the next unit'], a: 2, explain: 'κ is the proportion of agreement after chance is removed, relative to the maximum possible beyond chance. It is neither accuracy nor a raw match rate.' }
    ]
  });

  /* ================= 5 ================= */
  M.push({
    id: 'm5', n: 5, title: 'Limits, maximum κ, and φ', time: '35 min',
    summary: 'Where κ can and cannot go, what unequal marginals cost, and how κ relates to the correlation φ.',
    objectives: ['State when κ = 1 and why the lower limit is messy', 'Compute κ_M and explain what 1 − κ_M signals', 'Explain why κ equals φ for a 2×2 table with equal marginals'],
    html: '' +
      '<div class="prose">' +
      '<h2>Limits</h2>' +
      '<p>κ = 0 when observed agreement equals chance. It is positive above chance and negative below. The upper limit is +1.00 and is reached <b>when and only when</b> agreement is perfect. Perfect agreement requires every disagreement cell to be zero, and that forces the two judges’ marginals to be identical. A judge who uses category 2 more than the other automatically produces disagreement. ' + pg(41) + '</p>' +
      '<p>The lower limit is more complicated because it depends on the marginals. With ' + po + ' = 0 in Eq. 1 the value is −' + pc + ' ÷ (1 − ' + pc + '). Let <var>r</var><sub>m</sub> be the correlation between the judges’ marginal vectors:</p>' +
      '<div class="tbl-wrap"><table class="t"><tr><th>Case</th><th>Value of ' + pc + '</th><th>Lower limit</th><th>Eq.</th></tr>' +
      '<tr><td><var>r</var><sub>m</sub> = 0 (or a flat marginal)</td><td>1/<var>k</var></td><td>−1 ÷ (<var>k</var> − 1)</td><td>3</td></tr>' +
      '<tr><td><var>r</var><sub>m</sub> &lt; 0 (unlikely)</td><td>&lt; 1/<var>k</var></td><td>above −1 ÷ (<var>k</var> − 1)</td><td>4</td></tr>' +
      '<tr><td><var>r</var><sub>m</sub> &gt; 0 (the usual case)</td><td>&gt; 1/<var>k</var></td><td>below −1 ÷ (<var>k</var> − 1)</td><td>5</td></tr></table></div>' +
      '<p>For two categories with positive <var>r</var><sub>m</sub>, ' + po + ' cannot even reach zero, so the lower limit lies between −1 and 0. Cohen’s own verdict is that these complications are “of primarily academic interest”. The practical interest is the upper limit, because agreement below chance is unlikely to matter further.</p>' +
      '<h2>Maximum κ</h2>' +
      '<p>If the judges’ marginals differ, perfect agreement is impossible, and κ has a ceiling lower than 1. Pair each category’s two marginals, keep the smaller one, and sum. That is the highest observed agreement the marginals permit, ' + poM + '. Plug it into Eq. 1:</p>' +
      EQ(kM + ' = ' + F(poM + ' − ' + pc, '1 − ' + pc), 'Eq. 6') +
      PAPER('Table 1', '<p>Marginals A = (.40, .30, .30), B = (.50, .30, .20). Smaller of each pair: .40, .30, .20, so ' + poM + ' = .90 and ' + kM + ' = (.90 − .35) ÷ .65 = .85. ' + pg(42) + '</p>') +
      '<p>Cohen reads 1 − ' + kM + ' as the share of the possible agreement that cannot be achieved <b>because the judges’ category boundaries differ</b>. It signals fuzzy boundaries and can be shrunk by further training. The ratio κ ÷ ' + kM + ' answers “how much of the marginally permitted agreement is present?” but Cohen warns it is of sharply limited relevance: disagreement forced by the marginals has the same consequences as any other disagreement. ' + pg('42–43') + '</p>' +
      WID('bounds', {}) +
      DESK('<p>Two systems that classify the same alerts can differ in threshold. One calls “true breach” more readily. Their marginals differ, so κ_M sits below 1 before a single unit is examined. Use 1 − κ_M as a diagnostic: if it is large, align thresholds or definitions before debating the disagreements unit by unit.</p>') +
      '<h2>κ and φ</h2>' +
      '<p>For two categories, κ has a close relative: φ, the ordinary Pearson correlation between two 0/1 variables. φ also has a maximum fixed by unequal marginals and is sometimes “corrected” by dividing by it. Cohen’s result is that <b>when the two marginals are equal, κ = φ exactly</b>. When they differ by .10 to .20, κ is within a few hundredths of φ, and it is always smaller once the marginals differ. ' + pg(43) + '</p>' +
      '<p>That identity gives κ a second reading in the equal-marginal case: it is a correlation, and its square is a proportion of variance shared. The lab below lets you pull the marginals apart.</p>' +
      WID('phi', {}) +
      '</div>' +
      '<div class="quiz" data-quiz="m5"></div>',
    quiz: [
      { id: 'm5q1', type: 'mc', q: 'Under what condition can κ equal exactly +1?', opts: ['p₀ > p꜀', 'Only with perfect agreement, which requires identical marginals', 'Whenever the sample is large', 'When χ² is significant'], a: 1, explain: 'Any nonzero off-diagonal cell lowers p₀ below 1; and identical marginals are necessary for a zero off-diagonal.' },
      { id: 'm5q2', type: 'num', q: 'Judge A marginals (.50, .30, .20), Judge B (.60, .30, .10). p꜀ = .41. Compute κ_M to three decimals.', a: 0.831, tol: 0.003, explain: 'p₀M = .50 + .30 + .10 = .90. κ_M = (.90 − .41) ÷ (1 − .41) = .49 ÷ .59 = .831. This is Table 2 of the paper.' },
      { id: 'm5q3', type: 'num', q: 'With r_m = 0 and k = 4, what is the lower limit of κ? (three decimals)', a: -0.333, tol: 0.002, explain: '−1 ÷ (k − 1) = −1/3.' },
      { id: 'm5q4', type: 'mc', q: 'A 2×2 table has equal marginals for both judges. How do κ and φ compare?', opts: ['κ > φ', 'κ = φ', 'κ < φ', 'It depends on N'], a: 1, explain: 'This is Cohen’s identity. With equal marginals the two coefficients are the same number.' },
      { id: 'm5q5', type: 'mc', q: 'κ_M = .70 for two raters. What is the most useful reading?', opts: ['The raters are 70% accurate', '30% of the possible beyond-chance agreement is lost to the raters’ different category widths, and sharpening definitions or training could recover it', 'The sample is too small', 'One rater is wrong'], a: 1, explain: '1 − κ_M is the part that cannot be achieved given the marginals. It points at category boundaries, not at either rater being right or wrong.' }
    ]
  });

  /* ================= 6 ================= */
  M.push({
    id: 'm6', n: 6, title: 'Sampling, intervals, and tests', time: '35 min',
    summary: 'The standard error of κ, confidence limits, a significance test, and a test for a difference between two κ values.',
    objectives: ['Compute σκ and a 95% interval by hand', 'Run the κ = 0 test and the difference test', 'Judge when the normal approximation is trustworthy'],
    html: '' +
      '<div class="prose">' +
      '<h2>An approximate standard error</h2>' +
      EQ(sk + ' = ' + R(F(po + '(1 − ' + po + ')', '<var>N</var>(1 − ' + pc + ')<sup>2</sup>')), 'Eq. 7') +
      '<p>In frequency form: ' + sk + ' = √[' + fo + '(<var>N</var> − ' + fo + ') ÷ (<var>N</var>(<var>N</var> − ' + fc + ')²)] (Eq. 8). ' + pg(43) + '</p>' +
      '<p>Cohen is open that this is an approximation. It <b>treats ' + pc + ' as a constant</b> and <b>treats ' + po + ' as if it were the population value</b>. He argues it should be adequate because ' + po + ' will not vary greatly relative to κ, particularly with <var>N</var> of 100 or more. With large <var>N</var> the sampling distribution of κ is roughly normal, so confidence limits follow the usual way:</p>' +
      EQ('95%: ' + kap + ' ± 1.96 ' + sk + '&nbsp;&nbsp;&nbsp;&nbsp;99%: ' + kap + ' ± 2.58 ' + sk, 'p. 44') +
      '<h2>Two tests</h2>' +
      '<p><b>Is κ different from zero?</b> Under the null, ' + pc + ' and ' + po + ' coincide, and Eq. 7 collapses to</p>' +
      EQ(sk0 + ' = ' + R(F(pc, '<var>N</var>(1 − ' + pc + ')')), 'Eq. 10') +
      '<p>Divide κ by ' + sk0 + ' and read the result against the normal curve. Cohen adds a pointed remark: it is generally as little value to test κ for significance as any other reliability coefficient, because knowing only that κ is beyond chance is trivial. You usually expect far more from a reliability study. The test can serve as a minimum demand.</p>' +
      '<p><b>Do two κ values differ?</b> For independent samples:</p>' +
      EQ('<var>z</var> = ' + F(kap + '<sub>1</sub> − ' + kap + '<sub>2</sub>', R(sk + '<sub>1</sub><sup>2</sup> + ' + sk + '<sub>2</sub><sup>2</sup>')), 'Eq. 9') +
      '<h2>Try it on Table 2</h2>' +
      WID('matrix', { preset: 'table2', stats: ['kappa', 'se', 'ci', 'z0'], presets: ['table2', 'table1', 'bal2'], title: 'Standard error and tests', hint: 'Table 2 should return σκ = .055, interval .384 to .600, z = 8.34.' }) +
      '<h2>How good is the approximation?</h2>' +
      '<p>The paper cannot test its own claim. You can. The lab draws thousands of samples from a population with Table 2’s proportions and compares the actual spread of κ̂ to Eq. 7.</p>' +
      WID('sampling', {}) +
      DESK('<p>Planning a labelling exercise is a sample-size question. Interval half-width scales as 1/√<var>N</var>: halving it costs four times the labelled breaks. With p₀ = .80 and p꜀ = .50, a half-width of .10 needs about 246 units. Run this before you ask two analysts to spend a week tagging.</p>') +
      '<h2>Compare two reliabilities</h2>' +
      WID('zdiff', {}) +
      BEYOND('<p>The approximation in Eq. 7 was refined shortly afterwards. Fleiss, Cohen and Everitt (1969) derived large-sample variances that account for the variability of ' + pc + '. Today a bootstrap interval, resampling the units, is a common cross-check. Module 8 includes both side by side so you can see how little they differ at sensible sample sizes.</p>') +
      '</div>' +
      '<div class="quiz" data-quiz="m6"></div>',
    quiz: [
      { id: 'm6q1', type: 'num', q: 'p₀ = .80, p꜀ = .50, N = 100. Compute σκ (three decimals).', a: 0.08, tol: 0.001, explain: '√[.80 × .20 ÷ (100 × .25)] = √(.16 ÷ 25) = √.0064 = .080.' },
      { id: 'm6q2', type: 'num', q: 'Same setup: κ = .60. What is the lower end of the 95% interval?', a: 0.443, tol: 0.003, explain: '.60 − 1.96 × .08 = .60 − .157 = .443.' },
      { id: 'm6q3', type: 'num', q: 'Same p₀ = .80, p꜀ = .50. What is the smallest N that gives a 95% interval half-width of at most .10?', a: 246, tol: 2, explain: 'Need 1.96 × √(.16 ÷ (N × .25)) ≤ .10. So .64 ÷ N ≤ (.10 ÷ 1.96)² = .002603, giving N ≥ 245.9, so 246.' },
      { id: 'm6q4', type: 'mc', q: 'Why does Cohen say testing κ against zero is of little value?', opts: ['The test is invalid for nominal data', 'Beating chance is a trivial bar; reliability needs to be far above it', 'The standard error is unknown', 'κ is never significant'], a: 1, explain: 'A κ of .15 can be “significant” in a big sample and still be useless as reliability. The interval says far more.' },
      { id: 'm6q5', type: 'num', q: 'κ₁ = .60 (σ = .05), κ₂ = .45 (σ = .06). Compute z for the difference (two decimals).', a: 1.92, tol: 0.03, explain: '.15 ÷ √(.0025 + .0036) = .15 ÷ .0781 = 1.92, just under 1.96, so not significant at the 5% level.' },
      { id: 'm6q6', type: 'mc', q: 'Which assumption in the derivation of Eq. 7 does the paper flag as an approximation?', opts: ['The judges are independent', 'p꜀ is treated as a constant and p₀ as the population value', 'κ is bounded by 1', 'N must be even'], a: 1, explain: 'Cohen states this directly and justifies it with N of 100 or more.' }
    ]
  });

  /* ================= 7 ================= */
  M.push({
    id: 'm7', n: 7, title: 'The worked example and rival coefficients', time: '35 min',
    summary: 'Reproduce Table 2 end to end, then see how Guttman’s λ and Scott’s π define chance differently.',
    objectives: ['Reproduce every number in the paper’s illustrative example', 'State how Guttman/Goodman–Kruskal and Scott define chance agreement', 'Say why Cohen chose his definition'],
    html: '' +
      '<div class="prose">' +
      '<h2>Table 2 end to end</h2>' +
      '<p>Cohen’s illustration has <var>N</var> = 200, three categories, and the counts below. He reports κ = .492, ' + kM + ' = .831, a 95% interval of .384 to .600, and a critical ratio of 8.34. ' + pg('44–46') + ' Compute each line yourself before you reveal the working.</p>' +
      WID('worked', {}) +
      '<p>His interpretation: just under half of the joint judgments are agreements, with chance excluded. The marginals limit κ to .831, so a substantial part of the disagreement stems from different category widths. The population κ falls between .384 and .600 with 95% confidence. The probability that population κ is zero is far below 1 in 1000.</p>' +
      '<h2>Two relatives of κ</h2>' +
      '<p>Cohen places κ among earlier proposals that share its form, (observed − chance) ÷ (1 − chance), and differ in what “chance” means.</p>' +
      '<h3>Guttman’s λ (1941), as named by Goodman and Kruskal</h3>' +
      '<p>Comes from prediction: before knowing B, guess A’s most common category. Adapted to reliability, the chance term becomes the <b>mean of the two judges’ modal proportions</b>. For Table 1 it is the mean of .40 and .50 = .45. Cohen’s objection: each judge in fact spreads judgments over all <var>k</var> categories, so lumping each into its modal category misstates chance. ' + pg(40) + '</p>' +
      '<h3>Scott’s π (1955)</h3>' +
      '<p>Designed for content analysis, it assumes the category distribution is the <b>same for both judges</b> and uses the pooled proportions. Cohen accepts that this is reasonable in survey coding but questions it generally, because “one source of disagreement between a pair of judges is precisely their proclivity to distribute their judgments differently over the categories”. ' + pg('40–41') + '</p>' +
      '<p>The lab shows all three on one table. For Table 1, the modal chance term is .45, Cohen’s is .35, and Scott’s is a little higher than Cohen’s.</p>' +
      WID('matrix', { preset: 'table1', stats: ['po', 'pcCohen', 'pcScott', 'pcModal', 'kappa', 'pi', 'lambda'], presets: ['table1', 'table2', 'bal2', 'skew'], title: 'Three definitions of chance', hint: 'Same observed agreement, three denominators.' }) +
      BEYOND('<p>Because ((<i>a</i> + <i>b</i>) ÷ 2)² ≥ <i>ab</i>, Scott’s chance term is never smaller than Cohen’s, so π is never larger than κ. They coincide exactly when both judges have the same marginals. Try a table with equal marginals to confirm.</p>') +
      '</div>' +
      '<div class="quiz" data-quiz="m7"></div>',
    quiz: [
      { id: 'm7q1', type: 'mc', q: 'Which definition of chance agreement does κ use?', opts: ['The mean of the two judges’ largest category proportions', 'The sum over categories of the product of the two judges’ own marginals', 'The sum over categories of the squared pooled proportion', 'The reciprocal of the number of categories'], a: 1, explain: 'κ uses each judge’s own marginals, multiplied category by category. The first option is the Goodman–Kruskal style term, the third is Scott’s.' },
      { id: 'm7q2', type: 'num', q: 'Using the Goodman–Kruskal style definition, what is the chance term for Table 1 (marginal maxima .40 and .50)?', a: 0.45, tol: 0.005, explain: 'The mean of .40 and .50 is .45, as given on page 40 of the paper.' },
      { id: 'm7q3', type: 'mc', q: 'Two judges have identical marginals. How do Cohen’s κ and Scott’s π compare?', opts: ['κ > π', 'κ = π', 'κ < π', 'No relationship'], a: 1, explain: 'Pooled proportions equal each judge’s proportions, so Scott’s chance term equals Cohen’s.' },
      { id: 'm7q4', type: 'mc', q: 'Why does Cohen object to Scott’s assumption in general settings?', opts: ['It lowers κ', 'Differing marginals are a real source of disagreement that the pooled distribution hides', 'It requires N > 100', 'It only works for 2 categories'], a: 1, explain: 'Cohen’s point is that two judges’ different tendencies to use categories is part of what unreliability means.' },
      { id: 'm7q5', type: 'mc', q: 'In the Table 2 example, why does the paper compare κ = .492 with κ_M = .831?', opts: ['To test significance', 'To show a substantial part of the disagreement comes from the marginals differing', 'To compute the standard error', 'To check that N is large enough'], a: 1, explain: 'It shows how much of the shortfall below 1 is forced by marginal discrepancy, as opposed to unit-level disagreement.' }
    ]
  });

  /* ================= 8 ================= */
  M.push({
    id: 'm8', n: 8, title: 'κ in practice and capstone lab', time: '45 min',
    summary: 'What the 1960 paper does not tell you: prevalence effects, benchmarks, extensions, and how to implement and report it.',
    objectives: ['Explain why identical rater quality produces different κ at different base rates', 'Know which later coefficient to reach for when categories are ordered or raters are many', 'Implement κ in code, report it properly, and test your setup in a simulation'],
    html: '' +
      '<div class="prose">' +
      BEYOND('<p>Everything on this page except the first lab is outside Cohen (1960). The paper’s claims are the ones in modules 1 to 7. The points below come from decades of use and criticism and are the ones most likely to matter when you apply κ at work.</p>') +
      '<h2>The prevalence effect</h2>' +
      '<p>Cohen showed that ' + pc + ' depends on the marginals. The consequence people trip over is this: two raters with <i>the same underlying accuracy</i> get a lower κ when one category dominates, because chance agreement is high. This is often called the kappa paradox (Feinstein and Cicchetti, 1990): high raw agreement alongside a low κ. It is not a bug in κ. It is κ doing what it was built to do, and it means κ is a statement about agreement in <i>this</i> population, not a fixed property of the raters.</p>' +
      WID('prevalence', {}) +
      DESK('<p>For rare-event labels such as true breaches, report p₀, the marginals and κ together, and consider reporting positive and negative agreement separately. A κ that looks low may reflect a rare category rather than weak raters.</p>') +
      '<h2>Benchmarks</h2>' +
      '<p>Landis and Koch (1977) proposed labels: below 0 poor, 0 to .20 slight, .21 to .40 fair, .41 to .60 moderate, .61 to .80 substantial, above .80 almost perfect. They are widely quoted and were offered as arbitrary. Treat them as vocabulary, not standards. A threshold for a risk control should come from the cost of a disagreement, not from a table.</p>' +
      '<h2>Which coefficient for which job</h2>' +
      '<div class="tbl-wrap"><table class="t"><tr><th>Situation</th><th>Reach for</th></tr>' +
      '<tr><td>Two raters, unordered categories</td><td>Cohen’s κ (this paper)</td></tr>' +
      '<tr><td>Two raters, ordered categories (Calm &lt; Elevated &lt; Stress)</td><td>Weighted κ (Cohen, 1968), with linear or quadratic weights</td></tr>' +
      '<tr><td>Three or more raters</td><td>Fleiss’ κ (1971), or Krippendorff’s α</td></tr>' +
      '<tr><td>Missing ratings, mixed scale types</td><td>Krippendorff’s α</td></tr>' +
      '<tr><td>Rare categories and prevalence sensitivity worry you</td><td>Gwet’s AC1, plus p₀ and marginals</td></tr>' +
      '<tr><td>Forecast verification</td><td>Heidke skill score, which is κ computed on a forecast-versus-observation table</td></tr></table></div>' +
      '<h2>Run the whole pipeline</h2>' +
      '<p>The lab below generates two noisy analysts against a hidden truth, tabulates their labels, and runs everything from the paper on the result. Move the accuracies and the base rates, draw repeatedly, and compare the paper’s interval with a bootstrap interval.</p>' +
      WID('lab', {}) +
      TRY('<p>Set N to 30 and draw ten samples. How often does the interval miss the true κ? Then try 500. Which accuracy and prevalence settings give the same κ as a very different p₀?</p>') +
      '<h2>Implementation</h2>' +
      '<p>Python, from a table with rows for rater B and columns for rater A:</p>' +
      '<div class="codeblock"><button class="btn small copy" type="button">Copy</button><pre><code>import numpy as np\n\ndef cohen_kappa(m):\n    """m[b][a] = count of units B put in b and A put in a."""\n    m = np.asarray(m, dtype=float)\n    n = m.sum()\n    f_o = np.trace(m)\n    f_c = (m.sum(axis=1) * m.sum(axis=0)).sum() / n   # sum of row*col/N on the diagonal\n    return (f_o - f_c) / (n - f_c)                    # Eq. 2\n\ndef kappa_se(m):\n    m = np.asarray(m, dtype=float)\n    n = m.sum()\n    p_o = np.trace(m) / n\n    p_c = (m.sum(axis=1) * m.sum(axis=0)).sum() / n**2\n    return np.sqrt(p_o * (1 - p_o) / (n * (1 - p_c) ** 2))   # Eq. 7\n\nt2 = [[88, 14, 18], [10, 40, 10], [2, 6, 12]]\nprint(cohen_kappa(t2), kappa_se(t2))   # 0.492..., 0.055...\n\n# From label vectors, scikit-learn does the same job:\n# from sklearn.metrics import cohen_kappa_score\n# cohen_kappa_score(y_a, y_b)                      # unweighted, as in this paper\n# cohen_kappa_score(y_a, y_b, weights="quadratic") # weighted, for ordered labels</code></pre></div>' +
      '<p>And the check against the paper’s Table 1, in JavaScript, which is what drives the labs on this page:</p>' +
      '<div class="codeblock"><button class="btn small copy" type="button">Copy</button><pre><code>function kappa(m) {            // m[row = B][col = A]\n  const k = m.length;\n  const rows = m.map(r => r.reduce((a, b) => a + b, 0));\n  const cols = m[0].map((_, j) => m.reduce((a, r) => a + r[j], 0));\n  const N = rows.reduce((a, b) => a + b, 0);\n  let fo = 0, fc = 0;\n  for (let i = 0; i &lt; k; i++) { fo += m[i][i]; fc += rows[i] * cols[i] / N; }\n  return (fo - fc) / (N - fc);\n}\nkappa([[50, 26, 24], [24, 4, 32], [6, 30, 4]]);   // -0.092</code></pre></div>' +
      '<h2>What to report</h2>' +
      '<ul><li>The full agreement table, not just κ.</li><li>p₀, and each rater’s marginals.</li><li>κ with a confidence interval, and κ_M if the marginals differ.</li><li>N, and how units were sampled. Independence of units is an assumption, not a result.</li><li>How raters were trained and whether they saw each other’s labels.</li></ul>' +
      '</div>' +
      '<div class="quiz" data-quiz="m8"></div>',
    quiz: [
      { id: 'm8q1', type: 'mc', q: 'Two raters each have 95% accuracy. κ is .81 when 50% of units are in the rare category and much lower when only 2% are. What explains the drop?', opts: ['Their accuracy fell', 'Chance agreement rose as one category came to dominate', 'N got smaller', 'κ is biased upward when categories are balanced'], a: 1, explain: 'Same raters, higher p꜀. κ compares p₀ to p꜀, so the same quality of labelling yields a lower κ. This is the prevalence effect.' },
      { id: 'm8q2', type: 'mc', q: 'Two analysts label vol regimes as Calm, Elevated, or Stress. Which is the better-matched coefficient?', opts: ['Cohen’s unweighted κ', 'Weighted κ with linear or quadratic weights', 'χ² contingency coefficient', 'The correlation φ'], a: 1, explain: 'The categories are ordered, so a Calm versus Stress miss is larger than a Calm versus Elevated miss. Weighted κ (Cohen, 1968) gives partial credit for near misses.' },
      { id: 'm8q3', type: 'mc', q: 'Five analysts each tag the same set of breaks. Which coefficient do you reach for?', opts: ['Cohen’s κ for each pair, averaged', 'Fleiss’ κ or Krippendorff’s α', 'χ²', 'Scott’s π'], a: 1, explain: 'These are designed for more than two raters. Pairwise averages exist but hide structure.' },
      { id: 'm8q4', type: 'mc', q: 'You find κ = .55 on a rare-event label with p₀ = .97. Which report is most honest?', opts: ['κ alone, labelled “moderate”', 'p₀, both raters’ marginals, κ with an interval, and a note that the rare category depresses κ', 'Only p₀', 'Only the χ² p-value'], a: 1, explain: 'κ without the marginals is hard to interpret. The report should let a reader reconstruct how much of the gap from 1 is chance and how much is disagreement.' }
    ]
  });

  /* ================= final exam ================= */
  var EXAM = {
    id: 'exam', title: 'Final exam', time: '30 min',
    questions: [
      { id: 'e1', type: 'num', q: 'Judge A: 20% / 80%. Judge B: 30% / 70% (two categories). Chance agreement p꜀?', a: 0.62, tol: 0.005, explain: '.20 × .30 + .80 × .70 = .06 + .56 = .62.' },
      { id: 'e2', type: 'num', q: 'Observed agreement is .75 and p꜀ is .62. κ to three decimals?', a: 0.342, tol: 0.003, explain: '.13 ÷ .38 = .342.' },
      { id: 'e3', type: 'mc', q: 'A friend says: “Our χ² is huge, so the two labellers agree strongly.” What is the right reply?', opts: ['Correct, a large χ² means strong agreement', 'χ² shows association; they could be systematically disagreeing, so compute p₀ and κ', 'You should use a t-test instead', 'χ² only works for N > 1000'], a: 1, explain: 'Cohen’s central objection to χ² and C.' },
      { id: 'e4', type: 'num', q: 'Table with N = 120, f₀ = 84, f꜀ = 40. κ (three decimals)?', a: 0.55, tol: 0.003, explain: '(84 − 40) ÷ (120 − 40) = 44 ÷ 80 = .550.' },
      { id: 'e5', type: 'mc', q: 'Marginals differ between judges. What is true of the largest κ attainable?', opts: ['It is always 1', 'It is below 1 and is given by κ_M = (p₀M − p꜀) ÷ (1 − p꜀)', 'It equals p꜀', 'It equals φ'], a: 1, explain: 'Eq. 6.' },
      { id: 'e6', type: 'num', q: 'A: (.50, .30, .20); B: (.30, .30, .40). p꜀ = .15 + .09 + .08 = .32. What is κ_M? (three decimals)', a: 0.706, tol: 0.003, explain: 'p₀M = .30 + .30 + .20 = .80. κ_M = (.80 − .32) ÷ (1 − .32) = .48 ÷ .68 = .706.' },
      { id: 'e7', type: 'mc', q: 'When is κ identical to φ?', opts: ['Any 2×2 table', 'A 2×2 table with equal marginals for the two judges', 'Any table with k = 3', 'Only when κ = 1'], a: 1, explain: 'Cohen, p. 43.' },
      { id: 'e8', type: 'num', q: 'p₀ = .70, p꜀ = .41, N = 200. What is σκ? (three decimals)', a: 0.055, tol: 0.001, explain: '√[.70 × .30 ÷ (200 × .59²)] = .055. Table 2 of the paper.' },
      { id: 'e9', type: 'num', q: 'Using that σκ and κ = .492, what is the upper end of the 95% interval?', a: 0.6, tol: 0.003, explain: '.492 + 1.96 × .055 = .600.' },
      { id: 'e10', type: 'mc', q: 'What does the null σκ₀ = √[p꜀ ÷ (N(1 − p꜀))] let you test?', opts: ['That two κ values are equal', 'That the population κ is zero', 'That the judges are independent of units', 'That marginals are equal'], a: 1, explain: 'Eq. 10 and 11, used with κ ÷ σκ₀.' },
      { id: 'e11', type: 'mc', q: 'Which of these breaks the independence-of-judges assumption?', opts: ['Two analysts with different seniority', 'Analyst B can see analyst A’s ticket comment when tagging', 'Different sample sizes per analyst', 'Using more than two categories'], a: 1, explain: 'Assumption 3 of the paper.' },
      { id: 'e12', type: 'mc', q: 'p₀ = .96 but κ = .30 on a rare label. Most likely explanation?', opts: ['The raters are poor', 'p꜀ is very high because one category dominates', 'N is too small', 'The categories overlap'], a: 1, explain: 'p꜀ near .94 leaves little room above chance, so a modest slice of it shows up as a small κ.' },
      { id: 'e13', type: 'mc', q: 'Which is NOT one of Cohen’s stated assumptions?', opts: ['Units are independent', 'Categories are mutually exclusive and exhaustive', 'Judges operate independently', 'The judges are equally accurate in every category'], a: 3, explain: 'Equal competence is deemed a priori for the typical situation, but it is not an equal-accuracy-by-category assumption.' },
      { id: 'e14', type: 'num', q: 'How many units are needed for a 95% half-width of at most .08 when p₀ = .85 and p꜀ = .50? (nearest integer)', a: 307, tol: 3, explain: 'Half-width .08 needs σκ ≤ .08 ÷ 1.96 = .0408. Solve N ≥ p₀(1 − p₀) ÷ (σκ² (1 − p꜀)²) = .1275 ÷ (.001665 × .25) ≈ 306.1, so 307 units.' },
      { id: 'e15', type: 'mc', q: 'Table 1 has p₀ = .29 and p꜀ = .35. κ is:', opts: ['+.09', '−.09', '+.29', '0'], a: 1, explain: '(.29 − .35) ÷ .65 = −.092.' }
    ]
  };
  var REFERENCE = '' +
    '<div class="prose">' +
    '<h2>Formula sheet</h2>' +
    '<div class="tbl-wrap"><table class="t"><tr><th>Quantity</th><th>Formula</th><th>Paper</th></tr>' +
    '<tr><td>Chance agreement</td><td>' + pc + ' = Σ <var>p</var><sub><var>i</var>A</sub> <var>p</var><sub><var>i</var>B</sub></td><td>p. 38</td></tr>' +
    '<tr><td>κ</td><td>(' + po + ' − ' + pc + ') ÷ (1 − ' + pc + ')</td><td>Eq. 1</td></tr>' +
    '<tr><td>κ (counts)</td><td>(' + fo + ' − ' + fc + ') ÷ (<var>N</var> − ' + fc + ')</td><td>Eq. 2</td></tr>' +
    '<tr><td>Lower limit, <var>r</var><sub>m</sub> = 0</td><td>−1 ÷ (<var>k</var> − 1)</td><td>Eq. 3</td></tr>' +
    '<tr><td>Maximum κ</td><td>(' + poM + ' − ' + pc + ') ÷ (1 − ' + pc + '), ' + poM + ' = Σ min(<var>p</var><sub><var>i</var>A</sub>, <var>p</var><sub><var>i</var>B</sub>)</td><td>Eq. 6</td></tr>' +
    '<tr><td>Standard error</td><td>√[' + po + '(1 − ' + po + ') ÷ (<var>N</var>(1 − ' + pc + ')²)]</td><td>Eq. 7</td></tr>' +
    '<tr><td>Standard error (counts)</td><td>√[' + fo + '(<var>N</var> − ' + fo + ') ÷ (<var>N</var>(<var>N</var> − ' + fc + ')²)]</td><td>Eq. 8</td></tr>' +
    '<tr><td>Interval</td><td>κ ± 1.96 σκ (95%), κ ± 2.58 σκ (99%)</td><td>p. 44</td></tr>' +
    '<tr><td>Difference of two κ</td><td><var>z</var> = (κ₁ − κ₂) ÷ √(σ₁² + σ₂²)</td><td>Eq. 9</td></tr>' +
    '<tr><td>Null standard error</td><td>√[' + pc + ' ÷ (<var>N</var>(1 − ' + pc + '))]</td><td>Eq. 10</td></tr>' +
    '<tr><td>Null standard error (counts)</td><td>√[' + fc + ' ÷ (<var>N</var>(<var>N</var> − ' + fc + '))]</td><td>Eq. 11</td></tr></table></div>' +
    '<h2>Reference values from the paper</h2>' +
    '<div class="tbl-wrap"><table class="t"><tr><th></th><th class="n">Table 1</th><th class="n">Table 2</th></tr>' +
    '<tr><td><var>N</var></td><td class="n">200 (assumed)</td><td class="n">200</td></tr>' +
    '<tr><td>' + po + '</td><td class="n">.29</td><td class="n">.70</td></tr>' +
    '<tr><td>' + pc + '</td><td class="n">.35</td><td class="n">.41</td></tr>' +
    '<tr><td>κ</td><td class="n">−.092 (derived)</td><td class="n">.492</td></tr>' +
    '<tr><td>' + kM + '</td><td class="n">.85</td><td class="n">.831</td></tr>' +
    '<tr><td>χ², <var>C</var></td><td class="n">64.59, .49</td><td class="n">not given</td></tr>' +
    '<tr><td>' + sk + '</td><td class="n"></td><td class="n">.055</td></tr>' +
    '<tr><td>95% interval</td><td class="n"></td><td class="n">.384 to .600</td></tr>' +
    '<tr><td>' + sk0 + ', <var>z</var></td><td class="n"></td><td class="n">.059, 8.34</td></tr></table></div>' +
    '<h2>Glossary</h2>' +
    '<ul><li><b>Nominal scale</b>: unordered categories.</li><li><b>Marginals</b>: each judge’s category proportions, the row and column totals of the table.</li><li><b>Agreement diagonal</b>: cells where both judges chose the same category.</li><li><b>Reliability</b>: reproducibility of judgments.</li><li><b>Association</b>: statistical dependence between the two judges’ labels, in any direction.</li><li><b>Prevalence</b>: share of units in a category. Not a term Cohen uses; the later literature does.</li></ul>' +
    '<h2>Source</h2>' +
    '<p>Cohen, J. (1960). A coefficient of agreement for nominal scales. <i>Educational and Psychological Measurement</i>, 20(1), 37–46.</p>' +
    '<h2>Later work named in this course</h2>' +
    '<ul><li>Cohen (1968), weighted kappa.</li><li>Fleiss, Cohen and Everitt (1969), large-sample standard errors of kappa.</li><li>Fleiss (1971), kappa for many raters.</li><li>Landis and Koch (1977), benchmark labels.</li><li>Feinstein and Cicchetti (1990), high agreement with low kappa.</li></ul>' +
    '</div>';

  g.COURSE = { modules: M, exam: EXAM, reference: REFERENCE };
})(window);
