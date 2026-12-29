/* Career save: localStorage straight away, plus a private per-person copy in the page's database so it follows you between devices. */
const Save = {
  key: 'sunday-punch-v1', s: null, db: null, ref: null, busy: false, again: false,
  fresh: () => ({ v: 1, at: 0, set: { look: 'retro', lights: 'neon', sfx: .9, music: .5, tells: 'full', safe: false, gfx: 'auto', buzz: true, crowd: .8, subs: true, replay: true, mc: false, assist: false, tsize: 1, tswap: false, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches }, me: null, best: 0, taught: false, fights: 0, cup: null, lg: null, won: {}, paid: {}, chal: {}, bests: {}, arc: {}, ach: {}, daily: { d: 0, streak: 0 }, wins: 0, kos: 0 }),
  load() { const f = this.fresh(); try { const j = JSON.parse(localStorage.getItem(this.key)); if (j && j.v === 1) this.s = { ...f, ...j, set: { ...f.set, ...j.set } }; } catch { } this.s = this.migrate(this.s || f); return this.s; },
  /* bring older saves forward, one numbered step at a time; never delete what isn't understood */
  migrate(s) { const n = s.mig || 0; if (n < 1) { if (typeof s.set.tells === 'boolean') s.set.tells = s.set.tells ? 'full' : 'off'; s.career = s.career || {}; } if (n < 2) { s.mast = s.mast || {}; s.fav = s.fav || []; s.keys = s.keys || {}; s.pads = s.pads || {}; s.lgT = s.lgT || {}; s.hist = s.hist || []; } s.mig = 2; return s; },
  put() { this.s.at = Date.now(); try { localStorage.setItem(this.key, JSON.stringify(this.s)); } catch { } this.push(); },
  async push() { if (!this.ref) return; if (this.busy) { this.again = true; return; } this.busy = true; try { await this.ref.set({ v: 1, at: this.s.at, json: JSON.stringify(this.s) }); this.state = 'cloud'; } catch { this.state = 'local'; } this.busy = false; if (this.again) { this.again = false; this.push(); } },
  async connect(onNewer) {
    try {
      const c = window.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
      const ref = db.collection('data/users/' + id).doc('career'), snap = await ref.get(); if (snap.metadata && snap.metadata.fromCache) return; this.ref = ref;
      const d = snap.exists ? snap.data() : null; if (d && d.at > this.s.at) { const j = JSON.parse(d.json); if (j && j.v === 1) { const f = this.fresh(); onNewer(this.migrate({ ...f, ...j, set: { ...f.set, ...j.set } })); } } else if (this.s.at) this.push();
    } catch { this.ref = null; }
  }
};
const xpNeed = l => 130 + 36 * l;
const Career = {
  create(d) { const stats = {}; for (const k of STAT_KEYS) stats[k] = 26 + STYLES[d.style].mods[k]; Save.s.me = { id: 'me', name: d.name, nick: d.nick, from: 'Marlow Street', style: d.style, stance: d.stance, look: d.look, stats, lvl: 1, xp: 0, pts: 6, perks: [], perkPts: 0, money: 250, team: {}, rec: { w: 0, l: 0, d: 0, ko: 0 }, tier: 0, beaten: [], defences: 0, log: [] }; Save.put(); },
  get me() { return Life.fix(Save.s.me); },
  done() { return this.me.beaten.length >= ROSTER.length; },
  next() { const m = this.me; if (this.done()) { if (!m.chal) { m.chal = randomFighter(Math.min(97, 84 + m.defences * 1.5)); m.chal.tier = 5; Save.put(); } return m.chal; } return ROSTER.find(r => !m.beaten.includes(r.id)); },
  gainXp(n) { const m = this.me, ups = []; m.xp += n; while (m.xp >= xpNeed(m.lvl)) { m.xp -= xpNeed(m.lvl); m.lvl++; m.pts += 6; const perk = m.lvl % 3 === 0 && m.perks.length + m.perkPts < Object.keys(PERKS).length; if (perk) m.perkPts++; ups.push({ lvl: m.lvl, perk }); } return ups; },
  result(opp, win, draw, F) {
    const m = this.me, idx = Math.max(0, ROSTER.findIndex(r => r.id === opp.id)), i = opp.id[0] === 'x' ? 23 : idx, rematch = m.beaten.includes(opp.id), t = F.f[0].tot, ko = /KO/.test(F.how), prom = 1 + .2 * (m.team.promoter || 0), items = [];
    const add = (n, v) => { v = Math.round(v); if (v > 0) items.push([n, v]); }; const base = (105 + 25 * i) * (rematch ? .4 : 1);
    add(win ? 'Win' : draw ? 'Draw' : 'Lessons learned', base * (win ? 1 : draw ? .6 : .38)); if (win && ko) add('Stoppage', base * .15); if (win && F.round === 1) add('First-round finish', base * .1); add('Perfect dodges', Math.min(12, t.perfect) * (2 + i * .3)); add('Counters', Math.min(14, t.counters) * (1.5 + i * .25)); if (win && !F.f[0].kds) add('Never went down', base * .06);
    const each = Life.goalCash(m), xp = Math.round(items.reduce((a, b) => a + b[1], 0) * (1 + .1 * (m.team.promoter || 0))), purse = Math.round((TIERS[opp.tier].purse * (1 + (idx % 4) * .3) || 60) * (win ? 1 : .35) * (rematch ? .3 : 1) * prom / 10) * 10;
    m.money += purse; if (draw) m.rec.d++; else if (win) { m.rec.w++; if (ko) m.rec.ko++; } else m.rec.l++; m.log.unshift([opp.name, win ? 'W' : draw ? 'D' : 'L', F.how, F.round]); m.log.length = Math.min(m.log.length, 12); let tierUp = null;
    if (win && !rematch) { if (opp.id[0] === 'x') { m.defences++; m.chal = null; } else { m.beaten.push(opp.id); if (opp.tier === m.tier && ROSTER.filter(r => r.tier === m.tier).every(r => m.beaten.includes(r.id))) { if (m.tier < 5) { m.tier++; tierUp = m.tier; } else tierUp = 6; } } }
    const ups = this.gainXp(xp), out = { items, xp, purse, ups, tierUp }; Life.afterFight(m, opp, F, win, out, each); Save.put(); return out;
  }
};
