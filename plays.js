/* Sumi: the living figures. A figure starts empty and builds up one element at a time: it names
   each part, then shows what moves between the parts. It plays by itself when its screen opens and
   ends on the full picture. A click (or Enter) pauses it, resumes it, or plays it again at the end.
   The words of each step appear under the stage, below the element that the step is about.
   With prefers-reduced-motion, the figure shows its full picture at once. No library is used. */
(function () {
  'use strict';
  var W = window.SUMI_DRAW, D = window.SUMI_DIAGRAMS;
  if (!W || !D) return;
  var box = W.box, arrow = W.arrow, seg = W.seg, lab = W.lab, esc = W.esc, rect = W.rect;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------------------------------------------------- tokens */
  function tw(t) { return Math.max(40, Math.round(String(t.txt || '').length * 6.6 + 18)); }
  function shape(t) {
    var w;
    switch (t.k) {
      case 'ballot': return '<rect x="-9" y="-7" width="18" height="14" rx="2"/><circle cx="4" cy="2" r="2.6" class="tk-seal"/>';
      case 'piece': return '<circle r="5"/>';
      case 'root': return '<rect x="-7" y="-7" width="14" height="14" rx="1.5"/>';
      case 'sum': return '<circle r="8"/>';
      case 'key': return '<circle r="6"/><circle r="2" class="tk-hole"/>';
      case 'note': return '<circle r="7"/>';
      case 'pill': case 'ct': case 'bad':
        w = tw(t);
        return '<rect x="' + (-w / 2) + '" y="-11" width="' + w + '" height="22" rx="11"/><text class="tk-t" x="0" y="4" text-anchor="middle">' + esc(t.txt) + '</text>';
      default: return '<circle r="6"/>';
    }
  }
  function wrap(s, n) {
    var words = String(s).split(' '), lines = [], cur = '';
    words.forEach(function (w) { if ((cur + ' ' + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur);
    return lines;
  }

  /* ---------------------------------------------------------- the player */
  function player(host, sp) {
    var steps = sp.steps, n = steps.length, k = 0, playing = false, timer = null, raf = null, ended = false;
    var toks = sp.tokens || {}, ids = Object.keys(toks);
    var hasCap = steps.some(function (s) { return !!s.cap; });
    var band = sp.band === undefined ? (hasCap ? 58 : 0) : sp.band;
    var tokSvg = ids.map(function (id) {
      var t = toks[id];
      return '<g class="tok tk-' + t.k + (t.on ? '' : ' pl-hid') + '" data-tok="' + id + '" transform="translate(' + t.x + ' ' + t.y + ')">' + shape(t) + '</g>';
    }).join('');
    var capSvg = '<g class="pl-capg" aria-hidden="true"></g>';
    var inner;
    if (sp.html) {
      var tmp = document.createElement('div');
      tmp.innerHTML = sp.html;
      var s0 = tmp.querySelector('svg');
      var vb = s0.getAttribute('viewBox').split(/\s+/).map(Number);
      sp.w = vb[2]; sp.h = vb[3];
      s0.setAttribute('viewBox', '0 0 ' + sp.w + ' ' + (sp.h + band));
      s0.insertAdjacentHTML('beforeend', '<g class="toks">' + tokSvg + '</g>' + capSvg);
      inner = tmp.innerHTML;
    } else {
      inner = W.svg(sp.w, sp.h + band, sp.label, sp.scene + '<g class="toks">' + tokSvg + '</g>' + capSvg);
    }
    var arrowSvg = function (d) { return '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    host.innerHTML = '<div class="play" tabindex="0" role="button" aria-label="' + esc((sp.label || 'Figure') + ' Select to pause or to play again.') + '">' + inner +
      '<div class="pl-steps"><button type="button" class="pl-st" data-st="prev" aria-label="Previous step">' + arrowSvg('M12 5 7 10l5 5') + '</button>' +
      '<button type="button" class="pl-st" data-st="next" aria-label="Next step">' + arrowSvg('M8 5l5 5-5 5') + '</button></div>' +
      '<p class="pl-live" aria-live="polite"></p></div>';
    var wrapEl = host.querySelector('.play');
    var root = wrapEl.querySelector('svg');
    var capG = root.querySelector('.pl-capg');
    var tokEl = {};
    ids.forEach(function (id) { tokEl[id] = root.querySelector('[data-tok="' + id + '"]'); });

    var states = [], cur = {};
    ids.forEach(function (id) { cur[id] = { x: toks[id].x, y: toks[id].y, vis: !!toks[id].on }; });
    states[0] = JSON.parse(JSON.stringify(cur));
    for (var s = 1; s <= n; s++) {
      var st = steps[s - 1];
      (st.show || []).forEach(function (id) { cur[id].vis = true; });
      (st.moves || []).forEach(function (m) { var p = m.p[m.p.length - 1]; cur[m.t].x = p[0]; cur[m.t].y = p[1]; cur[m.t].vis = true; });
      (st.hide || []).forEach(function (id) { cur[id].vis = false; });
      states[s] = JSON.parse(JSON.stringify(cur));
    }
    var sceneEls = root.querySelectorAll('[data-in],[data-out],[data-on]');
    var keyEls = root.querySelectorAll('[data-k]');

    function place(id, x, y, vis) {
      var g = tokEl[id];
      g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
      g.classList.toggle('pl-hid', !vis);
    }
    function caption() {
      var st = k ? steps[k - 1] : null, txt = st ? st.cap || '' : (sp.intro || '');
      var maxc = Math.floor(sp.w / 7.4);
      var lines = txt ? wrap(txt, maxc) : [];
      var widest = lines.reduce(function (m, l) { return Math.max(m, l.length); }, 0) * 3.55;
      var x = st && st.at !== undefined ? st.at : sp.w / 2;
      x = Math.max(widest + 8, Math.min(sp.w - widest - 8, x));
      capG.innerHTML = lines.map(function (l, i) {
        return '<text class="pl-cap" x="' + x.toFixed(0) + '" y="' + (sp.h + 22 + i * 18) + '" text-anchor="middle">' + esc(l) + '</text>';
      }).join('');
      capG.classList.remove('pl-fresh');
      void capG.getBoundingClientRect();
      capG.classList.add('pl-fresh');
      wrapEl.querySelector('.pl-live').textContent = txt;
    }
    function setScene() {
      var i, e;
      for (i = 0; i < sceneEls.length; i++) {
        e = sceneEls[i];
        var a = e.getAttribute('data-in'), b = e.getAttribute('data-out'), o = e.getAttribute('data-on');
        e.classList.toggle('pl-hid', (a !== null && k < +a) || (b !== null && k >= +b));
        if (o !== null) e.classList.toggle('pl-on', (' ' + o + ' ').indexOf(' ' + k + ' ') >= 0);
      }
      var focus = k && !ended ? (steps[k - 1].focus || null) : null;
      for (i = 0; i < keyEls.length; i++) {
        e = keyEls[i];
        e.classList.toggle('pl-dim', !!focus && focus.indexOf(e.getAttribute('data-k')) < 0);
      }
    }
    function along(p, f) {
      if (p.length === 1) return p[0];
      var L = 0, sl = [], i;
      for (i = 1; i < p.length; i++) { var d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); sl.push(d); L += d; }
      var want = f * L;
      for (i = 1; i < p.length; i++) {
        if (want <= sl[i - 1] || i === p.length - 1) {
          var g = sl[i - 1] ? Math.min(1, want / sl[i - 1]) : 1;
          return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * g, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * g];
        }
        want -= sl[i - 1];
      }
      return p[p.length - 1];
    }
    function show(kk, animate, done) {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      var from = k;
      k = kk;
      ended = false;
      wrapEl.classList.remove('pl-done');
      setScene();
      caption();
      wrapEl.querySelector('[data-st="prev"]').disabled = k <= 1;
      wrapEl.querySelector('[data-st="next"]').disabled = k >= n;
      if (sp.onStep) sp.onStep(root, k);
      var fin = states[k];
      if (!animate || reduce || k === 0 || kk !== from + 1 || !window.requestAnimationFrame) {
        ids.forEach(function (id) { place(id, fin[id].x, fin[id].y, fin[id].vis); });
        if (done) done();
        return;
      }
      var st = steps[k - 1], moves = st.moves || [], prev = states[k - 1], moving = {};
      moves.forEach(function (m) { moving[m.t] = m; });
      ids.forEach(function (id) {
        if (moving[id]) { var p0 = moving[id].p[0]; place(id, p0[0], p0[1], prev[id].vis || !(moving[id].d > 0)); }
        else place(id, fin[id].x, fin[id].y, (st.hide || []).indexOf(id) >= 0 ? true : fin[id].vis);
      });
      var dur = st.dur || sp.dur || 420, t0 = null, last = 0;
      moves.forEach(function (m) { last = Math.max(last, (m.d || 0) + dur); });
      function frame(ts) {
        if (!document.body.contains(host)) return;
        if (t0 === null) t0 = ts;
        var t = ts - t0;
        moves.forEach(function (m) {
          var f = Math.max(0, Math.min(1, (t - (m.d || 0)) / dur));
          if (f <= 0) return;
          var e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
          var q = along(m.p, e);
          place(m.t, q[0], q[1], true);
        });
        if (t < last) { raf = requestAnimationFrame(frame); return; }
        raf = null;
        ids.forEach(function (id) { place(id, fin[id].x, fin[id].y, fin[id].vis); });
        if (done) done();
      }
      raf = requestAnimationFrame(frame);
    }
    // Segmenting: each step stays long enough to read its words, longer for a new idea.
    function holdFor(st) {
      if (st.ms) return st.ms;
      var words = String(st.cap || '').split(' ').length;
      return Math.max(700, Math.min(1800, 400 + words * 70)) + (st.moves && st.moves.length ? 150 : 0);
    }
    function finish() {
      playing = false; ended = true;
      setScene();
      wrapEl.classList.add('pl-done');
      wrapEl.setAttribute('title', 'Select to play again');
    }
    function tick() {
      if (!playing || !document.body.contains(host)) { playing = false; return; }
      if (k >= n) { finish(); return; }
      show(k + 1, true, function () { timer = setTimeout(tick, holdFor(steps[k - 1])); });
    }
    function play() {
      playing = true; ended = false;
      wrapEl.classList.remove('pl-paused');
      wrapEl.setAttribute('title', 'Select to pause');
      timer = setTimeout(tick, k === 0 ? 200 : 80);
    }
    function pause() {
      playing = false; clearTimeout(timer); timer = null;
      wrapEl.classList.add('pl-paused');
      wrapEl.setAttribute('title', 'Select to continue');
    }
    function toggle() {
      if (ended || (k >= n && !playing)) { show(0, false); play(); return; }
      if (playing) pause(); else play();
    }
    wrapEl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-st]');
      if (b) {
        e.stopPropagation();
        pause();
        var j = b.getAttribute('data-st') === 'next' ? Math.min(n, k + 1) : Math.max(1, k - 1);
        // A step arrow always plays the movement of the step that it shows:
        // start from the state before that step, then animate into it.
        if (k !== j - 1) show(j - 1, false);
        show(j, true);
        if (j >= n) { ended = false; }
        return;
      }
      if (e.target.closest && e.target.closest('a, button, input')) return;
      toggle();
    });
    wrapEl.addEventListener('keydown', function (e) {
      if (e.target.closest && e.target.closest('[data-st]')) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
    if (reduce) { show(n, false); finish(); }
    else { show(0, false); play(); }
    host.__player = { n: n, show: function (j) { pause(); show(j, false); }, toggle: toggle, state: function () { return { k: k, playing: playing, ended: ended }; }, finish: function () { pause(); show(n, false); finish(); } };
    return host.__player;
  }

  window.SUMI_STEPPER = function (host, drawing, steps, intro) {
    var tmp = document.createElement('div');
    tmp.innerHTML = drawing;
    var els = tmp.querySelectorAll('[data-step]');
    for (var i = 0; i < els.length; i++) { var s = els[i].getAttribute('data-step'); els[i].setAttribute('data-in', s); els[i].setAttribute('data-k', 's' + s); }
    return player(host, { html: tmp.innerHTML, steps: steps.map(function (c, j) { return { cap: c, focus: ['s' + (j + 1)] }; }), intro: intro, label: intro });
  };
  window.SUMI_PLAYER = player;

  function K(k, inStep, inner) { return '<g data-k="' + k + '"' + (inStep !== null ? ' data-in="' + inStep + '"' : '') + '>' + inner + '</g>'; }
  function mark(x, y, t, step, k) {
    return '<g class="wk" data-in="' + step + '"' + (k ? ' data-k="' + k + '"' : '') + '><circle cx="' + x + '" cy="' + y + '" r="11"/><text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle">' + t + '</text></g>';
  }
  function check(x, y, step, bad) {
    return '<path class="' + (bad ? 'cross' : 'check') + '" data-in="' + step + '" d="' + (bad ? 'M' + (x - 7) + ' ' + (y - 7) + 'l14 14M' + (x + 7) + ' ' + (y - 7) + 'l-14 14' : 'M' + (x - 8) + ' ' + y + 'l6 6 12-12') + '"/>';
  }

  /* ---------------------------------------------------------- the front screen: the whole system in one picture */
  D.frontPlay = function (host) {
    var s = '';
    s += K('wallet', 1, box(16, 96, 100, 50, 'Wallet', 'one ballot'));
    s += K('net', 2, '<rect class="zone" x="140" y="6" width="210" height="190" rx="6"/>' +
      [0, 1, 2, 3, 4].map(function (i) { return box(160, 14 + i * 36, 170, 30, i > 2 ? 'Clerk with a key' : 'Clerk', '', i > 2 ? 'dash' : ''); }).join(''));
    s += K('zc', 3, box(140, 232, 300, 40, 'Zcash', 'the public record of the vote'));
    // Each trustee stands alone: no frame joins them.
    s += K('tr', 4, ['1', '2', 'N'].map(function (k, i) { return box(462, 14 + i * 46, 116, 32, 'Trustee ' + k); }).join(''));
    s += K('res', 5, box(465, 190, 110, 40, 'Result', '', 'ink'));
    s += K('ver', 6, check(478, 254, 6, false) + lab(494, 259, 'anyone verifies it', 'good'));
    // The flow: the wallet to the nodes, between the nodes, the clerks to Zcash, the trustees fetch, the trustees to the result.
    s += K('net', 2, [29, 65, 101].map(function (y) { return arrow(116, 121, 158, y, 'soft'); }).join(''));
    s += K('zc', 3, seg(330, 137, 372, 137, 'rule ink') + seg(330, 173, 372, 173, 'rule ink') + arrow(372, 137, 372, 230, 'soft'));
    s += K('tr', 4, [30, 76, 122].map(function (y, i) { return arrow(460, y, 332, [29, 65, 101][i], 'soft'); }).join('') + lab(384, 158, 'each trustee connects', '', 'start'));
    s += K('res', 5, arrow(520, 140, 520, 188, 'soft'));
    var T = {
      b0: { k: 'ballot', x: 124, y: 108 },
      b1: { k: 'ballot', x: 124, y: 108 }, b2: { k: 'ballot', x: 124, y: 132 }, b3: { k: 'ballot', x: 150, y: 29 }, b4: { k: 'ballot', x: 150, y: 101 }, b5: { k: 'ballot', x: 150, y: 101 },
      r0: { k: 'root', x: 342, y: 137 }, r1: { k: 'root', x: 342, y: 173 }, r2: { k: 'root', x: 342, y: 137 },
      s0: { k: 'sum', x: 392, y: 30 }, s1: { k: 'sum', x: 392, y: 76 }, s2: { k: 'sum', x: 392, y: 122 },
      t0: { k: 'sum', x: 520, y: 148 }
    };
    player(host, {
      w: 600, h: 280, label: 'The whole system: a wallet makes one encrypted ballot; many clerks take it; a 32-byte hash of the ballots goes on Zcash; each trustee, alone, decrypts only a sum; anyone computes the result and verifies each step.',
      scene: s, tokens: T,
      steps: [
        { cap: 'A wallet makes one encrypted ballot, which itself proves the right to vote.', at: 120, focus: ['wallet'], show: ['b0'] },
        { cap: 'The wallet sends it to several clerks, so no single party can keep it out.', at: 245, focus: ['wallet', 'net'], hide: ['b0'],
          moves: [{ t: 'b1', p: [[124, 108], [150, 29]] }, { t: 'b2', p: [[124, 132], [150, 101]] }, { t: 'b3', p: [[150, 29], [150, 65]], d: 300 }, { t: 'b4', p: [[150, 101], [150, 137]], d: 300 }, { t: 'b5', p: [[150, 101], [150, 173]], d: 360 }] },
        { cap: 'Clerks with a Zcash key get the ballots from other clerks and post a 32-byte hash of each batch.', at: 290, focus: ['net', 'zc'],
          moves: [{ t: 'r0', p: [[342, 137], [380, 137], [380, 220]] }, { t: 'r1', p: [[342, 173], [400, 173], [400, 220]], d: 60 }, { t: 'r2', p: [[342, 137], [420, 137], [420, 220]], d: 120 }] },
        { cap: 'Each trustee decrypts only its total, a share of the sum over all ballots, and never a single vote.', at: 470, focus: ['tr', 'zc'], hide: ['r0', 'r1', 'r2'],
          moves: [{ t: 's0', p: [[392, 30], [452, 30]] }, { t: 's1', p: [[392, 76], [452, 76]], d: 60 }, { t: 's2', p: [[392, 122], [452, 122]], d: 120 }] },
        { cap: 'Anyone combines the published totals of the trustees into the result.', at: 470, focus: ['tr', 'res'], moves: [{ t: 't0', p: [[520, 148], [520, 180]] }] },
        { cap: 'Each step comes with a proof, so anyone can verify the result.', at: 470, focus: ['res', 'ver'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the vote of today: parts, then the four moves */
  function todayBase(build) {
    var s = '', i = function (n) { return build ? n : null; };
    s += K('wallet', i(1), box(20, 118, 120, 50, 'Wallet', 'of the voter'));
    s += K('servers', i(2), box(230, 214, 160, 56, 'Submission servers', 'ten servers'));
    s += K('chain', i(3), box(230, 24, 160, 56, 'Vote chain', 'a separate chain'));
    s += K('keys', i(4), box(460, 24, 120, 56, 'Key holders', 'one shared key'));
    s += K('result', i(8), box(460, 214, 120, 56, 'Result', '', 'ink'));
    s += K('chain', i(5), arrow(140, 132, 230, 66, 'soft'));
    s += K('servers', i(6), arrow(140, 156, 230, 232, 'soft'));
    s += K('servers', i(7), arrow(310, 214, 310, 80, 'soft'));
    s += K('keys', i(8), arrow(390, 52, 460, 52, 'soft'));
    s += K('result', i(8), arrow(520, 80, 520, 214, 'soft'));
    return s;
  }
  D.todayPlay = function (host) {
    player(host, {
      w: 600, h: 290, label: 'The vote of today: a wallet, ten submission servers, a vote chain and key holders, then the four moves.',
      scene: todayBase(true),
      tokens: { reg: { k: 'ballot', x: 152, y: 126 }, p1: { k: 'piece', x: 150, y: 160 }, p2: { k: 'piece', x: 150, y: 164 }, p3: { k: 'piece', x: 150, y: 168 }, sum: { k: 'sum', x: 398, y: 94 } },
      steps: [
        { cap: 'The voter starts with a wallet.', at: 80, focus: ['wallet'] },
        { cap: 'Ten submission servers, run by the committee, receive the votes.', at: 310, focus: ['servers'] },
        { cap: 'A separate vote chain is the only record of the votes.', at: 310, focus: ['chain'] },
        { cap: 'The same ten organisations share the one key that decrypts the result.', at: 520, focus: ['keys'] },
        { cap: 'First, the wallet proves on the vote chain that it holds unspent notes.', at: 200, focus: ['wallet', 'chain'], moves: [{ t: 'reg', p: [[152, 126], [216, 76]] }] },
        { cap: 'Then it sends the choice in clear text and its weight in 16 encrypted pieces.', at: 200, focus: ['wallet', 'servers'], hide: ['reg'],
          moves: [{ t: 'p1', p: [[150, 160], [214, 226]] }, { t: 'p2', p: [[150, 164], [214, 242]], d: 100 }, { t: 'p3', p: [[150, 168], [214, 258]], d: 200 }] },
        { cap: 'The committee, through its servers and its chain, decides which pieces are recorded.', at: 310, focus: ['servers', 'chain'],
          moves: [{ t: 'p1', p: [[214, 226], [292, 200], [292, 100]] }, { t: 'p2', p: [[214, 242], [292, 206], [292, 116]], d: 75 }, { t: 'p3', p: [[214, 258], [292, 212], [292, 132]], d: 150 }] },
        { cap: 'The result exists only when seven of the ten key holders decrypt it together.', at: 480, focus: ['keys', 'result'], hide: ['p1', 'p2', 'p3'],
          moves: [{ t: 'sum', p: [[398, 94], [540, 94], [540, 196]] }] }
      ]
    });
  };
  D.weakPlay = function (host) {
    var s = todayBase(false);
    s += '<path class="wk-zone" data-in="2" data-k="group" d="M222 14H590V90H448V280H222Z"/>';
    s += K('spent', 5, box(20, 216, 120, 50, 'One party', 'spent coins list') + arrow(80, 216, 80, 168, 'soft'));
    s += mark(230, 24, '1', 1, 'chain') + mark(590, 90, '2', 2, 'group') + mark(390, 214, '3', 3, 'servers') + mark(390, 24, '4', 4, 'chain') + mark(140, 216, '5', 5, 'spent') + mark(580, 24, '6', 6, 'keys');
    // No animation: the figure shows every number at once. A pointer on an item of
    // the list beside it lights up the parts of the figure that the item names.
    var focus = [['chain'], ['servers', 'chain', 'keys', 'group'], ['servers'], ['keys', 'chain'], ['spent'], ['keys']];
    host.innerHTML = '<div class="play wk-static">' + W.svg(600, 290, 'The vote of today, with six numbered weak points. Point to an item of the list to see its part.', s) + '</div>';
    var svg = host.querySelector('svg'), sec = host.closest('section') || document;
    var parts = svg.querySelectorAll('[data-k]'), marks = svg.querySelectorAll('.wk');
    function light(n) {
      for (var a = 0; a < parts.length; a++) {
        var on = !n || focus[n - 1].indexOf(parts[a].getAttribute('data-k')) >= 0;
        parts[a].classList.toggle('pl-dim', !on);
      }
      for (var b = 0; b < marks.length; b++) {
        var mine = n && marks[b].textContent === String(n);
        marks[b].classList.toggle('pl-dim', !!n && !mine);
        marks[b].classList.toggle('wk-on', !!mine);
      }
    }
    var li = sec.querySelectorAll('.wk-list li');
    for (var c = 0; c < li.length; c++) (function (item, n) {
      item.addEventListener('mouseenter', function () { item.classList.add('on'); light(n); });
      item.addEventListener('mouseleave', function () { item.classList.remove('on'); light(0); });
      item.addEventListener('focus', function () { item.classList.add('on'); light(n); });
      item.addEventListener('blur', function () { item.classList.remove('on'); light(0); });
      item.tabIndex = 0;
    })(li[c], c + 1);
  };

  /* ---------------------------------------------------------- what we want */
  D.goalsPlay = function (host) {
    var g = [
      ['1. Censorship resistant', 'decentralized', 'Many independent parties pass on ballots.', 'No single one can keep a ballot out.'],
      ['2. Private', '', 'No party sees a choice', 'or a weight.'],
      ['3. Verifiable', '', 'Anyone checks each step,', 'from each ballot to the result.'],
      ['4. Post-quantum', '', 'A vote recorded today stays closed', 'against a quantum computer.'],
      ['5. Modular', '', 'The rule for who may vote can change,', 'and the rest stays the same.']
    ];
    var s = '';
    g.forEach(function (r, i) {
      var y = 16 + i * 66;
      s += K('g' + i, i + 1, box(150, y, 300, 50, r[0], r[1] || '', 'goal'));
    });
    player(host, {
      w: 600, h: 342, band: 0, label: 'Five guarantees: censorship resistant, private, verifiable, post-quantum, modular.',
      scene: s,
      steps: g.map(function (r, i) { return { cap: '', focus: ['g' + i], ms: 800 }; })
    });
  };

  /* ---------------------------------------------------------- the four roles, one by one */
  D.roleWallet = function (host) {
    var s = K('wallet', 1, box(20, 54, 150, 56, 'Wallet', 'of the voter'));
    s += K('relay', 2, arrow(170, 82, 238, 82, 'soft') + box(240, 60, 120, 44, 'Relay', 'Tor or OHTTP', 'dash'));
    s += K('cl', 3, arrow(360, 82, 428, 82, 'soft') + box(430, 54, 150, 56, 'Clerks', 'two or more'));
    player(host, {
      w: 600, h: 160, label: 'The wallet makes one ballot and sends it through a relay to two or more clerks.', scene: s,
      tokens: { b: { k: 'ballot', x: 190, y: 68 } },
      steps: [
        { cap: 'The voter uses only its own wallet, which builds the whole ballot.', at: 275, focus: ['wallet'] },
        { cap: 'The wallet sends the ballot through a relay, such as Tor or an OHTTP relay.', at: 300, focus: ['wallet', 'relay'], show: ['b'], moves: [{ t: 'b', p: [[190, 68], [226, 68]] }] },
        { cap: 'The relay passes it on and hides the IP address of the wallet from the clerks.', at: 400, focus: ['relay', 'cl'], moves: [{ t: 'b', p: [[226, 68], [410, 68]] }] }
      ]
    });
  };
  D.roleBoard = function (host) {
    // The board is Zcash: each record is a Zcash transaction, all parties read the
    // same records in the same order, and nobody can change a past record.
    var X = [70, 200, 330, 460], s = '';
    s += K('zc', 1, lab(300, 28, 'Zcash, the board', 'ink', 'middle') +
      X.map(function (x, i) { return box(x, 44, 100, 62, 'Block', '', 'ink') + (i < 3 ? arrow(x + 100, 75, x + 130, 75, 'soft') : ''); }).join(''));
    s += K('rec', 2, lab(300, 132, 'one hash for each batch of ballots', '', 'middle'));
    s += K('rd', 3, [['Wallet', 70], ['Clerk', 240], ['Trustee', 410]].map(function (r) {
      return box(r[1], 176, 120, 40, r[0]) + arrow(r[1] + 60, 176, r[1] + 60, 144, 'soft');
    }).join(''));
    player(host, {
      w: 600, h: 232, label: 'Zcash is the board: each record is a Zcash transaction, and all parties read the same records in the same order.', scene: s,
      tokens: { r1: { k: 'root', x: 120, y: 90 }, r2: { k: 'root', x: 250, y: 90 }, r3: { k: 'root', x: 380, y: 90 } },
      steps: [
        { cap: 'In Sumi, Zcash is the board.', at: 300, focus: ['zc'] },
        { cap: 'Each record is a Zcash transaction that holds one hash for a batch of ballots.', at: 300, focus: ['zc', 'rec'], show: ['r1', 'r2', 'r3'] },
        { cap: 'Every party reads the same records in the same order, and no party can change them.', at: 300, focus: ['zc', 'rd'] }
      ]
    });
  };
  D.roleClerk = function (host) {
    var s = K('cl', 1, box(200, 54, 150, 56, 'Clerk', 'anyone can run one'));
    s += K('in', 2, arrow(30, 82, 200, 82, 'soft'));
    s += K('chk', 3, check(275, 36, 3));
    s += K('peers', 4, box(470, 14, 110, 40, 'Clerk', '', 'dash') + box(470, 110, 110, 40, 'Clerk', '', 'dash') + arrow(350, 70, 470, 36, 'soft') + arrow(350, 94, 470, 128, 'soft'));
    s += K('zc', 5, arrow(275, 110, 275, 158, 'soft') + box(200, 160, 150, 40, 'Zcash', 'the board') + lab(290, 140, 'with a Zcash key', 'ink'));
    player(host, {
      w: 600, h: 210, label: 'A clerk receives a ballot, checks it and passes it on. A clerk with a Zcash key also posts batch roots on the board.', scene: s,
      tokens: { b: { k: 'ballot', x: 40, y: 68 }, c1: { k: 'ballot', x: 362, y: 58 }, c2: { k: 'ballot', x: 362, y: 106 }, r: { k: 'root', x: 262, y: 128 } },
      steps: [
        { cap: 'Anyone can run a clerk, and no permission is needed.', at: 275, focus: ['cl'] },
        { cap: 'The clerk receives a ballot.', at: 120, focus: ['cl', 'in'], moves: [{ t: 'b', p: [[40, 68], [184, 68]] }] },
        { cap: 'It checks both proofs of the ballot.', at: 275, focus: ['cl', 'chk'] },
        { cap: 'It passes the ballot on to other clerks, so many copies exist.', at: 420, focus: ['cl', 'peers'], moves: [{ t: 'c1', p: [[362, 58], [452, 30]] }, { t: 'c2', p: [[362, 106], [452, 136]], d: 75 }] },
        { cap: 'Started with a Zcash key, a clerk posts batch roots and accepts no connection.', at: 275, focus: ['cl', 'zc'], show: ['r'] }
      ]
    });
  };
  D.roleTrustee = function (host) {
    var s = K('tr', 1, box(260, 40, 150, 56, 'Trustee', 'holds a decryption key'));
    s += K('wall', 3, seg(200, 14, 200, 130, 'rule seal', 'stroke-dasharray="5 4"') + lab(192, 30, 'no voter', 'seal', 'end'));
    player(host, {
      w: 600, h: 150, label: 'A trustee holds its own key and never meets a voter.', scene: s,
      tokens: { key: { k: 'key', x: 430, y: 68 }, b: { k: 'ballot', x: 40, y: 68 } },
      steps: [
        { cap: 'A trustee decrypts only its share of the sum of the ballots, never a single vote.', at: 335, focus: ['tr'] },
        { cap: 'It makes its own key and uses that key for one round only.', at: 420, focus: ['tr'], show: ['key'] },
        { cap: 'No wallet connects to a trustee, so the trustee never learns who voted.', at: 300, focus: ['tr', 'wall'], moves: [{ t: 'b', p: [[40, 68], [180, 68]] }] }
      ]
    });
  };
  D.rolesPlay = function (host) {
    var s = '';
    s += K('wallet', 1, box(16, 120, 100, 50, 'Wallet'));
    s += K('net', 1, '<rect class="zone" x="140" y="10" width="240" height="252" rx="6"/>' +
      [0, 1, 2, 3, 4].map(function (i) { return box(190, 24 + i * 47, 150, 36, i > 2 ? 'Clerk with a key' : 'Clerk', '', i > 2 ? 'dash' : ''); }).join(''));
    s += K('zc', 1, box(430, 20, 150, 86, 'Zcash'));
    s += K('tr', 1, '<rect class="zone" x="430" y="128" width="150" height="134" rx="6"/>' + ['1', '2', 'N'].map(function (k, i) { return box(446, 140 + i * 40, 118, 30, 'Trustee ' + k); }).join(''));
    var T = {
      b1: { k: 'ballot', x: 124, y: 140 }, b2: { k: 'ballot', x: 124, y: 150 }, b3: { k: 'ballot', x: 172, y: 43 }, b4: { k: 'ballot', x: 172, y: 143 }, b5: { k: 'ballot', x: 172, y: 143 },
      r1: { k: 'root', x: 352, y: 230 }, r2: { k: 'root', x: 352, y: 183 },
      f1: { k: 'ballot', x: 352, y: 42 }, f2: { k: 'ballot', x: 352, y: 89 }, f3: { k: 'ballot', x: 352, y: 136 }
    };
    player(host, {
      w: 600, h: 270, label: 'All the parties together: a ballot goes from the wallet to the clerks. Two clerks with a Zcash key each post a batch root on Zcash. The trustees connect to clerks and get the ballots.',
      scene: s, tokens: T,
      steps: [
        { cap: 'No party both receives ballots from voters and holds a decryption key.', at: 300 },
        { cap: 'The wallet sends the ballot to two or more clerks, so one clerk cannot stop it.', at: 200, focus: ['wallet', 'net'], moves: [{ t: 'b1', p: [[124, 140], [172, 43]] }, { t: 'b2', p: [[124, 150], [172, 143]], d: 75 }] },
        { cap: 'The honest clerks pass the ballot on, so many clerks store a copy.', at: 260, focus: ['net'], moves: [{ t: 'b3', p: [[172, 43], [172, 93]] }, { t: 'b4', p: [[172, 143], [172, 193]] }, { t: 'b5', p: [[172, 143], [172, 237]] }] },
        { cap: 'Two clerks with a Zcash key get the ballot from other clerks, and each posts a batch root.', at: 420, focus: ['net', 'zc'], moves: [{ t: 'r1', p: [[352, 230], [400, 230], [400, 40], [416, 40]] }, { t: 'r2', p: [[352, 183], [388, 183], [388, 70], [416, 70]], d: 120 }] },
        { cap: 'The trustees connect to clerks and get the ballots. No wallet can reach a trustee.', at: 420, focus: ['net', 'tr'], moves: [{ t: 'f1', p: [[352, 42], [410, 42], [410, 155], [432, 155]] }, { t: 'f2', p: [[352, 89], [404, 89], [404, 195], [432, 195]], d: 75 }, { t: 'f3', p: [[352, 136], [396, 136], [396, 235], [432, 235]], d: 150 }] }
      ]
    });
  };

  /* ---------------------------------------------------------- the ballot */
  D.ballotPlay = function (host) {
    var s = '<path class="paper" d="M150 10H428L450 32V286H150Z"/><path class="paper-fold" d="M428 10V32H450"/>';
    s += K('enc', 1, box(170, 40, 260, 70, 'Encrypted vote', 'one part for each trustee', 'r-trustee'));
    s += K('p1', 2, box(170, 124, 125, 64, 'Right to vote', 'a proof'));
    s += K('p2', 3, box(305, 124, 125, 64, 'Valid vote', 'a proof'));
    s += K('tag', 4, box(170, 202, 200, 40, 'Tag', 'one ballot per voter'));
    s += K('seal', 5, '<g class="hanko-st"><rect x="392" y="236" width="40" height="40" rx="4" transform="rotate(-8 412 256)"/><text x="412" y="264" text-anchor="middle" transform="rotate(-8 412 256)">封</text></g>');
    player(host, {
      w: 600, h: 292, label: 'One ballot: the encrypted vote, two proofs, a tag, and a seal.', scene: s,
      steps: [
        { cap: 'The vote is encrypted, so nobody can read it.', at: 300, focus: ['enc'] },
        { cap: 'The authentication proof shows the right to vote and its weight, without a name.', at: 232, focus: ['p1'] },
        { cap: 'The vote proof fails if the vote does not use the weight that the authentication proof shows.', at: 367, focus: ['p2'] },
        { cap: 'Only the first ballot with a given tag counts, so no voter counts twice.', at: 270, focus: ['tag'] },
        { cap: 'The ballot holds no name and no signature, and anyone can check it with public data.', at: 300, focus: ['seal', 'enc', 'p1', 'p2', 'tag'] }
      ]
    });
  };

  /* ---------------------------------------------------------- encryption: votes add without being opened */
  D.encAddPlay = function (host) {
    var s = '';
    s += K('a', 1, box(20, 30, 130, 50, 'Voter A', 'vote: 3', 'r-wallet'));
    s += K('b', 2, box(20, 184, 130, 50, 'Voter B', 'vote: 4', 'r-wallet'));
    s += K('sum', 4, '<g data-out="5">' + lab(300, 168, 'still encrypted', 'ink', 'middle') + '</g>');
    s += K('tr', 5, box(450, 104, 130, 56, 'Trustee', 'decrypts only sums') + lab(515, 184, 'the sum: 7', 'good', 'middle'));
    player(host, {
      w: 600, h: 250, label: 'Two encrypted votes add into one encrypted sum, and the trustee opens only the sum.', scene: s,
      tokens: { ca: { k: 'ct', x: 196, y: 55, txt: 'E(3)' }, cb: { k: 'ct', x: 196, y: 209, txt: 'E(4)' }, cs: { k: 'ct', x: 300, y: 132, txt: 'E(7)' } },
      steps: [
        { cap: 'Voter A encrypts a weight of 3 for one option. Nobody can read it now.', at: 120, focus: ['a'], show: ['ca'] },
        { cap: 'Voter B encrypts a weight of 4 for the same option.', at: 120, focus: ['b'], show: ['cb'] },
        { cap: 'Anyone adds the two encrypted votes without decrypting them.', at: 300, focus: ['a', 'b'], moves: [{ t: 'ca', p: [[196, 55], [300, 106]] }, { t: 'cb', p: [[196, 209], [300, 158]] }] },
        { cap: 'The result is one encrypted sum, E(7), which holds 3 + 4.', at: 300, focus: ['sum'], hide: ['ca', 'cb'], show: ['cs'] },
        { cap: 'The trustees reveal only the sum, 7, and never a single vote.', at: 420, focus: ['tr'], moves: [{ t: 'cs', p: [[300, 132], [414, 132]] }] }
      ]
    });
  };
  D.encCheckPlay = function (host) {
    var s = '';
    s += K('list', 1, box(20, 16, 170, 46, 'Public list', 'fixed by the certificates'));
    s += K('any', 2, box(20, 110, 170, 56, 'Any party', 'adds the ballots itself'));
    s += K('tr', 3, box(420, 110, 160, 56, 'Trustee', 'decrypts its sum') + arrow(310, 138, 420, 138, 'soft'));
    s += K('ok', 3, check(570, 200, 3));
    s += K('no1', 4, check(570, 232, 4, true));
    s += K('no2', 5, check(570, 264, 5, true));
    player(host, {
      w: 600, h: 280, label: 'Anyone recomputes the encrypted sum from the public list. A total with a proof for that sum is accepted. A false total, or the total of another sum, is refused.', scene: s,
      tokens: {
        c3: { k: 'ct', x: 238, y: 39, txt: 'E(3)' }, c4: { k: 'ct', x: 300, y: 39, txt: 'E(4)' }, cs: { k: 'ct', x: 280, y: 138, txt: 'E(7)' },
        ok: { k: 'pill', x: 470, y: 200, txt: '7, proof for E(7)' }, b1: { k: 'bad', x: 470, y: 232, txt: '8, no valid proof' }, b2: { k: 'bad', x: 470, y: 264, txt: '3, a proof for E(3)' }
      },
      steps: [
        { cap: 'The counted ballots are public, and the certificates on Zcash fix their list.', at: 160, focus: ['list'], show: ['c3', 'c4'] },
        { cap: 'Anyone adds them, E(3) + E(4) = E(7), and nobody is trusted for this.', at: 200, focus: ['any'], hide: ['c3', 'c4'], show: ['cs'] },
        { cap: 'The trustee publishes 7 with a proof for E(7), and the proof is accepted.', at: 420, focus: ['tr', 'ok', 'any'], show: ['ok'] },
        { cap: 'A false total, 8, has no valid proof for E(7), so it is refused.', at: 420, focus: ['no1'], show: ['b1'] },
        { cap: 'The total of another sum, E(3), has no proof for E(7), so it is refused.', at: 420, focus: ['no2'], show: ['b2'] }
      ]
    });
  };

  /* ---------------------------------------------------------- post-quantum records */
  D.pqPlay = function (host) {
    var s = '', R = [['Encrypted votes', 'lattice encryption'], ['Proofs', 'hashes'], ['Records on Zcash', 'post-quantum signature']];
    s += K('today', 1, lab(105, 22, 'Today', 'ink', 'middle') + box(20, 34, 170, 50, 'Recorded vote', 'curve encryption', 'dash'));
    s += K('sumi', 2, lab(495, 22, 'Sumi', 'ink', 'middle') + R.map(function (r, i) { return box(400, 34 + i * 60, 190, 50, r[0], r[1]); }).join(''));
    s += K('qc', 3, box(215, 214, 170, 46, 'Quantum computer', 'reads public records', 'ink'));
    s += K('open', 4, arrow(260, 212, 150, 88, 'soft') + lab(105, 106, 'opened', 'seal', 'middle') + check(206, 59, 4, true) +
      arrow(340, 220, 398, 200, 'soft') + R.map(function (r, i) { return check(380, 59 + i * 60, 4); }).join('') + lab(470, 226, 'stay closed', 'good'));
    player(host, {
      w: 600, h: 270, label: 'A quantum computer can break a curve encryption. The lattice encryption, the hash proofs and the post-quantum signatures stay closed.', scene: s,
      steps: [
        { cap: 'Today a vote is recorded with a curve encryption.', at: 300, focus: ['today'] },
        { cap: 'Sumi records a lattice encryption, hash-based proofs and post-quantum signatures.', at: 300, focus: ['sumi'] },
        { cap: 'A quantum computer can read every public record.', at: 300, focus: ['qc', 'today', 'sumi'] },
        { cap: 'It breaks the curve encryption, and the Sumi records stay secret.', at: 300, focus: ['open', 'today', 'sumi', 'qc'] }
      ]
    });
  };

  /* ---------------------------------------------------------- isolated trustees */
  D.isolatedPlay = function (host) {
    var Y = [24, 112, 200], s = '';
    s += K('tr', 1, Y.map(function (y, i) { return box(222, y, 124, 46, 'Trustee ' + ['1', '2', 'N'][i], 'its own key'); }).join(''));
    s += K('gap', 2, check(284, 91, 2, true) + check(284, 179, 2, true) + lab(304, 95, 'no channel', 'seal') + lab(304, 183, 'no channel', 'seal'));
    s += K('net', 3, '<rect class="zone" x="8" y="14" width="168" height="242" rx="6"/>' + lab(92, 32, 'clerks', 'ink', 'middle') +
      [56, 120, 184].map(function (y) { return box(26, y, 132, 40, 'Clerk', '', 'dash'); }).join('') +
      Y.map(function (y, i) { return arrow(220, y + 23, 160, [76, 140, 204][i], 'soft'); }).join('') + lab(194, 104, 'connects', '', 'middle'));
    s += K('dom', 4, Y.map(function (y, i) { return box(384, y, 120, 46, 'Own domain', 'total and proof') + arrow(346, y + 23, 382, y + 23, 'soft'); }).join(''));
    s += K('any', 5, box(526, 112, 66, 46, 'Anyone', 'the result', 'ink') + Y.map(function (y) { return arrow(524, 135, 506, y + 23, 'soft'); }).join(''));
    player(host, {
      w: 600, h: 264, label: 'Each trustee works without the others: it receives the ballots from clerks, accepts no connection, posts its certificate and publishes its total at its own domain.', scene: s,
      tokens: { k0: { k: 'key', x: 238, y: 47 }, k1: { k: 'key', x: 238, y: 135 }, k2: { k: 'key', x: 238, y: 223 } },
      steps: [
        { cap: 'Each trustee makes its own key for the round, without the other trustees.', at: 284, focus: ['tr'], show: ['k0', 'k1', 'k2'] },
        { cap: 'There is no ceremony and no trusted setup, and the trustees exchange no messages.', at: 284, focus: ['tr', 'gap'] },
        { cap: 'Each trustee opens connections to clerks, receives the ballots, and accepts no incoming connection.', at: 300, focus: ['net', 'tr'] },
        { cap: 'Each trustee posts its certificate on Zcash, and publishes its total and a proof at its own web address.', at: 300, focus: ['tr', 'dom'] },
        { cap: 'Anyone fetches enough totals and computes the result.', at: 300, focus: ['dom', 'any'] }
      ]
    });
  };

  /* ---------------------------------------------------------- authentication inside the ballot */
  D.authFlow = function (host) {
    var s = '', redDash = 'style="fill:none;stroke:var(--shu);stroke-width:1;stroke-dasharray:4 3"';
    // Today: two moments on a time axis.
    s += K('t1', 1, lab(10, 52, 'Today', 'ink') + box(70, 26, 170, 44, '1. Register', 'on the vote chain', 'r-old'));
    s += K('t2', 2, arrow(240, 48, 328, 48, 'soft') + lab(284, 40, 'wait', '', 'middle') + box(330, 26, 190, 44, '2. Vote', 'in a second message', 'r-old') +
      '<path class="nofill st-ink" d="M155 76V84H425V76"/>' + lab(290, 98, 'linked in time, and the choice is in clear text', 'seal', 'middle'));
    // The rule between today and Sumi, and the one ballot.
    s += K('rule', 3, seg(4, 112, 596, 112, 'rule seal', 'style="stroke:var(--shu);stroke-width:2"') + lab(10, 132, 'Sumi', 'seal') +
      '<rect class="zone" x="332" y="124" width="262" height="170" rx="6"/>' + lab(342, 140, 'One ballot, sent once', 'ink'));
    s += K('coin', 4, '<g data-out="8">' + box(56, 160, 110, 46, 'Voter secret', 'key of the notes') + arrow(166, 183, 178, 183, 'soft') +
      '<rect x="174" y="146" width="142" height="74" rx="5" ' + redDash + '/>' + box(180, 152, 130, 62, 'Authentication', 'module for coins') + '</g>');
    s += K('pers', 8, box(56, 160, 110, 46, 'Voter secret', 'a forum account', 'dash') + arrow(166, 183, 178, 183, 'soft') +
      '<rect x="174" y="146" width="142" height="74" rx="5" ' + redDash + '/>' + box(180, 152, 130, 62, 'Authentication', 'module for persons', 'dash'));
    s += K('vote', 6, box(470, 184, 118, 44, 'Vote proof', 'reads one value') + arrow(452, 206, 468, 206, 'soft') + seg(529, 228, 529, 238, 'rule ink'));
    s += K('ap', 7, box(342, 240, 112, 44, 'Authentication', 'proof') + seg(245, 220, 245, 262, 'rule ink') + arrow(245, 262, 340, 262, 'soft'));
    player(host, {
      w: 600, h: 300, label: 'Today a voter registers, waits and votes in a second message. In Sumi one ballot holds the right to vote and the vote.', scene: s,
      tokens: {
        tg: { k: 'pill', x: 296, y: 170, txt: 'anonymous tag' }, hw: { k: 'pill', x: 296, y: 200, txt: 'hidden weight' },
        tg2: { k: 'pill', x: 296, y: 170, txt: 'anonymous tag' }, hw2: { k: 'pill', x: 296, y: 200, txt: 'hidden weight' },
        ev: { k: 'pill', x: 529, y: 230, txt: 'encrypted vote' }
      },
      steps: [
        { cap: 'Today the voter first registers on the vote chain.', at: 300, focus: ['t1'] },
        { cap: 'Then a second message, linked in time, sends the choice in clear text.', at: 300, focus: ['t1', 't2'] },
        { cap: 'Sumi replaces both steps with one ballot, sent once.', at: 300, focus: ['rule'] },
        { cap: 'The secret of the voter, for coins the nullifier key of the notes, goes into one module.', at: 300, focus: ['coin'] },
        { cap: 'Only two values leave the module: an anonymous tag and the hidden weight.', at: 300, focus: ['coin', 'rule'],
          moves: [{ t: 'tg', p: [[296, 170], [400, 166]] }, { t: 'hw', p: [[296, 200], [400, 206]], d: 80 }] },
        { cap: 'The vote proof reads only the hidden weight and checks the encrypted vote.', at: 300, focus: ['vote'],
          moves: [{ t: 'ev', p: [[529, 230], [529, 252]] }] },
        { cap: 'One ballot holds the authentication proof, the vote proof and the encrypted vote.', at: 300, focus: ['ap', 'rule', 'vote', 'coin'] },
        { cap: 'A module that proves an account of a person takes its place, and the vote proof does not change.', at: 300, focus: ['pers', 'vote', 'rule'], hide: ['tg', 'hw'],
          moves: [{ t: 'tg2', p: [[296, 170], [400, 166]] }, { t: 'hw2', p: [[296, 200], [400, 206]], d: 80 }] }
      ]
    });
  };

  /* ---------------------------------------------------------- the private query of a coin holder */
  D.pirNeed = function (host) {
    var s = '';
    s += K('w', 1, box(16, 70, 130, 76, 'Wallet', 'three notes'));
    s += K('own', 2, box(16, 176, 130, 46, 'Note paths', 'in its own data', 'good'));
    s += K('srv', 3, box(444, 70, 140, 76, 'Clerk', ['holds the tree of', 'spent nullifiers']));
    s += K('pq', 4, '<rect class="zone" x="176" y="58" width="240" height="100" rx="6"/>' + lab(296, 76, 'private query', 'ink', 'middle') + arrow(146, 108, 442, 108, 'soft'));
    s += K('chk', 5, box(196, 176, 200, 46, 'Checked by the wallet', 'against the round file', 'good') + arrow(296, 158, 296, 174, 'soft'));
    var T = { n1: { k: 'note', x: 56, y: 130 }, n2: { k: 'note', x: 81, y: 130 }, n3: { k: 'note', x: 106, y: 130 },
      q1: { k: 'root', x: 160, y: 108 }, q2: { k: 'root', x: 160, y: 108 }, q3: { k: 'root', x: 160, y: 108 },
      a1: { k: 'piece', x: 430, y: 132 }, a2: { k: 'piece', x: 430, y: 132 }, a3: { k: 'piece', x: 430, y: 132 } };
    player(host, {
      w: 600, h: 232, label: 'A wallet fetches the unspent path of each note with a private query. The server answers and learns no note.', scene: s, tokens: T,
      steps: [
        { cap: 'A coin-holder wallet must prove that each of its notes is unspent.', at: 300, focus: ['w'], show: ['n1', 'n2', 'n3'] },
        { cap: 'The path of each note in the note tree is in its own data.', at: 300, focus: ['w', 'own'] },
        { cap: 'The proof that a note is unspent needs a path that nodes hold.', at: 300, focus: ['srv'] },
        { cap: 'A private query fetches each path. The server does not learn which.', at: 300, focus: ['w', 'pq', 'srv'],
          moves: [{ t: 'q1', p: [[160, 108], [430, 108]] }, { t: 'q2', p: [[160, 108], [420, 108]], d: 80 }, { t: 'q3', p: [[160, 108], [410, 108]], d: 160 }] },
        { cap: 'The wallet checks each path itself, so it trusts no server.', at: 300, focus: ['pq', 'chk'], hide: ['q1', 'q2', 'q3'],
          moves: [{ t: 'a1', p: [[430, 132], [200, 132]] }, { t: 'a2', p: [[430, 132], [220, 132]], d: 80 }, { t: 'a3', p: [[430, 132], [240, 132]], d: 160 }] }
      ]
    });
  };
  D.pirPad = function (host) {
    var rows = [[3, 8, 24], [11, 16, 74], [70, 128, 124]], s = '';
    rows.forEach(function (r, i) {
      var cells = '';
      for (var j = 0; j < r[1]; j++) cells += rect(150 + (j % 32) * 11, r[2] + Math.floor(j / 32) * 11, 9, 9, 'cell ' + (j < r[0] ? 'on' : 'pad'));
      s += K('r' + i, i + 1, lab(16, r[2] + 9, 'Wallet, ' + r[0] + ' notes', 'ink') + cells + lab(588, r[2] + 9, r[1] + ' queries', 'ink', 'end'));
    });
    s += K('key', 4, rect(150, 184, 9, 9, 'cell on') + lab(166, 193, 'a real note', 'ink') + rect(270, 184, 9, 9, 'cell pad') + lab(286, 193, 'a random position', 'ink'));
    player(host, {
      w: 600, h: 204, label: 'Wallets with 3, 11 and 70 notes send 8, 16 and 128 queries. The server sees only these counts.', scene: s,
      steps: [
        { cap: 'A wallet with 3 notes sends 8 queries: 5 ask for random positions.', at: 300, focus: ['r0'] },
        { cap: 'A wallet with 11 notes sends 16 queries.', at: 300, focus: ['r1'] },
        { cap: 'A wallet with 70 notes sends 128, the next multiple of 64.', at: 300, focus: ['r2'] },
        { cap: 'The server sees only the count. Wallets of 9 to 16 notes look alike.', at: 300, focus: ['r0', 'r1', 'r2', 'key'] }
      ]
    });
  };

  /* ---------------------------------------------------------- casting */
  D.castWays = function (host) {
    var s = '';
    s += K('w', 1, box(20, 112, 120, 56, 'Wallet', 'one ballot'));
    s += K('c', 2, box(410, 20, 170, 50, 'Clerk') + arrow(140, 124, 410, 45, 'soft'));
    s += K('o', 3, box(410, 115, 170, 50, 'Clerk', 'another operator') + arrow(140, 140, 410, 140, 'soft'));
    s += K('z', 4, box(410, 210, 170, 50, 'Zcash', 'its own batch root') + arrow(140, 156, 410, 235, 'soft'));
    player(host, {
      w: 600, h: 270, label: 'A wallet sends its ballot to two clerks, and it can post a batch root over its own ballot on Zcash.', scene: s,
      tokens: { b1: { k: 'ballot', x: 152, y: 118 }, b2: { k: 'ballot', x: 152, y: 140 }, h: { k: 'pill', x: 160, y: 176, txt: 'root' } },
      steps: [
        { cap: 'The voter has several ways to send a ballot and needs only one.', at: 80, focus: ['w'] },
        { cap: 'The voter can send it through a clerk.', at: 495, focus: ['w', 'c'], moves: [{ t: 'b1', p: [[152, 118], [394, 46]] }] },
        { cap: 'The voter can also send it through a second clerk with a different operator.', at: 495, focus: ['w', 'o'], moves: [{ t: 'b2', p: [[152, 140], [394, 140]] }] },
        { cap: 'The wallet can post a batch root over its own ballot, which counts like any other.', at: 400, focus: ['w', 'z'], moves: [{ t: 'h', p: [[160, 176], [376, 236]] }] },
        { cap: 'No single party controls the way in.', at: 300 }
      ]
    });
  };
  D.castPlay = function (host) {
    var N = { C1: [170, 26], C2: [410, 26], C3: [434, 140], OA: [170, 256], OB: [410, 256] };
    var E = [['C1', 'C2'], ['C1', 'OA'], ['C1', 'C3'], ['C2', 'C3'], ['C2', 'OB'], ['OA', 'OB'], ['OA', 'C3'], ['OB', 'C3']];
    var c = function (k) { return [N[k][0] + 58, N[k][1] + 23]; };
    var names = { C1: 'Clerk 1', C2: 'Clerk 2', C3: 'Clerk 3', OA: 'Clerk 4', OB: 'Clerk 5' };
    var s = '';
    s += K('net', 1, E.map(function (e) { return seg(c(e[0])[0], c(e[0])[1], c(e[1])[0], c(e[1])[1], 'rule'); }).join('') +
      Object.keys(N).map(function (k) { return box(N[k][0], N[k][1], 116, 46, names[k]); }).join(''));
    s += K('w', 1, box(10, 140, 96, 50, 'Wallet'));
    s += K('drop', 3, '<rect class="drop" x="162" y="18" width="132" height="62" rx="6"/>');
    var T = { b1: { k: 'ballot', x: 116, y: 150 }, b2: { k: 'ballot', x: 116, y: 180 }, b3: { k: 'ballot', x: 156, y: 279 }, b4: { k: 'ballot', x: 156, y: 279 }, b5: { k: 'ballot', x: 420, y: 186 } };
    player(host, {
      w: 560, h: 310, label: 'Clerk 1 drops a ballot. Clerk 4 passes it on, and the other clerks hold it.', scene: s, tokens: T,
      steps: [
        { cap: 'Many clerks, run by anyone, pass each ballot on.', at: 280, focus: ['net'] },
        { cap: 'The ballot enters at two clerks with different operators.', at: 200, focus: ['w', 'net'], moves: [{ t: 'b1', p: [[116, 150], [156, 49]] }, { t: 'b2', p: [[116, 180], [156, 279]], d: 75 }] },
        { cap: 'A dishonest clerk drops it, but it cannot know which vote it drops.', at: 228, focus: ['drop', 'net'], hide: ['b1'] },
        { cap: 'The other clerk passes the ballot on.', at: 300, focus: ['net'], moves: [{ t: 'b3', p: [[156, 279], [156, 300], [420, 300], [420, 186]] }, { t: 'b4', p: [[156, 279], [156, 304], [398, 304], [398, 279]], d: 75 }] },
        { cap: 'The other clerks hold the ballot, so the drop changes nothing.', at: 300, moves: [{ t: 'b5', p: [[420, 186], [420, 120], [470, 96]] }] }
      ]
    });
  };

  /* ---------------------------------------------------------- the board: Zcash, the hash and the clerks */
  D.boardChain = function (host) {
    // Ballots are too large for a Zcash record, so they are hashed into a small
    // tree and only its 32-byte root goes on Zcash; the ballots go to the clerks.
    var s = '';
    s += K('zc', 1, box(140, 212, 440, 46, 'Zcash', 'the board'));
    s += K('ballot', 2, lab(20, 26, 'Ballots, about 214 kB each'));
    s += K('nofit', 2, check(170, 176, 2, true) + lab(190, 181, 'too large for a record', 'seal'));
    s += K('tree', 3, seg(240, 143, 265, 124, 'rule ink') + seg(290, 143, 265, 124, 'rule ink') + seg(265, 112, 299, 94, 'rule ink') + seg(340, 143, 305, 94, 'rule ink') +
      '<rect class="tree-n" x="259" y="112" width="12" height="12" rx="1.5"/><rect class="tree-n" x="296" y="82" width="12" height="12" rx="1.5"/>' + lab(314, 92, 'root', '', 'start'));
    s += K('clerks', 5, box(420, 24, 160, 74, 'Clerks', ['hold every ballot', 'and serve it']));
    player(host, {
      w: 600, h: 268, label: 'Ballots do not fit on Zcash. They are hashed into a small tree, only its root goes on Zcash, and the ballots go to the clerks.', scene: s,
      tokens: {
        a1: { k: 'ballot', x: 60, y: 52 }, a2: { k: 'ballot', x: 60, y: 92 }, a3: { k: 'ballot', x: 60, y: 132 },
        big: { k: 'ballot', x: 60, y: 92 }, fp: { k: 'pill', x: 302, y: 88, txt: '32 bytes' },
        c1: { k: 'ballot', x: 240, y: 150 }, c2: { k: 'ballot', x: 290, y: 150 }, c3: { k: 'ballot', x: 340, y: 150 }
      },
      steps: [
        { cap: 'Zcash already puts transactions in one order, so it serves as the board.', at: 390, focus: ['zc'] },
        { cap: 'A ballot of about 214 kB does not fit in a Zcash record.', at: 200, focus: ['ballot', 'nofit', 'zc'], show: ['a1', 'a2', 'a3'], moves: [{ t: 'big', p: [[60, 92], [150, 160]] }] },
        { cap: 'So the ballots are hashed into a Merkle tree with one root.', at: 290, focus: ['ballot', 'tree'], hide: ['big'], moves: [{ t: 'a1', p: [[60, 52], [240, 150]] }, { t: 'a2', p: [[60, 92], [290, 150]] }, { t: 'a3', p: [[60, 132], [340, 150]] }] },
        { cap: 'Only the 32-byte root goes on Zcash, so one record covers many ballots.', at: 380, focus: ['tree', 'zc'], moves: [{ t: 'fp', p: [[302, 88], [380, 88], [380, 194]] }] },
        { cap: 'The clerks keep the ballots themselves and serve them to anyone.', at: 500, focus: ['tree', 'clerks'], moves: [{ t: 'c1', p: [[240, 150], [460, 116]] }, { t: 'c2', p: [[290, 150], [500, 116]] }, { t: 'c3', p: [[340, 150], [540, 116]] }] }
      ]
    });
  };

  /* ---------------------------------------------------------- the board: clerks keep the ballots available */
  D.receiptsPlay = function (host) {
    var s = '';
    s += K('cl', 1, [0, 1, 2].map(function (i) { return box(20, 20 + i * 60, 110, 44, i === 2 ? 'Clerk with a key' : 'Clerk ' + (i + 1), '', i === 2 ? 'dash' : ''); }).join(''));
    s += K('zc', 3, box(200, 214, 380, 46, 'Zcash', 'the batch root, the receipt'));
    s += K('obs', 4, box(460, 80, 120, 44, 'Any party'));
    var T = {
      b1: { k: 'ballot', x: 300, y: 10 }, b2: { k: 'ballot', x: 300, y: 10 }, b3: { k: 'ballot', x: 300, y: 10 },
      r1: { k: 'root', x: 160, y: 42 }, r2: { k: 'root', x: 160, y: 102 }, r3: { k: 'root', x: 160, y: 162 },
      f: { k: 'ballot', x: 146, y: 112 }
    };
    player(host, {
      w: 600, h: 270, label: 'A ballot reaches many clerks. A clerk posts a batch root on Zcash. Any party can fetch the ballot from a clerk.', scene: s, tokens: T,
      steps: [
        { cap: 'No single clerk holds the only list, because each clerk keeps its own list of ballots.', at: 75, focus: ['cl'] },
        { cap: 'The clerks pass your ballot on, so many copies exist.', at: 200, focus: ['cl'], moves: [{ t: 'b1', p: [[300, 10], [146, 42]] }, { t: 'b2', p: [[300, 10], [146, 102]], d: 60 }, { t: 'b3', p: [[300, 10], [146, 162]], d: 120 }] },
        { cap: 'The clerk with a key gets it from other clerks and posts a batch root on Zcash.', at: 390, focus: ['cl', 'zc'], show: ['r3'],
          moves: [{ t: 'r3', p: [[160, 162], [370, 162], [370, 200]] }] },
        { cap: 'Anyone can fetch the ballot from a clerk, so the data stays available.', at: 400, focus: ['cl', 'obs'], moves: [{ t: 'f', p: [[146, 112], [190, 132], [440, 132], [446, 102]] }] }
      ]
    });
  };

  /* ---------------------------------------------------------- agreement: certificates */
  D.closePlay = function (host) {
    var s = '', i, j;
    for (j = 0; j < 5; j++) s += K('hd', 1, lab(220 + j * 56, 30, 'root ' + (j + 1), 'ink', 'middle'));
    s += K('hid', 1, lab(500, 30, 'its ballots are hidden', 'seal'));
    for (i = 0; i < 5; i++) {
      var y = 40 + i * 36, bad = i === 4;
      s += K(bad ? 'c5' : 'cl', 1, box(20, y, 110, 28, 'Trustee ' + (i + 1), '', bad ? 'seal dash' : '') + (bad ? lab(138, y + 18, 'dishonest', 'seal') : ''));
      for (j = 0; j < 5; j++) {
        var bit = bad ? (j === 4 ? 1 : 1) : (j === 4 ? 0 : 1);
        s += '<text class="bit' + (bit ? '' : ' zero') + '" data-k="bits" data-in="2" style="transition-delay:' + (i * 0.08).toFixed(2) + 's" x="' + (220 + j * 56) + '" y="' + (y + 19) + '" text-anchor="middle">' + bit + '</text>';
      }
    }
    for (j = 0; j < 5; j++) {
      var ok = j < 4;
      s += K('cnt', 3, '<rect class="colmark ' + (ok ? 'ok' : 'no') + '" x="' + (196 + j * 56) + '" y="16" width="48" height="210" rx="5"/>' +
        lab(220 + j * 56, 244, ok ? '5 of 5' : '1 of 5', ok ? 'good' : 'seal', 'middle') + lab(220 + j * 56, 258, ok ? 'counts' : 'no count', ok ? 'good' : 'seal', 'middle'));
    }
    s += K('fl', 4, box(510, 60, 80, 140, 'Final list', ['the ballots', 'that count'], 'ink'));
    var T = {}, fm = [];
    for (j = 0; j < 4; j++) {
      T['f' + j] = { k: 'ballot', x: 220 + j * 56, y: 274 };
      fm.push({ t: 'f' + j, p: [[220 + j * 56, 274], [494, 274], [494, 92 + j * 26]], d: j * 75 });
    }
    player(host, {
      w: 600, h: 284, label: 'Five trustees post bitmaps, one bit for each batch root. A root that at least three trustees hold counts.', scene: s, tokens: T,
      steps: [
        { cap: 'A party posted batch root 5 and hid its ballots from the clerks.', at: 160, focus: ['cl', 'c5', 'hd', 'hid'] },
        { cap: 'After the round, each trustee states on Zcash which batches it holds in full.', at: 330, focus: ['bits', 'cl', 'c5', 'hd'] },
        { cap: 'A batch counts with at least three bits, more than the two trustees that can be dishonest.', at: 330, focus: ['bits', 'cnt', 'hd'] },
        { cap: 'Everyone reads the same bits on Zcash, so everyone counts the same ballots.', at: 420, focus: ['fl', 'cnt'], show: ['f0', 'f1', 'f2', 'f3'], moves: fm }
      ]
    });
  };

  /* ---------------------------------------------------------- the trustees: own keys, then one total each */
  D.keysPlay = function (host) {
    var s = '';
    s += K('tr', 1, [0, 1, 2].map(function (i) { return box(20, 24 + i * 80, 140, 50, 'Trustee ' + (i + 1)); }).join(''));
    s += K('rf', 3, box(400, 96, 180, 80, 'Round file', 'public and signed', 'r-admin'));
    s += K('del', 4, [0, 1, 2].map(function (i) { return lab(172, 24 + i * 80 + 46, 'key deleted', 'seal'); }).join(''));
    var T = {}, mv = [];
    [0, 1, 2].forEach(function (i) {
      var y = 24 + i * 80 + 25;
      T['k' + i] = { k: 'key', x: 176, y: y };
      T['p' + i] = { k: 'key', x: 176, y: y };
      mv.push({ t: 'p' + i, p: [[176, y], [384, 116 + i * 20]], d: i * 75 });
    });
    player(host, {
      w: 600, h: 270, label: 'Each trustee makes its own key alone. The public parts go into the round file. After the round, each trustee deletes its key.', scene: s, tokens: T,
      steps: [
        { cap: 'No trustee needs the others: three trustees work apart.', at: 90, focus: ['tr'] },
        { cap: 'Each makes its own key for this round, alone. No ceremony.', at: 200, focus: ['tr'], show: ['k0', 'k1', 'k2'] },
        { cap: 'Anyone sees the round keys: their public parts are in the round file.', at: 420, focus: ['tr', 'rf'], show: ['p0', 'p1', 'p2'], moves: mv },
        { cap: 'After the round each trustee deletes its key: old rounds stay closed.', at: 200, focus: ['del', 'tr'], hide: ['k0', 'k1', 'k2'] }
      ]
    });
  };
  D.countPlay = function (host) {
    var s = '', i, j;
    s += K('rows', 1, lab(100, 16, 'one encrypted part for each trustee', 'ink'));
    for (i = 0; i < 3; i++) {
      s += K('rows', 1, lab(20, 46 + i * 40, 'Ballot ' + (i + 1), 'ink'));
      for (j = 0; j < 3; j++) s += K('rows', 1, '<rect class="cell lk" x="' + (100 + j * 60) + '" y="' + (30 + i * 40) + '" width="48" height="24" rx="3"/>');
    }
    s += K('sums', 2, seg(96, 152, 284, 152, 'rule ink') + lab(20, 178, 'Sums', 'ink') + [0, 1, 2].map(function (j) { return '<rect class="cell sumc" x="' + (100 + j * 60) + '" y="162" width="48" height="24" rx="3"/>'; }).join(''));
    s += K('tr', 3, [0, 1, 2].map(function (j) { return box(420, 24 + j * 64, 160, 44, 'Trustee ' + (j + 1)); }).join(''));
    s += K('pub', 4, box(420, 220, 160, 44, 'Its own page', 'the total and a proof') + arrow(500, 196, 500, 220, 'soft'));
    var T = {}, mv = [];
    [0, 1, 2].forEach(function (j) {
      T['s' + j] = { k: 'sum', x: 124 + j * 60, y: 200 };
      mv.push({ t: 's' + j, p: [[124 + j * 60, 200], [124 + j * 60, 214], [396, 214], [396, 46 + j * 64]], d: j * 100 });
    });
    player(host, {
      w: 600, h: 274, label: 'Three encrypted ballots. Anyone adds them column by column. Each trustee opens its own sum and publishes it with a proof.', scene: s, tokens: T,
      steps: [
        { cap: 'Here are three encrypted ballots, each with one part for each trustee.', at: 160, focus: ['rows'] },
        { cap: 'Anyone adds the parts, column by column, and the sums stay encrypted.', at: 160, focus: ['sums', 'rows'] },
        { cap: 'A trustee decrypts only its total, never a single ballot.', at: 420, focus: ['tr', 'sums'], show: ['s0', 's1', 's2'], moves: mv },
        { cap: 'Anyone can check each total, because it comes with a proof.', at: 440, focus: ['tr', 'pub'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the result */
  /* ---------------------------------------------------------- decentralized: each party computes who may vote */
  D.inputsPlay = function (host) {
    var X = [40, 230, 420], names = ['Trustee', 'Clerk', 'Any party'], s = '';
    s += K('zc', 1, box(200, 16, 200, 46, 'Zcash', 'the spent coins are public'));
    s += K('p', 2, X.map(function (x, i) { return box(x, 130, 140, 46, names[i], 'its own Zcash node') + arrow(x + 70, 130, 300 + (i - 1) * 40, 64, 'soft'); }).join(''));
    s += K('eq', 3, X.map(function (x) { return check(x + 34, 204, 3, false) + lab(x + 50, 209, 'same set', 'good'); }).join(''));
    player(host, {
      w: 600, h: 226, label: 'Each party computes the set of spent coins from its own Zcash node, and all get the same set.', scene: s,
      steps: [
        { cap: 'The set of spent notes says which notes may vote. It is public on Zcash.', at: 300, focus: ['zc'] },
        { cap: 'Each party computes it from its own Zcash node.', at: 300, focus: ['zc', 'p'] },
        { cap: 'All get the same set, so no party is trusted for it.', at: 300, focus: ['p', 'eq'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the ballot: how a wallet makes it */
  D.ballotBuildPlay = function (host) {
    var s = '';
    s += K('w', 1, box(14, 110, 100, 50, 'Wallet', 'builds it alone') + arrow(114, 135, 148, 135, 'soft') +
      '<rect class="zone" x="150" y="8" width="440" height="256" rx="6"/>' + lab(162, 24, 'One ballot', 'ink'));
    s += K('hw', 1, box(162, 36, 130, 40, 'Random bytes', 'and the weight', 'dash') + arrow(292, 56, 330, 56, 'soft') + box(332, 36, 120, 40, 'Hidden weight', ''));
    s += K('ap', 2, box(162, 90, 130, 40, 'Authentication', 'proof') + arrow(292, 110, 330, 110, 'soft') + box(332, 90, 120, 40, 'Anonymous tag', ''));
    s += K('sh', 3, ['1', '2', 'N'].map(function (k, i) { return box(162 + i * 78, 148, 68, 40, 'Share ' + k, '', 'dash'); }).join(''));
    s += K('enc', 4, arrow(396, 168, 430, 168, 'soft') + box(432, 142, 148, 52, 'Encrypted shares', ['one shared part,', 'one part each']));
    s += K('vp', 5, box(162, 212, 418, 40, 'Vote proof', 'the encrypted vote uses the hidden weight'));
    player(host, {
      w: 600, h: 270, label: 'The wallet makes the hidden weight, the authentication proof, the shares, their encryption and the vote proof.', scene: s,
      steps: [
        { cap: 'New random bytes and the weight give the hidden weight.', at: 300, focus: ['w', 'hw'] },
        { cap: 'The authentication proof outputs the anonymous tag and the hidden weight.', at: 300, focus: ['ap', 'hw'] },
        { cap: 'The vote is split into shares, one for each trustee.', at: 300, focus: ['sh'] },
        { cap: 'All shares are encrypted with one random value.', at: 300, focus: ['sh', 'enc'] },
        { cap: 'The vote proof shows that the encrypted vote uses the hidden weight.', at: 300, focus: ['vp', 'enc', 'hw'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the encoding: split, encrypt, add */
  D.encodePlay = function (host) {
    var Y = [60, 120, 180], K3 = ['1', '2', 'N'], s = '';
    s += K('v', 1, box(14, 96, 110, 56, 'Vote', ['weight on', 'one option']));
    s += K('sh', 2, Y.map(function (y, i) { return arrow(124, 124, 168, y + 20, 'soft') + box(170, y, 120, 40, 'Share ' + K3[i], 'for trustee ' + K3[i], 'dash'); }).join(''));
    s += K('enc', 3, box(330, 8, 120, 40, 'Shared part', 'one for all') + Y.map(function (y, i) { return arrow(290, y + 20, 328, y + 20, 'soft') + box(330, y, 120, 40, 'Encrypted', 'for trustee ' + K3[i]); }).join(''));
    s += K('sum', 4, Y.map(function (y) { return arrow(450, y + 20, 478, 128, 'soft'); }).join('') + box(480, 100, 110, 56, 'Sums', ['added by anyone,', 'decrypted by each'], 'ink'));
    player(host, {
      w: 600, h: 236, label: 'A vote is split into shares, the shares are encrypted, and anyone adds the encrypted ballots.', scene: s,
      steps: [
        { cap: 'A vote: the weight on one option, zero on the others.', at: 300, focus: ['v'] },
        { cap: 'The wallet splits it into one share for each trustee.', at: 300, focus: ['v', 'sh'] },
        { cap: 'It encrypts all shares: one shared part, one small part each.', at: 300, focus: ['sh', 'enc'] },
        { cap: 'Anyone adds encrypted ballots. Each trustee decrypts only its sum.', at: 300, focus: ['enc', 'sum'] }
      ]
    });
  };

  /* ---------------------------------------------------------- module LWE: key, encryption, decryption */
  D.lwePlay = function (host) {
    var s = '';
    s += K('tk', 1, box(14, 30, 150, 50, 'Trustee i', 'secret s_i and e_i') + arrow(164, 55, 230, 55, 'soft') + box(232, 30, 180, 50, 'Round key', 't_i = A·s_i + e_i'));
    s += K('w', 2, box(440, 110, 146, 50, 'Wallet', 'small r, e_1, e_2') + arrow(412, 55, 512, 108, 'soft') + arrow(440, 135, 414, 135, 'soft') + box(232, 110, 180, 50, 'Ciphertext', 'u, and x_i for each i'));
    s += K('dec', 3, arrow(260, 160, 166, 196, 'soft') + box(14, 176, 150, 44, 'Trustee i', 'x_i − s_iᵀ·u'));
    s += K('rd', 4, arrow(164, 198, 230, 198, 'soft') + box(232, 176, 180, 44, 'Round', 'the message μ_i', 'good'));
    player(host, {
      w: 600, h: 230, label: 'Trustee i publishes its key. The wallet encrypts. The trustee removes its key part and rounds away the noise.', scene: s,
      steps: [
        { cap: 'Trustee i keeps small s_i and e_i, and publishes t_i.', at: 300, focus: ['tk'] },
        { cap: 'The wallet encrypts with small random values: u for all, x_i each.', at: 300, focus: ['tk', 'w'] },
        { cap: 'Trustee i subtracts s_i times u: the message plus a small noise.', at: 300, focus: ['w', 'dec'] },
        { cap: 'Rounding removes the noise and gives the message μ_i.', at: 300, focus: ['dec', 'rd'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the list of a clerk */
  D.clerkLogPlay = function (host) {
    var s = '';
    s += K('in', 1, lab(20, 60, 'ballots in', 'ink') + box(220, 90, 140, 50, 'Clerk', 'checks, stores'));
    s += K('root', 2, arrow(360, 115, 398, 115, 'soft') + box(400, 90, 120, 50, 'Batch root', '32 bytes'));
    s += K('zc', 3, arrow(460, 140, 460, 186, 'soft') + box(360, 188, 226, 42, 'Zcash', 'one record, post-quantum signature'));
    s += K('net', 4, arrow(270, 140, 160, 186, 'soft') + box(14, 188, 226, 42, 'Other clerks', 'the leaf list and the ballots', 'dash'));
    player(host, {
      w: 600, h: 240, label: 'A clerk checks ballots, builds a batch root, writes it on Zcash and publishes the leaf list.', scene: s,
      tokens: { b0: { k: 'ballot', x: 40, y: 80 }, b1: { k: 'ballot', x: 40, y: 116 }, b2: { k: 'ballot', x: 40, y: 152 } },
      steps: [
        { cap: 'Ballots arrive at the clerk. It checks and stores each one.', at: 300, focus: ['in'],
          moves: [{ t: 'b0', p: [[40, 80], [200, 98]] }, { t: 'b1', p: [[40, 116], [200, 116]], d: 80 }, { t: 'b2', p: [[40, 152], [200, 134]], d: 160 }] },
        { cap: 'A full batch, or the end of the window, gives a batch root.', at: 300, focus: ['in', 'root'] },
        { cap: 'The clerk posts the root on Zcash.', at: 300, focus: ['root', 'zc'] },
        { cap: 'It serves the leaf list to other clerks and to anyone, so anyone can check.', at: 300, focus: ['in', 'net', 'zc'] }
      ]
    });
  };

  /* ---------------------------------------------------------- how anyone reads the lists */
  D.readLogPlay = function (host) {
    var s = '';
    s += K('zc', 1, box(14, 10, 572, 44, 'Zcash', 'the records at the address of the round') + box(14, 90, 130, 50, 'Any party', 'reads the records') + arrow(79, 88, 79, 56, 'soft'));
    s += K('cf', 2, check(30, 162, 2, false) + lab(46, 167, 'enough confirmations', 'good'));
    s += K('lf', 3, arrow(144, 115, 328, 115, 'soft') + box(330, 90, 256, 50, 'Clerks', 'leaf lists, checked against their roots', 'dash'));
    s += K('ord', 4, box(14, 196, 572, 40, 'One order for all', 'block height, place in the block, place in the list', 'ink'));
    player(host, {
      w: 600, h: 246, label: 'A reader lists the records on Zcash, keeps the confirmed ones, checks each leaf list and orders the ballots.', scene: s,
      steps: [
        { cap: 'The reader lists the records at the address of the round on Zcash.', at: 300, focus: ['zc'] },
        { cap: 'It keeps the records with enough confirmations above them.', at: 300, focus: ['zc', 'cf'] },
        { cap: 'It gets each leaf list from the clerks and checks it against its root.', at: 300, focus: ['lf', 'cf'] },
        { cap: 'It orders the ballots by their position on Zcash.', at: 300, focus: ['ord'] }
      ]
    });
  };

  /* ---------------------------------------------------------- how anyone builds the final list */
  D.finalListBuildPlay = function (host) {
    var s = '', rows = [['Ballot A', 'clerk 1, first root'], ['Ballot B', 'clerk 2, next root'], ['Ballot C', 'clerk 1, later root'], ['Ballot D', 'clerk 2, later root'], ['Ballot E', 'same tag as A']];
    s += K('logs', 1, [0, 1, 2].map(function (i) { return box(14, 30 + i * 70, 130, 44, 'Batch root ' + (i + 1), i === 2 ? 'does not count' : 'counts', i === 2 ? 'dash' : ''); }).join('') + check(160, 52, 1, false) + check(160, 122, 1, false) + check(160, 192, 1, true));
    s += K('ord', 2, arrow(176, 60, 270, 100, 'soft') + arrow(176, 130, 270, 130, 'soft') + '<rect class="zone" x="278" y="8" width="308" height="250" rx="6"/>' + lab(290, 26, 'the final list, in Zcash order', 'ink') +
      rows.map(function (r, i) { return box(290, 38 + i * 43, 170, 36, r[0], r[1]); }).join(''));
    s += K('inv', 3, check(478, 142, 3, true) + lab(494, 147, 'invalid', 'seal'));
    s += K('dup', 4, check(478, 228, 4, true) + lab(494, 233, 'tag seen', 'seal'));
    player(host, {
      w: 600, h: 264, label: 'The final list takes the batch roots that count in Zcash order, drops invalid ballots and keeps one ballot for each tag.', scene: s,
      steps: [
        { cap: 'Take the batch roots that count, up to the close height.', at: 300, focus: ['logs'] },
        { cap: 'Order the ballots by the position of their root on Zcash.', at: 300, focus: ['logs', 'ord'] },
        { cap: 'Leave out each invalid ballot.', at: 300, focus: ['ord', 'inv'] },
        { cap: 'For each tag, keep only the first valid ballot.', at: 300, focus: ['ord', 'inv', 'dup'] }
      ]
    });
  };

  /* ---------------------------------------------------------- a trustee after the close */
  D.trusteeStepsPlay = function (host) {
    var s = '';
    s += K('zc', 1, box(14, 14, 160, 44, 'Zcash', 'the batch roots') + arrow(174, 36, 240, 98, 'soft') + box(220, 100, 150, 56, 'Trustee', 'its own program'));
    s += K('ob', 2, box(14, 110, 140, 36, 'Clerk', '') + box(14, 164, 140, 36, 'Clerk', '') + arrow(218, 120, 156, 128, 'soft') + arrow(218, 140, 156, 182, 'soft'));
    s += K('add', 3, arrow(295, 156, 295, 182, 'soft') + box(220, 184, 150, 48, 'Encrypted total', 'added by the trustee'));
    s += K('dec', 4, arrow(370, 208, 408, 208, 'soft') + box(410, 184, 176, 48, 'Its sum', 'decrypted, with a proof', 'good'));
    s += K('pub', 5, arrow(498, 182, 498, 140, 'soft') + box(410, 84, 176, 54, 'Its domain', 'a static sum file'));
    player(host, {
      w: 600, h: 242, label: 'After the close a trustee reads Zcash, fetches the ballots, adds them, decrypts only its sum and publishes it.', scene: s,
      steps: [
        { cap: 'After the close, the trustee reads the batch roots of the round on Zcash.', at: 300, focus: ['zc'] },
        { cap: 'It connects to clerks, receives each ballot, checks it, and posts its certificate on Zcash.', at: 300, focus: ['zc', 'ob'] },
        { cap: 'It adds the encrypted ballots itself.', at: 300, focus: ['add'] },
        { cap: 'It decrypts only that total and makes a decryption proof.', at: 300, focus: ['add', 'dec'] },
        { cap: 'It publishes the sum and the proof at its own domain.', at: 300, focus: ['dec', 'pub'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the result, step by step */
  D.resultStepsPlay = function (host) {
    var s = '', Y = [20, 92, 164];
    s += K('tot', 1, box(14, 14, 140, 40, 'Zcash', 'and the ballots') + arrow(84, 54, 84, 92, 'soft') + box(14, 94, 140, 56, 'Any party', ['recomputes the', 'encrypted totals']));
    s += K('sums', 2, Y.map(function (y, i) { return box(200, y, 150, 50, 'Sum of trustee ' + (i + 1), i === 1 ? 'proof invalid' : 'proof valid', i === 1 ? 'dash' : ''); }).join('') +
      check(366, 45, 2, false) + check(366, 117, 2, true) + check(366, 189, 2, false) + arrow(154, 122, 198, 122, 'soft'));
    s += K('take', 3, arrow(382, 45, 428, 110, 'soft') + arrow(382, 189, 428, 132, 'soft') + lab(390, 160, 'enough valid sums', 'good'));
    s += K('res', 4, box(430, 92, 156, 56, 'Result', ['total weight', 'of each option'], 'ink'));
    player(host, {
      w: 600, h: 230, label: 'Any party recomputes the totals, checks each proof, keeps the valid sums and combines them into the result.', scene: s,
      steps: [
        { cap: 'Any party recomputes the encrypted totals from Zcash and the ballots.', at: 300, focus: ['tot'] },
        { cap: 'It checks each decryption proof against these totals.', at: 300, focus: ['tot', 'sums'] },
        { cap: 'It ignores a sum with an invalid proof. Enough valid sums remain.', at: 300, focus: ['sums', 'take'] },
        { cap: 'It combines them into the total weight of each option.', at: 300, focus: ['take', 'res'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the cost of a round */
  D.costPlay = function (host) {
    var s = '', cells = '', i;
    for (i = 0; i < 400; i++) cells += rect(236 + (i % 25) * 7, 30 + Math.floor(i / 25) * 7, 5, 5, 'cell on');
    s += K('rec', 1, box(14, 30, 180, 50, 'One record', 'about 0.0005 ZEC'));
    s += K('all', 2, lab(236, 20, '400 ballots, 400 records', 'ink') + cells + box(14, 130, 180, 50, 'Clerk', 'pays its records'));
    s += K('tot', 3, arrow(418, 86, 446, 86, 'soft') + box(448, 58, 138, 56, 'About 0.2 ZEC', 'for one clerk', 'ink'));
    s += K('win', 4, lab(236, 170, 'A longer posting window caps the records', 'ink') + lab(236, 186, 'of a large round.', 'ink') + lab(236, 214, 'The voter pays no fee.', 'good'));
    player(host, {
      w: 600, h: 226, label: 'One record costs about 0.0005 ZEC. With one record for each of 400 ballots, a clerk pays about 0.2 ZEC.', scene: s,
      steps: [
        { cap: 'One record on Zcash costs about 0.0005 ZEC.', at: 300, focus: ['rec'] },
        { cap: 'With one root for each ballot, each ballot gets its own record.', at: 300, focus: ['rec', 'all'] },
        { cap: 'For 400 voters, one clerk pays about 0.2 ZEC.', at: 300, focus: ['all', 'tot'] },
        { cap: 'In a larger round, a clerk can put more ballots under each record.', at: 300, focus: ['tot', 'win'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the batch root of a wallet */
  D.openEntry = function (host) {
    var s = '';
    s += K('w', 1, box(14, 96, 110, 50, 'Wallet', 'one ballot') + arrow(124, 112, 278, 46, 'soft') + arrow(124, 118, 278, 96, 'soft') +
      box(280, 22, 150, 40, 'Clerk', 'the whole ballot') + box(280, 76, 150, 40, 'Clerk', 'the whole ballot'));
    s += K('fp', 2, arrow(124, 132, 278, 186, 'soft') + box(280, 166, 150, 44, 'Zcash', 'its own batch root'));
    s += K('tr', 3, arrow(430, 42, 476, 92, 'soft') + arrow(430, 188, 476, 138, 'soft') + box(478, 86, 108, 58, 'Trustees', ['read the root,', 'get the ballot']));
    s += K('ok', 4, check(470, 174, 4, false) + lab(486, 178, 'counts like', 'good') + lab(486, 194, 'any other', 'good') + lab(486, 210, 'batch root', 'good'));
    player(host, {
      w: 600, h: 226, label: 'A wallet with no receipt sends its ballot to clerks and posts a batch root over its own ballot. That root counts like any other.', scene: s,
      steps: [
        { cap: 'The wallet sends its whole ballot to clerks, as always.', at: 300, focus: ['w'] },
        { cap: 'With no receipt in time, it posts a batch root over its own ballot.', at: 300, focus: ['w', 'fp'] },
        { cap: 'The trustees read that root on Zcash and get the ballot through the clerks.', at: 300, focus: ['fp', 'tr'] },
        { cap: 'That batch root counts like any other batch root.', at: 300, focus: ['tr', 'ok', 'fp'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the two interfaces of a clerk */
  D.interfacesPlay = function (host) {
    var s = '';
    s += K('w', 1, box(10, 104, 96, 46, 'Wallet') + arrow(106, 127, 136, 127, 'soft') + box(138, 104, 92, 46, 'Relay', 'OHTTP or Tor', 'dash'));
    s += K('http', 2, arrow(230, 127, 262, 127, 'soft') + box(264, 92, 136, 70, 'Clerk', ['HTTP interface', 'for wallets']));
    s += K('node', 3, '<rect class="zone" x="420" y="8" width="172" height="250" rx="6"/>' + lab(506, 26, 'node protocol', 'ink', 'middle') +
      box(434, 36, 144, 40, 'Clerk') + box(434, 86, 144, 40, 'Clerk with a key', '', 'dash') + box(434, 136, 144, 40, 'Trustee') + box(434, 186, 144, 40, 'Trustee') +
      arrow(400, 127, 432, 56, 'soft'));
    s += K('no', 4, '<rect class="zone" style="stroke:var(--shu)" x="428" y="81" width="156" height="170" rx="5"/>' +
      arrow(432, 106, 402, 122, 'seal') + arrow(432, 156, 402, 130, 'seal') + arrow(432, 206, 402, 138, 'seal') +
      lab(506, 243, 'they open the connection', 'seal', 'middle'));
    player(host, {
      w: 600, h: 262, label: 'A wallet reaches the HTTP interface of a clerk through a relay. The clerk passes the ballot on in the node protocol. A clerk with a key and each trustee open the connection to the clerk, and they accept no connection.', scene: s,
      tokens: { b: { k: 'ballot', x: 120, y: 112 } },
      steps: [
        { cap: 'The wallet sends its ballot through a relay, which hides its IP address.', at: 300, focus: ['w'] },
        { cap: 'The relay reaches the small HTTP interface of a clerk.', at: 300, focus: ['w', 'http'], show: ['b'], moves: [{ t: 'b', p: [[120, 112], [250, 112]] }] },
        { cap: 'The clerk passes the ballot on to the other clerks, as if it came from a peer.', at: 300, focus: ['http', 'node'] },
        { cap: 'A clerk with a key and each trustee open the connection to a clerk, and they accept none.', at: 300, focus: ['http', 'node', 'no'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the round file: who writes what */
  D.roundFilePlay = function (host) {
    var s = '';
    s += K('adm', 1, box(16, 76, 130, 50, 'Administrators', 'sign and publish'));
    s += K('st', 1, arrow(146, 101, 196, 101, 'soft') + box(198, 70, 180, 40, 'First part', 'questions, dates, names, rules'));
    s += K('bl', 2, [0, 1, 2].map(function (i) { return box(198 + i * 62, 116, 56, 30, 'key ' + ['1', '2', 'N'][i], '', 'dash'); }).join(''));
    s += K('tr', 2, [0, 1, 2].map(function (i) { return box(198 + i * 62, 196, 56, 34, 'Trustee', '') + arrow(226 + i * 62, 196, 226 + i * 62, 148, 'soft'); }).join(''));
    s += K('rf', 3, '<rect class="zone" x="190" y="46" width="196" height="108" rx="6"/>' + lab(288, 62, 'the round file', 'ink', 'middle'));
    s += K('cf', 4, arrow(386, 101, 436, 101, 'soft') + box(438, 70, 146, 62, 'Each trustee', ['confirms it at', 'its own address']) + check(470, 156, 4, false) + lab(486, 161, 'a wallet accepts', 'good'));
    player(host, {
      w: 600, h: 244, label: 'The administrators write the first part, each trustee adds its key, and each trustee confirms the round file.', scene: s,
      steps: [
        { cap: 'The administrators write and sign the first part.', at: 200, focus: ['adm', 'st'] },
        { cap: 'Each trustee makes its own key and adds it.', at: 290, focus: ['st', 'bl', 'tr'] },
        { cap: 'The first part and the keys together are the round file.', at: 290, focus: ['st', 'bl', 'rf'] },
        { cap: 'Each trustee confirms it at its own address. Then a wallet accepts it.', at: 380, focus: ['rf', 'cf'] }
      ]
    });
  };

  /* ---------------------------------------------------------- verifiable: the three checked steps */
  D.verifyPlay = function (host) {
    var s = '';
    s += K('bal', 1, box(20, 72, 130, 56, 'Ballot', 'vote and proof') + check(85, 152, 1, false) + lab(85, 176, 'verifiable encryption', 'good', 'middle'));
    s += K('tot', 2, arrow(150, 100, 218, 100, 'soft') + [24, 80, 136].map(function (y, i) { return box(220, y, 130, 40, 'Total of trustee ' + ['1', '2', 'N'][i]); }).join('') +
      check(285, 196, 2, false) + lab(285, 220, 'a decryption proof each', 'good', 'middle'));
    s += K('res', 3, arrow(350, 100, 418, 100, 'soft') + box(420, 72, 150, 56, 'Result', 'for each option', 'ink') + check(495, 152, 3, false) + lab(495, 176, 'anyone recomputes it', 'good', 'middle'));
    player(host, {
      w: 600, h: 230, label: 'Three checked steps: each ballot, each trustee total, and the final result.', scene: s,
      steps: [
        { cap: 'Each ballot includes a proof that its encryption is correct.', at: 85, focus: ['bal'] },
        { cap: 'Each trustee total comes with a decryption proof.', at: 285, focus: ['bal', 'tot'] },
        { cap: 'Anyone combines the checked totals into the final result.', at: 495, focus: ['tot', 'res'] }
      ]
    });
  };

  D.resultPlay = function (host) {
    var s = '', T = {}, mv = [], i, n = 0;
    for (i = 0; i < 5; i++) {
      var y = 14 + i * 48, absent = i === 3;
      s += K('tr', 1, box(20, y, 130, 40, 'Trustee ' + (i + 1), absent ? 'absent' : '', absent ? 'dash' : ''));
      if (!absent) { T['s' + i] = { k: 'sum', x: 166, y: y + 20 }; mv.push({ t: 's' + i, p: [[166, y + 20], [234, 100 + n * 18]], d: i * 50 }); n++; }
    }
    s += K('any', 2, box(250, 92, 130, 72, 'Any party', ['checks the proofs,', 'takes T totals']));
    s += K('t3', 3, lab(315, 188, 'T = 3 is enough', 'good', 'middle'));
    var opts = [['Option 1', 4], ['Option 2', 7], ['Option 3', 0]];
    var bars = '';
    opts.forEach(function (o, k) {
      var y = 70 + k * 52;
      bars += lab(440, y - 6, o[0], 'ink') + '<rect class="bar" data-in="4" style="transition-delay:' + (k * 0.05) + 's" x="440" y="' + y + '" width="' + Math.max(2, o[1] * 16) + '" height="16" rx="2"/>' + lab(446 + o[1] * 16, y + 13, String(o[1]), 'ink');
    });
    s += K('res', 4, lab(440, 30, 'The result', 'ink') + bars);
    player(host, {
      w: 600, h: 250, label: 'Four of five trustees publish a total. Any party checks the proofs, takes three totals and computes the result.', scene: s, tokens: T,
      steps: [
        { cap: 'Trustee 4 is absent, and the result still comes.', at: 85, focus: ['tr'], show: Object.keys(T) },
        { cap: 'Anyone fetches the totals and checks each proof.', at: 315, focus: ['any'], moves: mv },
        { cap: 'Only T totals are needed. Here T is 3.', at: 315, focus: ['any', 't3'] },
        { cap: 'Any 3 valid totals give the same result for each option of a question.', at: 420, focus: ['res'] }
      ]
    });
  };

  /* ---------------------------------------------------------- what we still trust */
  D.trustClerks = function (host) {
    // Today a carrier reads each choice and can drop one option. In Sumi a clerk
    // sees only encrypted ballots, so a drop cannot aim at a voter or an option.
    var s = '';
    s += K('t', 1, lab(10, 30, 'Today', 'ink') + box(70, 44, 120, 50, 'Server', 'reads each choice', 'r-old') +
      ['Option A', 'Option B', 'Option A'].map(function (o, i) { return box(230 + i * 120, 50, 104, 38, 'Vote', o, 'r-old'); }).join(''));
    s += K('tx', 2, check(402, 106, 2, true) + lab(420, 111, 'drops one option', 'seal'));
    s += K('rule', 3, seg(4, 132, 596, 132, 'rule seal', 'style="stroke:var(--shu);stroke-width:2"') + lab(10, 156, 'Sumi', 'seal') +
      box(70, 168, 120, 50, 'Clerk', 'sees encrypted ballots') +
      [0, 1, 2].map(function (i) { return box(230 + i * 120, 174, 104, 38, 'Ballot', 'encrypted', 'dash'); }).join(''));
    s += K('sx', 4, lab(230, 236, 'A drop cannot target a voter or an option.', 'good'));
    player(host, {
      w: 600, h: 250, label: 'Today a server reads each choice and can drop one option. In Sumi a clerk sees only encrypted ballots, so it cannot aim.', scene: s,
      steps: [
        { cap: 'Today a server reads the choice of each vote.', at: 300, focus: ['t'] },
        { cap: 'So it can drop the votes for one option.', at: 300, focus: ['t', 'tx'] },
        { cap: 'In Sumi a clerk sees only encrypted ballots with anonymous tags.', at: 300, focus: ['rule'] },
        { cap: 'So a dropped ballot cannot target a voter or an option.', at: 300, focus: ['rule', 'sx'] }
      ]
    });
  };

  D.trustTrustees = function (host) {
    var s = '', i;
    s += K('tr', 1, lab(20, 26, 'Trustees', 'ink') + [0, 1, 2, 3, 4].map(function (i) { return '<circle class="who r-trustee-c" cx="' + (60 + i * 60) + '" cy="70" r="18"/>'; }).join(''));
    for (i = 0; i < 3; i++) {
      if (i < 2) s += '<circle class="hl gold" data-in="1" data-out="2" cx="' + (60 + i * 60) + '" cy="70" r="24"/>';
      s += '<circle class="hl no" data-in="2" cx="' + (60 + i * 60) + '" cy="70" r="24"/>';
    }
    player(host, {
      w: 600, h: 110, label: 'Fewer trustees than the threshold may work together. No trustee can change the result.', scene: s,
      steps: [
        { cap: 'Fewer trustees than the threshold learn nothing together. Here the threshold is 3.', at: 180, focus: ['tr'] },
        { cap: 'Three trustees together can read each ballot, but they cannot change the result.', at: 240, focus: ['tr'] }
      ]
    });
  };

  /* ---------------------------------------------------------- what is measured */
  D.statusPlay = function (host) {
    var x0 = 20, sc = 520 / 20, s = '';
    s += lab(x0, 22, 'Time to make one ballot, in seconds', 'ink');
    [0, 5, 10, 15, 20].forEach(function (v) { s += seg(x0 + v * sc, 30, x0 + v * sc, 74, 'rule') + lab(x0 + v * sc, 88, String(v), '', v === 0 ? 'start' : (v === 20 ? 'end' : 'middle')); });
    s += '<rect class="tbar" id="stBar" x="' + x0 + '" y="38" width="2" height="28" rx="2"/>';
    s += '<text class="big" id="stTxt" x="' + (x0 + 10) + '" y="58"></text>';
    s += lab(x0, 124, 'Time to check one ballot', 'ink') + '<rect class="tbar alt" x="' + x0 + '" y="132" width="' + (0.42 * sc) + '" height="16" rx="2"/>' + '<text class="big" x="' + (x0 + 0.42 * sc + 10) + '" y="146">0.42 s</text>';
    var t = [0, 3.8, 8.2, 18.4];
    player(host, {
      w: 560, h: 160, label: 'The time to make one ballot grows with the number of coins. The time to check it stays the same.', scene: s,
      onStep: function (root, k) {
        var v = t[Math.max(1, k)], inbar = x0 + v * sc + 70 > 540;
        root.querySelector('#stBar').setAttribute('width', Math.max(2, v * sc));
        var tx = root.querySelector('#stTxt');
        tx.setAttribute('x', inbar ? x0 + v * sc - 64 : x0 + v * sc + 10);
        tx.textContent = v.toFixed(1) + ' s';
        tx.classList.toggle('inbar', inbar);
      },
      steps: [
        { cap: 'With one coin note, a ballot takes about 3.8 seconds on a laptop.', at: 280 },
        { cap: 'With three notes, it takes about 8.2 seconds, and the ballot stays about 214 kB.', at: 280 },
        { cap: 'With eight notes, it takes about 18.4 seconds, and a check takes about 0.42 seconds.', at: 280 }
      ]
    });
  };
})();
