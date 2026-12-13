/* Sumi: the living figures. A figure starts empty and builds up one element at a time: it names
   each part, then shows what moves between the parts. It plays by itself when its screen opens and
   ends on the full picture. A click (or Enter) pauses it, resumes it, or plays it again at the end.
   The words of each step appear under the stage, below the element that the step is about.
   With prefers-reduced-motion, the figure shows its full picture at once. No library is used. */
(function () {
  'use strict';
  var W = window.SUMI_DRAW, D = window.SUMI_DIAGRAMS;
  if (!W || !D) return;
  var box = W.box, arrow = W.arrow, seg = W.seg, lab = W.lab, esc = W.esc;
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
      return '<g class="tok tk-' + t.k + '" data-tok="' + id + '" transform="translate(' + t.x + ' ' + t.y + ')">' + shape(t) + '</g>';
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
        { cap: 'Ten submission servers stand between the voter and the record.', at: 310, focus: ['servers'] },
        { cap: 'A separate vote chain is the only record of the votes.', at: 310, focus: ['chain'] },
        { cap: 'Ten key holders share the one key that opens the result.', at: 520, focus: ['keys'] },
        { cap: '1. Register: the right to vote is proven on that chain.', at: 200, focus: ['wallet', 'chain'], moves: [{ t: 'reg', p: [[152, 126], [216, 76]] }] },
        { cap: '2. Split and deliver: the vote reaches the servers in 16 pieces.', at: 200, focus: ['wallet', 'servers'], hide: ['reg'],
          moves: [{ t: 'p1', p: [[150, 160], [214, 226]] }, { t: 'p2', p: [[150, 164], [214, 242]], d: 100 }, { t: 'p3', p: [[150, 168], [214, 258]], d: 200 }] },
        { cap: '3. Post and add: the servers and the chain decide what is recorded.', at: 310, focus: ['servers', 'chain'],
          moves: [{ t: 'p1', p: [[214, 226], [292, 200], [292, 100]] }, { t: 'p2', p: [[214, 242], [292, 206], [292, 116]], d: 75 }, { t: 'p3', p: [[214, 258], [292, 212], [292, 132]], d: 150 }] },
        { cap: '4. Decrypt: the result exists only when seven of ten key holders agree.', at: 480, focus: ['keys', 'result'], hide: ['p1', 'p2', 'p3'],
          moves: [{ t: 'sum', p: [[398, 94], [540, 94], [540, 196]] }] }
      ]
    });
  };
  D.weakPlay = function (host) {
    var s = todayBase(false);
    s += '<path class="wk-zone" data-in="2" data-k="group" d="M222 14H590V90H448V280H222Z"/>';
    s += K('spent', 5, box(20, 216, 120, 50, 'One party', 'spent coins list') + arrow(80, 216, 80, 168, 'soft'));
    s += mark(230, 24, '1', 1, 'chain') + mark(590, 90, '2', 2, 'group') + mark(390, 214, '3', 3, 'servers') + mark(390, 24, '4', 4, 'chain') + mark(140, 216, '5', 5, 'spent') + mark(580, 24, '6', 6, 'keys');
    player(host, {
      w: 600, h: 290, label: 'The same picture, with six weak points appearing one at a time.',
      scene: s,
      steps: [
        { cap: '1. A vote can be left out unseen: key holders decide what enters.', at: 310, focus: ['chain'] },
        { cap: '2. No separation of duties: one group runs servers, chain and key.', at: 400, focus: ['servers', 'chain', 'keys', 'group'] },
        { cap: '3. Operators learn your choice: it travels in clear text.', at: 310, focus: ['servers'] },
        { cap: '4. Every vote can be read later: quantum computers break curve encryption.', at: 310, focus: ['chain'] },
        { cap: '5. Nobody can check who may vote: one party computes the spent coins.', at: 150, focus: ['spent'] },
        { cap: '6. Each round waits for a joint key ceremony; seven can open any vote.', at: 420, focus: ['keys'] }
      ]
    });
  };

  /* ---------------------------------------------------------- what we want */
  D.goalsPlay = function (host) {
    var g = [
      ['Post-quantum', '', 'A vote recorded today stays closed', 'against a quantum computer.'],
      ['Private', '', 'No party sees a choice', 'or a weight.'],
      ['Decentralized', 'censorship resistant', 'Many independent parties carry ballots.', 'No single one can keep a ballot out.'],
      ['Modular', '', 'The authentication can change,', 'and the rest stays the same.']
    ];
    var s = '';
    g.forEach(function (r, i) {
      var y = 16 + i * 66;
      s += K('g' + i, i + 1, box(20, y, 190, 50, r[0], r[1] || '', 'goal') + lab(236, y + 21, r[2], 'ink') + lab(236, y + 39, r[3], 'ink'));
    });
    player(host, {
      w: 600, h: 276, band: 0, label: 'Four guarantees: post-quantum, private, decentralized and censorship resistant, modular.',
      scene: s,
      steps: g.map(function (r, i) { return { cap: '', focus: ['g' + i], ms: 800 }; })
    });
  };

  /* ---------------------------------------------------------- the four roles, one by one */
  D.roleWallet = function (host) {
    var s = K('wallet', 1, box(200, 54, 150, 56, 'Wallet', 'of the voter')) + K('send', 2, arrow(350, 82, 560, 82, 'soft'));
    player(host, {
      w: 600, h: 160, label: 'The wallet makes one ballot and sends it.', scene: s,
      tokens: { b: { k: 'ballot', x: 372, y: 68 } },
      steps: [
        { cap: 'The voter relies only on its own wallet.', at: 275, focus: ['wallet'] },
        { cap: 'It builds the whole ballot itself, then sends it out.', at: 380, focus: ['wallet', 'send'], moves: [{ t: 'b', p: [[372, 68], [540, 68]] }] }
      ]
    });
  };
  D.roleObserver = function (host) {
    var s = K('obs', 1, box(200, 54, 150, 56, 'Observer', 'anyone can run one'));
    s += K('in', 2, arrow(30, 82, 200, 82, 'soft'));
    s += K('chk', 3, check(275, 36, 3));
    s += K('peers', 4, box(470, 14, 110, 40, 'Peer', '', 'dash') + box(470, 110, 110, 40, 'Peer', '', 'dash') + arrow(350, 70, 470, 36, 'soft') + arrow(350, 94, 470, 128, 'soft'));
    player(host, {
      w: 600, h: 164, label: 'An observer receives a ballot, checks it and passes it on.', scene: s,
      tokens: { b: { k: 'ballot', x: 40, y: 68 }, c1: { k: 'ballot', x: 362, y: 58 }, c2: { k: 'ballot', x: 362, y: 106 } },
      steps: [
        { cap: 'Anyone can run an observer: no permission is needed.', at: 275, focus: ['obs'] },
        { cap: 'It receives a ballot,', at: 120, focus: ['obs', 'in'], moves: [{ t: 'b', p: [[40, 68], [184, 68]] }] },
        { cap: 'checks both of its proofs,', at: 275, focus: ['obs', 'chk'] },
        { cap: 'and passes it on, so many copies exist.', at: 420, focus: ['obs', 'peers'], moves: [{ t: 'c1', p: [[362, 58], [452, 30]] }, { t: 'c2', p: [[362, 106], [452, 136]], d: 75 }] }
      ]
    });
  };
  D.roleClerk = function (host) {
    var s = K('clerk', 1, box(200, 24, 150, 56, 'Clerk', 'named for the round'));
    s += K('zc', 3, box(200, 150, 150, 46, 'Zcash') + arrow(275, 80, 275, 150, 'soft'));
    s += K('nokey', 4, lab(372, 56, 'no decryption key', 'seal'));
    player(host, {
      w: 600, h: 206, label: 'A clerk holds every ballot, writes a receipt on Zcash and holds no decryption key.', scene: s,
      tokens: { b: { k: 'ballot', x: 40, y: 52 }, r: { k: 'root', x: 292, y: 96 } },
      steps: [
        { cap: 'Everyone knows the clerks: the round file names them.', at: 275, focus: ['clerk'] },
        { cap: 'It holds every ballot, so the data stays available.', at: 160, focus: ['clerk'], moves: [{ t: 'b', p: [[40, 52], [184, 52]] }] },
        { cap: 'Its receipt on Zcash is public proof that it got the ballot.', at: 275, focus: ['clerk', 'zc'], moves: [{ t: 'r', p: [[292, 92], [292, 134]] }] },
        { cap: 'It holds no decryption key, so it cannot read a ballot.', at: 420, focus: ['clerk', 'nokey'] }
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
        { cap: 'A trustee can open the count, never a single vote.', at: 335, focus: ['tr'] },
        { cap: 'Its key is its own and lives for one round only.', at: 420, focus: ['tr'], show: ['key'] },
        { cap: 'No wallet reaches it, so it never learns who voted.', at: 300, focus: ['tr', 'wall'], moves: [{ t: 'b', p: [[40, 68], [180, 68]] }] }
      ]
    });
  };
  D.rolesPlay = function (host) {
    var s = '';
    s += K('wallet', 1, box(16, 120, 100, 50, 'Wallet'));
    s += K('net', 1, '<rect class="zone" x="140" y="10" width="240" height="252" rx="6"/>' +
      [0, 1, 2].map(function (i) { return box(190, 24 + i * 50, 150, 38, 'Named clerk ' + (i + 1)); }).join('') +
      box(190, 174, 150, 38, 'Observer A', '', 'dash') + box(190, 218, 150, 38, 'Observer B', '', 'dash'));
    s += K('zc', 1, box(430, 20, 150, 86, 'Zcash'));
    s += K('tr', 1, '<rect class="zone" x="430" y="128" width="150" height="134" rx="6"/>' + ['1', '2', 'N'].map(function (k, i) { return box(446, 140 + i * 40, 118, 30, 'Trustee ' + k); }).join(''));
    var T = {
      b1: { k: 'ballot', x: 124, y: 140 }, b2: { k: 'ballot', x: 124, y: 150 }, b3: { k: 'ballot', x: 172, y: 43 }, b4: { k: 'ballot', x: 172, y: 193 }, b5: { k: 'ballot', x: 172, y: 193 },
      r1: { k: 'root', x: 352, y: 43 }, r2: { k: 'root', x: 352, y: 93 }, r3: { k: 'root', x: 352, y: 143 },
      f1: { k: 'ballot', x: 360, y: 236 }, f2: { k: 'ballot', x: 360, y: 236 }, f3: { k: 'ballot', x: 360, y: 236 }
    };
    player(host, {
      w: 600, h: 270, label: 'The four roles together: a ballot goes from the wallet to the clerks and observers; clerks write receipts on Zcash; trustees fetch the ballots.',
      scene: s, tokens: T,
      steps: [
        { cap: 'No party both meets the voter and holds a key.', at: 300 },
        { cap: 'The ballot enters at two parties, so neither can stop it alone.', at: 200, focus: ['wallet', 'net'], moves: [{ t: 'b1', p: [[124, 140], [172, 43]] }, { t: 'b2', p: [[124, 150], [172, 193]], d: 75 }] },
        { cap: 'Every clerk and observer holds a copy, so the ballot cannot vanish.', at: 260, focus: ['net'], moves: [{ t: 'b3', p: [[172, 43], [172, 93]] }, { t: 'b4', p: [[172, 193], [172, 143]] }, { t: 'b5', p: [[172, 193], [172, 237]] }] },
        { cap: 'Each clerk writes a receipt on Zcash: public proof that it holds it.', at: 420, focus: ['net', 'zc'], moves: [{ t: 'r1', p: [[352, 43], [416, 36]] }, { t: 'r2', p: [[352, 93], [416, 60]], d: 75 }, { t: 'r3', p: [[352, 143], [416, 84]], d: 150 }] },
        { cap: 'The trustees fetch the ballots at the end. They never meet the voter.', at: 420, focus: ['net', 'tr'], moves: [{ t: 'f1', p: [[360, 236], [404, 236], [404, 155], [432, 155]] }, { t: 'f2', p: [[360, 236], [404, 236], [404, 195], [432, 195]], d: 75 }, { t: 'f3', p: [[360, 236], [432, 235]], d: 150 }] }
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
        { cap: 'The vote, encrypted: nobody can read it.', at: 300, focus: ['enc'] },
        { cap: 'It proves the right to vote and its weight, with no name.', at: 232, focus: ['p1'] },
        { cap: 'A vote with a wrong weight fails this proof.', at: 367, focus: ['p2'] },
        { cap: 'No voter counts twice: only the first ballot with a tag counts.', at: 270, focus: ['tag'] },
        { cap: 'No name, no signature, and anyone can check it with public data.', at: 300, focus: ['seal', 'enc', 'p1', 'p2', 'tag'] }
      ]
    });
  };

  /* ---------------------------------------------------------- encryption: votes add without being opened */
  D.encAddPlay = function (host) {
    var s = '';
    s += K('a', 1, box(20, 30, 130, 50, 'Voter A', 'vote: 3', 'r-wallet'));
    s += K('b', 2, box(20, 184, 130, 50, 'Voter B', 'vote: 4', 'r-wallet'));
    s += K('sum', 4, '<g data-out="5">' + lab(300, 168, 'still encrypted', 'ink', 'middle') + '</g>');
    s += K('tr', 5, box(450, 104, 130, 56, 'Trustee', 'opens only sums') + lab(515, 184, 'the sum: 7', 'good', 'middle'));
    player(host, {
      w: 600, h: 250, label: 'Two encrypted votes add into one encrypted sum, and the trustee opens only the sum.', scene: s,
      tokens: { ca: { k: 'ct', x: 196, y: 55, txt: 'E(3)' }, cb: { k: 'ct', x: 196, y: 209, txt: 'E(4)' }, cs: { k: 'ct', x: 300, y: 132, txt: 'E(7)' } },
      steps: [
        { cap: 'Voter A encrypts the vote 3. Nobody can read it now.', at: 120, focus: ['a'], show: ['ca'] },
        { cap: 'Voter B encrypts the vote 4.', at: 120, focus: ['b'], show: ['cb'] },
        { cap: 'Anyone adds the two encrypted votes without opening them.', at: 300, focus: ['a', 'b'], moves: [{ t: 'ca', p: [[196, 55], [300, 106]] }, { t: 'cb', p: [[196, 209], [300, 158]] }] },
        { cap: 'The result is one encrypted sum, E(7), holding 3 + 4.', at: 300, focus: ['sum'], hide: ['ca', 'cb'], show: ['cs'] },
        { cap: 'The trustee opens only the sum, 7, never a single vote.', at: 420, focus: ['tr'], moves: [{ t: 'cs', p: [[300, 132], [414, 132]] }] }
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
        { cap: 'The counted ballots are public: their list is fixed on Zcash.', at: 160, focus: ['list'], show: ['c3', 'c4'] },
        { cap: 'Anyone adds them: E(3) + E(4) = E(7). Nobody is trusted for it.', at: 200, focus: ['any'], hide: ['c3', 'c4'], show: ['cs'] },
        { cap: 'The trustee publishes 7 with a proof for that E(7): accepted.', at: 420, focus: ['tr', 'ok', 'any'], show: ['ok'] },
        { cap: 'A false total, 8, has no valid proof for E(7): refused.', at: 420, focus: ['no1'], show: ['b1'] },
        { cap: 'The total of another sum, E(3) alone, fits no proof for E(7): refused.', at: 420, focus: ['no2'], show: ['b2'] }
      ]
    });
  };

  /* ---------------------------------------------------------- authentication as a module */
  D.authPlay = function (host) {
    var s = '';
    s += K('mod', 1, box(20, 70, 180, 66, 'Authentication module', 'for coin holders', 'r-wallet'));
    s += K('rest', 2, box(320, 56, 260, 94, 'The rest of the system', ['the ballot, the encryption,', 'the board and the count'], 'ink'));
    s += K('border', 3, seg(250, 14, 250, 240, 'rule seal', 'stroke-dasharray="6 4"'));
    s += K('other', 4, box(20, 176, 180, 56, 'Another module', 'a list of persons', 'dash'));
    player(host, {
      w: 600, h: 250, label: 'The authentication module proves the right to vote and gives two values to the rest of the system. Another module can take its place.', scene: s,
      tokens: { n1: { k: 'note', x: 60, y: 22 }, n2: { k: 'note', x: 110, y: 22 }, n3: { k: 'note', x: 160, y: 22 }, tg: { k: 'pill', x: 214, y: 90, txt: 'tag' }, wt: { k: 'pill', x: 214, y: 118, txt: 'weight, hidden' } },
      steps: [
        { cap: 'Only the module knows the voting rule. For coin holders, it checks coins.', at: 110, focus: ['mod'],
          show: ['n1', 'n2', 'n3'], moves: [{ t: 'n1', p: [[60, 22], [60, 58]] }, { t: 'n2', p: [[110, 22], [110, 58]], d: 60 }, { t: 'n3', p: [[160, 22], [160, 58]], d: 120 }] },
        { cap: 'The rest of the system never sees coins or keys.', at: 450, focus: ['rest'], hide: ['n1', 'n2', 'n3'] },
        { cap: 'Only two values cross the border: a tag and a hidden weight.', at: 300, focus: ['mod', 'border', 'rest'], moves: [{ t: 'tg', p: [[214, 90], [282, 76]] }, { t: 'wt', p: [[214, 118], [282, 172]], d: 75 }] },
        { cap: 'Another module can take its place. The rest does not change.', at: 120, focus: ['other', 'border'] }
      ]
    });
  };

  /* ---------------------------------------------------------- casting */
  D.castWays = function (host) {
    var s = '';
    s += K('w', 1, box(20, 112, 120, 56, 'Wallet', 'one ballot'));
    s += K('c', 2, box(410, 20, 170, 50, 'Clerk') + arrow(140, 124, 410, 45, 'soft'));
    s += K('o', 3, box(410, 115, 170, 50, 'Observer') + arrow(140, 140, 410, 140, 'soft'));
    s += K('z', 4, box(410, 210, 170, 50, 'Zcash', 'an open entry') + arrow(140, 156, 410, 235, 'soft'));
    player(host, {
      w: 600, h: 270, label: 'A wallet can send its ballot to a clerk, to an observer, or write its hash on Zcash.', scene: s,
      tokens: { b1: { k: 'ballot', x: 152, y: 118 }, b2: { k: 'ballot', x: 152, y: 140 }, h: { k: 'pill', x: 160, y: 176, txt: 'hash' } },
      steps: [
        { cap: 'The voter has several ways in and needs only one:', at: 80, focus: ['w'] },
        { cap: 'through a clerk,', at: 495, focus: ['w', 'c'], moves: [{ t: 'b1', p: [[152, 118], [394, 46]] }] },
        { cap: 'through an observer,', at: 495, focus: ['w', 'o'], moves: [{ t: 'b2', p: [[152, 140], [394, 140]] }] },
        { cap: 'or on Zcash itself: an open entry, public evidence of the ballot.', at: 400, focus: ['w', 'z'], moves: [{ t: 'h', p: [[160, 176], [376, 236]] }] },
        { cap: 'No single party is the way in: this is decentralization.', at: 300 }
      ]
    });
  };
  D.castPlay = function (host) {
    var N = { C1: [170, 26], C2: [410, 26], C3: [434, 140], OA: [170, 256], OB: [410, 256] };
    var E = [['C1', 'C2'], ['C1', 'OA'], ['C1', 'C3'], ['C2', 'C3'], ['C2', 'OB'], ['OA', 'OB'], ['OA', 'C3'], ['OB', 'C3']];
    var c = function (k) { return [N[k][0] + 58, N[k][1] + 23]; };
    var names = { C1: 'Clerk 1', C2: 'Clerk 2', C3: 'Clerk 3', OA: 'Observer A', OB: 'Observer B' };
    var s = '';
    s += K('net', 1, E.map(function (e) { return seg(c(e[0])[0], c(e[0])[1], c(e[1])[0], c(e[1])[1], 'rule'); }).join('') +
      Object.keys(N).map(function (k) { return box(N[k][0], N[k][1], 116, 46, names[k]); }).join(''));
    s += K('w', 1, box(10, 140, 96, 50, 'Wallet'));
    s += K('drop', 3, '<rect class="drop" x="162" y="18" width="132" height="62" rx="6"/>');
    var T = { b1: { k: 'ballot', x: 116, y: 150 }, b2: { k: 'ballot', x: 116, y: 180 }, b3: { k: 'ballot', x: 156, y: 279 }, b4: { k: 'ballot', x: 156, y: 279 }, b5: { k: 'ballot', x: 420, y: 186 } };
    player(host, {
      w: 560, h: 310, label: 'Clerk 1 drops a ballot. Observer A passes it on, and clerks 2 and 3 hold it.', scene: s, tokens: T,
      steps: [
        { cap: 'Many independent nodes carry each ballot.', at: 280, focus: ['net'] },
        { cap: 'The ballot enters at two nodes with different operators.', at: 200, focus: ['w', 'net'], moves: [{ t: 'b1', p: [[116, 150], [156, 49]] }, { t: 'b2', p: [[116, 180], [156, 279]], d: 75 }] },
        { cap: 'A dishonest clerk drops it, without knowing which vote it drops.', at: 228, focus: ['drop', 'net'], hide: ['b1'] },
        { cap: 'The other entry point passes it on.', at: 300, focus: ['net'], moves: [{ t: 'b3', p: [[156, 279], [156, 300], [420, 300], [420, 186]] }, { t: 'b4', p: [[156, 279], [156, 304], [398, 304], [398, 279]], d: 75 }] },
        { cap: 'Clerks 2 and 3 hold it: this is censorship resistance.', at: 300, moves: [{ t: 'b5', p: [[420, 186], [420, 120], [470, 96]] }] }
      ]
    });
  };

  /* ---------------------------------------------------------- the board: Zcash, the fingerprint and the clerks */
  D.boardChain = function (host) {
    var s = '';
    s += K('zc', 1, box(200, 212, 380, 46, 'Zcash', 'the board: order, time, no rewrite'));
    s += K('ballot', 2, box(20, 30, 140, 56, 'Ballot', 'about 214 kB'));
    s += K('nofit', 2, check(262, 176, 2, true) + lab(282, 181, 'too large for a record', 'seal'));
    s += K('clerks', 4, box(420, 24, 160, 74, 'Named clerks', ['hold every ballot', 'and serve it']));
    player(host, {
      w: 600, h: 268, label: 'Zcash is the board. A ballot does not fit on it, so only its fingerprint goes there. The ballot itself goes to the clerks, which then state on Zcash what they hold.', scene: s,
      tokens: {
        big: { k: 'ballot', x: 176, y: 58 }, fp: { k: 'pill', x: 176, y: 100, txt: '32 bytes' },
        b2: { k: 'ballot', x: 176, y: 50 }, cert: { k: 'root', x: 500, y: 112 }
      },
      steps: [
        { cap: 'Zcash is the board: order, time, and a record nobody rewrites.', at: 390, focus: ['zc'] },
        { cap: 'A ballot of about 214 kB does not fit in a Zcash record.', at: 220, focus: ['ballot', 'nofit', 'zc'], moves: [{ t: 'big', p: [[176, 58], [240, 140]] }] },
        { cap: 'So only a 32-byte fingerprint of the ballots goes on Zcash.', at: 300, focus: ['ballot', 'zc'], hide: ['big'], moves: [{ t: 'fp', p: [[176, 100], [222, 194]] }] },
        { cap: 'The ballot itself goes to the clerks, which keep it available.', at: 420, focus: ['ballot', 'clerks'], moves: [{ t: 'b2', p: [[176, 50], [404, 50]] }] },
        { cap: 'After the round, the clerks state on Zcash what they hold.', at: 450, focus: ['clerks', 'zc'], moves: [{ t: 'cert', p: [[500, 112], [500, 196]] }] }
      ]
    });
  };

  /* ---------------------------------------------------------- the board: clerks keep the ballots available */
  D.receiptsPlay = function (host) {
    var s = '';
    s += K('cl', 1, [0, 1, 2].map(function (i) { return box(20, 20 + i * 60, 110, 44, 'Clerk ' + (i + 1)); }).join(''));
    s += K('zc', 3, box(200, 214, 380, 46, 'Zcash', 'one receipt from each clerk'));
    s += K('obs', 4, box(460, 80, 120, 44, 'Observer'));
    var T = {
      b1: { k: 'ballot', x: 300, y: 10 }, b2: { k: 'ballot', x: 300, y: 10 }, b3: { k: 'ballot', x: 300, y: 10 },
      r1: { k: 'root', x: 160, y: 42 }, r2: { k: 'root', x: 160, y: 102 }, r3: { k: 'root', x: 160, y: 162 },
      f: { k: 'ballot', x: 146, y: 112 }
    };
    player(host, {
      w: 600, h: 270, label: 'A ballot reaches every clerk. Each clerk writes a receipt on Zcash. An observer can fetch the ballot from a clerk.', scene: s, tokens: T,
      steps: [
        { cap: 'No single clerk holds the list: each clerk keeps its own log.', at: 75, focus: ['cl'] },
        { cap: 'Your ballot reaches every clerk, so many copies exist.', at: 200, focus: ['cl'], moves: [{ t: 'b1', p: [[300, 10], [146, 42]] }, { t: 'b2', p: [[300, 10], [146, 102]], d: 60 }, { t: 'b3', p: [[300, 10], [146, 162]], d: 120 }] },
        { cap: 'Each clerk writes a receipt on Zcash at once: a batch root.', at: 390, focus: ['cl', 'zc'], show: ['r1', 'r2', 'r3'],
          moves: [{ t: 'r1', p: [[160, 42], [250, 42], [250, 200]] }, { t: 'r2', p: [[160, 102], [310, 102], [310, 200]], d: 75 }, { t: 'r3', p: [[160, 162], [370, 162], [370, 200]], d: 150 }] },
        { cap: 'Anyone can fetch the ballot from a clerk: the data stays available.', at: 400, focus: ['cl', 'obs'], moves: [{ t: 'f', p: [[146, 112], [190, 132], [440, 132], [446, 102]] }] }
      ]
    });
  };

  /* ---------------------------------------------------------- agreement: certificates */
  D.closePlay = function (host) {
    var s = '', i, j;
    for (j = 0; j < 5; j++) s += K('hd', 1, lab(220 + j * 56, 30, 'log ' + (j + 1), 'ink', 'middle'));
    for (i = 0; i < 5; i++) {
      var y = 40 + i * 36, bad = i === 4;
      s += K(bad ? 'c5' : 'cl', 1, box(20, y, 110, 28, 'Clerk ' + (i + 1), '', bad ? 'seal dash' : '') + (bad ? lab(138, y + 18, 'hid X', 'seal') : ''));
      for (j = 0; j < 5; j++) {
        var bit = bad ? (j === 4 ? 1 : 0) : (j === 4 ? 0 : 1);
        s += '<text class="bit' + (bit ? '' : ' zero') + '" data-k="bits" data-in="2" style="transition-delay:' + (i * 0.08).toFixed(2) + 's" x="' + (220 + j * 56) + '" y="' + (y + 19) + '" text-anchor="middle">' + bit + '</text>';
      }
    }
    for (j = 0; j < 5; j++) {
      var ok = j < 4;
      s += K('cnt', 3, '<rect class="colmark ' + (ok ? 'ok' : 'no') + '" x="' + (196 + j * 56) + '" y="16" width="48" height="210" rx="5"/>' +
        lab(220 + j * 56, 244, ok ? '4 of 5' : '1 of 5', ok ? 'good' : 'seal', 'middle') + lab(220 + j * 56, 258, ok ? 'counts' : 'dropped', ok ? 'good' : 'seal', 'middle'));
    }
    s += K('fl', 4, box(510, 60, 80, 140, 'Final list', ['the ballots', 'that count'], 'ink'));
    var T = {}, fm = [];
    for (j = 0; j < 4; j++) {
      T['f' + j] = { k: 'ballot', x: 220 + j * 56, y: 274 };
      fm.push({ t: 'f' + j, p: [[220 + j * 56, 274], [494, 274], [494, 92 + j * 26]], d: j * 75 });
    }
    player(host, {
      w: 600, h: 284, label: 'Five clerks write certificates of bits. Logs with a majority count. Everyone reads the same bits and gets the same final list.', scene: s, tokens: T,
      steps: [
        { cap: 'A dishonest clerk, clerk 5, hid one ballot, X, behind its receipt.', at: 160, focus: ['cl', 'c5', 'hd'] },
        { cap: 'Each of the five named clerks states on Zcash which logs it holds.', at: 330, focus: ['bits', 'cl', 'c5', 'hd'] },
        { cap: 'A hidden ballot costs the whole log: log 5 is dropped.', at: 330, focus: ['bits', 'cnt', 'hd'] },
        { cap: 'Everyone reads the same bits, so everyone gets the same list.', at: 420, focus: ['fl', 'cnt'], show: ['f0', 'f1', 'f2', 'f3'], moves: fm }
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
        { cap: 'Three encrypted ballots, each with a part for each trustee.', at: 160, focus: ['rows'] },
        { cap: 'Anyone adds the parts, column by column. The sums stay encrypted.', at: 160, focus: ['sums', 'rows'] },
        { cap: 'A trustee opens only its sum, never a single ballot.', at: 420, focus: ['tr', 'sums'], show: ['s0', 's1', 's2'], moves: mv },
        { cap: 'Anyone can check each total: it comes with a proof.', at: 440, focus: ['tr', 'pub'] }
      ]
    });
  };

  /* ---------------------------------------------------------- the result */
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
        { cap: 'An absent trustee does not stop the result: trustee 4 is absent.', at: 85, focus: ['tr'], show: Object.keys(T) },
        { cap: 'Anyone fetches the totals and checks each proof.', at: 315, focus: ['any'], moves: mv },
        { cap: 'Only T of them are needed. Here T is 3.', at: 315, focus: ['any', 't3'] },
        { cap: 'Any 3 valid totals give the same result for each option.', at: 420, focus: ['res'] }
      ]
    });
  };

  /* ---------------------------------------------------------- what we still trust */
  D.trustPlay = function (host) {
    var s = '', i;
    s += K('cl', 1, lab(20, 26, 'Clerks', 'ink') + [0, 1, 2, 3, 4].map(function (i) { return '<circle class="who r-clerk-c" cx="' + (40 + i * 44) + '" cy="70" r="16"/>'; }).join(''));
    s += K('tr', 3, lab(340, 26, 'Trustees', 'ink') + [0, 1, 2, 3, 4].map(function (i) { return '<circle class="who r-trustee-c" cx="' + (360 + i * 44) + '" cy="70" r="16"/>'; }).join(''));
    for (i = 0; i < 3; i++) {
      s += '<circle class="hl ok" data-in="1" data-out="2" cx="' + (40 + i * 44) + '" cy="70" r="21"/>';
      s += '<circle class="hl no" data-in="2" cx="' + (40 + i * 44) + '" cy="70" r="21"/>';
      if (i < 2) s += '<circle class="hl gold" data-in="3" data-out="4" cx="' + (360 + i * 44) + '" cy="70" r="21"/>';
      s += '<circle class="hl no" data-in="4" cx="' + (360 + i * 44) + '" cy="70" r="21"/>';
    }
    player(host, {
      w: 600, h: 110, label: 'A majority of the clerks must be honest. Fewer than T trustees may work together.', scene: s,
      steps: [
        { cap: 'With an honest majority of clerks, every valid ballot counts.', at: 128, focus: ['cl'] },
        { cap: 'A dishonest majority can leave a ballot out, but not read or change it.', at: 200, focus: ['cl'] },
        { cap: 'Fewer than T trustees together learn nothing. Here T is 3.', at: 450, focus: ['tr'] },
        { cap: 'Three trustees together could read each ballot, but not change the result.', at: 420, focus: ['tr'] }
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
        { cap: 'One coin note: about 3.8 seconds on a laptop.', at: 280 },
        { cap: 'Three notes: about 8.2 seconds. The ballot stays about 214 kB.', at: 280 },
        { cap: 'Eight notes: about 18.4 seconds. A check always takes about 0.42 s.', at: 280 }
      ]
    });
  };
})();
