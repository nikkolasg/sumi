/* Sumi: the diagrams. Each function draws one figure into a host element.
   Drawings are inline SVG with native shapes. Controls are HTML buttons and sliders. */
(function () {
  'use strict';
  var D = {};

  /* ---------------------------------------------------------- helpers */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function svg(w, h, label, inner) {
    return '<div class="dg-scroll"><svg class="dg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '">' + inner + '</svg></div>';
  }
  /* Each role has one colour everywhere: the class follows from the title of the box. */
  function role(t) {
    t = String(t || '');
    if (/^(Wallet|Your wallet|A wallet)/.test(t)) return ' r-wallet';
    if (/^(Observer|An observer|Each observer|Any party)/.test(t)) return ' r-observer';
    if (/^(Clerk|Clerks|A clerk|Each clerk|Named clerk|Clerks and observers)/.test(t)) return /observers/.test(t) ? ' r-net' : ' r-clerk';
    if (/^(Trustee|Trustees|Each trustee|Its block|Its domain)/.test(t)) return ' r-trustee';
    if (/^(Zcash)/.test(t)) return ' r-zcash';
    if (/^(Vote chain|Key holders|Submission servers|Validators|One party)/.test(t)) return ' r-old';
    if (/^(Administrators|Round file|Static file)/.test(t)) return ' r-admin';
    return '';
  }
  function box(x, y, w, h, t, s, cls, attr) {
    var cx = x + w / 2, cy = y + h / 2;
    if (!/\b(seal|good|r-[a-z]+)\b/.test(cls || '')) cls = (cls || '') + role(t);
    var subs = s ? (Array.isArray(s) ? s : [s]) : [];
    var o = '<g class="b ' + (cls || '') + '" ' + (attr || '') + '><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/>';
    var ty = subs.length ? cy - 2 - (subs.length - 1) * 6.5 : cy + 4.5;
    if (!t) ty -= 13;
    if (t) o += '<text class="bt" x="' + cx + '" y="' + ty + '" text-anchor="middle">' + esc(t) + '</text>';
    subs.forEach(function (line, i) {
      o += '<text class="bs" x="' + cx + '" y="' + (ty + 14.5 + i * 13) + '" text-anchor="middle">' + esc(line) + '</text>';
    });
    return o + '</g>';
  }
  function arrow(x1, y1, x2, y2, cls, attr) {
    var a = Math.atan2(y2 - y1, x2 - x1), L = 8, Wd = 3.6;
    var bx = x2 - L * Math.cos(a), by = y2 - L * Math.sin(a);
    var p1 = (bx - Wd * Math.sin(a)).toFixed(1) + ',' + (by + Wd * Math.cos(a)).toFixed(1);
    var p2 = (bx + Wd * Math.sin(a)).toFixed(1) + ',' + (by - Wd * Math.cos(a)).toFixed(1);
    return '<g class="a ' + (cls || '') + '" ' + (attr || '') + '><line x1="' + x1 + '" y1="' + y1 + '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '"/>' +
      '<polygon points="' + x2 + ',' + y2 + ' ' + p1 + ' ' + p2 + '"/></g>';
  }
  function seg(x1, y1, x2, y2, cls, attr) {
    return '<line class="' + (cls || 'rule') + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" ' + (attr || '') + '/>';
  }
  function lab(x, y, s, cls, anchor, attr) {
    return '<text class="lab ' + (cls || '') + '" x="' + x + '" y="' + y + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + ' ' + (attr || '') + '>' + esc(s) + '</text>';
  }
  function rect(x, y, w, h, cls, attr) {
    return '<rect class="' + (cls || '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" ' + (attr || '') + '/>';
  }
  function chips(items, sel, name) {
    return items.map(function (it) {
      return '<button type="button" class="btn" data-chip="' + esc(it[0]) + '"' + (name ? ' data-group="' + name + '"' : '') + ' aria-pressed="' + (String(it[0]) === String(sel) ? 'true' : 'false') + '">' + esc(it[1]) + '</button>';
    }).join('');
  }
  function onPick(host, fn) {
    host.addEventListener('click', function (e) {
      var g = e.target.closest && e.target.closest('[data-pick]');
      if (g && host.contains(g)) fn(g.getAttribute('data-pick'), g);
    });
    host.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var g = e.target.closest && e.target.closest('[data-pick]');
      if (g && host.contains(g)) { e.preventDefault(); fn(g.getAttribute('data-pick'), g); }
    });
  }
  function onChip(host, fn) {
    host.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-chip]');
      if (b && host.contains(b)) fn(b.getAttribute('data-chip'), b.getAttribute('data-group'), b);
    });
  }
  function pick(id, label) { return 'data-pick="' + id + '" tabindex="0" role="button" aria-label="' + esc(label) + '"'; }
  function link(id, label) { return 'data-go="' + id + '" tabindex="0" role="link" aria-label="' + esc(label) + '" style="cursor:pointer"'; }
  function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* A figure with steps. Elements with data-step="k" belong to step k. */
  function stepper(host, drawing, steps, intro) {
    if (window.SUMI_STEPPER) return window.SUMI_STEPPER(host, drawing, steps, intro);
    host.innerHTML = '<div class="ctl"><button type="button" class="btn" data-st="prev">&larr; Back</button>' +
      '<button type="button" class="btn primary" data-st="next">Next step &rarr;</button>' +
      '<button type="button" class="btn" data-st="all">Show all</button><span class="ctl-l" data-st-lab></span></div>' +
      drawing + '<div class="readout" aria-live="polite"></div>';
    var cur = 0;
    function upd() {
      var els = host.querySelectorAll('[data-step]');
      for (var i = 0; i < els.length; i++) {
        var k = +els[i].getAttribute('data-step');
        els[i].classList.toggle('todo', cur > 0 && k > cur);
        els[i].classList.toggle('now', cur > 0 && k === cur);
      }
      host.querySelector('[data-st-lab]').textContent = cur ? 'Step ' + cur + ' of ' + steps.length : 'All ' + steps.length + ' steps';
      host.querySelector('.readout').innerHTML = cur ? '<p><strong>' + cur + '.</strong> ' + esc(steps[cur - 1]) + '</p>' : '<p>' + esc(intro) + '</p>';
      host.querySelector('[data-st="prev"]').disabled = cur <= 1;
      host.querySelector('[data-st="next"]').disabled = cur >= steps.length;
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-st]');
      if (!b) return;
      var k = b.getAttribute('data-st');
      if (k === 'all') cur = 0;
      else if (k === 'next') cur = Math.min(steps.length, cur + 1);
      else cur = Math.max(1, cur - 1);
      upd();
    });
    upd();
  }

  /* ---------------------------------------------------------- today and its weak points */
  function todayDrawing(marks) {
    var s = '';
    function st(k) { return 'data-s="' + k + '"'; }
    s += box(10, 16, 132, 44, 'Zcash', 'the snapshot', '', st('1'));
    s += box(10, 140, 132, 50, 'Wallet', '', '', st('1 2'));
    s += box(10, 270, 132, 50, 'Set of spent notes', '', '', st('1'));
    s += box(260, 40, 150, 60, 'Vote chain', 'encrypted pieces add', 'wash', st('1 3 4'));
    s += box(260, 250, 150, 60, 'Submission servers', '10 servers', '', st('2 3'));
    s += box(465, 40, 125, 60, 'Key holders', 'one election key', '', st('4'));
    s += box(465, 250, 125, 60, 'Result', '', 'ink', st('4'));
    s += arrow(76, 60, 76, 140, 'soft', st('1')) + lab(84, 104, 'notes', '', '', st('1'));
    s += arrow(76, 270, 76, 190, 'soft', st('1')) + lab(84, 236, 'not spent', '', '', st('1'));
    s += arrow(142, 150, 260, 84, '', st('1')) + lab(146, 98, 'registration', 'ink', '', st('1'));
    s += arrow(142, 180, 260, 266, '', st('2')) + lab(150, 248, '16 pieces', 'ink', '', st('2'));
    s += arrow(335, 250, 335, 100, '', st('3')) + lab(343, 172, 'one proof', 'ink', '', st('3')) + lab(343, 185, 'for each piece', 'ink', '', st('3'));
    s += arrow(410, 70, 465, 70, '', st('4')) + lab(437, 32, 'encrypted totals', 'ink', 'middle', st('4'));
    s += arrow(527, 100, 527, 250, '', st('4')) + lab(520, 172, '7 of 10', 'ink', 'end', st('4')) + lab(520, 185, 'decrypt', 'ink', 'end', st('4'));
    if (marks) {
      s += '<path class="nofill st-seal" stroke-dasharray="5 4" d="M250 14H596V112H442V320H250Z"/>';
      var m = [['open-choice', 410, 250, '1'], ['one-group', 586, 14, '2'], ['vote-chain', 298, 40, '3'], ['harvest', 380, 40, '4'], ['spent-set', 142, 270, '5']];
      m.forEach(function (k) {
        s += '<g class="mk" ' + pick(k[0], 'Weak point ' + k[3]) + '><circle cx="' + k[1] + '" cy="' + k[2] + '" r="11"/><text x="' + k[1] + '" y="' + (k[2] + 4) + '" text-anchor="middle">' + k[3] + '</text></g>';
      });
    }
    return svg(600, 336, 'The present protocol: a wallet, a vote chain, ten submission servers, ten key holders and the result.', s);
  }

  D.today = function (host) {
    var texts = {
      0: 'Select a move. The picture then shows only the parts of that move.',
      1: 'Register. The wallet proves on the vote chain that it owns notes at the snapshot, and that they are not spent.',
      2: 'Split and deliver. The wallet splits its weight into 16 pieces and sends them to submission servers.',
      3: 'Post and add. A server builds one proof for each piece and posts it. The chain adds the encrypted pieces of each option.',
      4: 'Decrypt. Seven of the ten key holders decrypt the totals together. That gives the result.'
    };
    host.innerHTML = '<div class="ctl">' + chips([[0, 'All'], [1, '1 Register'], [2, '2 Split and deliver'], [3, '3 Post and add'], [4, '4 Decrypt']], 0) + '</div>' +
      todayDrawing(false) + '<div class="readout" aria-live="polite"></div>';
    function upd(k) {
      var els = host.querySelectorAll('[data-s]');
      for (var i = 0; i < els.length; i++) {
        var on = k === 0 || (' ' + els[i].getAttribute('data-s') + ' ').indexOf(' ' + k + ' ') >= 0;
        els[i].classList.toggle('dim', !on);
      }
      var bs = host.querySelectorAll('[data-chip]');
      for (var j = 0; j < bs.length; j++) bs[j].setAttribute('aria-pressed', +bs[j].getAttribute('data-chip') === k ? 'true' : 'false');
      host.querySelector('.readout').innerHTML = '<p>' + texts[k] + '</p>';
    }
    onChip(host, function (v) { upd(+v); });
    upd(0);
  };

  D.weak = function (host) {
    var t = {
      'open-choice': ['1. The choice is not encrypted.', 'A server reads the choice, and it needs no key. A party that sees the choice can also filter by it.'],
      'one-group': ['2. One group has three roles.', 'The dashed line shows the group. The same ten organisations run the servers, the chain and the key.'],
      'vote-chain': ['3. The key holders run the vote chain.', 'The validators decide which votes go in. A vote that they leave out leaves no trace.'],
      'harvest': ['4. The record is not post-quantum.', 'The chain keeps the encrypted pieces for all time. A quantum computer opens them later.'],
      'spent-set': ['5. One party computes the set of spent notes.', 'Nobody computes it again. One missing value lets the same coins vote two times.']
    };
    host.innerHTML = todayDrawing(true) + '<div class="readout" aria-live="polite"></div>';
    function upd(id) {
      var ms = host.querySelectorAll('.mk');
      for (var i = 0; i < ms.length; i++) ms[i].classList.toggle('sel', ms[i].getAttribute('data-pick') === id);
      host.querySelector('.readout').innerHTML = '<p><strong>' + t[id][0] + '</strong> ' + t[id][1] + '</p>';
    }
    onPick(host, upd);
    upd('open-choice');
  };

  /* ---------------------------------------------------------- small static figures */
  function rowPair(x, y, w, left, right, cls) {
    return '<g class="b ' + (cls || '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="38" rx="3"/>' +
      '<text class="bt" x="' + (x + 12) + '" y="' + (y + 23.5) + '">' + esc(left) + '</text></g>' +
      lab(x + w - 12, y + 23.5, right, cls === 'seal' ? 'seal' : (cls === 'good' ? 'good' : ''), 'end');
  }
  D.openChoice = function (host) {
    var s = lab(10, 18, 'A piece of a vote, today') + lab(300, 18, 'A ballot of Sumi');
    s += rowPair(10, 30, 250, 'Amount', 'encrypted', 'good');
    s += rowPair(10, 78, 250, 'Choice', 'in clear text', 'seal');
    s += rowPair(10, 126, 250, 'IP address', 'seen with no relay', 'seal');
    s += rowPair(300, 30, 250, 'Choice', 'encrypted', 'good');
    s += rowPair(300, 78, 250, 'Weight', 'encrypted', 'good');
    s += rowPair(300, 126, 250, 'Skipped questions', 'hidden', 'good');
    s += lab(10, 188, 'A server can filter by the choice.', 'seal') + lab(300, 188, 'A carrier cannot tell what it carries.', 'good');
    host.innerHTML = svg(560, 200, 'Today a piece of a vote shows the choice in clear text. A ballot of Sumi shows no choice, no weight and no skipped question.', s);
  };
  D.oneGroup = function (host) {
    var s = lab(10, 18, 'Today') + lab(300, 18, 'Sumi');
    s += '<rect class="nofill st-seal" stroke-dasharray="5 4" x="10" y="30" width="250" height="196" rx="3"/>' + lab(22, 48, 'the same ten organisations', 'seal');
    s += box(26, 58, 218, 46, 'Submission servers', 'they meet the voter');
    s += box(26, 112, 218, 46, 'Validators', 'they run the vote chain');
    s += box(26, 166, 218, 46, 'Key holders', 'they decrypt');
    s += box(300, 40, 250, 62, 'Clerks and observers', 'meet the voter, hold no decryption key');
    s += '<line class="rule ink" stroke-width="4" x1="300" y1="133" x2="550" y2="133" style="stroke-width:4"/>' + lab(425, 124, 'no key above this line, no voter below it', 'ink', 'middle');
    s += box(300, 164, 250, 62, 'Trustees', 'hold a key, meet no voter');
    host.innerHTML = svg(560, 240, 'Today one group runs the servers, the chain and the key. In Sumi, clerks and observers meet the voter and trustees hold the keys.', s);
  };
  D.voteChain = function (host) {
    var s = lab(10, 18, 'Today') + lab(300, 18, 'Sumi');
    s += box(10, 34, 100, 50, 'A piece', 'of a vote') + arrow(110, 59, 150, 59) + box(150, 30, 110, 58, 'Validators', 'two thirds decide', 'seal');
    s += arrow(205, 88, 205, 132) + box(150, 132, 110, 50, 'Vote chain', '', 'wash');
    s += lab(10, 150, 'left out:', 'seal') + lab(10, 164, 'no trace', 'seal');
    s += box(300, 34, 100, 50, 'A ballot', 'sealed') + arrow(400, 59, 440, 59) + box(440, 30, 110, 58, 'Clerks', 'they write hashes');
    s += arrow(495, 88, 495, 132) + box(440, 132, 110, 50, 'Zcash', 'one chain', 'ink');
    s += lab(300, 150, 'each party reads', 'good') + lab(300, 164, 'the same records', 'good');
    host.innerHTML = svg(560, 196, 'Today the validators decide what enters the vote chain. In Sumi clerks write hashes on Zcash and each party reads the same records.', s);
  };
  D.harvest = function (host) {
    var s = lab(10, 18, 'Today') + lab(10, 118, 'Sumi');
    s += box(10, 30, 150, 50, 'Curve encryption', 'recorded for all time') + arrow(160, 55, 205, 55) + box(205, 30, 150, 50, 'Years later', 'a quantum computer') + arrow(355, 55, 400, 55, 'seal') + box(400, 30, 150, 50, 'Each vote opens', '', 'seal');
    s += box(10, 130, 150, 50, 'Lattice encryption', 'in each ballot') + arrow(160, 155, 205, 155) + box(205, 130, 150, 50, 'Years later', 'a quantum computer') + arrow(355, 155, 400, 155, 'good') + box(400, 130, 150, 50, 'The vote stays closed', '', 'good');
    host.innerHTML = svg(560, 196, 'A vote that is recorded today with curve encryption opens for a later quantum computer. A vote with lattice encryption stays closed.', s);
  };
  D.spentSet = function (host) {
    var s = lab(10, 18, 'Today') + lab(300, 18, 'Sumi');
    s += box(10, 30, 250, 44, 'Zcash chain', 'at the snapshot', 'wash') + arrow(135, 74, 135, 104) + box(10, 104, 250, 46, 'One party', 'computes the set of spent notes', 'seal') + arrow(135, 150, 135, 180) + box(10, 180, 250, 44, 'Each wallet uses that set');
    s += lab(10, 244, 'nobody computes it a second time', 'seal');
    s += box(300, 30, 250, 44, 'Zcash chain', 'at the snapshot', 'wash');
    s += arrow(340, 74, 340, 104) + arrow(425, 74, 425, 104) + arrow(510, 74, 510, 104);
    s += box(300, 104, 78, 46, 'Observer', 'computes') + box(386, 104, 78, 46, 'Clerk', 'computes') + box(472, 104, 78, 46, 'Trustee', 'computes');
    s += arrow(340, 150, 340, 180) + arrow(425, 150, 425, 180) + arrow(510, 150, 510, 180);
    s += box(300, 180, 250, 44, 'The same root', '', 'good') + lab(300, 244, 'a different value shows a fault', 'good');
    host.innerHTML = svg(560, 254, 'Today one party computes the set of spent notes. In Sumi each observer, clerk and trustee computes it and gets the same root.', s);
  };
  D.snapshot = function (host) {
    var s = '';
    s += box(10, 20, 150, 54, 'Round file', 'the snapshot height') + arrow(160, 47, 205, 47) + box(205, 20, 150, 54, 'Zcash chain', 'at that height', 'wash') + arrow(355, 47, 400, 47) + box(400, 20, 150, 54, 'One set', 'only one is possible', 'ink');
    s += arrow(250, 74, 125, 150) + arrow(280, 74, 280, 150) + arrow(310, 74, 435, 150);
    s += box(60, 150, 130, 50, 'Each observer', 'computes it') + box(215, 150, 130, 50, 'Each clerk', 'computes it') + box(370, 150, 130, 50, 'Each trustee', 'computes it');
    s += lab(280, 226, 'honest parties always get the same two roots', 'good', 'middle');
    host.innerHTML = svg(560, 240, 'The round file gives a height. The chain at that height gives one set. Each observer, clerk and trustee computes it.', s);
  };
  D.goals = function (host) {
    var s = '';
    s += box(10, 30, 170, 50, 'Goal 1: post-quantum', '', 'ink') + box(10, 130, 170, 50, 'Goal 2: private', '', 'ink') + box(10, 252, 170, 50, 'Goal 3: modular', '', 'ink');
    var r = [['today-2', 14, 'The record is not post-quantum', 55], ['today-2', 74, 'The choice is not encrypted', 155], ['today-2', 116, 'One group in three roles', 155], ['today-2', 158, 'The vote chain is not open', 155], ['today-2', 200, 'One computed set of spent notes', 155]];
    r.forEach(function (k) {
      s += seg(180, k[3], 320, k[1] + 18, 'rule ink');
      s += box(320, k[1], 230, 36, k[2], '', '', link(k[0], 'Weak point: ' + k[2]));
    });
    s += seg(180, 277, 320, 277, 'rule ink') + box(320, 259, 230, 36, 'New: a plugin for the right to vote', '', 'dash', link('plugin-1', 'The right to vote is a plugin'));
    s += lab(320, 250, 'no weak point of today, a new ability');
    host.innerHTML = svg(560, 312, 'Goal 1 answers the record that is not post-quantum. Goal 2 answers four weak points. Goal 3 adds a plugin for the right to vote.', s);
  };
  D.wallet = function (host) {
    var s = '';
    s += box(10, 26, 110, 54, 'Ballot made') + arrow(120, 53, 160, 53) + box(160, 26, 120, 54, 'Sent', 'one node stored it') + arrow(280, 53, 320, 53, 'good') + box(320, 26, 150, 54, 'Confirmed', 'a receipt on Zcash', 'good');
    s += arrow(220, 80, 220, 140, 'dash') + box(140, 140, 160, 56, 'No receipt in time', ['after one posting window', 'and the confirmations'], 'seal');
    s += arrow(300, 158, 350, 140) + arrow(300, 178, 350, 196);
    s += box(350, 120, 200, 40, 'Send again to other nodes') + box(350, 176, 200, 40, 'Post an open entry');
    host.innerHTML = svg(560, 228, 'A ballot is made, then sent, then confirmed by a receipt. With no receipt, the wallet sends again and can post an open entry.', s);
  };
  D.observer = function (host) {
    var s = '';
    s += box(10, 30, 110, 54, 'A ballot', 'from any party') + arrow(120, 57, 160, 57) + box(160, 30, 110, 54, 'Check', 'both proofs') + arrow(270, 57, 310, 57, 'good') + box(310, 30, 100, 54, 'Store') + arrow(410, 57, 450, 57, 'good') + box(450, 30, 100, 54, 'Pass on', 'to each peer');
    s += arrow(215, 84, 215, 124, 'seal') + box(150, 124, 130, 40, 'Invalid: drop it', '', 'seal');
    s += lab(300, 142, 'An observer never passes on') + lab(300, 155, 'an invalid ballot.');
    host.innerHTML = svg(560, 176, 'An observer checks both proofs of a ballot. It stores a valid ballot and passes it on. It drops an invalid one.', s);
  };
  D.clerk = function (host) {
    var s = '';
    s += '<rect class="nofill st-ink" stroke-dasharray="5 4" x="10" y="20" width="230" height="160" rx="3"/>' + lab(22, 38, 'A clerk');
    s += box(26, 50, 198, 56, 'An observer', 'stores, checks, passes on');
    s += box(26, 116, 198, 50, 'A Zcash address', 'with a post-quantum signature', 'wash');
    s += arrow(240, 78, 330, 58) + arrow(240, 128, 330, 150) + lab(262, 104, 'writes', 'ink');
    s += box(330, 26, 220, 60, 'Batch roots', 'during the round', 'ink') + box(330, 120, 220, 60, 'One certificate', 'after the close', 'ink');
    s += lab(10, 204, 'A clerk holds no decryption key.');
    host.innerHTML = svg(560, 214, 'A clerk is an observer with a Zcash address. It writes batch roots during the round and one certificate after the close.', s);
  };
  D.trustee = function (host) {
    var s = '';
    s += box(10, 40, 140, 64, 'Before the round', 'one round key');
    s += seg(150, 72, 210, 72, 'rule ink', 'stroke-dasharray="4 3"') + lab(180, 62, 'offline', '', 'middle');
    s += box(210, 40, 140, 64, 'After the close', 'one sum, one proof');
    s += seg(350, 72, 410, 72, 'rule ink', 'stroke-dasharray="4 3"');
    s += box(410, 40, 140, 64, 'After the result', 'it deletes the key');
    s += lab(280, 136, 'No wallet connects to a trustee. A trustee sends no message to a different trustee.', '', 'middle');
    host.innerHTML = svg(560, 152, 'A trustee makes a round key before the round, publishes one sum with a proof after the close, and then deletes the key.', s);
  };
  D.plugin = function (host) {
    var s = '';
    s += box(10, 34, 180, 62, 'Coinholder module', 'Zcash notes at a snapshot');
    s += box(10, 150, 180, 62, 'A module for persons', 'one identity for each person', 'dash');
    s += seg(215, 14, 215, 232, 'rule seal', 'stroke-dasharray="6 4"') + lab(221, 24, 'The border', 'seal');
    s += arrow(190, 65, 244, 108) + arrow(190, 181, 244, 138);
    s += box(244, 96, 96, 54, 'Tag and c', 'the only output', 'seal');
    s += arrow(340, 123, 380, 123);
    s += box(380, 62, 170, 122, 'The rest of the system', ['ballot, vote proof,', 'count, log on Zcash'], 'ink');
    host.innerHTML = svg(560, 240, 'An authentication module gives only a tag and c to the rest of the system. The ballot, the vote proof, the count and the log are the same for each module.', s);
  };
  D.tag = function (host) {
    var s = lab(10, 18, 'The list, in its order');
    s += rowPair(10, 30, 330, 'Ballot 1', 'tag 7c2e', '') + lab(356, 54, 'counts', 'good');
    s += rowPair(10, 78, 330, 'Ballot 2', 'tag a91f', '') + lab(356, 102, 'counts', 'good');
    s += rowPair(10, 126, 330, 'Ballot 3', 'tag 7c2e', 'seal') + lab(356, 150, 'same tag as ballot 1: left out', 'seal');
    host.innerHTML = svg(560, 178, 'Three ballots in order. Ballot 3 has the tag of ballot 1, so it is left out.', s);
  };
  D.coinholder = function (host) {
    var s = '';
    s += box(10, 26, 120, 64, 'A note', ['unspent at', 'the snapshot']) + arrow(130, 58, 150, 58);
    s += box(150, 26, 120, 64, 'One key', ['a note belongs', 'to one key']) + arrow(270, 58, 290, 58);
    s += box(290, 26, 120, 64, 'One tag', ['a hash of the key', 'and the round']) + arrow(410, 58, 430, 58);
    s += box(430, 26, 120, 64, 'One ballot', ['the first with', 'this tag counts'], 'good');
    s += box(10, 140, 270, 60, 'The same note two times in one proof?', '') + arrow(280, 170, 330, 170, 'seal');
    s += box(330, 140, 220, 60, 'The proof fails', 'the notes must be in increasing order', 'seal');
    host.innerHTML = svg(560, 214, 'A note belongs to one key. One key gives one tag. One tag gives one counted ballot. A proof with the same note two times fails.', s);
  };
  D.openEntry = function (host) {
    var s = '';
    s += box(10, 30, 110, 54, 'Wallet') + arrow(120, 57, 270, 57) + lab(195, 48, 'hash of my ballot', 'ink', 'middle');
    s += box(270, 30, 160, 54, 'Zcash', 'the round address', 'ink');
    s += box(270, 130, 160, 54, 'Final list', 'from the certified logs') + lab(350, 202, 'my ballot is not in it', 'seal', 'middle');
    s += box(10, 130, 150, 54, 'Any party', 'that holds the ballot') + arrow(160, 157, 270, 157, 'dash') + arrow(120, 130, 280, 86, 'dash');
    s += lab(10, 232, 'A valid ballot, its hash on Zcash, and a final list with no such ballot:') + lab(10, 245, 'the omission is public.');
    host.innerHTML = svg(560, 254, 'A wallet writes the hash of its ballot at the round address on Zcash. If the final list has no such ballot, any party that holds the ballot can show the omission.', s);
  };
  D.log = function (host) {
    var s = '';
    s += '<rect class="nofill st-ink" x="10" y="26" width="540" height="112" rx="3"/>' + lab(20, 18, 'One record = one Zcash transaction');
    s += box(24, 42, 200, 60, 'Input', 'from the address of the clerk', 'wash');
    s += lab(24, 124, 'Bonsai signature: only the clerk can write');
    s += '<rect class="nofill st-ink" x="244" y="42" width="292" height="60" rx="3"/><text class="bt" x="390" y="62" text-anchor="middle">Data output</text>';
    s += rect(254, 72, 56, 20, 'fill-w1 st-ink') + lab(282, 86, 'kind', 'ink', 'middle');
    s += rect(314, 72, 86, 20, 'fill-w1 st-ink') + lab(357, 86, 'round', 'ink', 'middle');
    s += rect(404, 72, 122, 20, 'fill-w3 st-ink') + lab(465, 86, 'payload: 32 bytes', 'ink', 'middle');
    s += lab(10, 168, 'The kinds of a record');
    s += box(10, 178, 170, 54, 'Batch root', 'by a clerk, during the round') + box(195, 178, 170, 54, 'Certificate', 'by a clerk, after the close') + box(380, 178, 170, 54, 'Open entry', 'by any wallet', 'dash');
    host.innerHTML = svg(560, 244, 'A record is one Zcash transaction from the address of a clerk. Its data output holds a kind, the round and a payload of 32 bytes.', s);
  };
  D.size = function (host) {
    var s = '';
    s += rect(10, 22, 3, 3, 'fill-ink') + lab(22, 28, 'a hash: 32 bytes', 'ink');
    s += rect(200, 16, 12, 12, 'fill-ink') + lab(220, 28, 'a memo field: 512 bytes', 'ink');
    s += lab(10, 62, 'One ballot: about 214 kB, about 420 memo fields');
    var n = 418, cols = 38, i;
    for (i = 0; i < n; i++) {
      var cls = i < 222 ? 'fill-w3' : (i < 392 ? 'fill-w2' : 'fill-ink');
      s += rect(10 + (i % cols) * 14.2, 72 + Math.floor(i / cols) * 14.2, 12, 12, cls);
    }
    s += rect(10, 242, 12, 12, 'fill-w3') + lab(28, 252, 'authentication proof 114 kB', 'ink');
    s += rect(210, 242, 12, 12, 'fill-w2') + lab(228, 252, 'vote proof, about 87 kB', 'ink');
    s += rect(396, 242, 12, 12, 'fill-ink') + lab(414, 252, 'encrypted shares, 13 kB', 'ink');
    host.innerHTML = svg(560, 264, 'A hash is 32 bytes and a memo field is 512 bytes. One ballot is about 214 kilobytes, about 420 memo fields.', s);
  };
  D.ipPrivacy = function (host) {
    var s = '';
    s += '<path class="nofill st-seal" stroke-dasharray="5 4" d="M60 76 C 140 10, 320 10, 395 72"/>' + lab(228, 20, 'with no relay: the node sees both', 'seal', 'middle');
    s += box(10, 78, 100, 54, 'Wallet') + arrow(110, 105, 170, 105);
    s += box(170, 78, 120, 54, 'Relay', 'a different operator') + arrow(290, 105, 340, 105);
    s += box(340, 78, 120, 54, 'Node', 'clerk or observer') + arrow(460, 105, 500, 105);
    s += box(500, 84, 50, 42, 'peers', '', 'dash');
    s += lab(230, 152, 'sees the IP address', 'ink', 'middle') + lab(230, 166, 'not the ballot', '', 'middle');
    s += lab(400, 152, 'sees the sealed ballot', 'ink', 'middle') + lab(400, 166, 'not the IP address', '', 'middle');
    s += lab(525, 152, 'see the', '', 'middle') + lab(525, 166, 'ballot only', '', 'middle');
    host.innerHTML = svg(560, 180, 'With a relay, the relay sees the IP address and the node sees the sealed ballot. With no relay, the node sees both.', s);
  };
  D.leafList = function (host) {
    var s = '';
    s += seg(10, 72, 550, 72, 'rule ink', 'stroke-dasharray="6 4"') + lab(10, 62, 'On Zcash') + lab(10, 88, 'In the network');
    s += box(200, 14, 160, 46, 'Batch root', '32 bytes', 'ink');
    s += seg(280, 60, 200, 96, 'rule ink') + seg(280, 60, 360, 96, 'rule ink');
    s += box(150, 96, 100, 30, 'hash') + box(310, 96, 100, 30, 'hash');
    var xs = [70, 180, 290, 400], names = ['A', 'B', 'C', 'D'];
    xs.forEach(function (x, i) {
      var px = i < 2 ? 200 : 360;
      s += seg(px, 126, x + 45, 156, 'rule ink');
      s += box(x, 156, 90, 30, 'h(' + names[i] + ')', '', 'wash');
      s += seg(x + 45, 186, x + 45, 208, 'rule ink') + box(x, 208, 90, 36, 'Ballot ' + names[i]);
    });
    s += lab(500, 168, 'the leaf', 'ink') + lab(500, 181, 'list', 'ink');
    host.innerHTML = svg(560, 256, 'A batch root on Zcash is the root of a hash tree. The four hashes under it are the leaf list. The leaf list and the ballots are in the network.', s);
  };
  D.pqCover = function (host) {
    var s = '';
    s += box(10, 40, 125, 70, 'Right to vote', ['the authentication', 'proof'], 'dash');
    s += box(145, 40, 125, 70, 'Cast', ['lattice encryption,', 'vote proof from hashes']);
    s += box(280, 40, 125, 70, 'Record', ['hashes on Zcash,', 'hash-based signature']);
    s += box(415, 40, 135, 70, 'Count', ['secret sharing,', 'proofs from hashes']);
    s += seg(145, 128, 550, 128, 'rule', 'style="stroke:var(--good);stroke-width:3"') + lab(347, 146, 'post-quantum now', 'good', 'middle');
    s += seg(10, 128, 135, 128, 'rule', 'style="stroke:var(--seal);stroke-width:3" stroke-dasharray="5 4"') + lab(72, 146, 'classical for now', 'seal', 'middle');
    host.innerHTML = svg(560, 160, 'Four phases: the right to vote, cast, record and count. The right to vote is classical for now. The other three are post-quantum now.', s);
  };
  D.keySig = function (host) {
    var s = '';
    s += box(10, 30, 130, 50, 'Trustee 1', 'an honest round key') + box(10, 110, 130, 50, 'Trustee 2', 'an honest round key');
    s += arrow(140, 55, 210, 86, 'seal') + arrow(140, 135, 210, 104, 'seal');
    s += box(210, 62, 150, 66, 'Trustee 3', ['a key that is built', 'from the two other keys'], 'seal dash');
    s += arrow(360, 80, 420, 52, 'seal') + arrow(360, 110, 420, 140, 'good');
    s += box(420, 22, 130, 56, 'It reads each vote', 'with no key signature', 'seal');
    s += box(420, 116, 130, 56, 'It cannot sign', 'no known secret key', 'good');
    host.innerHTML = svg(560, 186, 'A dishonest trustee builds its key from the keys of the others. With no key signature it reads each vote. With the key signature it cannot sign.', s);
  };
  D.lwe = function (host) {
    var s = '';
    s += box(10, 110, 110, 60, 'Wallet', 'one random r');
    s += arrow(120, 120, 180, 50) + arrow(120, 132, 180, 112) + arrow(120, 144, 180, 164) + arrow(120, 156, 180, 216);
    s += box(180, 22, 150, 50, 'u', 'the shared part', 'ink');
    var names = ['1', '2', 'N'];
    names.forEach(function (k, i) {
      var y = 90 + i * 52;
      s += box(180, y, 150, 44, 'x' + (k === 'N' ? '\u2099' : (k === '1' ? '\u2081' : '\u2082')), 'the encrypted share ' + k, 'wash');
      s += arrow(330, y + 22, 410, y + 22);
      s += box(410, y, 140, 44, 'Trustee ' + k, 'opens it with its key');
    });
    s += '<path class="nofill st-line" stroke-dasharray="4 3" d="M330 47 H480 V90"/>' + lab(404, 38, 'each trustee also uses u', '', 'middle');
    host.innerHTML = svg(560, 250, 'The wallet makes one shared part u and one encrypted share for each trustee. Each trustee opens only its own encrypted share.', s);
  };

  D.resultFlow = function (host) {
    var s = '';
    ['1', '2', '3', '4', '5'].forEach(function (k, i) {
      var y = 14 + i * 44, absent = k === '4';
      s += box(10, y, 150, 36, 'Trustee ' + k, absent ? 'publishes nothing' : 'its page: sum and proof', absent ? 'dash' : '');
      if (!absent) s += arrow(160, y + 18, 280, 118, 'soft');
    });
    s += box(280, 88, 130, 60, 'Any party', ['checks each proof,', 'takes T sums'], 'wash');
    s += arrow(410, 118, 440, 118);
    s += box(440, 88, 110, 60, 'The result', 'the weight of each option', 'ink');
    s += lab(280, 182, 'Here T is 3. Any 3 valid sums give the same result.', 'ink');
    s += lab(280, 198, 'An absent trustee stops nothing.', '');
    host.innerHTML = svg(560, 236, 'Five trustees publish a sum and a proof on their own page, one does not. Any party checks the proofs, takes three sums and computes the result.', s);
  };

  /* ---------------------------------------------------------- roles */
  D.roles = function (host) {
    var info = {
      wallet: ['The wallet', 'its notes, and the secret values of its ballot.', 'the round file, the records on Zcash and the result.', 'It never sends a ballot to a trustee. It pays no fee for a vote.'],
      observer: ['An observer', 'every ballot, sealed.', 'a tag, a hash and encrypted shares. With no relay, also the IP address of a wallet that connects to it.', 'It never reads a choice or a weight. It writes nothing on Zcash.'],
      clerk: ['A clerk', 'every ballot, sealed, and its own Zcash address.', 'the same as an observer.', 'It holds no decryption key. It runs no consensus protocol.'],
      trustee: ['A trustee', 'one key, for one round.', 'every sealed ballot, and the total of its own shares.', 'It never meets a voter. It never opens a single ballot.']
    };
    var s = '';
    s += box(10, 130, 104, 56, 'Wallet', 'of the voter', '', 'data-r="wallet"');
    s += '<rect class="nofill st-ink" stroke-dasharray="5 4" x="150" y="12" width="214" height="296" rx="3"/>' + lab(160, 300, 'One network');
    [0, 1, 2].forEach(function (i) { s += box(170, 30 + i * 50, 174, 42, 'Clerk ' + (i + 1), 'named in the round file', '', 'data-r="clerk"'); });
    [0, 1].forEach(function (i) { s += box(170, 188 + i * 50, 174, 42, 'Observer', 'any party can run one', '', 'data-r="observer"'); });
    s += arrow(114, 158, 150, 158, 'thick');
    s += box(424, 30, 126, 70, 'Zcash', 'small records', 'ink');
    s += arrow(344, 51, 424, 51) + arrow(344, 101, 424, 70) + arrow(344, 151, 424, 88) + lab(384, 40, 'write', 'ink', 'middle');
    s += '<rect class="nofill st-ink" stroke-dasharray="5 4" x="412" y="150" width="148" height="158" rx="3"/>' + lab(422, 300, 'Isolated');
    ['1', '2', 'N'].forEach(function (k, i) { s += box(426, 164 + i * 40, 120, 32, 'Trustee ' + k, '', '', 'data-r="trustee"'); });
    s += arrow(364, 228, 412, 228, 'dash') + lab(388, 220, 'fetch', '', 'middle');
    host.innerHTML = '<div class="ctl">' + chips([['wallet', 'Wallet'], ['observer', 'Observer'], ['clerk', 'Clerk'], ['trustee', 'Trustee']], 'wallet') + '</div>' +
      svg(570, 320, 'A wallet sends to a network of clerks and observers. Clerks write small records on Zcash. Trustees are isolated and fetch the ballots from the network.', s) +
      '<div class="readout" aria-live="polite"></div>';
    function upd(k) {
      var els = host.querySelectorAll('[data-r]');
      for (var i = 0; i < els.length; i++) els[i].classList.toggle('hot', els[i].getAttribute('data-r') === k);
      var bs = host.querySelectorAll('[data-chip]');
      for (var j = 0; j < bs.length; j++) bs[j].setAttribute('aria-pressed', bs[j].getAttribute('data-chip') === k ? 'true' : 'false');
      var t = info[k];
      host.querySelector('.readout').innerHTML = '<p><strong>' + t[0] + ' holds</strong> ' + t[1] + '</p><p><strong>It sees</strong> ' + t[2] + '</p><p>' + t[3] + '</p>';
    }
    onChip(host, upd);
    upd('wallet');
  };

  /* ---------------------------------------------------------- ballot */
  D.ballot = function (host) {
    var info = {
      tag: ['The tag, 32 bytes.', 'One right to vote gives one tag in a round. Only the first ballot with a tag counts.', 'tag'],
      c: ['The binding value c, 32 bytes.', 'A hash of the weight and of a new secret. Both proofs show the same c.', 'binding'],
      shares: ['The encrypted shares, about 13 kB.', 'One shared part of about 12 kB, and about 100 bytes for each trustee and each question. A skipped question holds a encrypted zero.', 'lwe'],
      plugin: ['The authentication proof, about 114 kB.', 'It shows the right to vote, and it outputs the tag and c. The size is measured on a laptop.', 'plugin'],
      vote: ['The vote proof, about 87 kB.', 'It shows that the encrypted shares hold the weight behind c on one option, or zero. The size is measured on a laptop.', 'vote-proof']
    };
    var s = '';
    s += '<path class="fill-paper st-ink" d="M150 8H388L410 30V300H150Z"/><path class="nofill st-ink" d="M388 8V30H410"/>';
    s += lab(164, 26, 'One ballot for each voter and round');
    s += box(164, 38, 112, 44, 'Tag', '32 bytes', '', pick('tag', 'The tag'));
    s += box(284, 38, 112, 44, 'c', '32 bytes', '', pick('c', 'The binding value c'));
    s += '<g class="b" ' + pick('shares', 'The encrypted shares') + '><rect x="164" y="92" width="232" height="108" rx="3"/>';
    s += '<text class="bt" x="174" y="109">Encrypted shares</text>';
    s += '<rect x="174" y="116" width="212" height="13" style="stroke:none;fill:var(--wash-3)"/><text class="lab ink" x="280" y="126" text-anchor="middle">the shared part</text>';
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) s += '<rect x="' + (174 + c * 54) + '" y="' + (136 + r * 19) + '" width="50" height="14" style="stroke:none;fill:var(--wash-2)"/>';
    s += '</g>';
    s += lab(140, 147, 'question 1', '', 'end') + lab(140, 166, 'question 2', '', 'end') + lab(140, 185, 'question 3', '', 'end');
    s += lab(420, 147, 'one column') + lab(420, 160, 'for each trustee');
    s += box(164, 210, 112, 78, 'Authentication', ['proof of the', 'right to vote'], '', pick('plugin', 'The authentication proof'));
    s += box(284, 210, 112, 78, 'Vote proof', ['the encrypted vote', 'is valid'], '', pick('vote', 'The vote proof'));
    // size bar, to scale
    s += lab(20, 326, 'Size, to scale') + lab(540, 326, 'about 214 kB', 'ink', 'end');
    s += '<g ' + pick('plugin', 'Size of the authentication proof') + '>' + rect(20, 334, 276, 18, 'fill-w3 st-ink') + '</g>' + lab(24, 368, 'authentication proof 114 kB', 'ink');
    s += '<g ' + pick('vote', 'Size of the vote proof') + '>' + rect(296, 334, 214, 18, 'fill-w2 st-ink') + '</g>' + lab(301, 368, 'vote proof 87 kB', 'ink');
    s += '<g ' + pick('shares', 'Size of the encrypted shares') + '>' + rect(510, 334, 30, 18, 'fill-ink') + '</g>' + lab(540, 368, 'shares', 'ink', 'end');
    host.innerHTML = svg(560, 378, 'One ballot: a tag, a binding value c, encrypted shares for each question and trustee, an authentication proof and a vote proof.', s) + '<div class="readout" aria-live="polite"></div>';
    function upd(k) {
      var els = host.querySelectorAll('.b[data-pick]');
      for (var i = 0; i < els.length; i++) els[i].classList.toggle('hot', els[i].getAttribute('data-pick') === k);
      var t = info[k];
      host.querySelector('.readout').innerHTML = '<p><strong>' + t[0] + '</strong> ' + t[1] + '</p>';
    }
    onPick(host, upd);
    upd('tag');
  };

  /* ---------------------------------------------------------- cast: a node drops the ballot */
  D.cast = function (host) {
    var N = {
      C1: { x: 170, y: 26, w: 116, h: 46, t: 'Clerk 1', clerk: true },
      C2: { x: 410, y: 26, w: 116, h: 46, t: 'Clerk 2', clerk: true },
      C3: { x: 434, y: 140, w: 116, h: 46, t: 'Clerk 3', clerk: true },
      OA: { x: 170, y: 256, w: 116, h: 46, t: 'Observer A' },
      OB: { x: 410, y: 256, w: 116, h: 46, t: 'Observer B' }
    };
    var E = [['C1', 'C2'], ['C1', 'OA'], ['C1', 'C3'], ['C2', 'C3'], ['C2', 'OB'], ['OA', 'OB'], ['OA', 'C3'], ['OB', 'C3']];
    var off = {}, entry = ['C1', 'OA'];
    function cx(k) { return N[k].x + N[k].w / 2; }
    function cy(k) { return N[k].y + N[k].h / 2; }
    function flood() {
      var has = {}, q = entry.filter(function (k) { return !off[k]; });
      q.forEach(function (k) { has[k] = true; });
      while (q.length) {
        var k = q.shift();
        E.forEach(function (e) {
          var o = e[0] === k ? e[1] : (e[1] === k ? e[0] : null);
          if (o && !off[o] && !has[o]) { has[o] = true; q.push(o); }
        });
      }
      return has;
    }
    host.innerHTML = '<div class="ctl"><button type="button" class="btn" data-act="reset">All nodes honest again</button><button type="button" class="btn" data-act="resend" hidden>Send again to other nodes</button></div><div data-draw></div><div class="readout" aria-live="polite"></div>';
    function draw() {
      var has = flood(), s = '';
      E.forEach(function (e) {
        var on = has[e[0]] && has[e[1]];
        s += seg(cx(e[0]), cy(e[0]), cx(e[1]), cy(e[1]), on ? 'rule ink' : 'rule', on ? 'style="stroke-width:2"' : 'stroke-dasharray="3 4"');
      });
      s += box(10, 140, 96, 50, 'Wallet', 'one ballot');
      entry.forEach(function (k) {
        var tx = N[k].x, ty = cy(k) + (N[k].y < 140 ? 8 : -8);
        s += arrow(106, N[k].y < 140 ? 152 : 178, tx, ty, off[k] ? 'thick seal' : 'thick');
      });
      Object.keys(N).forEach(function (k) {
        var n = N[k], cls = off[k] ? 'seal dash' : (has[k] ? 'has' : '');
        var sub = off[k] ? 'drops the ballot' : (has[k] ? 'has the ballot' : 'no ballot yet');
        s += box(n.x, n.y, n.w, n.h, n.t, sub, cls, pick(k, n.t + ', ' + sub + '. Select to change it.'));
      });
      host.querySelector('[data-draw]').innerHTML = svg(560, 318, 'A wallet sends one ballot to two nodes of a network with three clerks and two observers.', s);
      var clerks = ['C1', 'C2', 'C3'];
      var offC = clerks.filter(function (k) { return off[k]; }).length;
      var hold = clerks.filter(function (k) { return has[k]; }).length;
      var anyOff = Object.keys(off).some(function (k) { return off[k]; });
      var msg, resend = false;
      if (!anyOff) msg = 'No node drops the ballot. All 3 clerks hold it.';
      else if (offC >= 2) {
        msg = hold ? 'A majority of the clerks drops the ballot. ' + hold + ' honest clerk still holds it and gives a receipt, so the omission is visible. The majority can keep the ballot out of the count.'
          : 'All clerks drop the ballot. No receipt comes. An open entry can still show that the ballot existed.';
      } else if (hold === 0) {
        msg = 'Both nodes that the wallet selected drop the ballot. No receipt comes, so the wallet sends the ballot again to other nodes.';
        resend = true;
      } else {
        msg = hold + ' of 3 clerks hold the ballot. The honest clerks are a majority, so the ballot gets a receipt and it counts.';
      }
      host.querySelector('.readout').innerHTML = '<p>' + msg + '</p>';
      host.querySelector('[data-act="resend"]').hidden = !resend;
    }
    onPick(host, function (k) { off[k] = !off[k]; draw(); });
    host.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act]');
      if (!b) return;
      if (b.getAttribute('data-act') === 'reset') { off = {}; entry = ['C1', 'OA']; }
      else {
        var c = ['C1', 'C2', 'C3'].filter(function (k) { return !off[k]; })[0];
        var o = ['OA', 'OB'].filter(function (k) { return !off[k]; })[0];
        entry = [c, o].filter(Boolean);
        if (!entry.length) entry = ['C1', 'OA'];
      }
      draw();
    });
    draw();
  };

  /* ---------------------------------------------------------- receipts: three logs */
  D.receipts = function (host) {
    var arrive = { A: 0, B: 0, C: 1, D: 3 };
    var sel = 'C', drop = false;
    host.innerHTML = '<div class="ctl"><span class="ctl-l">Your ballot:</span>' + chips([['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D']], sel, 'b') +
      '<button type="button" class="btn" data-chip="drop" data-group="d" aria-pressed="false">Clerk 2 drops it</button></div><div data-draw></div><div class="readout" aria-live="polite"></div>';
    function draw() {
      var s = '', x0 = 116, cw = 106, got = [];
      s += lab(10, 18, 'Zcash, block by block');
      for (var w = 0; w < 4; w++) {
        s += rect(x0 + w * cw, 26, cw - 4, 200, w % 2 ? 'fill-w1' : 'fill-paper', 'style="stroke:none"');
        s += lab(x0 + w * cw + (cw - 4) / 2, 40, 'window ' + (w + 1), '', 'middle');
      }
      s += seg(x0 + 4 * cw - 2, 20, x0 + 4 * cw - 2, 232, 'rule seal') + lab(x0 + 4 * cw - 8, 246, 'close height', 'seal', 'end');
      for (var k = 0; k < 3; k++) {
        var y = 54 + k * 58;
        s += lab(10, y + 18, 'Clerk ' + (k + 1), 'ink') + lab(10, y + 31, 'its log');
        for (w = 0; w < 4; w++) {
          var items = Object.keys(arrive).filter(function (b) { return arrive[b] === w && !(drop && k === 1 && b === sel); });
          if (!items.length) { s += lab(x0 + w * cw + (cw - 4) / 2, y + 24, k === 1 && drop && arrive[sel] === w ? 'dropped' : 'no record', k === 1 && drop && arrive[sel] === w ? 'seal' : '', 'middle'); continue; }
          var hot = items.indexOf(sel) >= 0;
          if (hot) got.push(k + 1);
          s += box(x0 + w * cw + 8, y, cw - 20, 40, 'batch root', 'covers ' + items.join(', '), hot ? 'hot has' : '');
        }
      }
      host.querySelector('[data-draw]').innerHTML = svg(560, 254, 'The logs of three clerks on Zcash over four posting windows. Each batch root covers the ballots that the clerk got in that window.', s);
      var list = got.map(function (n) { return 'clerk ' + n; });
      var txt = list.length === 3 ? 'all three clerks' : list.join(' and ');
      host.querySelector('.readout').innerHTML = '<p>Ballot ' + sel + ' is under a batch root of ' + txt + '. Each of these roots is a receipt.' +
        (drop ? ' Clerk 2 dropped the ballot, and the other logs still cover it.' : '') + (arrive[sel] === 3 ? '' : '') + '</p>' +
        '<p>In window 3 no new ballot came. So no clerk wrote a record, and no clerk paid a fee.</p>';
    }
    onChip(host, function (v, g, b) {
      if (g === 'd') { drop = !drop; b.setAttribute('aria-pressed', drop ? 'true' : 'false'); }
      else {
        sel = v;
        var bs = host.querySelectorAll('[data-group="b"]');
        for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-chip') === v ? 'true' : 'false');
      }
      draw();
    });
    draw();
  };

  /* ---------------------------------------------------------- close: a timeline */
  D.close = function (host) {
    host.innerHTML = '<div class="ctl"><label for="closeT">The ballot reaches the clerks</label><input type="range" id="closeT" min="0" max="100" value="30"></div><div data-draw></div><div class="readout" aria-live="polite"></div>';
    var inp = host.querySelector('input');
    function draw() {
      var v = +inp.value, x = 30 + v * 4.0, s = '';
      s += rect(20, 96, 230, 28, 'fill-w1') + rect(250, 96, 80, 28, 'fill-w2') + rect(330, 96, 65, 28, 'fill-paper st-line') + rect(395, 96, 75, 28, 'fill-w1') + rect(470, 96, 70, 28, 'fill-paper st-line');
      s += lab(26, 114, 'the round: batch roots', 'ink') + lab(290, 114, 'last window', 'ink', 'middle') + lab(362, 114, 'delay', 'ink', 'middle') + lab(432, 114, 'certificates', 'ink', 'middle') + lab(505, 114, 'confirm', 'ink', 'middle');
      s += lab(326, 142, 'one posting window', '', 'end') + lab(336, 142, 'about 10 min');
      s += seg(330, 60, 330, 160, 'rule seal') + lab(330, 176, 'close height', 'seal', 'middle');
      s += seg(540, 80, 540, 160, 'rule ink') + lab(540, 176, 'final list fixed', 'ink', 'end');
      var cls = x <= 250 ? 'fill-good' : 'fill-seal';
      s += '<polygon class="' + cls + '" points="' + x + ',94 ' + (x - 8) + ',76 ' + (x + 8) + ',76"/>';
      s += lab(Math.min(Math.max(x, 60), 480), 66, 'your ballot', x <= 250 ? 'good' : 'seal', 'middle');
      host.querySelector('[data-draw]').innerHTML = svg(560, 190, 'A timeline: the round with batch roots, the close height, a delay of about 10 minutes, the certificate window, and the confirmations.', s);
      var msg = x <= 250 ? '<strong>It counts.</strong> Each honest clerk writes a batch root with this ballot at or below the close height.'
        : (x <= 330 ? '<strong>It can miss the close.</strong> The ballot comes less than one posting window before the close height. A clerk can write its next batch root too late. Then the ballot does not count, also with an open entry.'
          : '<strong>It never counts.</strong> A record after the close height never counts.');
      host.querySelector('.readout').innerHTML = '<p>' + msg + '</p>';
    }
    inp.addEventListener('input', draw);
    draw();
  };

  /* ---------------------------------------------------------- certificate bitmap */
  D.certificate = function (host) {
    var names = ['honest', 'hides a ballot', 'no certificate'];
    var st = [0, 0, 0, 0, 1];
    host.innerHTML = '<div class="ctl"><button type="button" class="btn" data-act="reset">Reset</button><span class="ctl-l">Select a clerk to change it.</span></div><div data-draw></div><div class="readout" aria-live="polite"></div>';
    function draw() {
      var s = '', i, j, counts = [0, 0, 0, 0, 0];
      var bits = st.map(function (a, ii) {
        return st.map(function (b, jj) {
          if (a === 2) return null;
          if (a === 0) return b === 1 ? 0 : 1;
          return b === 1 ? 1 : 0;
        });
      });
      for (j = 0; j < 5; j++) for (i = 0; i < 5; i++) if (bits[i][j] === 1) counts[j]++;
      s += lab(14, 30, 'Certificate of') + lab(388, 16, 'One bit for each log', '', 'middle');
      for (j = 0; j < 5; j++) {
        var cxx = 268 + j * 60, ok = counts[j] >= 3;
        s += rect(cxx - 26, 22, 52, 296, ok ? 'fill-w1' : 'fill-paper', 'style="stroke:none"');
        s += lab(cxx, 38, 'log ' + (j + 1), 'ink', 'middle');
      }
      for (i = 0; i < 5; i++) {
        var y = 50 + i * 40;
        s += box(14, y, 206, 32, '', '', st[i] === 1 ? 'seal dash' : (st[i] === 2 ? 'dash' : ''), pick(i, 'Clerk ' + (i + 1) + ', ' + names[st[i]] + '. Select to change it.'));
        s += '<text class="bt" x="26" y="' + (y + 20.5) + '" style="pointer-events:none">Clerk ' + (i + 1) + '</text>' + lab(210, y + 20, names[st[i]], st[i] === 1 ? 'seal' : '', 'end', 'style="pointer-events:none"');
        for (j = 0; j < 5; j++) {
          var b = bits[i][j];
          s += '<text class="bit' + (b === 1 ? '' : ' zero') + '" x="' + (268 + j * 60) + '" y="' + (y + 21) + '" text-anchor="middle">' + (b === null ? '·' : b) + '</text>';
        }
      }
      s += seg(14, 256, 550, 256, 'rule ink');
      s += lab(14, 278, 'bits for each log') + lab(14, 304, 'majority: 3 of 5');
      for (j = 0; j < 5; j++) {
        var good = counts[j] >= 3;
        s += lab(268 + j * 60, 278, counts[j] + ' of 5', 'ink', 'middle');
        s += lab(268 + j * 60, 304, good ? 'counts' : 'dropped', good ? 'good' : 'seal', 'middle');
      }
      host.querySelector('[data-draw]').innerHTML = svg(560, 322, 'A table of bits. Each row is the certificate of one clerk. Each column is the log of one clerk. A log is certified if 3 of 5 clerks set its bit.', s);
      var honest = st.filter(function (a) { return a === 0; }).length;
      var hides = st.filter(function (a) { return a === 1; }).length;
      var msg;
      if (honest >= 3) {
        msg = 'The honest clerks are a majority. Each log of an honest clerk is certified.' + (hides ? ' Each log with a hidden ballot is dropped, and its honest ballots count through the honest logs.' : '');
      } else if (hides >= 3) {
        msg = 'The dishonest clerks are a majority. They certify their own logs and drop the honest logs. A receipt or an open entry makes this visible. Nobody can force them to count a ballot.';
      } else {
        msg = 'No majority sets the bits of any log. No log is certified, so the final list has no ballot and the count stops. Absent or dishonest clerks can do this.';
      }
      host.querySelector('.readout').innerHTML = '<p>' + msg + '</p><p>Each party reads these bits from Zcash. So each party gets the same answer.</p>';
    }
    onPick(host, function (k) { st[+k] = (st[+k] + 1) % 3; draw(); });
    host.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-act]')) { st = [0, 0, 0, 0, 1]; draw(); } });
    draw();
  };

  /* ---------------------------------------------------------- final list */
  D.finalList = function (host) {
    var hide = true;
    host.innerHTML = '<div class="ctl">' + chips([['1', 'Clerk 5 hides X'], ['0', 'Clerk 5 shows X to all']], '1') + '</div><div data-draw></div><div class="readout" aria-live="polite"></div>';
    function cell(x, y, t, cls) { return box(x, y, 44, 32, t, '', cls); }
    function draw() {
      var s = '';
      s += '<rect class="nofill ' + (hide ? 'st-seal' : 'st-ink') + '" ' + (hide ? 'stroke-dasharray="5 4"' : '') + ' x="10" y="24" width="260" height="76" rx="3"/>' + lab(20, 42, 'Log of clerk 5');
      s += cell(20, 54, 'A') + cell(72, 54, 'B') + cell(124, 54, 'X', hide ? 'seal dash' : '');
      s += lab(178, 74, hide ? 'X is hidden' : 'X is served', hide ? 'seal' : 'good');
      s += '<rect class="nofill st-ink" x="10" y="134" width="260" height="76" rx="3"/>' + lab(20, 152, 'Logs of clerks 1 to 4');
      s += cell(20, 164, 'A') + cell(72, 164, 'B') + lab(130, 184, 'each one certified', 'good');
      s += arrow(270, 62, 340, 100, hide ? 'seal dash' : 'good') + arrow(270, 172, 340, 134, 'good');
      s += lab(282, 56, hide ? 'dropped' : 'certified', hide ? 'seal' : 'good');
      s += box(340, 84, 210, 66, 'Final list', hide ? 'A and B count' : 'A, B and X count', 'ink');
      host.querySelector('[data-draw]').innerHTML = svg(560, 224, 'The log of clerk 5 holds the ballots A, B and X. The logs of clerks 1 to 4 hold A and B. The final list takes the ballots of the certified logs.', s);
      host.querySelector('.readout').innerHTML = hide
        ? '<p>No honest clerk holds X, so no honest clerk sets the bit of log 5. The whole log is dropped. A and B still count, because the honest logs hold them.</p>'
        : '<p>Each honest clerk holds every ballot of log 5 and sets its bit. Log 5 is certified, and X counts too.</p>';
    }
    onChip(host, function (v) {
      hide = v === '1';
      var bs = host.querySelectorAll('[data-chip]');
      for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-chip') === v ? 'true' : 'false');
      draw();
    });
    draw();
  };

  /* ---------------------------------------------------------- closing root attack */
  D.closingRoot = function (host) {
    host.innerHTML = '<div class="ctl"><label for="crK">Honest clerks that get X in time</label><input type="range" id="crK" min="0" max="4" value="2" step="1"><output for="crK"></output></div><div data-draw></div><div class="readout" aria-live="polite"></div>';
    var inp = host.querySelector('input');
    function draw() {
      var k = +inp.value, s = '', i;
      host.querySelector('output').textContent = k + ' of 4';
      s += lab(10, 16, 'Before: a root of the full list') + lab(300, 16, 'Now: one bit for each log');
      for (i = 0; i < 4; i++) {
        var has = i < k, y = 26 + i * 42;
        s += '<g class="b"><rect x="10" y="' + y + '" width="262" height="34" rx="3"/><text class="bt" x="20" y="' + (y + 21.5) + '">Clerk ' + (i + 1) + '</text></g>';
        s += lab(100, y + 21, has ? 'A B C X' : 'A B C', 'ink') + lab(262, y + 21, has ? 'root 9e41' : 'root c07a', has ? 'seal' : 'ink', 'end');
      }
      s += '<g class="b seal dash"><rect x="10" y="194" width="262" height="34" rx="3"/><text class="bt" x="20" y="215.5">Clerk 5</text></g>' + lab(262, 215, 'dishonest: it shows X late', 'seal', 'end');
      var withX = k, without = 4 - k, left, leftOk = true;
      if (withX >= 3) left = 'Root 9e41 has ' + withX + ' of 5: a majority.';
      else if (without >= 3) left = 'Root c07a has ' + without + ' of 5: a majority.';
      else { left = '2 against 2: no root has a majority.'; leftOk = false; }
      s += lab(10, 252, left, leftOk ? 'ink' : 'seal');
      // right: bits
      s += box(300, 26, 250, 50, 'Log of clerk 5', 'fixed on Zcash, it holds X', 'wash');
      for (i = 0; i < 5; i++) {
        var bit = i === 4 ? 1 : (i < k ? 1 : 0), x = 304 + i * 50;
        s += rect(x, 100, 42, 42, bit ? 'fill-w2 st-ink' : 'fill-paper st-ink');
        s += '<text class="bit' + (bit ? '' : ' zero') + '" x="' + (x + 21) + '" y="126" text-anchor="middle">' + bit + '</text>' + lab(x + 21, 158, 'clerk ' + (i + 1), '', 'middle');
      }
      var bitsN = k + 1, cert = bitsN >= 3;
      s += lab(300, 190, bitsN + ' of 5 bits on Zcash', 'ink');
      s += lab(300, 208, cert ? 'log 5 counts for every party' : 'log 5 counts for no party', cert ? 'good' : 'seal');
      s += lab(300, 252, 'Each party reads the same bits.', 'ink');
      host.querySelector('[data-draw]').innerHTML = svg(560, 262, 'Left: four honest clerks each post the root of a full list, and the lists differ. Right: each clerk sets one bit for the log of clerk 5.', s);
      var a = leftOk ? 'With roots of full lists, the honest clerks still reach a majority in this case.' : 'With roots of full lists, the honest clerks split, and no root wins. A second round of roots can be split in the same way.';
      var b = cert ? 'With bits, log 5 is certified for every party. X counts, and the clerks that set the bit serve it.' : 'With bits, log 5 is dropped for every party. A, B and C still count through the honest logs.';
      host.querySelector('.readout').innerHTML = '<p>' + a + '</p><p>' + b + '</p>';
    }
    inp.addEventListener('input', draw);
    draw();
  };

  /* ---------------------------------------------------------- total: stepper */
  D.total = function (host) {
    var s = '', i, j;
    s += lab(96, 16, 'Encrypted shares for trustee 1, 2, 3');
    for (i = 0; i < 3; i++) {
      s += lab(84, 44 + i * 36, 'ballot ' + (i + 1), 'ink', 'end');
      for (j = 0; j < 3; j++) s += rect(96 + j * 42, 27 + i * 36, 36, 26, 'fill-w1 st-ink');
    }
    s += '<g data-step="1">' + seg(60, 136, 230, 136, 'rule ink') + lab(84, 166, 'totals', 'ink', 'end') + lab(60, 132, '+', 'ink');
    for (j = 0; j < 3; j++) s += rect(96 + j * 42, 148, 36, 28, 'fill-w3 st-ink');
    s += lab(96, 196, 'anyone adds, column by column') + '</g>';
    for (j = 0; j < 3; j++) {
      var y = 22 + j * 68;
      s += '<g data-step="2">' + arrow(222, 162, 296, y + 26, 'soft') + '</g>';
      s += box(296, y, 116, 52, 'Trustee ' + (j + 1), 'opens total ' + (j + 1), '', 'data-step="2"');
      s += '<g data-step="3">' + arrow(412, y + 26, 446, y + 26) + '</g>';
      s += box(446, y, 104, 52, 'Sum ' + (j + 1), 'with a proof', 'ink', 'data-step="3"');
    }
    stepper(host, svg(560, 232, 'Three ballots each hold three encrypted shares. Anyone adds them into three encrypted totals. Each trustee opens its total and publishes a sum with a proof.', s), [
      'Any party adds the encrypted shares of the counted ballots, column by column. The totals are still encrypted.',
      'Each trustee computes its total itself and decrypts it with its own key. It opens no single ballot.',
      'Each trustee publishes its sum with a decryption proof.'
    ], 'The count in three steps. Select "Next step" to go through them.');
  };

  /* ---------------------------------------------------------- plots for the share figures */
  function plot(polys, pts, opt) {
    // polys: [{c:[a0,a1,a2], cls}], pts: [{x, y, cls}]
    var Wd = 560, H = opt.h || 200, l = 46, r = 14, t = 14, b = 34;
    var ymax = 1, i, x;
    polys.forEach(function (p) { for (x = 0; x <= 5; x += 0.25) ymax = Math.max(ymax, p.c[0] + p.c[1] * x + p.c[2] * x * x); });
    pts.forEach(function (p) { ymax = Math.max(ymax, p.y); });
    ymax = Math.ceil(ymax / 10) * 10;
    function X(v) { return l + v * (Wd - l - r) / 5; }
    function Y(v) { return H - b - v * (H - t - b) / ymax; }
    var s = seg(l, H - b, Wd - r, H - b, 'rule ink') + seg(l, t, l, H - b, 'rule ink');
    for (i = 0; i <= 5; i++) s += seg(X(i), H - b, X(i), H - b + 4, 'rule ink') + lab(X(i), H - b + 16, i === 0 ? '0' : String(i), 'ink', 'middle');
    s += lab(X(2.5), H - 4, opt.xlab || 'x = the number of the trustee', '', 'middle') + lab(X(0), H - b + 28, 'the secret', 'seal', 'middle');
    [0, ymax / 2, ymax].forEach(function (v) { s += seg(l - 4, Y(v), l, Y(v), 'rule ink') + lab(l - 8, Y(v) + 3.5, String(v), 'ink', 'end'); if (v) s += seg(l, Y(v), Wd - r, Y(v), 'rule', 'stroke-dasharray="2 4"'); });
    polys.forEach(function (p) {
      var d = '';
      for (x = 0; x <= 5.001; x += 0.1) d += (d ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(p.c[0] + p.c[1] * x + p.c[2] * x * x).toFixed(1);
      s += '<path class="curve ' + (p.cls || '') + '" d="' + d + '"/>';
    });
    pts.forEach(function (p) {
      if (p.sq) s += rect(X(p.x) - 5, Y(p.y) - 5, 10, 10, 'fill-seal');
      else s += '<circle class="' + (p.cls || 'fill-ink') + '" cx="' + X(p.x) + '" cy="' + Y(p.y) + '" r="' + (p.r || 4) + '"/>';
      if (p.t) s += p.x >= 5 ? lab(X(p.x) - 9, Math.max(Y(p.y) - 6, t + 10), p.t, 'ink', 'end') : (p.sq ? lab(l + 12, t + 12, p.t, 'seal') : lab(X(p.x) + 9, Y(p.y) - 6, p.t, 'ink'));
    });
    return svg(Wd, H, opt.label, s);
  }

  D.shamir = function (host) {
    var w = 7, opt = 2, rnd = [[5, 1], [3, 2], [4, 1]];
    host.innerHTML = '<div class="ctl"><label for="shW">Weight</label><input type="range" id="shW" min="1" max="9" value="7"><output for="shW"></output></div>' +
      '<div class="ctl"><span class="ctl-l">Vote for</span>' + chips([[1, 'Option 1'], [2, 'Option 2'], [3, 'Option 3']], 2) +
      '<button type="button" class="btn" data-act="roll">New random numbers</button></div><div data-draw></div><div class="tbl" data-tbl></div>';
    var inp = host.querySelector('input');
    function draw() {
      w = +inp.value;
      host.querySelector('output').textContent = String(w);
      var polys = rnd.map(function (r, i) { return { c: [i + 1 === opt ? w : 0, r[0], r[1]], cls: i + 1 === opt ? 'sel' : '' }; });
      var c = polys[opt - 1].c, pts = [{ x: 0, y: c[0], sq: true, t: 'the vote: ' + c[0] }];
      for (var x = 1; x <= 5; x++) pts.push({ x: x, y: c[0] + c[1] * x + c[2] * x * x, t: x === 5 ? 'share 5' : '' });
      host.querySelector('[data-draw]').innerHTML = plot(polys, pts, { label: 'Three polynomials, one for each option. The polynomial of the selected option starts at the weight. Its values at 1 to 5 are the shares.' });
      var rows = '';
      for (x = 1; x <= 5; x++) rows += '<tr><td>Trustee ' + x + '</td>' + polys.map(function (p) { return '<td>' + (p.c[0] + p.c[1] * x + p.c[2] * x * x) + '</td>'; }).join('') + '</tr>';
      host.querySelector('[data-tbl]').innerHTML = '<table><thead><tr><th scope="col">The share of</th><th scope="col">Option 1</th><th scope="col">Option 2</th><th scope="col">Option 3</th></tr></thead><tbody>' +
        '<tr><td>The secret vote</td>' + polys.map(function (p) { return '<td class="y">' + p.c[0] + '</td>'; }).join('') + '</tr>' + rows + '</tbody></table>';
    }
    inp.addEventListener('input', draw);
    onChip(host, function (v) {
      opt = +v;
      var bs = host.querySelectorAll('[data-chip]');
      for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', +bs[i].getAttribute('data-chip') === opt ? 'true' : 'false');
      draw();
    });
    host.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-act="roll"]')) {
        rnd = rnd.map(function () { return [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 3)]; });
        draw();
      }
    });
    draw();
  };

  /* exact fractions for the combination */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function fr(n, d) { if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fadd(a, b) { return fr(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fmul(a, b) { return fr(a.n * b.n, a.d * b.d); }
  function fstr(a) { return a.d === 1 ? String(Math.abs(a.n)) : Math.abs(a.n) + '/' + a.d; }

  function sumsFigure(host, detail) {
    var X = { 1: [6, 12, 5], 2: [14, 21, 12], 3: [24, 34, 21], 4: [36, 51, 32], 5: [50, 72, 45] };
    var Y = { 1: [9, 7, 3], 2: [20, 16, 10], 3: [37, 27, 21], 4: [60, 40, 36], 5: [89, 55, 55] };
    var S = {}, k;
    for (k = 1; k <= 5; k++) S[k] = X[k].map(function (v, i) { return v + Y[k][i]; });
    var on = { 1: true, 2: true, 3: true };
    host.innerHTML = '<div class="ctl"><span class="ctl-l">' + (detail ? 'Use the sums of' : 'These trustees publish') + '</span>' +
      [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" class="btn" data-chip="' + i + '" aria-pressed="' + (on[i] ? 'true' : 'false') + '">Trustee ' + i + '</button>'; }).join('') +
      '</div><div data-draw></div><div class="readout" aria-live="polite"></div>' + (detail ? '<div class="tbl" data-tbl></div>' : '');
    function draw() {
      var xs = [1, 2, 3, 4, 5].filter(function (i) { return on[i]; });
      var enough = xs.length >= 3;
      var polys = enough ? [{ c: [4, 7, 4] }, { c: [7, 9, 3], cls: 'sel' }, { c: [0, 5, 3] }] : [];
      var pts = [];
      [1, 2, 3, 4, 5].forEach(function (i) { pts.push({ x: i, y: S[i][1], cls: on[i] ? 'fill-ink' : 'fill-w2', r: on[i] ? 4.5 : 3.5, t: on[i] ? String(S[i][1]) : '' }); });
      if (enough) pts.push({ x: 0, y: 7, sq: true, t: 'total of option 2: 7' });
      host.querySelector('[data-draw]').innerHTML = plot(polys, pts, { h: 190, label: 'The sums of the trustees for option 2 are points of one curve. The value of the curve at zero is the total.', xlab: 'x = the number of the trustee. The dots are the sums for option 2.' });
      var msg;
      if (!enough) {
        msg = '<p><strong>' + xs.length + ' ' + (xs.length === 1 ? 'sum is' : 'sums are') + ' not enough.</strong> The threshold is 3. Fewer sums fit every possible total, so they show nothing.</p>';
      } else {
        var lam = xs.map(function (xi) {
          var f = fr(1, 1);
          xs.forEach(function (xj) { if (xj !== xi) f = fmul(f, fr(xj, xj - xi)); });
          return f;
        });
        var tot = [0, 1, 2].map(function (o) {
          var a = fr(0, 1);
          xs.forEach(function (xi, i) { a = fadd(a, fmul(lam[i], fr(S[xi][o], 1))); });
          return a.n / a.d;
        });
        var expr = xs.map(function (xi, i) { return (i === 0 ? (lam[i].n < 0 ? '− ' : '') : (lam[i].n < 0 ? ' − ' : ' + ')) + fstr(lam[i]) + ' × ' + S[xi][1]; }).join('');
        msg = '<p><strong>Totals: ' + tot[0] + ' for option 1, ' + tot[1] + ' for option 2, ' + tot[2] + ' for option 3.</strong></p>' +
          '<p>Option 2 from trustees ' + xs.join(', ') + ': ' + expr + ' = ' + tot[1] + '. Each set of 3 or more sums gives the same totals.</p>';
      }
      host.querySelector('.readout').innerHTML = msg;
      if (detail) {
        var rows = '';
        for (var i = 1; i <= 5; i++) rows += '<tr' + (on[i] ? ' class="sel"' : '') + '><td>Trustee ' + i + '</td><td>(' + X[i].join(', ') + ')</td><td>(' + Y[i].join(', ') + ')</td><td>(' + S[i].join(', ') + ')</td></tr>';
        host.querySelector('[data-tbl]').innerHTML = '<table><thead><tr><th scope="col"></th><th scope="col">Share of ballot X</th><th scope="col">Share of ballot Y</th><th scope="col">The sum that it publishes</th></tr></thead><tbody>' + rows + '</tbody></table>';
      }
    }
    onChip(host, function (v, g, b) { on[v] = !on[v]; b.setAttribute('aria-pressed', on[v] ? 'true' : 'false'); draw(); });
    draw();
  }
  D.sharesAdd = function (host) { sumsFigure(host, true); };
  D.result = function (host) { sumsFigure(host, false); };

  /* ---------------------------------------------------------- binding value */
  D.binding = function (host) {
    var T = {
      honest: ['An honest ballot', 'valid', 'good', 'valid', 'good', 'Both proofs show the same c. The ballot is valid.'],
      plugin: ['Copy an authentication proof', 'copied', 'seal', 'cannot be made', 'seal', 'The copier has the authentication proof of a different voter, with its c. It does not know the secret behind c. So it cannot make a vote proof for this c, and a vote proof for a different c does not fit.'],
      all: ['Copy the full ballot', 'copied', 'seal', 'copied', 'seal', 'The copy has the same tag and the same vote. Only the first ballot with a tag counts, so the copy changes nothing.']
    };
    host.innerHTML = '<div class="ctl">' + chips([['honest', T.honest[0]], ['plugin', T.plugin[0]], ['all', T.all[0]]], 'honest') + '</div><div data-draw></div><div class="readout" aria-live="polite"></div>';
    function draw(k) {
      var t = T[k], s = '';
      s += box(10, 40, 200, 84, 'Authentication proof', ['I own notes of weight w.', 'Outputs: the tag and c.'], k === 'honest' ? '' : 'seal dash');
      s += box(350, 40, 200, 84, 'Vote proof', ['My encrypted vote has', 'the weight behind c.'], k === 'honest' ? '' : (k === 'plugin' ? 'seal dash dim' : 'seal dash'));
      s += seg(210, 82, 222, 82, 'rule ink') + seg(338, 82, 350, 82, 'rule ink');
      s += box(222, 62, 116, 40, 'c = H(w, secret)', '', 'ink');
      s += lab(280, 30, 'the same public value in both proofs', '', 'middle');
      s += lab(110, 144, t[1], t[2], 'middle') + lab(450, 144, t[3], t[4], 'middle');
      s += box(190, 162, 180, 40, 'The secret', '', k === 'honest' ? 'good' : 'dash') + lab(280, 220, k === 'honest' ? 'only the wallet of the voter knows it' : 'the copier does not know it', k === 'honest' ? 'good' : 'seal', 'middle');
      host.querySelector('[data-draw]').innerHTML = svg(560, 232, 'The authentication proof and the vote proof share the public value c. Only the wallet knows the secret behind c.', s);
      host.querySelector('.readout').innerHTML = '<p>' + t[5] + '</p>';
      var bs = host.querySelectorAll('[data-chip]');
      for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-chip') === k ? 'true' : 'false');
    }
    onChip(host, draw);
    draw('honest');
  };

  /* ---------------------------------------------------------- trust table */
  D.trust = function (host) {
    var rows = [
      ['One dishonest clerk', 0, 0, 0, 0, 'It can drop the ballots that it gets. Other nodes pass them on. If it hides a ballot behind a batch root, its whole log is dropped. It cannot read a ballot, and it cannot make two parties compute two lists.'],
      ['A majority of the clerks', 0, 1, 0, 1, 'It can leave out a ballot, because it does not certify the honest logs. It can also stop the close. It cannot read a ballot, change one or add a false one, and it cannot select by choice. A receipt or an open entry makes the omission visible.'],
      ['One observer', 0, 0, 0, 0, 'It can only withhold data. Each party checks a ballot against its hash, and a result against its proofs.'],
      ['Fewer than T trustees', 0, 0, 0, 0, 'They learn nothing about a ballot. Their shares fit every possible vote.'],
      ['T trustees that collude', 1, 0, 0, 1, 'They can read the choice and the weight of each ballot, with no name. This leaves no trace. They cannot change the result, because each sum has a proof. They can decrypt early and learn partial results. The rules forbid it, and no mechanism enforces it.'],
      ['Trustees that refuse to publish', 0, 0, 0, 1, 'If fewer than T trustees publish a sum, no result comes. They cannot change the result, and they cannot stop it in secret.'],
      ['The administrators', 0, 0, 0, 1, 'They sign the round file. False keys in the round file fail the check at the domains of the trustees. Dishonest administrators need forged TLS certificates of T trustees to give false keys.']
    ];
    var sel = 1;
    function cellHtml(v) { return v ? '<td class="y">yes</td>' : '<td class="no">no</td>'; }
    function draw() {
      var h = '<div class="tbl"><table><thead><tr><th scope="col">If this party is dishonest</th><th scope="col">Read a vote</th><th scope="col">Leave out a ballot</th><th scope="col">Change the result</th><th scope="col">Stop the round</th></tr></thead><tbody>';
      rows.forEach(function (r, i) {
        h += '<tr' + (i === sel ? ' class="sel"' : '') + '><td><button type="button" class="rowbtn" data-chip="' + i + '" aria-pressed="' + (i === sel ? 'true' : 'false') + '">' + esc(r[0]) + '</button></td>' + cellHtml(r[1]) + cellHtml(r[2]) + cellHtml(r[3]) + cellHtml(r[4]) + '</tr>';
      });
      h += '</tbody></table></div><div class="readout" aria-live="polite"><p><strong>' + esc(rows[sel][0]) + '.</strong> ' + esc(rows[sel][5]) + '</p></div>';
      host.innerHTML = h;
    }
    onChip(host, function (v) { sel = +v; draw(); var b = host.querySelector('[data-chip="' + sel + '"]'); if (b) b.focus(); });
    draw();
  };

  /* ---------------------------------------------------------- cost dial */
  D.cost = function (host) {
    var wins = [10, 20, 30, 60, 120, 180, 240, 360], FEE = 0.0005, ROUND = 21 * 24 * 60, VOTERS = 400;
    function name(m) { return m < 60 ? m + ' minutes' : (m === 60 ? '1 hour' : (m / 60) + ' hours'); }
    function zec(v) { return 'about ' + (v >= 1 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3)) + ' ZEC'; }
    host.innerHTML = '<div class="ctl"><label for="costW">Posting window</label><input type="range" id="costW" min="0" max="7" step="1" value="7"><output for="costW"></output></div><div data-draw></div><div class="nums" aria-live="polite"></div>';
    var inp = host.querySelector('input');
    function draw() {
      var m = wins[+inp.value], roots = ROUND / m, capped = Math.min(roots, VOTERS);
      host.querySelector('output').textContent = name(m);
      var Wd = 560, H = 250, l = 46, r = 16, t = 16, b = 40;
      function X(v) { return l + (Math.log(v) - Math.log(10)) / (Math.log(360) - Math.log(10)) * (Wd - l - r); }
      function Y(v) { return H - b - v / 9 * (H - t - b); }
      var s = seg(l, H - b, Wd - r, H - b, 'rule ink') + seg(l, t, l, H - b, 'rule ink');
      [0, 2, 4, 6, 8].forEach(function (v) { s += lab(l - 8, Y(v) + 3.5, String(v), 'ink', 'end'); if (v) s += seg(l, Y(v), Wd - r, Y(v), 'rule', 'stroke-dasharray="2 4"'); });
      s += lab(l - 34, t + 2, 'ZEC', 'ink');
      [[10, '10 min'], [30, '30 min'], [60, '1 h'], [120, '2 h'], [360, '6 h']].forEach(function (k) { s += seg(X(k[0]), H - b, X(k[0]), H - b + 4, 'rule ink') + lab(X(k[0]), H - b + 16, k[1], 'ink', 'middle'); });
      s += lab((l + Wd - r) / 2, H - 6, 'the posting window', '', 'middle');
      var d1 = '', d2 = '', v;
      for (v = 10; v <= 360; v *= 1.04) {
        d1 += (d1 ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(ROUND / v * FEE).toFixed(1);
        d2 += (d2 ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(Math.min(ROUND / v, VOTERS) * FEE).toFixed(1);
      }
      s += '<path class="curve sel" d="' + d1 + '"/><path class="curve alt" d="' + d2 + '"/>';
      s += lab(X(13), Y(7.6), 'the largest cost of a clerk', 'ink') + lab(X(13), Y(1.12) - 7, 'with 400 voters', 'ink');
      [[10, '8.5'], [60, '1.4'], [360, '0.24']].forEach(function (k) {
        s += '<circle class="fill-paper st-ink" cx="' + X(k[0]) + '" cy="' + Y(ROUND / k[0] * FEE) + '" r="3.5"/>';
        if (k[0] !== 10) s += lab(X(k[0]) - 2, Y(ROUND / k[0] * FEE) - 9, k[1], 'ink', 'end');
      });
      s += seg(X(m), t, X(m), H - b, 'rule seal') + '<circle class="fill-seal" cx="' + X(m) + '" cy="' + Y(roots * FEE) + '" r="5"/><circle class="fill-seal" cx="' + X(m) + '" cy="' + Y(capped * FEE) + '" r="4"/>';
      host.querySelector('[data-draw]').innerHTML = svg(Wd, H, 'The largest cost of a clerk in a round of three weeks, against the posting window. The cost falls from about 1.5 ZEC at 10 minutes to about 0.04 ZEC at 6 hours.', s);
      host.querySelector('.nums').innerHTML =
        '<div><b>' + num(roots) + '</b><span>batch roots at most, in three weeks</span></div>' +
        '<div><b>' + zec(roots * FEE).replace('about ', '') + '</b><span>the largest cost of a clerk</span></div>' +
        '<div><b>' + zec(capped * FEE).replace('about ', '') + '</b><span>with 400 voters: at most ' + num(capped) + ' roots</span></div>' +
        '<div><b>' + name(m) + '</b><span>the longest wait for a receipt, plus the confirmations</span></div>';
    }
    inp.addEventListener('input', draw);
    draw();
  };

  /* ---------------------------------------------------------- padded private queries */
  D.spentQuery = function (host) {
    host.innerHTML = '<div class="ctl"><label for="sqN">Notes of the wallet</label><input type="range" id="sqN" min="1" max="70" value="3"><output for="sqN"></output></div><div data-draw></div><div class="nums" aria-live="polite"></div>';
    var inp = host.querySelector('input');
    function draw() {
      var n = +inp.value, list = [8, 16, 32, 64], pad = 64 * Math.ceil(n / 64), i;
      for (i = 0; i < list.length; i++) if (n <= list[i]) { pad = list[i]; break; }
      host.querySelector('output').textContent = String(n);
      var s = box(10, 62, 96, 54, 'Wallet') + arrow(106, 89, 146, 89) + box(476, 62, 76, 54, 'Server', 'it answers');
      s += '<rect class="nofill st-ink" stroke-dasharray="5 4" x="146" y="14" width="292" height="150" rx="3"/>' + arrow(438, 89, 476, 89);
      for (i = 0; i < pad; i++) s += rect(156 + (i % 16) * 17, 24 + Math.floor(i / 16) * 17, 14, 14, 'cell ' + (i < n ? 'on' : 'pad'));
      s += rect(156, 172, 14, 14, 'cell on') + lab(176, 183, 'a query for a real note', 'ink') + rect(330, 172, 14, 14, 'cell pad') + lab(350, 183, 'a query for a random position', 'ink');
      host.querySelector('[data-draw]').innerHTML = svg(560, 196, 'The wallet sends a padded number of private queries to a server. The server cannot tell the real queries from the others.', s);
      host.querySelector('.nums').innerHTML = '<div><b>' + n + '</b><span>notes of the wallet</span></div><div><b>' + pad + '</b><span>queries that the server sees</span></div>';
    }
    inp.addEventListener('input', draw);
    draw();
  };

  /* ---------------------------------------------------------- recursion */
  D.recursion = function (host) {
    var times = { 1: 3.8, 2: 6.0, 3: 8.2, 4: 10.3, 5: 12.3, 6: 14.4, 7: 16.4, 8: 18.4 }, measured = { 1: 1, 3: 1, 8: 1 };
    host.innerHTML = '<div class="ctl"><label for="rcN">Notes</label><input type="range" id="rcN" min="1" max="8" value="3"><output for="rcN"></output></div><div data-draw></div><div class="nums" aria-live="polite"></div>';
    var inp = host.querySelector('input');
    function draw() {
      var n = +inp.value, bw = Math.min(58, 400 / n - 6), s = '', i, x;
      host.querySelector('output').textContent = String(n);
      for (i = 0; i < n; i++) {
        x = 10 + i * (bw + 6);
        s += box(x, 30, bw, 46, bw > 46 ? 'Note ' + (i + 1) : String(i + 1), bw > 46 ? 'one step' : '', 'wash');
        if (i) s += seg(x - 6, 53, x, 53, 'rule ink');
      }
      x = 10 + n * (bw + 6);
      s += arrow(x - 6, 53, x + 10, 53) + box(x + 10, 30, 100, 46, 'Closing step', 'tag and c');
      s += lab(10, 20, 'The proofs of the steps stay in the wallet');
      s += arrow(x + 60, 76, x + 60, 122, 'seal');
      var bx = Math.min(Math.max(x - 50, 10), 330);
      s += box(bx, 122, 220, 50, 'One proof in the ballot', 'the same size for each number of notes', 'ink');
      host.querySelector('[data-draw]').innerHTML = svg(560, 184, 'One step for each note, then one closing step. Only the closing proof goes into the ballot.', s);
      host.querySelector('.nums').innerHTML = '<div><b>' + times[n].toFixed(1) + ' s</b><span>to make the full ballot, ' + (measured[n] ? 'measured' : 'between two measured values') + '</span></div>' +
        '<div><b>214 kB</b><span>the size of the ballot, for each number of notes</span></div>';
    }
    inp.addEventListener('input', draw);
    draw();
  };

  /* ---------------------------------------------------------- measured */
  D.measured = function (host) {
    var tot = { 1: 3.8, 3: 8.2, 8: 18.4 }, sel = 1;
    host.innerHTML = '<div class="ctl"><span class="ctl-l">Notes in the wallet</span>' + chips([[1, '1 note'], [3, '3 notes'], [8, '8 notes']], 1) + '</div><div data-draw></div>';
    function draw() {
      var s = '', x0 = 20, sc = 520 / 20, t = tot[sel];
      s += lab(x0, 22, 'Time to make one ballot, in seconds');
      [0, 5, 10, 15, 20].forEach(function (v) { s += seg(x0 + v * sc, 30, x0 + v * sc, 72, 'rule') + lab(x0 + v * sc, 86, String(v), '', v === 0 ? 'start' : (v === 20 ? 'end' : 'middle')); });
      s += rect(x0, 38, (t - 0.26) * sc, 26, 'fill-ink') + rect(x0 + (t - 0.26) * sc, 38, 0.26 * sc, 26, 'fill-seal');
      s += '<text class="big" x="' + (x0 + t * sc + 10) + '" y="57">' + t.toFixed(1) + ' s</text>';
      s += rect(x0, 98, 10, 10, 'fill-ink') + lab(x0 + 16, 107, 'the authentication proof', 'ink') + rect(x0 + 210, 98, 10, 10, 'fill-seal') + lab(x0 + 226, 107, 'the vote proof, about 0.2 s', 'ink');
      s += lab(x0, 144, 'Time to check one ballot');
      s += rect(x0, 152, 0.42 * sc, 18, 'fill-ink') + '<text class="big" x="' + (x0 + 0.42 * sc + 10) + '" y="167">0.42 s</text>';
      s += lab(x0, 206, 'Size of one ballot, the same for each number of notes');
      var k = 520 / 214;
      s += rect(x0, 214, 114 * k, 22, 'fill-w3 st-ink') + rect(x0 + 114 * k, 214, 87 * k, 22, 'fill-w2 st-ink') + rect(x0 + 201 * k, 214, 13 * k, 22, 'fill-ink');
      s += lab(x0 + 4, 252, 'authentication proof 114 kB', 'ink') + lab(x0 + 114 * k + 4, 252, 'vote proof 87 kB', 'ink') + lab(540, 252, 'shares 13 kB', 'ink', 'end');
      host.querySelector('[data-draw]').innerHTML = svg(560, 262, 'Bars: the time to make one ballot for 1, 3 and 8 notes, the time to check it, and its size by part.', s);
      var bs = host.querySelectorAll('[data-chip]');
      for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', +bs[i].getAttribute('data-chip') === sel ? 'true' : 'false');
    }
    onChip(host, function (v) { sel = +v; draw(); });
    draw();
  };

  /* ---------------------------------------------------------- gossip: stepper */
  D.gossip = function (host) {
    var xs = [60, 220, 390, 520], heads = ['Wallet', 'Node A', 'Node B', 'Peers'], s = '';
    xs.forEach(function (x, i) {
      s += seg(x, 40, x, 250, 'rule', 'stroke-dasharray="3 4"') + box(x - 46, 8, 92, 32, heads[i], '', i === 0 || i === 3 ? 'dash' : '');
    });
    s += '<g data-step="1">' + arrow(60, 70, 220, 70) + lab(140, 62, 'item: the ballot', 'ink', 'middle') + '</g>';
    s += '<g data-step="2">' + rect(170, 84, 100, 24, 'fill-w1 st-ink') + lab(220, 100, 'check, store', 'ink', 'middle') + '</g>';
    s += '<g data-step="3">' + arrow(220, 132, 390, 132) + lab(305, 124, 'inv: the hash', 'ink', 'middle') + '</g>';
    s += '<g data-step="4">' + arrow(390, 162, 220, 162) + lab(305, 154, 'getdata', 'ink', 'middle') + '</g>';
    s += '<g data-step="5">' + arrow(220, 192, 390, 192) + lab(305, 184, 'item: the ballot', 'ink', 'middle') + '</g>';
    s += '<g data-step="6">' + rect(340, 206, 100, 24, 'fill-w1 st-ink') + lab(390, 222, 'check, store', 'ink', 'middle') + arrow(440, 218, 520, 218) + lab(482, 210, 'inv', 'ink', 'middle') + '</g>';
    stepper(host, svg(580, 258, 'A wallet gives a ballot to node A. Node A announces its hash. Node B asks for the ballot, gets it and announces it to its own peers.', s), [
      'The wallet sends its ballot to node A in an item message.',
      'Node A checks both proofs and stores the ballot.',
      'After a small random delay, node A announces the hash of the ballot to each peer.',
      'Node B does not hold that ballot. It asks for it.',
      'Node A gives the ballot.',
      'Node B checks the ballot, stores it and announces the hash to its own peers.'
    ], 'Six messages bring one ballot from a wallet to two nodes. Select "Next step" to go through them.');
  };

  /* ---------------------------------------------------------- round file: stepper */
  D.roundFile = function (host) {
    var s = '';
    s += box(10, 20, 130, 54, 'Administrators', '', '', 'data-step="1"') + '<g data-step="1">' + arrow(140, 47, 205, 47) + '</g>';
    s += box(205, 20, 150, 54, 'Static file', 'questions, heights, clerks', '', 'data-step="1"');
    s += '<g data-step="2">' + arrow(355, 47, 420, 47) + arrow(485, 74, 485, 112) + '</g>';
    s += box(420, 20, 130, 54, 'Each trustee', 'runs one program', '', 'data-step="2"');
    s += box(420, 112, 130, 54, 'Its block', 'round key, signature', 'wash', 'data-step="2"');
    s += '<g data-step="3">' + arrow(420, 139, 355, 139) + '</g>' + box(205, 112, 150, 54, 'Round file', 'signed', 'ink', 'data-step="3"');
    s += '<g data-step="4">' + arrow(355, 158, 420, 214) + '</g>' + box(420, 204, 130, 54, 'Its domain', 'shows the hash', '', 'data-step="4"');
    s += '<g data-step="5">' + arrow(240, 166, 120, 204) + lab(150, 178, 'signature', 'ink', 'middle') + arrow(420, 240, 140, 240) + lab(280, 232, 'the same hash at all N domains', 'ink', 'middle') + '</g>';
    s += box(10, 204, 130, 54, 'Wallet', 'accepts the round file', 'good', 'data-step="5"');
    stepper(host, svg(560, 270, 'The administrators publish a static file. Each trustee adds a block. The administrators sign the round file. Each trustee shows its hash at its domain. A wallet checks both.', s), [
      'The administrators publish a static file with their signatures.',
      'Each trustee runs one program on the static file. It makes its own round key and prints a block.',
      'The administrators join the N blocks into the round file and sign it.',
      'Each trustee checks the round file and publishes its hash at its own domain name.',
      'A wallet accepts the round file when the signature is valid and all N domains show the same hash.'
    ], 'The setup has five steps and no joint key generation. Select "Next step" to go through them.');
  };

  /* ---------------------------------------------------------- product check */
  D.productCheck = function (host) {
    var P = 97;
    function mod(a) { return ((a % P) + P) % P; }
    function p1(x) { return mod(x * x * x + 2 * x + 5); }
    function p2(x) { return mod(p1(x) + 3 * (x - 11) * (x - 40) * (x - 73)); }
    var tried = {}, n = 0, hits = 0, last = null;
    host.innerHTML = '<div class="ctl"><button type="button" class="btn primary" data-act="one">Pick a random point</button><button type="button" class="btn" data-act="many">Pick 20 points</button><button type="button" class="btn" data-act="reset">Reset</button></div><div data-draw></div><div class="readout" aria-live="polite"></div>';
    function draw() {
      var s = lab(20, 16, 'The 97 points of the field');
      for (var x = 0; x < P; x++) {
        var agree = p1(x) === p2(x);
        var cls = 'cell' + (agree ? ' agree' : (tried[x] ? ' hit' : ''));
        s += rect(20 + (x % 25) * 21, 26 + Math.floor(x / 25) * 21, 17, 17, cls, x === last ? 'style="stroke:var(--ink);stroke-width:2.5"' : '');
      }
      s += rect(20, 122, 12, 12, 'cell agree') + lab(38, 132, 'the two polynomials agree', 'ink') + rect(230, 122, 12, 12, 'cell hit') + lab(248, 132, 'tried: they differ', 'ink');
      host.querySelector('[data-draw]').innerHTML = svg(560, 144, 'A grid of 97 points. The two polynomials agree at 3 of them.', s);
      var msg;
      if (last === null) msg = 'A prover that claims a false product is caught at each point where the two polynomials differ. That is 94 of the 97 points here. In Sumi the field is far larger.';
      else if (p1(last) === p2(last)) msg = 'Point ' + last + ': both give ' + p1(last) + '. They agree, so a false product passes at this point. This is the rare case.';
      else msg = 'Point ' + last + ': the first gives ' + p1(last) + ' and the second gives ' + p2(last) + '. They differ, so the check finds the false product.';
      host.querySelector('.readout').innerHTML = '<p>' + msg + '</p>' + (n ? '<p>' + n + ' random ' + (n === 1 ? 'point' : 'points') + ' so far. The false product passed ' + hits + ' ' + (hits === 1 ? 'time' : 'times') + '.</p>' : '');
    }
    function one() { last = Math.floor(Math.random() * P); tried[last] = true; n++; if (p1(last) === p2(last)) hits++; }
    host.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act]');
      if (!b) return;
      var a = b.getAttribute('data-act');
      if (a === 'reset') { tried = {}; n = 0; hits = 0; last = null; }
      else if (a === 'one') one();
      else for (var i = 0; i < 20; i++) one();
      draw();
    });
    draw();
  };

  /* ---------------------------------------------------------- noise */
  D.noise = function (host) {
    var sup = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
    function pow(e) { return '2' + String(e).split('').map(function (c) { return sup[c]; }).join(''); }
    host.innerHTML = '<div class="ctl"><label for="nzE">Counted ballots</label><input type="range" id="nzE" min="10" max="24" value="20"><output for="nzE"></output></div><div data-draw></div><div class="nums" aria-live="polite"></div>';
    var inp = host.querySelector('input');
    function draw() {
      var e = +inp.value, per = Math.min(e, 20), slices = Math.pow(2, Math.max(0, e - 20)), bits = per + 12, s = '';
      host.querySelector('output').textContent = pow(e);
      function X(b) { return 30 + b * 12.5; }
      s += lab(30, 20, 'The worst noise of one slice, as a power of 2');
      s += rect(X(0), 40, X(40) - X(0), 30, 'fill-w1') + rect(X(0), 40, X(bits) - X(0), 30, 'fill-ink');
      s += seg(X(33), 28, X(33), 84, 'rule seal') + lab(X(33) - 6, 36, 'the limit: about ' + pow(33), 'seal', 'end');
      [0, 10, 20, 30, 40].forEach(function (b) { s += seg(X(b), 70, X(b), 76, 'rule ink') + lab(X(b), 90, pow(b), 'ink', 'middle'); });
      s += lab(X(bits) - 6, 60, 'about ' + pow(bits), '', 'end', 'style="fill:var(--paper)"');
      s += lab(30, 116, 'The limit is half of the scale factor. Below it, the total decrypts to one value only.');
      host.querySelector('[data-draw]').innerHTML = svg(560, 128, 'A bar for the worst noise of one slice against the limit of about 2 to the power 33.', s);
      host.querySelector('.nums').innerHTML = '<div><b>' + num(Math.pow(2, e)) + '</b><span>counted ballots</span></div><div><b>' + num(slices) + '</b><span>' + (slices === 1 ? 'slice' : 'slices of ' + pow(20) + ' ballots') + '</span></div><div><b>about ' + pow(bits) + '</b><span>the worst noise of one slice</span></div>';
    }
    inp.addEventListener('input', draw);
    draw();
  };

  window.SUMI_DIAGRAMS = D;
  window.SUMI_DRAW = { svg: svg, box: box, arrow: arrow, seg: seg, lab: lab, rect: rect, esc: esc, chips: chips, onChip: onChip, onPick: onPick, pick: pick };
})();
