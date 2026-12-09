/* app.js — routing, navigation, progress, quizzes. */
(function () {
  'use strict';
  var C = window.COURSE, W = window.W;
  var KEY = 'kappa-course-v1';
  var state = { q: {}, theme: null };
  try { var raw = localStorage.getItem(KEY); if (raw) state = Object.assign(state, JSON.parse(raw)); } catch (e) { /* storage unavailable: progress lives in memory */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k]; else if (k === 'html') e.innerHTML = attrs[k]; else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }
    return e;
  }
  function toast(msg) { var t = h('div', { class: 'toast', role: 'status', text: msg }); document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1800); }

  /* ---------- progress ---------- */
  function moduleDone(m) { return m.quiz.every(function (q) { return state.q[q.id]; }); }
  function overall() {
    var total = C.modules.length + 1, done = C.modules.filter(moduleDone).length + (C.exam.questions.every(function (q) { return state.q[q.id]; }) ? 1 : 0);
    return { done: done, total: total };
  }

  /* ---------- navigation rail ---------- */
  var rail = document.getElementById('rail'), main = document.getElementById('main');
  function renderRail(current) {
    rail.innerHTML = '';
    rail.appendChild(h('a', { class: 'brand', href: '#home', html: 'Measuring agreement<small>A course on Cohen (1960), “A Coefficient of Agreement for Nominal Scales”</small>' }));
    var o = overall();
    rail.appendChild(h('div', { class: 'progress-wrap' }, h('span', { text: o.done + ' of ' + o.total + ' parts complete' }), h('div', { class: 'bar' }, h('i', { style: 'width:' + (100 * o.done / o.total) + '%' }))));
    var ul = h('ul', { class: 'nav' });
    function item(href, num, label, mins, done, key) {
      var a = h('a', { href: '#' + href }, h('span', { class: 'num', text: num }), h('span', { text: label }), h('span', { class: done ? 'tick' : 'mins', text: done ? '✓' : mins }));
      if (key === current) a.setAttribute('aria-current', 'page');
      ul.appendChild(h('li', null, a));
    }
    item('home', '', 'Course overview', '', false, 'home');
    ul.appendChild(h('li', { class: 'nav-sep', text: 'Modules' }));
    C.modules.forEach(function (m) { item(m.id, String(m.n), m.title, m.time, moduleDone(m), m.id); });
    ul.appendChild(h('li', { class: 'nav-sep', text: 'Assess and review' }));
    item('exam', '★', 'Final exam', C.exam.time, C.exam.questions.every(function (q) { return state.q[q.id]; }), 'exam');
    item('reference', '≡', 'Formula sheet and glossary', '', false, 'reference');
    rail.appendChild(ul);
    var foot = h('div', { class: 'rail-foot' },
      h('button', { class: 'btn small', type: 'button', text: 'Toggle theme', onclick: toggleTheme }),
      h('button', { class: 'btn small', type: 'button', text: 'Reset progress', onclick: resetProgress }));
    rail.appendChild(foot);
  }
  function resetProgress() {
    if (!window.__confirmReset) { window.__confirmReset = true; toast('Press Reset progress again to confirm'); setTimeout(function () { window.__confirmReset = false; }, 3000); return; }
    window.__confirmReset = false; state.q = {}; save(); route();
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next); state.theme = next; save();
  }
  if (state.theme) document.documentElement.setAttribute('data-theme', state.theme);

  /* ---------- quiz ---------- */
  function mountQuiz(host, questions, opts) {
    opts = opts || {};
    host.appendChild(h('h3', { text: opts.title || 'Check yourself' }));
    var summary = h('p', { class: 'hint' }); if (opts.summary) host.appendChild(summary);
    function updateSummary() {
      if (!opts.summary) return;
      var ok = 0, ans = 0; questions.forEach(function (q) { if (state.q[q.id]) ans++; if (state.q[q.id] === 'ok') ok++; });
      summary.textContent = 'Answered ' + ans + ' of ' + questions.length + '. Correct: ' + ok + '.';
    }
    questions.forEach(function (q, idx) {
      var card = h('div', { class: 'q' });
      card.appendChild(h('div', { class: 'qn', text: 'Question ' + (idx + 1) + ' of ' + questions.length }));
      card.appendChild(h('p', { class: 'qt', html: q.q }));
      var fb = h('div'), body = h('div');
      card.appendChild(body); card.appendChild(fb);
      function finish(kind) {
        state.q[q.id] = kind; save(); updateSummary(); renderRail(currentKey);
        fb.innerHTML = '';
        fb.appendChild(h('div', { class: 'fb ' + (kind === 'ok' ? 'ok' : 'no'), html: (kind === 'ok' ? '<b>Correct.</b> ' : '<b>Answer shown.</b> ') + q.explain }));
      }
      if (q.type === 'mc') {
        var wrap = h('div', { class: 'opts' }), btns = [];
        q.opts.forEach(function (t, i) {
          var b = h('button', { class: 'opt', type: 'button' }, h('span', { class: 'l', text: String.fromCharCode(65 + i) }), h('span', { html: t }));
          b.addEventListener('click', function () {
            if (i === q.a) { btns.forEach(function (x) { x.disabled = true; }); b.classList.add('right'); finish(state.q[q.id] === 'revealed' ? 'revealed' : 'ok'); }
            else { b.classList.add('wrong'); b.disabled = true; fb.innerHTML = ''; fb.appendChild(h('div', { class: 'fb no' }, 'Not quite. Pick another option, or ', h('button', { class: 'btn small', type: 'button', text: 'show the answer', onclick: function () { btns.forEach(function (x) { x.disabled = true; }); btns[q.a].classList.add('right'); finish('revealed'); } }), '.')); }
          });
          btns.push(b); wrap.appendChild(b);
        });
        body.appendChild(wrap);
        if (state.q[q.id]) { btns.forEach(function (x) { x.disabled = true; }); btns[q.a].classList.add('right'); finish(state.q[q.id]); }
      } else {
        var inp = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': 'Your answer', placeholder: 'number' }), res = h('button', { class: 'btn primary', type: 'button', text: 'Check' });
        function check() {
          var x = parseFloat(inp.value.replace(',', '.'));
          if (isNaN(x)) { fb.innerHTML = ''; fb.appendChild(h('div', { class: 'fb no', text: 'Enter a number.' })); return; }
          if (Math.abs(x - q.a) <= q.tol) { inp.disabled = true; res.disabled = true; finish(state.q[q.id] === 'revealed' ? 'revealed' : 'ok'); }
          else { fb.innerHTML = ''; fb.appendChild(h('div', { class: 'fb no' }, 'Not quite. Check the formula and the rounding, or ', h('button', { class: 'btn small', type: 'button', text: 'show the answer', onclick: function () { inp.value = q.a; inp.disabled = true; res.disabled = true; finish('revealed'); } }), '.')); }
        }
        res.addEventListener('click', check); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
        body.appendChild(h('div', { class: 'numrow' }, inp, res));
        if (state.q[q.id]) { inp.value = q.a; inp.disabled = true; res.disabled = true; finish(state.q[q.id]); }
      }
      host.appendChild(card);
    });
    updateSummary();
  }

  /* ---------- pages ---------- */
  var currentKey = 'home';
  function setTitle(t) { document.title = t; var el = document.getElementById('topbar-title'); if (el) el.textContent = t; }

  function pageHome() {
    var p = h('div', { class: 'page' });
    p.appendChild(h('div', { class: 'kicker', text: 'Course · about 4 hours' }));
    p.appendChild(h('h1', { text: 'Measuring agreement between two judges' }));
    p.appendChild(h('div', { class: 'prose', html:
      '<p>This course teaches one paper, end to end: Jacob Cohen’s 1960 “A Coefficient of Agreement for Nominal Scales”, which introduced κ. You will rebuild every formula, reproduce both of the paper’s tables, and run labs that let you break the assumptions on purpose.</p>' +
      '<p>It assumes a computer science degree, working statistics (distributions, standard errors, hypothesis tests), and day-to-day experience in options risk. Examples lean on that: break tagging, alert triage, regime labels, and the gap between correlation and agreement.</p>' }));
    var o = overall();
    var cards = h('div', { class: 'cards' });
    C.modules.forEach(function (m) {
      cards.appendChild(h('a', { class: 'card', href: '#' + m.id }, h('div', { class: 'kicker' }, h('span', { text: 'Module ' + m.n }), h('span', { text: moduleDone(m) ? '✓ done' : m.time })), h('h3', { text: m.title }), h('p', { text: m.summary })));
    });
    cards.appendChild(h('a', { class: 'card', href: '#exam' }, h('div', { class: 'kicker' }, h('span', { text: 'Assessment' }), h('span', { text: C.exam.time })), h('h3', { text: 'Final exam' }), h('p', { text: 'Fifteen mixed questions across the whole paper.' })));
    p.appendChild(cards);
    p.appendChild(h('div', { class: 'row' }, h('a', { class: 'btn primary', href: '#m0', style: 'text-decoration:none', text: o.done ? 'Continue the course' : 'Start with module 0' })));
    p.appendChild(h('div', { class: 'callout', style: 'margin-top:28px' }, h('span', { class: 'ct', text: 'What you will be able to do' }), h('div', { html: '<ul><li>Compute κ, its maximum, its standard error and an interval from a raw table.</li><li>Explain why percent agreement and χ² both mislead, with a counterexample.</li><li>Choose between κ, weighted κ, Fleiss’ κ and relatives for a real labelling problem.</li><li>Design and report an inter-rater study that a model-risk reviewer would accept.</li></ul>' })));
    return p;
  }

  function pageModule(m) {
    var p = h('div', { class: 'page' });
    p.appendChild(h('div', { class: 'kicker', text: 'Module ' + m.n + ' of ' + (C.modules.length - 1) }));
    p.appendChild(h('h1', { text: m.title }));
    p.appendChild(h('div', { class: 'meta' }, h('span', { text: m.time }), h('span', { text: m.quiz.length + ' check questions' })));
    p.appendChild(h('div', { class: 'objectives' }, h('h2', { text: 'You will be able to' }), h('ul', { html: m.objectives.map(function (x) { return '<li>' + x + '</li>'; }).join('') })));
    var body = h('div', { html: m.html }); p.appendChild(body);
    body.querySelectorAll('[data-quiz]').forEach(function (host) { host.className = 'quiz'; mountQuiz(host, m.quiz); });
    p.appendChild(pager(m.n));
    return p;
  }
  function pager(n) {
    var ms = C.modules, el = h('nav', { class: 'pager', 'aria-label': 'Module navigation' });
    var prev = n > 0 ? ms[n - 1] : null, next = n < ms.length - 1 ? ms[n + 1] : null;
    if (prev) el.appendChild(h('a', { href: '#' + prev.id }, h('small', { text: 'Previous' }), prev.title)); else el.appendChild(h('span'));
    if (next) el.appendChild(h('a', { class: 'next', href: '#' + next.id }, h('small', { text: 'Next' }), next.title));
    else el.appendChild(h('a', { class: 'next', href: '#exam' }, h('small', { text: 'Next' }), 'Final exam'));
    return el;
  }

  function pageExam() {
    var p = h('div', { class: 'page' });
    p.appendChild(h('div', { class: 'kicker', text: 'Assessment' }));
    p.appendChild(h('h1', { text: 'Final exam' }));
    p.appendChild(h('div', { class: 'prose' }, h('p', { text: 'Fifteen questions covering the whole paper. Use the labs and the formula sheet if you want to; the point is to apply the ideas. Each answer shows its reasoning.' })));
    var host = h('div', { class: 'quiz' }); p.appendChild(host);
    mountQuiz(host, C.exam.questions, { title: 'Questions', summary: true });
    p.appendChild(h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn', type: 'button', text: 'Clear my exam answers', onclick: function () { C.exam.questions.forEach(function (q) { delete state.q[q.id]; }); save(); route(); } })));
    p.appendChild(h('div', { class: 'pager' }, h('a', { href: '#m' + (C.modules.length - 1) }, h('small', { text: 'Previous' }), C.modules[C.modules.length - 1].title), h('a', { class: 'next', href: '#reference' }, h('small', { text: 'Next' }), 'Formula sheet and glossary')));
    return p;
  }
  function pageReference() {
    var p = h('div', { class: 'page' });
    p.appendChild(h('div', { class: 'kicker', text: 'Reference' }));
    p.appendChild(h('h1', { text: 'Formula sheet and glossary' }));
    p.appendChild(h('div', { html: C.reference }));
    p.appendChild(h('div', { class: 'pager' }, h('a', { href: '#exam' }, h('small', { text: 'Previous' }), 'Final exam'), h('span')));
    return p;
  }

  /* ---------- router ---------- */
  function route() {
    var key = (location.hash || '#home').slice(1) || 'home', page, title;
    var m = C.modules.filter(function (x) { return x.id === key; })[0];
    if (m) { page = pageModule(m); title = 'Module ' + m.n + ' · ' + m.title; }
    else if (key === 'exam') { page = pageExam(); title = 'Final exam'; }
    else if (key === 'reference') { page = pageReference(); title = 'Formula sheet and glossary'; }
    else { key = 'home'; page = pageHome(); title = 'Measuring agreement'; }
    currentKey = key;
    main.querySelectorAll('.page').forEach(function (n) { n.remove(); });
    main.appendChild(page);
    W.mount(page);
    page.querySelectorAll('.codeblock').forEach(function (cb) {
      cb.querySelector('.copy').addEventListener('click', function () {
        var txt = cb.querySelector('code').textContent;
        try { navigator.clipboard.writeText(txt).then(function () { toast('Copied'); }, function () { toast('Copy blocked here. Select the code and copy it.'); }); } catch (e) { toast('Copy blocked here. Select the code and copy it.'); }
      });
    });
    renderRail(key); setTitle(title);
    document.body.classList.remove('nav-open');
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  document.getElementById('menu-btn').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  C.reference = C.reference || window.COURSE.reference;
  route();
})();
