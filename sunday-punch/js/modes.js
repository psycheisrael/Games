/* Exhibition modes: the fighter picker, quick match, cups, leagues, runs and challenges. Extends UI. */
const RUNS = {
  gauntlet: { n: 'Gauntlet', d: 'Twelve opponents, each better than the last. Two rounds apiece, one health bar.', max: 12, heal: .34, base: 56, rounds: 2 },
  endless: { n: 'Endless', d: 'Strangers off the street, one after another, getting better every time. How long can you last?', max: 0, heal: .4, base: 56, rounds: 2 },
  boss: { n: 'Boss rush', d: 'All eight champions and legends, back to back. Half your health returns between them.', max: 8, heal: .5, base: 78, rounds: 3 }
};
const lastName = f => f.id === 'me' ? 'You' : f.name.split(' ').pop(), rating = f => Math.round(STAT_KEYS.reduce((a, k) => a + f.stats[k], 0) / 5);
const cupSvg = (c = '') => `<svg class="trophy ${c}" viewBox="0 0 48 48" aria-hidden="true"><path d="M12 5h24v13a12 12 0 0 1-9 11.600V35h7v7H14v-7h7v-5.400A12 12 0 0 1 12 18zM5 9h5v5a8 8 0 0 0 2 6A8 8 0 0 1 5 12zm38 0h-5v5a8 8 0 0 1-2 6 8 8 0 0 0 7-8z" fill="currentColor"/></svg>`;
Object.assign(UI, {
  q: { me: 'p0', opp: 'r9', venue: 3, rounds: 3, len: 60, diff: 'normal', rule: 'std', even: true }, cupId: 'street', div: 1, runKind: 'gauntlet',
  dock(head, body, foot) { return `<div class="scr sheet dock">${head}<div class="body">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ''}</div>`; },
  mine() { return this.find(this.q.me) || PRESETS[0]; },
  spec(o) { const f = this.mine(); return f.house || this.q.even ? this.level(f, o) : f; },
  sel(k, l, o) { return `<label class="fld"><span>${l}</span><select id="q-${k}" data-in="q:${k}">${o.map(([v, n]) => `<option value="${v}" ${String(this.q[k]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`; },
  selDiff() { return this.sel('diff', 'Difficulty', Object.entries(DIFFS).map(([k, d]) => [k, d.n])); },
  even(prize) { return this.mine().house ? '<p class="hint">House fighters are matched to each opponent\u2019s level.</p>' : `<label class="row"><span>Even the stats<small>${prize ? 'Prize money and XP need this off' : 'Match your numbers to theirs'}</small></span><input id="q-even" type="checkbox" ${this.q.even ? 'checked' : ''} data-in="q:even"></label>`; },
  corner1(f, c, slot) { return `<button class="side ${c}" data-do="choose:${slot}">${shot(f, 'lg')}<span><b>${esc(f.name)}</b><small>${STYLES[f.style].name}${f.stance === 's' ? ', southpaw' : ''}</small><em>Change fighter</em></span></button>`; },

  /* ---- pick a fighter: everybody, for any mode ---- */
  choose({ slot, from }) {
    const cur = this.q[slot], me = Career.me, S = this.flt || 'all', ok = f => S === 'all' || f.style === S;
    const card = f => `<button class="pick ${f.id === cur ? 'on' : ''}" data-do="take:${f.id}" aria-label="${esc(f.name)}, ${STYLES[f.style].name}">${shot(f)}<small>${esc(lastName(f))}</small><i>${STYLES[f.style].name}</i>${f.house ? '' : `<i>Rated ${rating(f)}</i>`}</button>`;
    const grp = (t, L) => (L = L.filter(ok)).length ? `<h3>${t}</h3><div class="picks">${L.map(card).join('')}</div>` : '';
    return this.dock(`<div class="top">${btn('Back', 'untake', 'ghost')}<h2>${slot === 'me' ? 'Your fighter' : 'Your opponent'}</h2>${slot === 'opp' ? btn('A stranger', 'stranger', 'ghost') : ''}<select id="flt" data-in="flt" aria-label="Style"><option value="all">All styles</option>${Object.entries(STYLES).map(([k, s]) => `<option value="${k}" ${S === k ? 'selected' : ''}>${s.name}</option>`).join('')}</select></div>`,
      `${S === 'all' ? '' : `<p class="lead"><b>${STYLES[S].tag}.</b> ${STYLES[S].blurb}</p>`}${me ? grp('Your boxer', [me]) : ''}${grp('House fighters', PRESETS)}${TIERS.map((t, i) => grp(t.name + 's', ROSTER.filter(r => r.tier === i))).join('')}`);
  },

  /* ---- quick match ---- */
  quick() {
    const O = this.find(this.q.opp) || ROSTER[9], r = RULES[this.q.rule];
    return this.dock(this.top('Quick match', 'menu', btn('Randomise', 'qr', 'ghost')), `<div class="vs">${this.corner1(this.mine(), 'red', 'me')}<b>vs</b>${this.corner1(O, 'blue', 'opp')}</div><div class="opts">${this.sel('venue', 'Venue', VENUES.map((v, i) => [i, v.name]))}${this.sel('rounds', 'Rounds', [1, 2, 3, 4, 6, 8, 12].map(n => [n, n]))}${this.sel('len', 'Round length', [[45, '45 seconds'], [60, 'One minute'], [90, '90 seconds'], [180, 'Three minutes']])}${this.selDiff()}${this.sel('rule', 'Rules', Object.entries(RULES).map(([k, x]) => [k, x.n]))}</div><p class="lead">${r.d}</p>`, this.even() + btn('Fight', 'qgo', 'main hot'));
  },

  /* ---- menu of everything else ---- */
  modes() {
    const s = Save.s, B = s.bests, n = Object.keys(s.chal).length, it = (l, d, a) => btn(`${l}<small>${d}</small>`, a, 'big');
    return this.dock(this.top('More ways to fight', 'menu'), `<div class="grid2">${it('League', s.lg && !s.lg.done ? `Carry on: ${TIERS[s.lg.tier].name} league, week ${s.lg.day + 1} of 5` : 'Six fighters, everyone meets everyone, top of the table wins', s.lg && !s.lg.done ? 'show:table' : 'show:league')}${it('Challenges', `Twelve odd fights with odd rules. ${n} of 12 done`, 'show:chals')}${Object.entries(RUNS).map(([k, r]) => { const b = k === 'gauntlet' ? s.best : B[k]; return it(r.n, r.d + (b ? ` Best: ${b}.` : ''), 'runs:' + k); }).join('')}</div>`);
  },

  /* ---- runs ---- */
  runs() { const R = RUNS[this.runKind], b = this.runKind === 'gauntlet' ? Save.s.best : Save.s.bests[this.runKind]; return this.dock(this.top(R.n, 'modes'), `<div class="seg">${Object.entries(RUNS).map(([k, r]) => btn(r.n, 'runs:' + k, k === this.runKind ? 'on' : '')).join('')}</div><p class="lead">${R.d} One loss ends it.${b ? ` Your best is <b>${b}</b>.` : ''}</p><div class="solo">${this.corner1(this.mine(), 'red', 'me')}</div><div class="opts">${this.selDiff()}</div>`, this.even() + btn('Start the run', 'grun', 'main hot')); },
  runOpp(n) { const k = this.runKind; if (k === 'gauntlet') return ROSTER[[0, 2, 3, 5, 6, 8, 10, 12, 14, 16, 19, 23][n]]; if (k === 'boss') return ROSTER[16 + n]; return randomFighter(Math.min(97, 24 + n * 5)); },

  /* ---- challenges ---- */
  chals() { return this.dock(this.top('Challenges', 'modes'), `<div class="solo">${this.corner1(this.mine(), 'red', 'me')}</div><p class="hint">Stats are matched to each opponent, so any fighter can take any challenge.</p><div class="grid2">${CHALLENGES.map((c, i) => { const o = this.find(c.opp); return `<button class="chal ${Save.s.chal[i] ? 'won' : ''}" data-do="chal:${i}">${shot(o)}<span><b>${c.n}</b><small>${c.d}</small><i>${Save.s.chal[i] ? 'Done' : 'v ' + esc(o.name)}</i></span></button>`; }).join('')}</div>`); },

  /* ---- cups ---- */
  stageName(c, r = c.rounds.length - 1) { const n = c.rounds[r].length; return n === 2 ? 'Final' : n === 4 ? 'Semi-final' : n === 8 ? 'Quarter-final' : 'First round'; },
  cups() {
    const s = Save.s, a = s.cup && !s.cup.done && !s.cup.out ? s.cup : null;
    return this.dock(this.top('Tournaments', 'menu'), `${a ? btn(`Carry on: ${CUPS[a.id].n}<small>${this.stageName(a)}, as ${esc((this.find(a.me) || PRESETS[0]).name)}</small>`, 'show:bracket', 'main big wide') : ''}<div class="grid2">${Object.entries(CUPS).map(([k, c]) => `<button class="cup" data-do="cupset:${k}">${cupSvg(s.won[k] ? 'got' : '')}<span><b>${c.n}</b><small>${c.d}</small><i>${VENUES[c.venue].name}${s.won[k] ? ` \u00b7 won ${s.won[k] > 1 ? s.won[k] + ' times' : 'once'}` : ''}</i></span></button>`).join('')}</div>`);
  },
  cupset() {
    const c = CUPS[this.cupId], a = Save.s.cup, f = this.mine();
    return this.dock(this.top(c.n, 'cups'), `<p class="lead">${c.d} Win ${Math.log2(c.size)} in a row and it\u2019s yours. Lose once and you\u2019re out.</p><div class="solo">${this.corner1(f, 'red', 'me')}</div><div class="opts">${this.selDiff()}</div>${f.id === 'me' ? `<p class="lead">First prize for your career boxer: <b>${money(c.prize)}</b> and <b>${c.xp} xp</b>, on their own stats. A quarter of that if they\u2019ve won it before.</p>` : ''}${a && !a.done && !a.out ? `<p class="hint">Entering ends your current run in ${CUPS[a.id].n}.</p>` : ''}`, this.even(f.id === 'me') + btn('Enter', 'cupgo', 'main hot'));
  },
  cupNew() {
    const c = CUPS[this.cupId], me = this.mine(), n = c.size, sh = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    const L = sh(ROSTER.filter(r => c.tiers.includes(r.tier) && r.id !== me.id)).slice(0, n - 1).sort((a, b) => rating(a) - rating(b)).map(r => r.id);
    // you open against someone from the weaker half; the favourite waits in the other half of the draw
    const first = L.splice(Math.random() * 3 | 0, 1)[0], top = L.pop(), rest = sh(L), S = [me.id, first, ...rest]; S.push(top);
    return Save.s.cup = { id: this.cupId, me: me.id, even: this.q.even, diff: this.q.diff, rounds: [S], res: [Array(n / 2).fill(null)], tw: c.twist ? sh(Object.keys(RULES).filter(k => k !== 'std')).slice(0, Math.log2(n)) : null, out: false, done: false };
  },
  cupAdvance(c) { // returns true when a round has closed
    const r = c.rounds.length - 1; if (c.done || c.res[r].some(x => !x)) return false; const w = c.res[r].map((x, i) => c.rounds[r][i * 2 + x.w]); if (w.length === 1) { c.done = true; c.champ = w[0]; } else { c.rounds.push(w); c.res.push(Array(w.length / 2).fill(null)); } return true;
  },
  fightAs(id, even, o) { const f = this.find(id) || PRESETS[0]; return f.house || even ? this.level(f, o) : f; },
  simRes(a, b) { const r = simBout(this.find(a), this.find(b)); return { w: r.a ? 0 : 1, d: r.draw, how: /KO/.test(r.how) ? r.how : 'Points', r: r.round }; },
  runSims() { // the rest of the card plays out one bout at a time while you look at it
    clearTimeout(this.simT); this.simT = setTimeout(() => {
      const s = Save.s; if (this.cur === 'bracket' && s.cup && !s.cup.done) {
        const c = s.cup, r = c.rounds.length - 1, R = c.rounds[r], i = c.res[r].findIndex((x, j) => !x && R[j * 2] !== c.me && R[j * 2 + 1] !== c.me); if (i >= 0) c.res[r][i] = this.simRes(R[i * 2], R[i * 2 + 1]); else if (!this.cupAdvance(c)) return; Save.put(); this.redo(); this.runSims();
      } else if (this.cur === 'table' && s.lg && !s.lg.done) {
        const l = s.lg, D = l.sched[l.day]; if (!l.res[l.day][0]) return; const i = l.res[l.day].findIndex(x => !x); if (i >= 0) l.res[l.day][i] = this.simRes(l.ids[D[i][0]], l.ids[D[i][1]]); else if (l.day < 4) l.day++; else this.leagueEnd(l); Save.put(); this.redo(); this.runSims();
      }
    }, 380);
  },
  bracket() {
    const c = Save.s.cup; if (!c) return this.cups(); const K = CUPS[c.id], N = Math.log2(K.size), cr = c.rounds.length - 1, won = c.done && c.champ === c.me, cols = [];
    for (let r = 0; r < N; r++) { const R = c.rounds[r], n = K.size >> (r + 1), nm = ['Final', 'Semi-finals', 'Quarter-finals', 'First round'][N - 1 - r]; cols.push(`<section class="col ${r === cr ? 'now' : ''}"><h3>${nm}${c.tw ? `<small>${RULES[c.tw[r]].n}</small>` : ''}</h3><ol>${Array.from({ length: n }, (_, i) => { const x = R && c.res[r][i]; return `<li class="mt">${[0, 1].map(k => { const id = R && R[i * 2 + k], f = id && (this.find(id) || PRESETS[0]); return `<div class="${id === c.me && id ? 'you' : ''} ${x ? x.w === k ? 'w' : 'l' : ''}">${f ? `${shot(f)}<span>${esc(id === 'me' ? f.name : lastName(f))}</span>${x && x.w === k ? `<i>${x.how === 'Points' ? 'Pts' : x.how + ' ' + x.r}</i>` : ''}` : '<span>\u2013</span>'}</div>`; }).join('')}</li>`; }).join('')}</ol></section>`); }
    const mi = c.rounds[cr].indexOf(c.me), o = !c.done && mi >= 0 && !c.res[cr][mi >> 1] ? this.find(c.rounds[cr][mi ^ 1]) : null, ch = c.done && (this.find(c.champ) || PRESETS[0]);
    const head = c.done ? `<div class="champ ${won ? 'got' : ''}">${cupSvg('got')}<div><h3>${won ? `${K.n} champion` : `${esc(ch.name)} wins ${/^The/.test(K.n) ? K.n : 'the ' + K.n}`}</h3><p>${won ? c.prize ? `${money(c.prize.m)} and ${c.prize.x} xp for your career boxer.` : 'Clear a space on the shelf.' : 'There\u2019s always another one.'}</p></div></div>` : `<p class="lead">${c.out ? 'You\u2019re out. The rest of the draw plays on.' : o ? `${this.stageName(c)}: <b>${esc(o.name)}</b>, ${STYLES[o.style].name.toLowerCase()}, rated ${rating(o)}.${c.tw ? ` ${RULES[c.tw[cr]].d}` : ''}` : 'Through. Waiting on the other results.'}</p>`;
    return this.dock(this.top(K.n, 'cups'), head + `<div class="brk">${cols.join('')}</div>`, c.done || c.out ? btn('Another tournament', 'show:cups', c.done ? 'main hot' : 'hot') : btn(o ? `Fight ${esc(lastName(o))}` : 'Next round\u2026', 'cupfight', 'main hot', o ? '' : 'disabled'));
  },
  prize(id, m, x, own) { // career boxers earn for real, but only on their own stats
    const s = Save.s, seen = s.paid[id]; s.won[id] = (s.won[id] || 0) + 1; if (!own || !Career.me) return null; s.paid[id] = 1; const k = seen ? .25 : 1; m = Math.round(m * k); x = Math.round(x * k); Career.me.money += m; Career.gainXp(x); Snd.level(); return { m, x };
  },

  /* ---- league ---- */
  league() { return this.dock(this.top('League', 'modes'), `<p class="lead">Six fighters, five weeks. Three points for a win, one more for a stoppage, one for a draw. Your division:</p><div class="chips">${TIERS.map((t, i) => btn(t.name + (Save.s.won['l' + i] ? ' \u2013 won' : ''), 'div:' + i, i === this.div ? 'on' : '')).join('')}</div><div class="solo">${this.corner1(this.mine(), 'red', 'me')}</div><div class="opts">${this.selDiff()}</div>`, this.even(this.mine().id === 'me') + btn('Start the season', 'lggo', 'main hot')); },
  leagueNew() {
    const t = this.div, me = this.mine(), L = ROSTER.filter(r => r.id !== me.id).map(r => [Math.abs(r.tier - t) + Math.random() * .5, r.id]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(x => x[1]), ids = [me.id, ...L.sort((a, b) => rating(this.find(a)) - rating(this.find(b)))], sched = [];
    for (let d = 0; d < 5; d++) { const ring = [1, 2, 3, 4, 5].map((_, i) => 1 + (i + d) % 5); sched.push([[0, ring[0]], [ring[1], ring[4]], [ring[2], ring[3]]]); }
    return Save.s.lg = { tier: t, me: me.id, even: this.q.even, diff: this.q.diff, ids, sched, res: sched.map(() => [null, null, null]), day: 0, done: false };
  },
  standings(l) { const T = l.ids.map((id, i) => ({ id, i, p: 0, w: 0, d: 0, l: 0, ko: 0, pts: 0 })); l.res.forEach((D, d) => D.forEach((x, m) => { if (!x) return; const A = T[l.sched[d][m][0]], B = T[l.sched[d][m][1]]; A.p++; B.p++; if (x.d) { A.d++; B.d++; A.pts++; B.pts++; return; } const W = x.w ? B : A, Z = x.w ? A : B; W.w++; Z.l++; W.pts += 3; if (x.how !== 'Points') { W.ko++; W.pts++; } })); const beat = (a, b) => { let v = 0; l.sched.forEach((D, d) => D.forEach(([p, q], m) => { const x = l.res[d][m]; if (x && !x.d && (p === a.i && q === b.i || p === b.i && q === a.i)) v = (x.w ? q : p) === a.i ? -1 : 1; })); return v; }; return T.sort((a, b) => b.pts - a.pts || b.w - a.w || beat(a, b) || b.ko - a.ko || a.i - b.i); },
  leagueEnd(l) { l.done = true; const T = this.standings(l); l.champ = T[0].id; if (l.champ === l.me) { l.prize = this.prize('l' + l.tier, Math.max(400, TIERS[l.tier].purse * 2), 200 + l.tier * 180, l.me === 'me' && !l.even); Snd.fanfare(); } },
  table() {
    const l = Save.s.lg; if (!l) return this.league(); const T = this.standings(l), nm = i => esc((this.find(l.ids[i]) || PRESETS[0]).name), opp = this.find(l.ids[l.sched[l.day][0][1]]), played = l.res[l.day][0], won = l.done && l.champ === l.me, ch = l.done && this.find(l.champ);
    const wk = d => `<ul class="wk">${l.sched[d].map((m, i) => { const x = l.res[d][i], c = k => x ? x.d ? '' : x.w === k ? 'w' : 'l' : ''; return `<li><span class="${c(0)}">${nm(m[0])}</span><i>${x ? x.d ? 'Draw' : x.how === 'Points' ? 'Points' : `${x.how} ${x.r}` : 'v'}</i><span class="${c(1)}">${nm(m[1])}</span></li>`; }).join('')}</ul>`;
    return this.dock(this.top(TIERS[l.tier].name + ' league', 'modes'), `${l.done ? `<div class="champ ${won ? 'got' : ''}">${cupSvg('got')}<div><h3>${won ? 'League champion' : `${esc(ch.name)} wins the league`}</h3><p>${won ? l.prize ? `${money(l.prize.m)} and ${l.prize.x} xp for your career boxer.` : 'Top of the pile.' : `You finished number ${T.findIndex(t => t.id === l.me) + 1}.`}</p></div></div>` : ''}<table class="tbl"><tr><th></th><th>Fighter</th><th>W</th><th>D</th><th>L</th><th>KO</th><th>Pts</th></tr>${T.map((t, i) => `<tr class="${t.id === l.me ? 'you' : ''}"><td>${i + 1}</td><td>${nm(t.i)}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td>${t.ko}</td><td><b>${t.pts}</b></td></tr>`).join('')}</table>${Array.from({ length: l.day + 1 }, (_, d) => l.day - d).map(d => `<h3>Week ${d + 1}</h3>${wk(d)}`).join('')}`, l.done ? btn('New season', 'show:league', 'main hot') : btn(played ? 'Finishing the week\u2026' : `Fight ${esc(lastName(opp))}`, 'lgfight', 'main hot', played ? 'disabled' : ''));
  },

  /* ---- what a finished bout means to each mode ---- */
  modeResult(c, F, x, won, draw) {
    const s = Save.s, how = /KO/.test(x.how) ? x.how : 'Points', res = { w: won ? 0 : 1, d: draw, how, r: x.round };
    if (c.mode === 'cup' && !draw) { const k = s.cup, r = k.rounds.length - 1, i = k.rounds[r].indexOf(k.me); k.res[r][i >> 1] = { w: won ? i & 1 : 1 - (i & 1), how, r: x.round }; if (!won) k.out = true; else if (k.rounds[r].length === 2) { const K = CUPS[k.id]; k.prize = this.prize(k.id, K.prize, K.xp, k.me === 'me' && !k.even); this.cupAdvance(k); } }
    if (c.mode === 'league') s.lg.res[s.lg.day][0] = res;
    if (c.mode === 'run' && won) { const n = ++this.run.n; if (this.runKind === 'gauntlet') s.best = Math.max(s.best, n); else s.bests[this.runKind] = Math.max(s.bests[this.runKind] || 0, n); }
    if (c.mode === 'chal' && (c.passed = won && (!CHALLENGES[c.i].ko || how !== 'Points'))) s.chal[c.i] = 1;
  },
  modeNote(c, won, draw) {
    const p = t => `<p class="lead">${t}</p>`, R = RUNS[this.runKind], n = this.run && this.run.n;
    if (c.mode === 'cup') return p(draw ? 'A draw settles nothing in a cup. You go again.' : won ? Save.s.cup.done ? `<b>You\u2019ve won ${CUPS[Save.s.cup.id].n.replace(/^(?!The )/, 'the ')}!</b>` : 'You\u2019re through to the next round.' : 'That\u2019s your tournament over.');
    if (c.mode === 'league') return p(draw ? 'One point each.' : won ? /KO/.test(Game.F ? Game.F.how : '') ? 'Four points.' : 'Three points.' : 'No points this week.');
    if (c.mode === 'run') return p(won ? R.max && n >= R.max ? '<b>That\u2019s all of them.</b> Nobody left to fight.' : `<b>${n}</b> down${R.max ? `, ${R.max - n} to go` : ''}.` : `Run over at <b>${n}</b>. Best: <b>${this.runKind === 'gauntlet' ? Save.s.best : Save.s.bests[this.runKind] || 0}</b>.`);
    if (c.mode === 'chal') return p(c.passed ? `<b>${CHALLENGES[c.i].n}: done.</b> ${Object.keys(Save.s.chal).length} of 12.` : won ? 'You won, but it had to be a stoppage.' : 'Not this time.'); return '';
  },
  modeFoot(c, won, draw) {
    const menu = btn('Menu', 'show:menu', 'ghost'), R = RUNS[this.runKind];
    if (c.mode === 'cup') return draw ? btn('Fight it again', 'cupfight', 'main hot') : btn('To the bracket', 'show:bracket', 'main hot') + menu;
    if (c.mode === 'league') return btn('To the table', 'show:table', 'main hot') + menu;
    if (c.mode === 'run') return (won && !(R.max && this.run.n >= R.max) ? btn('Next opponent', 'gnext', 'main hot') : btn('Run it again', 'show:runs', 'main hot')) + menu;
    if (c.mode === 'chal') return (c.passed ? '' : btn('Try again', 'again', 'main hot')) + btn('Challenges', 'show:chals', c.passed ? 'main hot' : '') + menu;
    return btn('Rematch', 'again', 'main hot') + btn('New match', 'show:quick') + menu;
  }
});
Object.assign(UI.act, {
  choose(slot) { this.go('choose', { slot, from: this.cur }); }, untake() { this.show(this.a.from); }, take(id) { this.q[this.a.slot] = id; this.show(this.a.from); }, stranger() { this.act.rnd.call(this); this.show(this.a.from); },
  rnd() { const f = this.pool.rnd = randomFighter(20 + Math.random() * 70); this.pool[f.id] = f; this.q.opp = f.id; },
  qr() { const q = this.q; if (Math.random() < .35) this.act.rnd.call(this); else q.opp = pick(ROSTER).id; q.me = pick([...(Career.me ? [Career.me] : []), ...PRESETS, ...ROSTER]).id; q.venue = Math.random() * 6 | 0; this.redo(); },
  qgo() { const q = this.q, o = this.find(q.opp) || ROSTER[9]; this.bout({ me: this.spec(o), opp: o, venue: +q.venue, rounds: +q.rounds, len: +q.len, diff: q.diff, rules: RULES[q.rule], mode: 'quick' }); },
  runs(k) { this.runKind = k; this.cur === 'runs' ? this.redo() : this.show('runs'); }, grun() { this.run = { n: 0, hp: 1 }; this.act.gnext.call(this); },
  gnext() { const r = this.run, R = RUNS[this.runKind], F = Game.F, f = this.mine(); if (F && r.n) r.hp = Math.min(1, F.f[0].hp / F.f[0].maxHp + R.heal); Game.quit(); const me = f.house || this.q.even ? { ...f, stats: Object.fromEntries(STAT_KEYS.map(k => [k, R.base + STYLES[f.style].mods[k]])) } : f, o = this.runOpp(r.n); this.bout({ me, opp: o, venue: TIERS[o.tier].venue, rounds: R.rounds, mode: 'run', diff: this.q.diff, hp: r.hp, final: R.max && r.n === R.max - 1, title: `${R.n}: opponent ${r.n + 1}${R.max ? ' of ' + R.max : ''}` }); },
  chal(i) { const c = CHALLENGES[i], o = this.find(c.opp), me = this.level(this.mine(), o); if (c.gap) for (const k of STAT_KEYS) me.stats[k] = Math.max(8, me.stats[k] - c.gap); this.bout({ me, opp: o, venue: c.r.dark ? 1 : TIERS[o.tier].venue, rounds: c.rounds || 3, len: c.len || 60, mode: 'chal', i: +i, rules: { ...c.r, d: c.d }, hp: c.hp, title: 'Challenge: ' + c.n }); },
  cupset(k) { this.cupId = k; this.show('cupset'); }, cupgo() { this.cupNew(); Save.put(); this.show('bracket'); },
  cupfight() { const c = Save.s.cup, K = CUPS[c.id], r = c.rounds.length - 1, i = c.rounds[r].indexOf(c.me), o = this.find(c.rounds[r][i ^ 1]), fin = c.rounds[r].length === 2; Game.quit(); this.bout({ me: this.fightAs(c.me, c.even, o), opp: o, venue: K.venue, rounds: CUPX[c.id].r[fin ? 1 : 0], cup: c.id, mode: 'cup', diff: c.diff, final: fin, rules: c.tw ? RULES[c.tw[r]] : null, title: `${K.n}: ${this.stageName(c).toLowerCase()}` }); },
  div(i) { this.div = +i; this.redo(); }, lggo() { this.leagueNew(); Save.put(); this.show('table'); },
  lgfight() { const l = Save.s.lg, o = this.find(l.ids[l.sched[l.day][0][1]]); Game.quit(); this.bout({ me: this.fightAs(l.me, l.even, o), opp: o, venue: TIERS[l.tier].venue, rounds: 3, mode: 'league', diff: l.diff, final: l.day === 4, title: `${TIERS[l.tier].name} league, week ${l.day + 1}` }); }
});
