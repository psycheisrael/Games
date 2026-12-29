/* Fighter files, rivals and contracts, chapters, coach's notes, mastery and titles, sparring, promotion and relegation, challenge codes, controls. Extends Career and UI. */
Object.assign(GUARDS, {
  salute: { g: [.27, -.42, .1, -.16, .36, .16], yaw: 0, crouch: 0, pitch: 0, flare: [.8, 1] }, bow: { g: [.2, -.05, .2, -.45, .02, .1], yaw: 0, crouch: .06, pitch: .55, flare: [.8, .8] }, point: { g: [.27, -.42, .1, -.12, .2, .6], yaw: 0, crouch: 0, pitch: -.04, flare: [.8, .3] },
  pray: { g: [.07, .02, .3, -.07, .02, .3], yaw: 0, crouch: 0, pitch: .16, flare: [.9, .9] }, show: { g: [.62, .1, .08, -.62, .1, .08], yaw: 0, crouch: 0, pitch: -.14, flare: [.4, .4] }
});
const WALKS = { shy: 'high', slow: 'rest', bounce: 'high', salute: 'salute', stomp: 'open', show: 'show', march: 'high', still: 'rest' }, CHEERS = { relief: 'high', jump: 'win', salute: 'salute', roar: 'win', spin: 'win', show: 'show', nod: 'rest', still: 'rest', pray: 'pray', point: 'point', bow: 'bow' };
const CHAPTERS = [
  ['The leisure centre', 'Walt finds you hitting a vending machine. He says the machine had it coming, and to come back Tuesday.'], ['Names on a list', 'You\u2019re paid now. Not much. Walt frames the first tenner and borrows it back for petrol.'], ['The ones who can', 'These people have done this before. Someone starts leaving Sunday\u2019s old fight tapes on the gym step.'],
  ['Your name in lights', 'Half the letters work. The tapes keep coming, and each one is about the person you fight next.'], ['Belts', 'The belts come out. A note with the last tape: \u201cKeep your left up. S.\u201d'], ['Legends', 'They stopped fighting years ago. For you, they start again. Walt goes quiet when you ask who S is.'], ['Sunday', 'Walt trained Sunday. Taught the first three punches of it. The fourth one, he says, nobody taught. Nobody\u2019s seen it twice.']
];
const DEALS = { flat: ['Flat fee', 'The purse, win or lose. Safe.'], bonus: ['Stoppage bonus', '60% of the purse up front, double that again if you win by stoppage.'], rush: ['Short notice', '40% more money. No camp: you lose any sessions you haven\u2019t used.'] };
const SETUPS = {
  gloves: { n: 'Gloves', g: 'gloves', L: { std: ['Balanced', {}], heavy: ['Heavy horsehair', { pow: 6, spd: -6 }], light: ['Light foam', { spd: 6, pow: -6 }] } }, boots: { n: 'Boots', g: 'boots', L: { std: ['Balanced', {}], flat: ['Flat and planted', { chin: 6, spd: -5 }], high: ['Featherweight', { spd: 5, sta: -5 }] } }, wraps: { n: 'Wraps', g: 'wraps', L: { std: ['Balanced', {}], thick: ['Thick padding', { def: 6, pow: -5 }], thin: ['Bare minimum', { pow: 5, def: -6 }] } }
};
const setupMod = (m, st) => { for (const k in SETUPS) { const o = SETUPS[k].L[(m.setup || {})[k] || 'std']; for (const q in o[1]) st[q] = clamp(st[q] + o[1][q], 8, 108); } return st; };

/* ---- rivals: whoever you've met remembers it ---- */
Object.assign(Career, {
  boss: t => ROSTER.filter(r => r.tier === t).at(-1),
  open() { const m = this.me; if (this.done()) return [this.next0()]; const T = ROSTER.filter(r => r.tier === m.tier && !m.beaten.includes(r.id)), b = this.boss(m.tier), o = T.filter(r => r !== b); return o.length ? o : [b]; },
  next0: Career.next,
  next() { const m = this.me, L = this.open(); return L.find(r => r.id === m.want) || L[0]; },
  callout() { const m = this.me, k = Object.keys(m.riv || {}).filter(id => m.riv[id].call && ROSTER.some(r => r.id === id)); return k.length ? ROSTER.find(r => r.id === k[0]) : null; },
  /* the same person, further on: a little better each time you've met, and expecting your favourite punch */
  form(o) { const r = (this.me.riv || {})[o.id]; if (!r) return o; const n = Math.min(4, r.w + r.l * .5), stats = {}; for (const k of STAT_KEYS) stats[k] = Math.min(99, Math.round(o.stats[k] + n * 3 + (r.call ? 3 + Math.max(0, this.me.tier - o.tier) * 9 : 0))); return { ...o, stats, knows: r.fav, tier: r.call ? Math.max(o.tier, this.me.tier) : o.tier, line: r.call || r.w || r.l ? this.memory(o, r) : o.line }; },
  memory(o, r) { return r.lastW ? r.ko ? `I counted the lights for a month. All of them. I\u2019ve been working since.` : 'Judges. I\u2019m not leaving it to judges this time.' : r.ko ? 'You\u2019re awake! Good. I felt bad.' : 'Back again? I kept your tooth.'; }
});
const _cres = Career.result;
Career.result = function (opp, win, draw, F) {
  const m = this.me, r = _cres.call(this, opp, win, draw, F), ko = /KO/.test(F.how), t = F.f[0].tot; m.riv = m.riv || {}; if (/^r\d/.test(opp.id)) {
    const v = m.riv[opp.id] = m.riv[opp.id] || { w: 0, l: 0 }, was = v.call; if (!draw) { win ? v.w++ : v.l++; v.lastW = win ? 1 : 0; v.ko = ko ? 1 : 0; } v.call = 0; const U = F.f[0].uses, top = Object.keys(U).sort((a, b) => U[b] - U[a])[0]; if (top) v.fav = top; if (was) r.rival = win ? 'Settled. For now.' : 'They\u2019ll be telling people about this for years.';
    if (was && win) { const x = Math.round(TIERS[m.tier].purse * .8 / 10) * 10; m.money += x; r.purse += x; }
    m.since = (m.since || 0) + 1; if (win && m.since >= 3 && !this.callout()) { const L = Object.keys(m.riv).filter(id => id !== opp.id && m.riv[id].w && m.riv[id].w < 3 && !['r23'].includes(id)); if (L.length) { m.riv[pick(L)].call = 1; m.since = 0; } }
  }
  const D = m.deal || 'flat'; if (D !== 'flat') { const was = r.purse, now = Math.round(was * (D === 'rush' ? 1.4 : win && ko ? 1.8 : .6) / 10) * 10; m.money += now - was; r.purse = now; } m.deal = 'flat'; m.want = null; m.notes = coach(F); r.notes = m.notes; Save.put(); return r;
};
/* what went wrong, in Walt's words, and the drill that fixes it */
function coach(F) {
  const a = F.f[0], b = F.f[1], t = a.tot, L = [], k = t.tk, n = Math.max(1, b.tot.landed), acc = t.landed / Math.max(1, t.thrown);
  if (k.H / n > .4 && k.H > 5) L.push(['You ate hooks all night. Get under them.', 'slip', k.H / n]); if (k.S / n > .55 && k.S > 8) L.push(['Every straight found you. Move your head, not your feet.', 'slip', k.S / n - .1]); if (k.U / n > .28 && k.U > 4) L.push(['You ducked into uppercuts. Slip those. Never duck.', 'slip', k.U / n + .2]); if (t.gas > 1) L.push([`You ran the tank dry ${t.gas} times. Throw less, land more.`, 'guard', .5 + t.gas * .1]);
  if (acc < .42 && t.thrown > 25) L.push([`${Math.round(acc * 100)}% landed. The rest was weather.`, 'mitts', .9 - acc]); if (t.counters < 2 && t.slips + t.parries > 3) L.push(['You made them miss and then admired it. Punch back.', 'mitts', .4]); if (t.slips + t.parries < 3 && b.tot.thrown > 25) L.push(['Your head was in the same place all night. Give them a moving target.', 'slip', .6]); if (t.body < 3 && t.landed > 15) L.push(['Not one worth mentioning to the body. That\u2019s where the legs live.', 'guard', .3]);
  return L.sort((x, y) => y[2] - x[2]).slice(0, 2).map(x => [x[0], x[1]]);
}

/* ---- mastery ---- */
const TITLES = [['The Hopeful', 'Everybody starts here', () => true], ['Glass Cutter', 'Land 60 counters', M => M.ctr >= 60], ['The Ghost', '80 perfect dodges and parries', M => M.perf >= 80], ['Metronome', 'Land 75 named combos', M => M.named >= 75], ['The Untouched', 'Win 10 rounds without being hit', M => M.clean >= 10], ['Off the Floor', 'Win 5 fights after a knockdown', M => M.back >= 5], ['Streak of Lightning', 'Win 10 in a row', M => M.top >= 10], ['Eight-Hit Wonder', 'Land an 8-hit combo', M => M.combo >= 8], ['Style Council', 'Beat every style', M => Object.keys(STYLES).every(k => (M.vs[k] || [0])[0] > 0)], ['Many Hands', 'Win with every style', M => Object.keys(STYLES).every(k => (M.as[k] || 0) > 0)], ['Professor Emeritus', 'Win 10 on Bad blood', M => M.hard >= 10]];
const mast = () => { const M = Save.s.mast; for (const k of ['ctr', 'perf', 'named', 'clean', 'back', 'run', 'top', 'combo', 'hard', 'n']) M[k] = M[k] || 0; M.vs = M.vs || {}; M.as = M.as || {}; return M; };
const STYLE_RANK = n => n >= 25 ? 'Master' : n >= 10 ? 'Expert' : n >= 3 ? 'Student' : n ? 'Beginner' : 'Not yet';
function tally(c, F, won, draw) {
  const M = mast(), a = F.f[0], t = a.tot; M.n++; M.ctr += t.counters; M.perf += t.perfect; M.named += t.named; M.combo = Math.max(M.combo, t.combo || 0); a.rounds.forEach(r => { if (!r.took && r.landed > 2) M.clean++; }); const v = M.vs[c.opp.style] = M.vs[c.opp.style] || [0, 0]; if (won) { v[0]++; M.as[c.me.style] = (M.as[c.me.style] || 0) + 1; M.run++; M.top = Math.max(M.top, M.run); if (a.kds) M.back++; if (c.diff === 'hard') M.hard++; } else if (!draw) { v[1]++; M.run = 0; }
}

/* ---- sparring: an ordinary fight with the consequences removed ---- */
class Spar {
  constructor(o) { this.o = o; this.n = 0; this.dmg = 0; this.best = 0; const b = Game.brain; b.mode = o.act === 'still' ? 'off' : 'fight'; b.passive = o.act === 'defend'; this.card = $('#task'); this.card.hidden = false; this.card.className = 'spar'; this.show(); }
  show() { this.card.innerHTML = `<b>Sparring ${esc(Game.cfg.opp.name)}</b><span>Landed ${Game.me.tot.landed} of ${Game.me.tot.thrown} \u00b7 best combo ${this.best} \u00b7 ${Math.round(this.dmg)} damage</span>`; }
  update() { const a = Game.me, b = Game.foe; if (a.hp < a.maxHp * .3) a.hp = a.maxHp; if (b.hp < b.maxHp * .3) b.hp = b.maxHp; if (this.o.wind) { a.st = a.stFull; a.stCap = a.stFull; } if (this.o.sig) a.hype = Math.max(a.hype, 100); }
  on(n, x) { if (n === 'hit' && x.c === Game.me) { this.dmg += x.dmg; this.best = Math.max(this.best, x.combo); } if (n === 'hit' || n === 'throw') this.show(); }
}

/* ---- challenge codes: the whole set-up in a line of text ---- */
const Code = {
  make(c) { const q = [c.me.id, c.opp.id, c.venue, c.rounds, c.len || 60, c.diff || 'normal', c.rk || 'std', c.seed || 0]; return 'SP1.' + q.join('.'); },
  read(s) { const m = /SP1\.([pr]\d+)\.([pr]\d+)\.(\d)\.(\d+)\.(\d+)\.(\w+)\.(\w+)\.(\d+)/.exec(s || ''); if (!m) return null; const [, me, opp, v, r, l, d, k, sd] = m; if (!UI.find(me) || !UI.find(opp) || !VENUES[v] || !DIFFS[d] || !RULES[k]) return null; return { me, opp, venue: +v, rounds: clamp(+r, 1, 12), len: clamp(+l, 30, 180), diff: d, rk: k, seed: +sd }; },
  ok: c => /^[pr]\d+$/.test(c.me.id) && /^[pr]\d+$/.test(c.opp.id) && ['quick', 'code'].includes(c.mode),
  link(c) { return location.protocol.startsWith('http') && !window.claude && self === top ? location.href.split('#')[0] + '#' + c : ''; }
};
const PAD_ACTS = [['0S', 'Left straight', 2], ['1S', 'Right straight', 3], ['0H', 'Left hook', 6], ['1H', 'Right hook', 7], ['0U', 'Left uppercut', 0], ['1U', 'Right uppercut', 1], ['body', 'Hold for body', 4], ['block', 'Block', 5], ['L', 'Slip left', 14], ['R', 'Slip right', 15], ['D', 'Duck', 13], ['sp', 'Signature', 11]];
const KEY_ACTS = [['0S', 'Left straight', 'KeyJ'], ['1S', 'Right straight', 'KeyK'], ['0H', 'Left hook', 'KeyU'], ['1H', 'Right hook', 'KeyI'], ['0U', 'Left uppercut', 'KeyN'], ['1U', 'Right uppercut', 'KeyM'], ['block', 'Block', 'Space'], ['L', 'Slip left', 'KeyQ'], ['R', 'Slip right', 'KeyE'], ['D', 'Duck', 'KeyC'], ['sp', 'Signature', 'KeyL'], ['up', 'Step in', 'KeyW'], ['down', 'Step out', 'KeyS'], ['left', 'Circle left', 'KeyA'], ['right', 'Circle right', 'KeyD']];
const PAD_N = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'Left stick', 'Right stick', 'Up', 'Down', 'Left', 'Right'];
const Binds = {
  key: a => (Save.s.keys || {})[a] || KEY_ACTS.find(k => k[0] === a)[2], pad: a => { const v = (Save.s.pads || {})[a]; return v == null ? PAD_ACTS.find(k => k[0] === a)[2] : v; },
  act(code) { const e = KEY_ACTS.find(k => Binds.key(k[0]) === code); return e && e[0]; }, label: c => c.replace(/^Key|^Digit/, '').replace(/^Arrow/, '').replace('Space', 'Space').replace(/Left$|Right$/, m => ' ' + m.toLowerCase()).trim() || c,
  set(kind, a, v) { const S = Save.s[kind] = Save.s[kind] || {}, cur = kind === 'keys' ? Binds.key : Binds.pad, L = kind === 'keys' ? KEY_ACTS : PAD_ACTS, clash = L.find(k => k[0] !== a && cur(k[0]) === v); if (clash) S[clash[0]] = cur(a); S[a] = v; Save.put(); }
};

const _find = UI.find, _choose = UI.choose, _quick = UI.quick, _modes = UI.modes, _train = UI.train, _troph = UI.trophies, _table = UI.table, _lgEnd = UI.leagueEnd, _mres = UI.modeResult, _back = UI.back, _tr = UI.trained, _goP = UI.go, _boutP = UI.bout, _foot2 = UI.modeFoot, _daily = UI.act.dailygo, _qgo = UI.act.qgo, _after = UI.after, _cups = UI.cups;
const seg = (opts, act, cur, c = '') => `<div class="seg ${c}">${opts.map(([k, l]) => btn(l, `${act}:${k}`, String(cur) === String(k) ? 'on' : '')).join('')}</div>`;
Object.assign(UI, {
  sp: { act: 'fight', wind: true, sig: false },
  back() { const m = { file: this.a.from, spar: 'modes', mastery: 'trophies', keys: 'settings', offers: 'hub', code: 'quick', chapter: 'hub' }[this.cur]; if (m) return this.cur === 'keys' ? this.go('settings', { pause: this.a.pause }) : this.show(m, this.a.args); if (this.cur === 'settings' && this.a.pause) return this.act.pauseback.call(this); return _back.call(this); },

  /* a fighter's file */
  file({ id, from }) {
    const f = this.find(id), L = lifeOf(f), sg = sigOf(f), sc = scout(f), S = STYLES[f.style], me = Career.me, rv = me && me.riv && me.riv[f.id], M = mast().vs[f.style], T = f.tier >= 0 ? TIERS[f.tier].name : f.house ? 'House fighter' : '';
    return this.dock(this.top(esc(f.name), from), `<div class="filehead">${shot(f, 'lg')}<div><p class="nick">\u201c${esc(f.nick || f.name)}\u201d</p><p>${S.name}${f.stance === 's' ? ', southpaw' : ''}. ${esc(f.from || '')}</p><p>${[T, L[1] && `Record ${L[1]}`, `Rated ${rating(f)}`].filter(Boolean).join(' \u00b7 ')}</p></div></div><p class="lead">${L[0]}</p><div class="cols"><section><h3>Good at</h3><ul class="tips">${sc.good.map(x => `<li>${x}</li>`).join('')}</ul></section><section><h3>Go after</h3><ul class="tips">${sc.bad.map(x => `<li>${x}</li>`).join('')}</ul></section></div><h3>Signature: ${esc(sg.name)}</h3><p>${sg.desc}</p>${L[2] ? `<h3>When it goes wrong</h3><p>${L[2]}</p>` : ''}<h3>Numbers</h3><div class="nums">${STAT_KEYS.map(k => `<span>${STAT_NAMES[k]}<span class="bar"><i style="width:${Math.min(100, f.stats[k])}%"></i></span><b>${f.stats[k]}</b></span>`).join('')}</div>${rv ? `<h3>You and them</h3><p>Won ${rv.w}, lost ${rv.l}. ${rv.fav ? `They\u2019ll be looking for your ${rv.fav[0] === '1' ? 'right' : 'left'} ${PN[rv.fav[1]]}.` : ''}</p>` : ''}${M ? `<p class="hint">Your record against ${S.name.toLowerCase()}s: ${M[0]} won, ${M[1]} lost.</p>` : ''}`, `${/^[pr]\d/.test(f.id) ? btn(Save.s.fav.includes(f.id) ? 'Remove from favourites' : 'Add to favourites', 'fav:' + f.id, 'ghost') : ''}`);
  },
  choose(a) { const h = _choose.call(this, a), F = Save.s.fav.map(id => this.find(id)).filter(Boolean); if (!F.length || (this.flt || 'all') !== 'all') return h; const card = f => `<button class="pick ${f.id === this.q[a.slot] ? 'on' : ''}" data-do="take:${f.id}">${shot(f)}<small>${esc(lastName(f))}</small><i>${STYLES[f.style].name}</i></button>`; return h.replace('<div class="body">', () => `<div class="body"><h3>Favourites</h3><div class="picks">${F.map(card).join('')}</div>`); },
  quick() { return _quick.call(this).replace('<div class="opts">', () => `<div class="files">${btn('Your fighter\u2019s file', 'file:' + this.mine().id, 'ghost')}${btn('Their file', 'file:' + this.q.opp, 'ghost')}${btn('Enter a code', 'show:code', 'ghost')}</div><div class="opts">`).replace('</div><p class="lead">', `</div><p class="hint">${DIFFS[this.q.diff].d}</p><p class="lead">`); },
  modes() { return _modes.call(this).replace('<div class="grid2">', () => `<div class="grid2">${btn('Sparring<small>Pick a partner, pick what they do, nothing at stake</small>', 'show:spar', 'big')}`); },
  spar() { const o = this.sp, O = this.find(this.q.opp) || ROSTER[9]; return this.dock(this.top('Sparring', 'modes'), `<div class="vs">${this.corner1(this.mine(), 'red', 'me')}<b>vs</b>${this.corner1(O, 'blue', 'opp')}</div><h3>What they do</h3>${seg([['fight', 'Fight properly'], ['defend', 'Only defend'], ['still', 'Stand there']], 'sparset:act', o.act)}<h3>Your stamina</h3>${seg([['true', 'Never runs out'], ['false', 'As normal']], 'sparset:wind', o.wind)}<h3>Signature</h3>${seg([['false', 'Earn it'], ['true', 'Always ready']], 'sparset:sig', o.sig)}<div class="opts">${this.selDiff()}</div><p class="hint">Health refills. Restart at any time from the pause menu.</p>`, btn('Touch gloves', 'spargo', 'main hot')); },

  /* codes */
  code() { return `<div class="scr mid"><div class="top">${btn('Back', 'show:quick', 'ghost')}<h2>Enter a code</h2></div><p class="lead">Someone finished a fight and sent you the code. Same fighter, same opponent, same rules, same dice.</p><label class="fld"><span>Code</span><input id="codein" maxlength="300" autocomplete="off" spellcheck="false" placeholder="SP1."></label><p class="hint" id="codemsg"></p><div class="foot">${btn('Load the fight', 'codego', 'main hot')}</div></div>`; },

  /* mastery */
  trophies() { return _troph.call(this).replace('<p class="lead">', `<div class="files">${btn('Mastery and titles', 'show:mastery', 'main')}</div><p class="lead">`); },
  mastery() {
    const M = mast(), t = Save.s.title || TITLES[0][0], row = (n, v) => `<li><span>${n}</span><b>${v}</b></li>`; return this.dock(this.top('Mastery', 'trophies'), `<ul class="ledger">${row('Winning run', M.run)}${row('Longest run', M.top)}${row('Best combo', M.combo + ' hits')}${row('Counters landed', M.ctr)}${row('Perfect dodges and parries', M.perf)}${row('Named combos', M.named)}${row('Rounds without being hit', M.clean)}${row('Wins after a knockdown', M.back)}</ul><h3>Titles</h3><p class="hint">Read out when you walk to the ring.</p><div class="picks2 wide2">${TITLES.map(([n, d, f], i) => { const ok = f(M); return `<button data-do="title:${i}" class="${ok && t === n ? 'on' : ''}" ${ok ? '' : 'disabled'}>${n}<small>${d}</small></button>`; }).join('')}</div>
      <h3>Styles</h3><table class="tbl"><tr><th>Style</th><th>Won as</th><th>Rank</th><th>Won against</th><th>Lost</th></tr>${Object.entries(STYLES).map(([k, s]) => `<tr><td>${s.name}</td><td>${M.as[k] || 0}</td><td>${STYLE_RANK(M.as[k] || 0)}</td><td>${(M.vs[k] || [0, 0])[0]}</td><td>${(M.vs[k] || [0, 0])[1]}</td></tr>`).join('')}</table>`);
  },

  /* career: who next, on what terms */
  offers() {
    const m = Career.me, L = Career.open(), c = Career.callout(), cur = m.want && (L.some(r => r.id === m.want) || c && c.id === m.want) ? m.want : L[0].id, b = Career.boss(m.tier), card = (o, tag) => `<button class="offer ${cur === o.id ? 'on' : ''}" data-do="want:${o.id}">${shot(o)}<span><b>${esc(o.name)}</b><small>${STYLES[o.style].name}, rated ${rating(Career.form(o))}</small><i>${tag}</i></span></button>`; L.concat(c || []).forEach(o => { this.pool[o.id] = this.pool[o.id] || o; });
    return this.dock(this.top('Offers', 'hub'), `<h3>Opponent</h3><div class="grid2">${L.map(o => card(o, o === b && !Career.done() ? 'The one everybody\u2019s waiting for' : (m.riv || {})[o.id] ? 'You\u2019ve met. They remember' : 'Willing and available')).join('')}${c ? card(c, 'Calling you out. Wants it back, pays extra') : ''}</div>${L.length > 0 && L[0] !== b && !Career.done() ? `<p class="hint">Beat everyone else here to get ${esc(b.name)}.</p>` : ''}<h3>Contract</h3><div class="picks2 wide2">${Object.entries(DEALS).map(([k, d]) => btn(`${d[0]}<small>${d[1]}</small>`, 'deal:' + k, (m.deal || 'flat') === k ? 'on' : '')).join('')}</div>`, btn('Their file', 'file:' + cur, 'ghost') + btn('Sign it', 'sign:' + cur, 'main hot'));
  },
  chapter() { const m = Career.me, i = Career.done() ? 6 : m.tier === 5 && Career.open()[0].id === 'r23' ? 6 : m.tier, C = CHAPTERS[i]; return `<div class="scr mid story"><p class="hint">Chapter ${i + 1} of 7</p><h2>${C[0]}</h2><p class="lead">${C[1]}</p><div class="foot">${btn('Back to camp', 'chapdone:' + i, 'main hot')}</div></div>`; },
  train() { const m = Career.me, h = _train.call(this); if (!m.notes || !m.notes.length) return h; return h.replace('<h3>In the gym</h3>', () => `<div class="notes"><b>Walt\u2019s notes on your last fight</b>${m.notes.map(n => `<p>${n[0]}</p>`).join('')}</div><h3>In the gym</h3>`).replace(new RegExp(`(data-do="drill:${m.notes[0][1]}"[^>]*>.*?<b>)([^<]*)`), '$1$2: Walt\u2019s pick, +30%'); },
  trained(map, big, ...r) { const m = Career.me; if (this.picked && m.notes && m.notes[0] && m.notes[0][1] === this.picked) { big = Math.round(big * 1.3) || 1; m.notes = m.notes.slice(1); } this.picked = null; return _tr.call(this, map, big, ...r); },

  /* leagues go up and down */
  leagueEnd(l) { _lgEnd.call(this, l); const p = this.standings(l).findIndex(t => t.id === l.me), s = Save.s; l.move = p === 0 && l.tier < 5 ? 1 : p >= 5 && l.tier > 0 ? -1 : 0; s.lgT = { t: clamp(l.tier + l.move, 0, 5), n: (s.lgT.n || 0) + 1 }; this.div = s.lgT.t; s.hist.unshift([`${TIERS[l.tier].name} league, season ${s.lgT.n}`, (this.find(l.champ) || PRESETS[0]).name]); s.hist.length = Math.min(s.hist.length, 20); },
  table() { const l = Save.s.lg, h = _table.call(this); return l && l.done && l.move ? h.replace('<table class="tbl">', `<p class="lead"><b>${l.move > 0 ? `Promoted to the ${TIERS[l.tier + 1].name.toLowerCase()} league.` : `Relegated to the ${TIERS[l.tier - 1].name.toLowerCase()} league.`}</b></p><table class="tbl">`) : h; },
  cups() { const H = Save.s.hist; return _cups.call(this).replace(/<\/div><\/div>$/, () => `</div>${H.length ? `<h3>Roll of honour</h3><ul class="log">${H.slice(0, 8).map(h => `<li>${esc(h[0])}<span>${esc(h[1])}</span></li>`).join('')}</ul>` : ''}</div>`); },
  modeResult(c, F, x, won, draw) { const k = Save.s.cup; _mres.call(this, c, F, x, won, draw); if (c.mode === 'cup' && k && k.done && !k.told) { k.told = 1; Save.s.hist.unshift([CUPS[k.id].n, (this.find(k.champ) || PRESETS[0]).name]); } },

  /* after a fight: rounds, reasons, a code */
  after(a) {
    const { F, r, c } = a, A = F.f[0], B = F.f[1], pc = q => q.thrown ? Math.round(q.landed / q.thrown * 100) + '%' : '\u2013'; let h = _after.call(this, a);
    const rounds = `<details class="rounds"><summary>Round by round</summary><table class="tbl"><tr><th></th>${A.rounds.map((_, i) => `<th>${i + 1}</th>`).join('')}</tr>${[['You landed', q => q.landed, A], ['Accuracy', pc, A], ['Made them miss', q => Math.round(q.def || 0), A], ['Counters', q => q.ctr || 0, A], ['They landed', q => q.landed, B]].map(([n, f, w]) => `<tr><td>${n}</td>${A.rounds.map((_, i) => `<td>${f(w.rounds[i])}</td>`).join('')}</tr>`).join('')}${F.judges.filter(j => j.r.length).map(j => `<tr><td>${j.j.n}<small>${j.j.d}</small></td>${A.rounds.map((_, i) => `<td>${j.r[i] ? j.r[i][0] + '\u2013' + j.r[i][1] : ''}</td>`).join('')}</tr>`).join('')}</table></details>`, notes = r && r.notes && r.notes.length ? `<div class="notes"><b>Walt says</b>${r.notes.map(n => `<p>${n[0]}</p>`).join('')}</div>` : '';
    h = h.replace(/Judge (\d)/g, (_, i) => JUDGES[i - 1].n + '<small> ' + JUDGES[i - 1].d + '</small>'); if (A.rounds.length) h = h.replace('</table>\n      ', () => `</table>${rounds}\n      `); return h.replace('<div class="foot">', () => `${notes}${r && r.rival ? `<p class="lead">${r.rival}</p>` : ''}${Code.ok(c) ? `<div class="codebox"><small>Challenge a friend to this exact fight</small>${btn('Copy the code', 'codecopy', 'ghost')}<input id="codeout" readonly hidden value=""></div>` : ''}<div class="foot">`);
  },
  modeFoot(c, won, draw) { return c.mode === 'code' ? btn('Again', 'again', 'main hot') + btn('New match', 'show:quick') + btn('Menu', 'show:menu', 'ghost') : _foot2.call(this, c, won, draw); },
  bout(cfg) { if (cfg.seed == null) cfg.seed = Math.random() * 2 ** 31 | 0; return _boutP.call(this, cfg); },

  /* settings */
  settings() {
    const s = Save.s.set, r = (k, l) => `<label class="row"><span>${l}</span><input id="set-${k}" type="range" min="0" max="1" step=".05" value="${s[k]}" data-in="set:${k}"></label>`, t = (k, l, d) => `<label class="row"><span>${l}<small>${d}</small></span><input id="set-${k}" type="checkbox" ${s[k] ? 'checked' : ''} data-in="set:${k}"></label>`;
    return `<div class="scr left panel">${this.top('Settings', this.a.pause ? 'pause' : 'menu')}<h3>Start from</h3><div class="seg">${btn('Simple<small>All the help</small>', 'preset:simple')}${btn('Advanced<small>Read it yourself</small>', 'preset:adv')}</div>
      <h3>Reading punches</h3>${seg([['full', 'Rings and words'], ['light', 'Rings only'], ['off', 'Nothing']], 'tells', s.tells)}${t('safe', 'Colour-safe rings', 'Blue, amber and white. Shapes differ too: circle, square, triangle')}${t('assist', 'Block for me', 'Raises your guard when you\u2019re idle. Your punches do 15% less')}
      <h3>Controls</h3>${btn('Keyboard and gamepad', 'keys', 'big')}<label class="row"><span>Touch button size</span><input id="set-tsize" type="range" min=".8" max="1.25" step=".05" value="${s.tsize || 1}" data-in="set:tsize"></label>${t('tswap', 'Swap touch sides', 'Punches on the left, defence on the right')}${t('buzz', 'Vibration', 'On phones that allow it')}
      <h3>Lights</h3><div class="seg four">${Object.entries(LIGHTS).map(([k, l]) => btn(l.n, 'lights:' + k, s.lights === k ? 'on' : '')).join('')}</div><h3>Picture</h3>${seg([['crisp', 'Crisp'], ['retro', 'Retro'], ['crt', 'Arcade tube']], 'look', s.look)}<h3>Graphics</h3>${seg([['auto', 'Auto'], ['high', 'High'], ['low', 'Fast']], 'gfx', s.gfx)}${t('reduce', 'Calmer camera', 'Less shake, flash and blur')}${t('replay', 'Knockout replays', 'Tap to skip')}
      <h3>Sound</h3>${r('sfx', 'Effects')}${r('crowd', 'Crowd')}${r('music', 'Music')}${t('subs', 'Commentary captions', 'The line under the action')}</div>`;
  },
  keys() { const w = this.wait4, row = (L, kind, cur, lab) => `<ul class="binds">${L.map(k => `<li><span>${k[1]}</span>${btn(w && w[0] === kind && w[1] === k[0] ? 'Press one\u2026' : esc(lab(cur(k[0]))), `bind:${kind}:${k[0]}`, w && w[0] === kind && w[1] === k[0] ? 'on' : '')}</li>`).join('')}</ul>`; return `<div class="scr left panel"><div class="top">${btn('Back', 'keysback', 'ghost')}<h2>Controls</h2>${btn('Reset', 'bindreset', 'ghost')}</div><h3>Keyboard</h3>${row(KEY_ACTS, 'keys', Binds.key, Binds.label)}<p class="hint">Hold Shift for body punches. Escape always pauses.</p><h3>Gamepad</h3>${row(PAD_ACTS, 'pads', Binds.pad, v => PAD_N[v] || 'Button ' + v)}</div>`; },
  paused() { const c = Game.cfg; return `<div class="scr mid"><h2>Paused</h2><div class="stack">${btn('Back to the fight', 'resume', 'main hot')}${c.spar ? btn('Restart', 'sparagain') : ''}${btn('Settings', 'psettings')}${c.practice ? '' : btn('Throw in the towel', 'towel')}${c.practice ? btn('Leave the gym', 'leave') : ''}</div>${Input.touch ? '' : `<p class="hint">${KEY_ACTS.slice(0, 11).map(k => `${Binds.label(Binds.key(k[0]))} ${k[1].toLowerCase()}`).join(' \u00b7 ')}</p>`}</div>`; },
  go(n, a, keep) { if (n !== 'keys') this.wait4 = null; _goP.call(this, n, a, keep); }
});
Object.assign(UI.act, {
  file(id) { const from = this.cur; this.go('file', { id, from, args: this.a }); }, fav(id) { const F = Save.s.fav, i = F.indexOf(id); i < 0 ? F.push(id) : F.splice(i, 1); Save.put(); this.redo(); },
  sparset(k, v) { this.sp[k] = v === 'true' ? true : v === 'false' ? false : v; this.redo(); },
  async spargo() { const o = this.find(this.q.opp) || ROSTER[9], me = this.spec(o); this.go('wait'); View.oppPose = null; const cfg = { me, opp: o, venue: 0, rounds: 1, practice: 1, spar: { ...this.sp }, diff: this.q.diff, title: 'Sparring' }; if (await Game.prepare(cfg) === false) return; Game.begin(); Game.drill = new Spar(cfg.spar); }, sparagain() { const c = Game.cfg; Game.paused = false; Snd.muffle(false); Game.begin(); Game.drill = new Spar(c.spar); },
  title(i) { Save.s.title = TITLES[i][0]; Save.put(); this.redo(); }, want(id) { const m = Career.me; m.want = id; Save.put(); this.redo(); }, deal(k) { Career.me.deal = k; Save.put(); this.redo(); },
  sign(id) { const m = Career.me; if (m.deal === 'rush') m.slots = 0; this.act.fight.call(this, id); },
  chapdone(i) { Career.me.chap = +i + 1; Save.put(); this.show('hub'); },
  tells(v) { Save.s.set.tells = v; Game.settings(); Save.put(); this.redo(); }, gfx(v) { Save.s.set.gfx = v; Game.settings(); Save.put(); this.redo(); }, preset(p) { Object.assign(Save.s.set, p === 'simple' ? { tells: 'full', assist: true, subs: true } : { tells: 'light', assist: false }); Game.settings(); Save.put(); this.redo(); },
  keys() { this.go('keys', { pause: this.a.pause }); }, keysback() { this.go('settings', { pause: this.a.pause }); }, bind(kind, a) { this.wait4 = [kind, a]; this.redo(); }, bindreset() { Save.s.keys = {}; Save.s.pads = {}; Save.put(); this.wait4 = null; this.redo(); },
  codecopy() { const c = Code.make(Game.cfg), l = Code.link(c), t = l || c, i = $('#codeout'), show = () => { i.hidden = false; i.value = t; i.select(); }; show(); const b = this.el.querySelector('[data-do="codecopy"]'); try { navigator.clipboard.writeText(t).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Select and copy it'; }); } catch { b.textContent = 'Select and copy it'; } },
  codego() { const q = Code.read($('#codein').value); if (!q) { $('#codemsg').textContent = 'That doesn\u2019t look like a fight code. It starts with SP1.'; return; } this.playCode(q); },
  async drill(kind) { this.picked = kind; const m = Career.me; await this.gymCfg(m, 'Session'); Game.begin(); Game.drill = new Drill(kind); },
  qgo() { const q = this.q, o = this.find(q.opp) || ROSTER[9]; this.bout({ me: this.spec(o), opp: o, venue: +q.venue, rounds: +q.rounds, len: +q.len, diff: q.diff, rk: q.rule, rules: RULES[q.rule], mode: 'quick' }); },
  dailygo() { const T = this.tonight(); this.bout({ me: this.level(T.me, T.o), opp: T.o, venue: T.v, rounds: 3, mode: 'daily', rules: RULES[T.k], seed: today(), title: 'Tonight\u2019s fight' }); }
});
UI.playCode = function (q) { const o = this.find(q.opp), me = this.level(this.find(q.me), o); this.bout({ me, opp: o, venue: q.venue, rounds: q.rounds, len: q.len, diff: q.diff, rk: q.rk, rules: RULES[q.rk], seed: q.seed, mode: 'code', title: 'Challenge fight' }); };
{ // career fights go through the rival's current form
  const f0 = UI.act.fight; UI.act.fight = function (id) { const o0 = this.find(id) || Career.next(), o = Career.form(o0), T = TIERS[o.tier], m = Career.me, rv = (m.riv || {})[id]; if (o === o0) return f0.call(this, id); const me = o.tier === 0 ? { ...m, look: { ...m.look, vest: true } } : m; this.bout({ me, opp: o, venue: T.venue, rounds: T.rounds, mode: 'career', edge: 1, title: rv && rv.call ? 'The rematch, ' + VENUES[T.venue].name : 'Meeting number ' + (rv.w + rv.l + 1) + ', ' + VENUES[T.venue].name }); };
  const r0 = UI.result; UI.result = function (F, x) { tally(Game.cfg, F, x.w === F.f[0], !x.w); return r0.call(this, F, x); };
  const s0 = UI.show; UI.show = function (n, a) { if (n === 'league' && Save.s.lgT.t != null && this.div === 1 && !this.dv) { this.div = Save.s.lgT.t; this.dv = 1; } const m = Career.me; if (n === 'hub' && m && !m.ev && (m.chap || 0) < 1 + (m.tier === 5 && Career.open()[0].id === 'r23' ? 6 : m.tier)) { Game.stage(m, 'body', TIERS[m.tier].venue); return this.go('chapter'); } if (['offers', 'file'].includes(n) && m && n === 'offers') Game.stage(m, 'body', TIERS[m.tier].venue); return s0.call(this, n, a); };
}
