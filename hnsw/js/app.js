/* app.js - hash router, syllabus rail, progress, quiz engine. */
(function () {
  'use strict';
  var C = window.COURSE;
  var KEY = 'hnsw-course-v1';
  var state = { answers: {}, theme: null };
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s && s.answers) state = s; } catch (e) {} }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  load();

  function el(tag, attrs) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }
    return n;
  }
  function toast(msg) {
    var t = el('div', { class: 'toast', role: 'status', text: msg });
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2200);
  }

  /* ---------- theme ---------- */
  function applyTheme() {
    if (state.theme) document.documentElement.setAttribute('data-theme', state.theme);
    else document.documentElement.removeAttribute('data-theme');
  }
  applyTheme();
  document.getElementById('themeBtn').addEventListener('click', function () {
    var dark = state.theme ? state.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    state.theme = dark ? 'light' : 'dark'; applyTheme(); save();
  });

  /* ---------- progress ---------- */
  function qlist(route) {
    if (route === 'exam') return C.exam.questions.map(function (q, i) { return 'exam-' + i; });
    var m = C.modules.filter(function (x) { return x.id === route; })[0];
    return m ? (m.quiz || []).map(function (q, i) { return m.id + '-' + i; }) : [];
  }
  function doneCount(route) { return qlist(route).filter(function (id) { return state.answers[id] && state.answers[id].done; }).length; }
  function routes() { return C.modules.map(function (m) { return m.id; }).concat(['exam']); }
  function updateProgress() {
    var tot = 0, got = 0;
    routes().forEach(function (r) { tot += qlist(r).length; got += doneCount(r); });
    var pct = tot ? Math.round(100 * got / tot) : 0;
    document.getElementById('progBar').style.width = pct + '%';
    document.getElementById('progPct').textContent = pct + '%';
    buildRail(currentRoute());
  }

  /* ---------- rail ---------- */
  function buildRail(cur) {
    var rail = document.getElementById('rail'); rail.innerHTML = '';
    function link(r, label, mins) {
      var n = qlist(r).length, d = doneCount(r);
      var cls = (r === cur ? 'cur ' : '') + (n && d === n ? 'done' : d > 0 ? 'part' : '');
      var a = el('a', { href: '#' + r, class: cls, 'aria-current': r === cur ? 'page' : 'false' },
        el('span', { class: 'tick', 'aria-hidden': 'true', text: '✓' }), el('span', { text: label }));
      if (mins) a.appendChild(el('span', { class: 'mins', text: mins + ' min' }));
      if (n) a.setAttribute('title', d + ' of ' + n + ' questions answered');
      return a;
    }
    rail.appendChild(el('h2', { text: 'Course' }));
    C.modules.forEach(function (m) { rail.appendChild(link(m.id, m.nav || m.title, m.mins)); });
    rail.appendChild(el('h2', { text: 'Finish' }));
    rail.appendChild(link('exam', 'Final exam', 25));
    rail.appendChild(link('reference', 'Formula sheet & glossary'));
    rail.appendChild(el('h2', { text: 'Progress' }));
    var armed = false, b = el('button', { class: 'btn small', text: 'Reset progress' });
    b.addEventListener('click', function () {
      if (!armed) { armed = true; b.textContent = 'Press again to confirm'; setTimeout(function () { armed = false; b.textContent = 'Reset progress'; }, 3000); return; }
      state.answers = {}; save(); toast('Progress cleared'); render(); updateProgress();
    });
    rail.appendChild(el('div', { style: 'padding:4px 9px' }, b));
  }

  /* ---------- quiz engine ---------- */
  function numAnswer(q) { return typeof q.answer === 'function' ? q.answer() : q.answer; }
  function fmt(x) {
    if (typeof x !== 'number') return String(x);
    var a = Math.abs(x);
    if (a !== 0 && a < 1e-3) return x.toExponential(3);
    if (a >= 1e6 && a < 1e15) return x.toLocaleString('en-US', { maximumFractionDigits: 4 });
    return String(Math.round(x * 10000) / 10000);
  }
  function renderQuestion(q, id, idx, container) {
    var rec = state.answers[id] || { done: false, tries: 0 };
    var box = el('div', { class: 'q' + (rec.done ? ' done' : ''), id: 'q-' + id });
    box.appendChild(el('div', { class: 'qn', text: 'Question ' + (idx + 1) + (q.type === 'num' ? ' · numeric' : ' · choose one') }));
    box.appendChild(el('div', { class: 'qt', html: q.q }));
    var fb = el('div');
    function finish(correct, shown) {
      rec = { done: true, tries: (rec.tries || 0) + (shown ? 0 : 1), correct: !!correct, shown: !!shown };
      state.answers[id] = rec; save(); box.className = 'q done'; updateProgress();
    }
    function showWhy(prefix, cls) {
      fb.innerHTML = '';
      var f = el('div', { class: 'fb ' + cls, html: '<b>' + prefix + '</b> <span class="why">' + (typeof q.explain === 'function' ? q.explain() : q.explain) + '</span>' });
      fb.appendChild(f);
    }
    if (q.type === 'mc') {
      var opts = el('div', { class: 'opts', role: 'group' }), btns = [];
      // deterministic shuffle per question id so the correct answer is not always in the same place
      var order = q.options.map(function (_, i) { return i; }), seed = 7;
      for (var ci = 0; ci < id.length; ci++) seed = (seed * 31 + id.charCodeAt(ci)) >>> 0;
      for (var si = order.length - 1; si > 0; si--) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; var sj = seed % (si + 1); var tmp = order[si]; order[si] = order[sj]; order[sj] = tmp; }
      order.forEach(function (oi, pos) {
        var o = q.options[oi], i = oi;
        var b = el('button', { class: 'opt', html: o });
        b.addEventListener('click', function () {
          if (rec.done) return;
          if (i === q.correct) { b.className = 'opt right'; finish(true, false); lock(); showWhy('Correct.', 'ok'); }
          else { b.className = 'opt wrong'; b.disabled = true; rec.tries = (rec.tries || 0) + 1; fb.innerHTML = ''; fb.appendChild(el('div', { class: 'fb no', html: 'Not that one. Pick another option, or reveal the answer.' })); addShow(); }
        });
        btns.push(b); opts.appendChild(b);
      });
      function lock() { btns.forEach(function (b, k) { b.disabled = true; if (order[k] === q.correct) b.className = 'opt right'; }); }
      box.appendChild(opts); box.appendChild(fb);
      var showBtn = null;
      function addShow() {
        if (showBtn || rec.done) return;
        showBtn = el('button', { class: 'btn small', text: 'Show the answer', style: 'margin-top:8px' });
        showBtn.addEventListener('click', function () { lock(); finish(false, true); showWhy('Answer revealed.', 'show'); showBtn.remove(); });
        box.appendChild(showBtn);
      }
      if (rec.done) { lock(); showWhy(rec.shown ? 'Answer revealed.' : 'Correct.', rec.shown ? 'show' : 'ok'); }
    } else {
      var inp = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Your answer', placeholder: 'your answer' });
      var go = el('button', { class: 'btn primary', text: 'Check' });
      var row = el('div', { class: 'numrow' }, inp, go);
      if (q.unit) row.appendChild(el('span', { class: 'note', text: q.unit }));
      var showBtn2 = el('button', { class: 'btn small', text: 'Show the answer' });
      row.appendChild(showBtn2);
      function check() {
        if (rec.done) return;
        var raw = inp.value.replace(/,/g, '').trim(), pct = /%$/.test(raw), v = parseFloat(raw), a = numAnswer(q);
        if (pct && !isNaN(v)) v = v / 100;
        if (raw === '' || isNaN(v)) { fb.innerHTML = ''; fb.appendChild(el('div', { class: 'fb no', text: 'Type a number.' })); return; }
        var tol = q.atol !== undefined ? q.atol : Math.abs(a) * (q.rtol !== undefined ? q.rtol : 0.01) + 1e-9;
        if (Math.abs(v - a) <= tol) { finish(true, false); inp.disabled = true; go.disabled = true; showWhy('Correct (' + fmt(a) + ').', 'ok'); }
        else { rec.tries = (rec.tries || 0) + 1; fb.innerHTML = ''; fb.appendChild(el('div', { class: 'fb no', html: 'Not quite. ' + (q.hint ? q.hint : 'Check the working and try again.') })); }
      }
      go.addEventListener('click', check);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
      showBtn2.addEventListener('click', function () {
        if (rec.done) return; var a = numAnswer(q);
        finish(false, true); inp.value = fmt(a); inp.disabled = true; go.disabled = true; showWhy('Answer revealed: ' + fmt(a) + '.', 'show');
      });
      box.appendChild(row); box.appendChild(fb);
      if (rec.done) { var a0 = numAnswer(q); inp.value = fmt(a0); inp.disabled = true; go.disabled = true; showWhy(rec.shown ? 'Answer revealed: ' + fmt(a0) + '.' : 'Correct (' + fmt(a0) + ').', rec.shown ? 'show' : 'ok'); }
    }
    container.appendChild(box);
  }
  function renderQuiz(list, prefix, title, container) {
    var wrap = el('section', { class: 'quiz', 'aria-label': title });
    wrap.appendChild(el('h2', { text: title }));
    var score = el('div', { class: 'score', id: 'score' });
    wrap.appendChild(score);
    list.forEach(function (q, i) { renderQuestion(q, prefix + '-' + i, i, wrap); });
    container.appendChild(wrap);
    function refresh() {
      var d = 0, c = 0;
      list.forEach(function (q, i) { var r = state.answers[prefix + '-' + i]; if (r && r.done) { d++; if (r.correct) c++; } });
      score.textContent = d + ' of ' + list.length + ' answered' + (d ? ' · ' + c + ' right without peeking' : '');
    }
    refresh();
    wrap.addEventListener('click', function () { setTimeout(refresh, 0); });
    wrap.addEventListener('keyup', function () { setTimeout(refresh, 0); });
  }

  /* ---------- pages ---------- */
  var main = document.getElementById('main');
  function currentRoute() { var h = location.hash.replace(/^#/, ''); return h || C.modules[0].id; }
  function mountWidgets(root) {
    var ws = root.querySelectorAll('[data-w]');
    for (var i = 0; i < ws.length; i++) {
      try { window.HNSWWidgets.mount(ws[i]); }
      catch (e) { ws[i].appendChild(el('div', { class: 'note', text: 'Widget failed to load: ' + e.message })); if (window.console) console.error(e); }
    }
  }
  function navFoot(r) {
    var rs = routes().concat(['reference']), i = rs.indexOf(r), f = el('div', { class: 'nav-foot' });
    function name(x) { if (x === 'exam') return 'Final exam'; if (x === 'reference') return 'Formula sheet'; var m = C.modules.filter(function (m) { return m.id === x; })[0]; return m.nav || m.title; }
    if (i > 0) f.appendChild(el('a', { class: 'btn', href: '#' + rs[i - 1], text: '← ' + name(rs[i - 1]) })); else f.appendChild(el('span'));
    if (i < rs.length - 1) f.appendChild(el('a', { class: 'btn primary', href: '#' + rs[i + 1], text: name(rs[i + 1]) + ' →' }));
    return f;
  }
  function render() {
    var r = currentRoute(); main.innerHTML = '';
    var m = C.modules.filter(function (x) { return x.id === r; })[0];
    if (m) {
      main.appendChild(el('h1', { text: m.title }));
      main.appendChild(el('div', { class: 'meta', text: (m.paper ? 'Paper: ' + m.paper + ' · ' : '') + 'about ' + m.mins + ' minutes' }));
      if (m.objectives) main.appendChild(el('div', { class: 'objectives', html: '<b>You will be able to…</b><ul>' + m.objectives.map(function (o) { return '<li>' + o + '</li>'; }).join('') + '</ul>' }));
      var body = el('div', { html: typeof m.body === 'function' ? m.body() : m.body });
      main.appendChild(body); mountWidgets(body);
      if (m.quiz && m.quiz.length) renderQuiz(m.quiz, m.id, 'Check your understanding', main);
    } else if (r === 'exam') {
      main.appendChild(el('h1', { text: 'Final exam' }));
      main.appendChild(el('p', { class: 'lead', html: C.exam.intro }));
      renderQuiz(C.exam.questions, 'exam', 'Exam questions', main);
    } else if (r === 'reference') {
      main.appendChild(el('h1', { text: 'Formula sheet and glossary' }));
      var ref = el('div', { html: C.reference.html }); main.appendChild(ref); mountWidgets(ref);
    } else {
      main.appendChild(el('h1', { text: 'Page not found' })); main.appendChild(el('p', { html: '<a href="#' + C.modules[0].id + '">Back to the start</a>' }));
    }
    main.appendChild(navFoot(r));
    buildRail(r);
    document.body.classList.remove('menu-open');
    document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
    window.scrollTo(0, 0); main.focus({ preventScroll: true });
    document.title = (m ? m.title : r === 'exam' ? 'Final exam' : 'Reference') + ' · HNSW course';
  }
  window.addEventListener('hashchange', render);
  document.getElementById('menuBtn').addEventListener('click', function () {
    var open = document.body.classList.toggle('menu-open'); this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.getElementById('scrim').addEventListener('click', function () { document.body.classList.remove('menu-open'); });
  render(); updateProgress();
})();
