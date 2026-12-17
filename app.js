/* Sumi: the reader. The site is a sequence of screens, one idea on each.
   The story: sections > concepts > screens. A deeper view (exact functions, then technical) is its own
   short sequence of screens, opened by a named link. Forward always means "go on"; at the end of a
   deeper view it returns to the story at the next concept. The header shows the path and opens a menu.
   Each screen has its own address and history entry. Nothing is loaded from the network. */
(function () {
  'use strict';
  var G = window.SUMI_GRAPH;
  var D = window.SUMI_DIAGRAMS || {};
  var KEY = 'sumi-v4';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var sheet = $('#sheet');
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- the model ---------- */
  var pages = {}, concepts = {}, sections = {};
  G.pages.forEach(function (p) { pages[p.id] = p; });
  G.concepts.forEach(function (c, i) { c.index = i; concepts[c.id] = c; });
  G.sections.forEach(function (s) { sections[s.id] = s; });
  var meta = G.viewMeta;
  var terms = {};
  G.terms.forEach(function (t) { t.rx = new RegExp(t.re, t.cs ? '' : 'i'); terms[t.k] = t; });

  function words(s) { return String(s).replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1').split(/\s+/).filter(Boolean).length; }
  function blockWords(b) {
    if (typeof b === 'string') return words(b);
    if (b.ul || b.ol) return (b.ul || b.ol).reduce(function (n, x) { return n + words(x) + 2; }, 0);
    if (b.formula) return 12;
    return 0;
  }
  function viewTitle(id) { return (meta[id] && meta[id].title) || pages[id].title; }

  // Cut a view into screens: one for each section, each table and each figure; long text is cut too.
  function split(id) {
    var p = pages[id], out = [], cur = null, chunkTitle = viewTitle(id);
    var inChunk = 0;
    function start(t) { cur = { t: t, blocks: [], w: 0, fig: null, cap: '', table: false }; inChunk++; }
    function flush() { if (cur && (cur.blocks.length || cur.fig || cur.lead)) out.push(cur); cur = null; }
    start(viewTitle(id));
    cur.lead = p.gist; cur.w = words(p.gist);
    if (p.fig) { cur.fig = p.fig; cur.cap = p.cap || ''; }
    p.body.forEach(function (b) {
      if (b.h) {
        if (cur && !cur.blocks.length && !cur.fig && out.length === 0) { cur.blocks.push({ h2: b.h }); cur.w += 6; chunkTitle = b.h; inChunk = 1; return; }
        flush(); chunkTitle = b.h; inChunk = 0; start(b.h); return;
      }
      if (!cur) start(chunkTitle);
      if (b.fig) {
        // A figure stays on the page of the text that it shows.
        if (cur.fig || cur.table || (cur.lead && cur.w > 100)) { flush(); start(chunkTitle); }
        cur.fig = b.fig; cur.cap = b.cap || ''; flush(); return;
      }
      if (b.table) {
        var rows = b.table.rows, size = rows.length > 8 ? Math.ceil(rows.length / Math.ceil(rows.length / 7)) : rows.length;
        for (var r = 0; r < rows.length; r += size) {
          if (!(r === 0 && cur.w <= 60 && !cur.fig && !cur.table)) { flush(); start(chunkTitle); }
          cur.blocks.push({ table: { head: b.table.head, rows: rows.slice(r, r + size) } });
          cur.table = true;
          flush();
        }
        return;
      }
      var w = blockWords(b), limit = cur.fig ? 70 : 130;
      if ((b.ul || b.ol) && w > limit) {
        var items = b.ul || b.ol, part = [], pw = 0;
        items.forEach(function (it) {
          var iw = words(it) + 2;
          if (pw + iw > limit && part.length) { if (cur.w + pw > limit && (cur.blocks.length || cur.lead)) { flush(); start(chunkTitle); } cur.blocks.push(b.ul ? { ul: part } : { ol: part }); cur.w += pw; flush(); start(chunkTitle); part = []; pw = 0; }
          part.push(it); pw += iw;
        });
        if (part.length) { if (cur.w + pw > limit && (cur.blocks.length || cur.lead)) { flush(); start(chunkTitle); } cur.blocks.push(b.ul ? { ul: part } : { ol: part }); cur.w += pw; }
        return;
      }
      if (cur.w + w > limit && (cur.blocks.length || cur.lead)) { flush(); start(chunkTitle); }
      cur.blocks.push(b); cur.w += w;
    });
    flush();
    return balance(out);
  }

  // A screen must never hold only a short remainder (one sentence, one short item).
  // Keep such a remainder with a text screen next to it; under its own heading it keeps that heading as h2.
  var SHORT = 40, ROOM = 135;
  function base(t) { return String(t).replace(/, continued$/, ''); }
  function rowsOf(sc) { return sc.blocks.reduce(function (n, b) { return n + (b.table ? b.table.rows.length : 0); }, 0); }
  function textOnly(sc) { return sc && !sc.fig && !sc.table; }
  function sw(sc) { return (sc.lead ? words(sc.lead) : 0) + sc.blocks.reduce(function (n, b) { return n + blockWords(b) + (b.h2 ? 6 : 0); }, 0); }
  function balance(out) {
    for (var i = out.length - 1; i >= 0; i--) {
      var sc = out[i];
      if (!textOnly(sc) || sc.lead || sw(sc) >= SHORT) continue;
      var prev = out[i - 1], next = out[i + 1];
      var head = function (into) { return base(into.t) === base(sc.t) ? [] : [{ h2: base(sc.t) }]; };
      if (prev && !prev.fig && (textOnly(prev) ? sw(prev) + sw(sc) <= ROOM : rowsOf(prev) <= 6)) {
        prev.blocks = prev.blocks.concat(head(prev), sc.blocks); out.splice(i, 1);
      } else if (textOnly(next) && sw(next) + sw(sc) <= ROOM) {
        next.blocks = sc.blocks.concat(base(next.t) === base(sc.t) ? [] : [{ h2: base(next.t) }], next.blocks); next.t = sc.t; out.splice(i, 1);
      }
    }
    return out;
  }

  /* All screens, with their addresses. */
  var screens = [], byRoute = {}, story = [], chains = {};
  G.concepts.forEach(function (c) {
    chains['c:' + c.id] = [];
    c.screens.forEach(function (s, i) {
      var sc = { key: 'c:' + c.id + ':' + i, route: c.section === 'front' ? '#/' : '#/' + c.id + '/' + (i + 1), kind: 'story', concept: c.id, i: i, n: c.screens.length, s: s, chain: 'c:' + c.id };
      screens.push(sc); story.push(sc); chains['c:' + c.id].push(sc); byRoute[sc.route] = sc;
    });
  });
  Object.keys(meta).forEach(function (id) {
    if (!pages[id]) return;
    var m = meta[id], parts = split(id);
    chains['v:' + id] = [];
    parts.forEach(function (s, i) {
      var sc = { key: 'v:' + id + ':' + i, route: '#/' + m.concept + '/' + m.slug + '/' + (i + 1), kind: 'view', concept: m.concept, view: id, i: i, n: parts.length, s: s, chain: 'v:' + id };
      screens.push(sc); chains['v:' + id].push(sc); byRoute[sc.route] = sc;
    });
  });
  Object.keys(G.oldRoutes || {}).forEach(function (r) {
    (chains['v:' + G.oldRoutes[r]] || []).forEach(function (sc, i) { if (!byRoute[r + '/' + (i + 1)]) byRoute[r + '/' + (i + 1)] = sc; });
  });
  function childViews(id) { return Object.keys(meta).filter(function (v) { return meta[v].parent === id && pages[v]; }); }

  // A target in the text: a view id, an old page id (alias), or "concept#n".
  function resolve(t) {
    if (G.alias[t]) t = G.alias[t];
    if (pages[t] && chains['v:' + t]) return chains['v:' + t][0];
    var m = /^([a-z]+)(?:#(\d+))?$/.exec(t);
    if (m && concepts[m[1]]) { var ch = chains['c:' + m[1]]; return ch[Math.min(ch.length, +(m[2] || 1)) - 1]; }
    return null;
  }
  function firstOfConcept(id) { return chains['c:' + id][0]; }
  function nextConcept(id) { var c = concepts[id]; return G.concepts[c.index + 1] || null; }

  function forward(sc) {
    var ch = chains[sc.chain];
    if (sc.i < ch.length - 1) return ch[sc.i + 1];
    var nc = nextConcept(sc.concept);
    return nc ? firstOfConcept(nc.id) : null;
  }
  function parentScreen(sc) {
    var m = meta[sc.view];
    if (m.parent) { var pc = chains['v:' + m.parent]; return pc[pc.length - 1]; }
    var ch = chains['c:' + m.concept];
    for (var i = 0; i < ch.length; i++) if ((ch[i].s.deeper || []).indexOf(sc.view) >= 0) return ch[i];
    return ch[ch.length - 1];
  }
  function backward(sc) {
    var ch = chains[sc.chain];
    if (sc.i > 0) return ch[sc.i - 1];
    if (sc.kind === 'view') return parentScreen(sc);
    var k = story.indexOf(sc);
    return k > 0 ? story[k - 1] : null;
  }
  function titleOf(sc) { return sc.s.t; }

  /* ---------- reading state (optional storage) ---------- */
  var seen = {}, met = {};
  try { var st = JSON.parse(window.localStorage.getItem(KEY) || 'null'); if (st) { (st.s || []).forEach(function (k) { seen[k] = 1; }); (st.m || []).forEach(function (k) { met[k] = 1; }); } } catch (e) { /* no storage */ }
  function save() { try { window.localStorage.setItem(KEY, JSON.stringify({ s: Object.keys(seen), m: Object.keys(met) })); } catch (e) { /* no storage */ } }

  /* ---------- text ---------- */
  var used = {}, cur = null;
  function autolink(raw) {
    var parts = raw.split(/(\[\[[^\]]+\]\]|`[^`]+`)/);
    G.terms.forEach(function (t) {
      if (used[t.k] || met[t.k]) return;
      var target = resolve(t.page);
      if (!target || seen[target.key] || target.chain === cur.chain) return;
      for (var i = 0; i < parts.length; i += 2) {
        var m = t.rx.exec(parts[i]);
        if (!m) continue;
        var seg = parts[i];
        parts.splice(i, 1, seg.slice(0, m.index), '[[gloss:' + t.k + '|' + m[0] + ']]', seg.slice(m.index + m[0].length));
        used[t.k] = true;
        return;
      }
    });
    return parts.join('');
  }
  function md(s, auto) {
    if (auto) s = autolink(s);
    s = esc(s);
    s = s.replace(/\[\[(https:\/\/[^|\]]+)\|([^\]]+)\]\]/g, '<a class="ln ext" href="$1" target="_blank" rel="noopener">$2</a>');
    s = s.replace(/\[\[gloss:([a-z0-9-]+)\|([^\]]+)\]\]/g, function (m, k, w) { return '<a class="gl" href="' + resolve(terms[k].page).route + '" data-gloss="' + k + '">' + w + '</a>'; });
    s = s.replace(/\[\[([a-z0-9#-]+)\|([^\]]+)\]\]/g, function (m, id, t) {
      var r = resolve(id);
      return r ? '<a class="ln" href="' + r.route + '" data-go="' + r.key + '">' + t + '</a>' : t;
    });
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/([A-Za-z0-9)])\^(-?\d+)/g, '$1<sup>$2</sup>');
    return s;
  }
  function plain(s) { return String(s).replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1').replace(/`/g, ''); }
  function block(b) {
    if (typeof b === 'string') return '<p>' + md(b, true) + '</p>';
    if (b.h2) return '<h2>' + md(b.h2) + '</h2>';
    if (b.formula) return '<p class="formula">' + md(b.formula) + '</p>';
    if (b.ul) return '<ul>' + b.ul.map(function (x) { return '<li>' + md(x, true) + '</li>'; }).join('') + '</ul>';
    if (b.ol) return '<ol>' + b.ol.map(function (x) { return '<li>' + md(x, true) + '</li>'; }).join('') + '</ol>';
    if (b.table) {
      return '<div class="tbl"><table><thead><tr>' + b.table.head.map(function (h) { return '<th scope="col">' + md(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' + b.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + md(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    return '';
  }
  function deeperLinks(ids) {
    return ids.filter(function (v) { return chains['v:' + v]; }).map(function (v) {
      var t = chains['v:' + v][0];
      return '<a class="deeper" href="' + t.route + '" data-go="' + t.key + '"><span class="deeper-t"><span class="deeper-k">More details: </span>' + esc(viewTitle(v)) + '</span><span class="deeper-a" aria-hidden="true">&rarr;</span></a>';
    }).join('');
  }
  function opening(sc) {
    if (sc.kind !== 'view' || sc.i !== 0) return '';
    var miss = (pages[sc.view].needs || []).map(resolve).filter(function (t) { return t && t.concept !== sc.concept && !seen[t.key]; });
    if (!miss.length) return '';
    var l = miss.map(function (t) { return '<a class="gl pg" href="' + t.route + '" data-peekscreen="' + t.key + '">' + esc(titleOf(t).replace(/^./, function (c) { return c.toLowerCase(); })) + '</a>'; });
    return '<p class="opening">This builds on ' + (l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]) + '.</p>';
  }

  /* ---------- a checklist: each line opens to its reason. One line is open at a time. ---------- */
  function checklist(items) {
    return '<div class="checks">' + items.map(function (c) {
      return '<details class="ck' + (c.no ? ' ck-no' : '') + '" name="checks"><summary>' +
        '<svg class="ck-m" viewBox="0 0 20 20" aria-hidden="true">' + (c.no ? '<path d="M5 10h10"/>' : '<path d="M4 10.5l4 4 8-9"/>') + '</svg>' +
        '<span class="ck-n">' + esc(c.n) + '</span><span class="ck-k">' + esc(c.k) + '</span></summary>' +
        '<div class="ck-b"><p>' + md(c.how, true) + '</p>' + (c.un ? '<p class="ck-u"><b>It fails if:</b> ' + md(c.un, true) + '</p>' : '') + '</div></details>';
    }).join('') + '</div>';
  }

  /* ---------- render one screen ---------- */
  function render(sc, dir) {
    cur = sc; used = {};
    var s = sc.s, h = '';
    var hasFig = !!s.fig;
    var cls = 'screen ' + sc.kind + (s.front ? ' front' : '') + (s.p ? ' pm' : '') + (hasFig ? ' has-fig' : '') + (s.big ? ' big' : '') + (s.table ? ' has-table' : '') + (s.checks ? ' has-checks' : '') + (!hasFig && !s.big && !s.table && !s.checks ? ' text' : '') + (dir ? ' in-' + dir : '');
    h += '<section class="' + cls + '" aria-labelledby="title">';
    h += '<div class="scr-t">';
    // The kicker names the subject on every screen of the concept.
    if (sc.kind === 'story') {
      var kc = G.concepts.filter(function (c) { return c.id === sc.concept; })[0];
      if (kc && kc.kick) h += '<p class="kick">' + esc(kc.kick) + '</p>';
    }
    if (s.p) h += '<p class="beat beat-p"><span class="bl">The problem</span>' + md(s.p, true) + '</p>';
    h += '<h1 id="title" tabindex="-1">' + esc(s.t) + '</h1>';
    if (s.m) h += '<p class="beat beat-m"><span class="bl">How it works</span>' + md(s.m, true) + '</p>';
    if (s.c) h += '<p class="beat beat-c">' + md(s.c, true) + '</p>';
    if (sc.kind === 'story') {
      h += (s.x || []).map(function (x, i) { return '<p class="' + (s.big ? 'stmt' : 'lead') + (i ? ' sub' : '') + '">' + md(x, true) + '</p>'; }).join('');
      if (s.olist) h += '<ol class="wk-list">' + s.olist.map(function (x, i) { return '<li data-n="' + (i + 1) + '"><span class="wk-n">' + (i + 1) + '</span>' + md(x, true) + '</li>'; }).join('') + '</ol>';
      if (s.list) h += '<ul class="' + (s.big ? 'stmt-list' : 'perks') + '">' + s.list.map(function (x) { return '<li>' + md(x, true) + '</li>'; }).join('') + '</ul>';
      if (s.checks) h += checklist(s.checks);
      if (s.cta) h += '<p class="cta"><a class="cta-b" href="' + esc(s.cta.href) + '">' + esc(s.cta.text) + '</a></p>';
      if (s.deeper) h += deeperLinks(s.deeper);
    } else {
      h += opening(sc);
      if (s.lead) h += '<p class="lead">' + md(s.lead, true) + '</p>';
      h += s.blocks.map(block).join('');
      if (sc.i === sc.n - 1) h += deeperLinks(childViews(sc.view));
    }
    h += '</div>';
    if (hasFig) h += '<figure class="fig"><div class="fig-host" data-fig="' + esc(s.fig) + '"></div>' + (s.cap && sc.kind === 'view' ? '<figcaption>' + md(s.cap) + '</figcaption>' : '') + '<p class="fig-hint" hidden>&#8596;</p></figure>';
    h += '</section>';
    sheet.innerHTML = h;
    var host = sheet.querySelector('.fig-host');
    if (host && D[s.fig]) {
      try { D[s.fig](host, { page: sc }); }
      catch (e) { host.innerHTML = '<p class="readout">This figure could not be drawn.</p>'; if (window.console) console.error(e); }
    }
    updateHint();
    chrome(sc);
    document.title = s.t + ' · Sumi';
  }
  function updateHint() {
    var f = sheet.querySelector('figure.fig'); if (!f) return;
    var scx = f.querySelector('.dg-scroll'), hint = f.querySelector('.fig-hint');
    if (hint) hint.hidden = !(scx && scx.scrollWidth > scx.clientWidth + 4);
  }

  /* ---------- the header path, the menu and the two controls ---------- */
  function trail(sc) {
    var c = concepts[sc.concept], sec = sections[c.section];
    if (sec.hidden) return '';
    var firstOfSec = G.concepts.filter(function (x) { return x.section === sec.id; })[0];
    var parts = [{ t: sec.name, sc: firstOfConcept(firstOfSec.id) }, { t: c.name, sc: firstOfConcept(c.id) }];
    if (sc.kind === 'view') {
      var m = meta[sc.view];
      if (m.parent) parts.push({ t: meta[m.parent].name, sc: chains['v:' + m.parent][0] });
      parts.push({ t: m.name, sc: chains['v:' + sc.view][0] });
    }
    return parts.map(function (p, i) {
      var last = i === parts.length - 1;
      return (i ? '<span class="sep" aria-hidden="true">›</span>' : '') + (last ? '<span class="here">' + esc(p.t) + '</span>' : '<a href="' + p.sc.route + '" data-go="' + p.sc.key + '">' + esc(p.t) + '</a>');
    }).join('');
  }
  function chrome(sc) {
    $('#trail').innerHTML = trail(sc);
    markSecs();
    var ch = chains[sc.chain];
    $('#pieces').innerHTML = ch.length > 1 ? ch.map(function (x) { return '<a class="pc' + (x === sc ? ' on' : '') + '" href="' + x.route + '" data-go="' + x.key + '" aria-label="' + esc(x.s.t) + '" title="' + esc(x.s.t) + '"></a>'; }).join('') : '';
    var f = forward(sc), b = backward(sc);
    var fw = $('#fwd'), bk = $('#back');
    fw.hidden = !f; bk.hidden = !b;
    if (f) { fw.setAttribute('href', f.route); fw.setAttribute('data-go', f.key); $('#fwd-t').textContent = f.s.t; fw.setAttribute('aria-label', 'Next: ' + f.s.t); }
    if (b) { bk.setAttribute('href', b.route); bk.setAttribute('data-go', b.key); bk.setAttribute('aria-label', 'Back: ' + b.s.t); bk.title = b.s.t; }
  }
  function buildMenu() {
    var h = '';
    G.sections.forEach(function (sec) {
      if (sec.hidden) return;
      h += '<section class="mn-sec"><h2>' + esc(sec.name) + '</h2><ol>';
      G.concepts.filter(function (c) { return c.section === sec.id; }).forEach(function (c) {
        var f = firstOfConcept(c.id);
        h += '<li><a class="mn-c" href="' + f.route + '" data-go="' + f.key + '">' + esc(c.name) + '</a>';
        var vs = (c.views || []).filter(function (v) { return chains['v:' + v]; });
        if (vs.length) h += '<ul>' + vs.map(function (v) { var t = chains['v:' + v][0]; return '<li><a href="' + t.route + '" data-go="' + t.key + '">' + esc(meta[v].name) + '</a></li>'; }).join('') + '</ul>';
        h += '</li>';
      });
      h += '</ol></section>';
    });
    $('#menu-list').innerHTML = h;
  }
  /* ---------- the sections in the header, each with a panel of its concepts and views ---------- */
  function buildSecs() {
    $('#secs').innerHTML = G.sections.filter(function (sec) { return !sec.hidden; }).map(function (sec) {
      return '<button type="button" class="sec" data-sec="' + sec.id + '" aria-expanded="false" aria-controls="panel">' + esc(sec.name) + '</button>';
    }).join('') + '<a class="sec-link" href="demo/">The demo</a>';
    var f = story[0];
    $('#word').setAttribute('href', f.route); $('#word').setAttribute('data-go', f.key);
  }
  var openSec = null, hoverT = null;
  function panelHtml(secId) {
    return '<div class="panel-in">' + G.concepts.filter(function (c) { return c.section === secId; }).map(function (c) {
      var f = firstOfConcept(c.id), cur = state.cur && state.cur.concept === c.id;
      var vs = (c.views || []).filter(function (v) { return chains['v:' + v]; });
      return '<div class="pn-c"><a class="pn-t' + (cur && state.cur.kind === 'story' ? ' cur' : (cur ? ' in' : '')) + '" href="' + f.route + '" data-go="' + f.key + '">' + esc(c.name) + '</a>' +
        (vs.length ? '<ul>' + vs.map(function (v) {
          var t = chains['v:' + v][0], here = state.cur && state.cur.kind === 'view' && (state.cur.view === v || (meta[state.cur.view] && meta[state.cur.view].parent === v));
          return '<li><a class="' + (here ? 'cur' : '') + '" href="' + t.route + '" data-go="' + t.key + '">' + esc(meta[v].name) + '</a></li>';
        }).join('') + '</ul>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function showPanel(secId) {
    var p = $('#panel');
    openSec = secId;
    var btns = document.querySelectorAll('#secs .sec');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-expanded', btns[i].getAttribute('data-sec') === secId ? 'true' : 'false');
    if (!secId) { p.hidden = true; p.innerHTML = ''; return; }
    p.innerHTML = panelHtml(secId);
    p.hidden = false;
  }
  function markSecs() {
    var c = state.cur && concepts[state.cur.concept];
    var btns = document.querySelectorAll('#secs .sec');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', !!c && btns[i].getAttribute('data-sec') === c.section);
  }

  function openMenu(on) {
    var m = $('#menu');
    m.hidden = !on;
    document.documentElement.classList.toggle('mn-open', on);
    $('#menuBtn').setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) {
      var links = m.querySelectorAll('[data-go]'), curKey = state.cur && state.cur.key;
      for (var i = 0; i < links.length; i++) {
        var t = byKey[links[i].getAttribute('data-go')];
        links[i].classList.toggle('cur', !!t && !!state.cur && (t.concept === state.cur.concept) && (t.kind === 'story' ? state.cur.kind === 'story' : t.view === state.cur.view || meta[state.cur.view] && meta[state.cur.view].parent === t.view));
      }
      var c = m.querySelector('a.cur') || m.querySelector('a');
      if (c) c.focus();
    }
  }

  /* ---------- definitions in place ---------- */
  var peek = null;
  function closePeek() { if (!peek) return; peek.a.removeAttribute('aria-expanded'); if (peek.el.parentNode) peek.el.parentNode.removeChild(peek.el); peek = null; }
  function openPeek(a, title, text, target) {
    if (peek && peek.a === a) { closePeek(); return; }
    closePeek();
    var el = document.createElement('span');
    el.className = 'peek';
    el.setAttribute('role', 'note');
    el.innerHTML = '<b>' + esc(title) + '</b> ' + md(text) + (target ? ' <a class="peek-go" href="' + target.route + '" data-go="' + target.key + '">' + esc(target.s.t) + ' &rarr;</a>' : '');
    (a.closest('p, li, td') || a.parentNode).appendChild(el);
    a.setAttribute('aria-expanded', 'true');
    peek = { el: el, a: a };
  }

  /* ---------- moving ---------- */
  var byKey = {};
  screens.forEach(function (s) { byKey[s.key] = s; });
  var state = { cur: null };
  function go(key, o) {
    o = o || {};
    var sc = byKey[key] || story[0];
    closePeek(); openMenu(false); showPanel(null);
    var from = state.cur, dir = o.dir || '';
    if (!dir && from && from !== sc) dir = (from.chain === sc.chain ? sc.i > from.i : screens.indexOf(sc) > screens.indexOf(from)) ? 'right' : 'left';
    state.cur = sc;
    seen[sc.key] = 1; save();
    if (!o.fromHash && location.hash !== sc.route) { try { location.hash = sc.route; } catch (e) { /* convenience */ } }
    render(sc, o.first ? '' : dir);
    if (!o.first) { window.scrollTo(0, 0); var t = $('#title'); if (t) { try { t.focus({ preventScroll: true }); } catch (e) { /* old browsers */ } } }
  }
  function next() { var f = forward(state.cur); if (f) go(f.key, { dir: 'right' }); }
  function prev() { var b = backward(state.cur); if (b) go(b.key, { dir: 'left' }); }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#menuBtn')) {
      showPanel(null);
      // On a wide screen the sections are in the header, so the seal goes to the front screen.
      // On a narrow screen the sections fold into the seal, so it opens the menu.
      if ($('#menu').hidden && window.matchMedia && window.matchMedia('(min-width: 861px)').matches) { go(story[0].key, { dir: 'left' }); return; }
      openMenu($('#menu').hidden); return;
    }
    var sb = t.closest('#secs .sec');
    if (sb) {
      // A click on a section goes to the first screen of that section.
      // The panel with its concepts opens on hover, or by the seal's menu.
      var id = sb.getAttribute('data-sec');
      var firstC = G.concepts.filter(function (c) { return c.section === id; })[0];
      showPanel(null);
      if (firstC) { var fs = firstOfConcept(firstC.id); if (fs) go(fs.key, { dir: 'right' }); }
      return;
    }
    if (openSec && !t.closest('#panel')) showPanel(null);
    if (t.closest('#menuClose')) { openMenu(false); $('#menuBtn').focus(); return; }
    var gl = t.closest('a[data-gloss]');
    if (gl) { e.preventDefault(); var tm = terms[gl.getAttribute('data-gloss')]; openPeek(gl, tm.name + '.', tm.def, resolve(tm.page)); met[tm.k] = 1; save(); gl.classList.add('met'); return; }
    var pp = t.closest('a[data-peekscreen]');
    if (pp) { e.preventDefault(); var q = byKey[pp.getAttribute('data-peekscreen')]; openPeek(pp, q.s.t + '.', q.kind === 'story' ? (q.s.m || (q.s.x || []).join(' ')) : pages[q.view].gist, q); return; }
    var g = t.closest('[data-go]');
    if (g) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      go(g.getAttribute('data-go'), { dir: g.id === 'back' ? 'left' : (g.id === 'fwd' ? 'right' : '') });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target, menuOpen = !$('#menu').hidden;
    if (e.key === 'Escape') {
      if (peek) { var a = peek.a; closePeek(); a.focus(); return; }
      if (openSec) { var b0 = document.querySelector('#secs .sec[data-sec="' + openSec + '"]'); showPanel(null); if (b0) b0.focus(); return; }
      openMenu(!menuOpen); return;
    }
    if (menuOpen || openSec) return;
    if (t && t.closest && (t.closest('.play, .fig input, .fig button') || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName))) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !(t.closest && t.closest('a, button, summary')))) { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
  });
  var tx = null;
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || (e.target.closest && e.target.closest('.dg-scroll, .tbl, input'))) { tx = null; return; }
    tx = [e.touches[0].clientX, e.touches[0].clientY];
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!tx) return;
    var dx = e.changedTouches[0].clientX - tx[0], dy = e.changedTouches[0].clientY - tx[1];
    tx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.6 * Math.abs(dy)) { if (dx < 0) next(); else prev(); }
  }, { passive: true });
  window.addEventListener('hashchange', function () {
    var sc = byRoute[location.hash];
    if (sc && sc !== state.cur) go(sc.key, { fromHash: true });
  });
  window.addEventListener('resize', function () { clearTimeout(window.__sumiRz); window.__sumiRz = setTimeout(updateHint, 150); });

  buildMenu();
  buildSecs();
  // A short hover opens a panel on a desktop with a mouse.
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $('#secs').addEventListener('mouseover', function (e) {
      var b = e.target.closest && e.target.closest('.sec'); if (!b) return;
      clearTimeout(hoverT); hoverT = setTimeout(function () { showPanel(b.getAttribute('data-sec')); }, 220);
    });
    $('#secs').addEventListener('mouseout', function () { clearTimeout(hoverT); });
    document.querySelector('.bar').addEventListener('mouseleave', function (e) {
      clearTimeout(hoverT);
      hoverT = setTimeout(function () { if (openSec && !document.querySelector('#panel:hover') && !document.querySelector('.bar:hover')) showPanel(null); }, 350);
    });
    $('#panel').addEventListener('mouseleave', function () { clearTimeout(hoverT); hoverT = setTimeout(function () { if (!document.querySelector('.bar:hover') && !document.querySelector('#panel:hover')) showPanel(null); }, 350); });
  }
  var start = byRoute[location.hash] || story[0];
  go(start.key, { first: true, fromHash: true });
  if (!byRoute[location.hash]) { try { history.replaceState(null, '', start.route); } catch (e) { /* file pages */ } }

  window.SUMI_APP = { openMenu: openMenu, showPanel: showPanel, go: go, next: next, prev: prev, screens: screens, story: story, chains: chains, state: state, forward: forward, backward: backward, byKey: byKey, resolve: resolve, trail: trail };
})();
