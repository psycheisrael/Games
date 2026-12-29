/* Fight rules. No rendering here: the view listens to `emit`, and the same code runs headless for balancing. */
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const PUNCH = {
  lead: { name: 'Jab', dmg: 3.5, hit: .115, rec: .17, cost: 3, range: 1.95 },
  rear: { name: 'Cross', dmg: 7.4, hit: .165, rec: .28, cost: 7, range: 1.92 },
  H: { name: 'Hook', dmg: 8.8, hit: .19, rec: .31, cost: 8, range: 1.62 },
  U: { name: 'Uppercut', dmg: 10.4, hit: .215, rec: .36, cost: 9, range: 1.52 }
};
const handOf = (c, lr) => (lr === 'l') === (c.stance !== 's') ? 0 : 1; // lead/rear -> 0 left, 1 right
const parse = (c, code) => ({ hand: handOf(c, code[0]), type: code[1], body: code[2] === 'b' });

class Fighter {
  constructor(spec, o = {}) {
    Object.assign(this, { name: spec.name, spec, stance: spec.stance, style: STYLES[spec.style], stats: spec.stats, perks: new Set(spec.perks || []), human: !!o.human, corner: o.corner || 0, team: spec.team || {} });
    const s = spec.stats; this.maxHp = 175 + s.chin * 1.15; this.hp = this.maxHp; this.stFull = 84 + s.sta * .55; this.stCap = this.stFull; this.st = this.stFull;
    this.pow = (.76 + s.pow * .0068) * (this.style.power || 1); this.tempo = (1.1 - s.spd * .0032) * (this.style.speed || 1);
    this.x = 0; this.z = 0; this.hype = 0; this.kds = 0; this.kdRound = 0; this.mx = this.mz = 0; this.tot = { thrown: 0, landed: 0, dmg: 0, power: 0, body: 0, counters: 0, perfect: 0, kd: 0, best: 0 }; this.rounds = [];
    this.poise = (this.style.poise || 0) + (o.poise || 0); this.dmgK = o.dmgK || 1; this.tookK = o.tookK || 1; this.reset();
  }
  reset() { this.act = null; this.dodge = null; this.block = false; this.blockT = 9; this.stun = 0; this.stunCd = 0; this.ctr = 0; this.read = 0; this.guardHp = 100; this.combo = 0; this.comboT = 0; this.seq = []; this.buf = null; this.queue = []; this.dodgeCd = 0; this.lastHand = -1; this.flinch = 0; this.down = false; this.guard = 'high'; this.rnd = { dmg: 0, landed: 0, kd: 0, thrown: 0 }; this.special = 0; this.tired = 0; }
  has(p) { return this.perks.has(p); }
  get rocked() { return this.stun > 0; }
  speed() { return 1.55 * (1 + this.stats.spd * .002) * this.style.foot * (this.has('feet') ? 1.15 : 1) * (this.block ? .65 : 1) * (this.st < 15 ? .75 : 1) * (this.stun > 0 ? .35 : 1) * (this.act ? .55 : 1); }
}

class Fight {
  constructor(a, b, o = {}) {
    this.f = [a, b]; a.foe = b; b.foe = a; this.o = { rounds: 3, len: 60, ...o }; this.R = o.rules || {}; for (const c of [a, b]) if (this.R.tank && c.human) c.stFull = c.stCap = c.st = c.stFull * this.R.tank; this.round = 1; this.clock = this.o.len; this.phase = 'wait'; this.t = 0; this.emit = o.emit || (() => { }); this.brains = []; this.judges = [0, 1, 2].map(() => ({ bias: (Math.random() - .5) * 6, a: 0, b: 0, r: [] })); this.place(); this.practice = !!o.practice;
  }
  place() { const [a, b] = this.f; a.x = 0; a.z = 1.05; b.x = 0; b.z = -1.05; }
  get dist() { return Math.hypot(this.f[0].x - this.f[1].x, this.f[0].z - this.f[1].z); }
  start() { for (const f of this.f) { f.reset(); f.kdRound = 0; } this.place(); this.clock = this.o.len; this.phase = 'fight'; this.emit('bell', { round: this.round }); }

  /* ---- actions ---- */
  canAct(c) { return this.phase === 'fight' && !c.down && c.stun <= 0 && c.flinch <= 0; }
  punch(c, hand, type, body, o = {}) {
    if (!this.canAct(c)) return false; if (this.R.bodyOnly && !c.human) body = true; if (this.R.oneHand && c.human && hand) { if (!o.sp) { this.emit('rule', { c, t: 'Left hand only' }); return false; } hand = 0; }
    if (c.act && !o.force) {
      const a = c.act, same = a.hand === hand, need = a.at + a.rec * (same ? c.style.same || .8 : .42) * (c.style.flow || 1);
      if (a.t < need) { if (c.human && a.t > a.at * .3) c.buf = { hand, type, body, t: .28 }; return false; }
    }
    if (c.dodge && c.dodge.t < .16 && !o.force) { if (c.human) c.buf = { hand, type, body, t: .28 }; return false; }
    if (c.st < 2 && !o.sp) { this.emit('gassed', { c }); }
    const lead = hand === handOf(c, 'l'), P = type === 'S' ? (lead ? PUNCH.lead : PUNCH.rear) : PUNCH[type], tired = c.st < c.stFull * .2;
    let k = c.tempo * (c.st < 6 ? 1.6 : tired ? 1.28 : 1) * (o.speed || 1) * (type === 'S' && lead && c.has('cobra') ? .85 : 1); const cost = P.cost * (type === 'S' && lead ? c.style.jabCost || 1 : 1) * (o.sp ? 0 : 1);
    const range = P.range + (type === 'S' ? c.style.reach : c.style.reach * .5) + (type === 'U' ? c.style.upReach || 0 : 0) + (o.reach || 0) + (c.duckSurge > 0 ? .25 : 0);
    if (type === 'S' && !lead && c.style.quickRear) k *= c.style.quickRear; const tell = o.tell || 0;
    c.dodge = null; c.block = false; c.queueT = 0;
    c.act = { hand, type, body: !!body, lead, name: type === 'S' ? P.name : P.name, dmg: P.dmg, tell, t: -tell, at: P.hit * k, rec: P.rec * k, cost, range, tired, sp: o.sp, mult: o.mult || 1, armour: o.armour, last: o.last, empty: c.st < 6 && !o.sp, stunHit: o.stun, swirl: o.swirl, id: Math.random(), feint: o.feint };
    c.st = Math.max(0, c.st - cost); if (!o.feint) { c.tot.thrown++; c.rnd.thrown++; }
    this.emit(tell ? 'tell' : 'throw', { c, act: c.act }); if (!tell) this.notice(c); return true;
  }
  notice(c) { const b = this.brains.find(b => b.c === c.foe); if (b && b.react) b.react(c.act); }
  dodgeTo(c, dir) { // 'L' 'R' 'D' in the dodger's own frame
    if (!this.canAct(c) || c.dodgeCd > 0) return false; if (c.act) { const a = c.act; if (a.sp || a.t > 0 && a.t < a.at + a.rec * .35) return false; c.act = null; }
    c.block = false; c.dodge = { dir, t: 0, dur: dir === 'D' ? .5 : .44 }; c.dodgeCd = c.style.slipCd || .56; c.st = Math.max(0, c.st - 2.5); if (dir === 'D' && c.style.duckIn) c.duckSurge = .55; this.emit('duck', { c, dir }); return true;
  }
  setBlock(c, on) { if (on && this.R.noBlock && c.human) { this.emit('rule', { c, t: 'No blocking!' }); return; } if (on && (!this.canAct(c) || c.act && c.act.t < c.act.at + c.act.rec * .4 || c.dodge && c.dodge.t < .2)) return; if (on && !c.block) { c.blockT = 0; if (c.act) c.act = null; c.dodge = null; } c.block = on; }
  fireSpecial(c) {
    if (c.hype < 100 || !this.canAct(c)) return false; const s = c.style.special; c.hype = 0; c.buf = null; this.emit('special', { c, s });
    if (s.read && c.human) { c.read = s.read; return true; }
    const T = c.human ? 0 : c.tellK * .75 + .12; c.queue = s.steps.map((st, i) => { const p = parse(c, st), last = i === s.steps.length - 1; return { ...p, o: { force: 1, sp: 1, mult: s.mult * (last && s.steps.length > 1 ? 1.35 : 1), speed: s.speed, reach: s.reach, armour: 1, last, stun: s.stun && !i, swirl: s.stun && !i, tell: i ? 0 : (s.stun ? .35 : 0) + T } }; }); c.act = null; c.special = s.steps.length; this.nextQ(c); return true;
  }
  nextQ(c) { const q = c.queue.shift(); if (q) this.punch(c, q.hand, q.type, q.body, q.o); else c.special = 0; }

  /* ---- resolution ---- */
  land(c, a) {
    const d = c.foe, dist = this.dist, ev = { c, d, act: a };
    if (a.feint) return;
    if (d.down) return;
    if (dist > a.range + .05) { this.whiff(c, a, 'short'); return; }
    // evasion
    if (d.dodge && d.dodge.t > .03 && d.dodge.t < d.dodge.dur * .88) {
      const D = d.dodge.dir, beats = a.body ? D !== 'D' && a.type !== 'H' : a.type === 'S' ? true : a.type === 'H' ? D === 'D' : D !== 'D';
      if (beats) {
        const win = .235 * (d.style.window || 1) * (d.has('slick') ? 1.3 : 1) * (1 + d.stats.def * .003), perfect = d.dodge.t < win;
        d.ctr = (perfect ? 1.15 : .6) * (d.style.ctrTime || 1); d.ctrBig = perfect; if (perfect) { d.tot.perfect++; this.hype(d, 9); d.st = Math.min(d.stCap, d.st + 9); d.dodgeCd = 0; }
        this.whiff(c, a, 'slip'); this.emit('slip', { ...ev, perfect }); return;
      }
      if (a.type === 'U' && D === 'D') ev.walked = true;
    }
    // guards
    let guarded = false;
    if (d.block) guarded = true; else if (!d.human && !d.stun && !d.act && !d.dodge) guarded = d.guard === 'high' ? !a.body : d.guard === 'body' ? a.body : false;
    if (d.act && d.act.sp && d.act.armour && !a.sp) ev.armour = true;
    if (guarded && d.stun <= 0) {
      if (d.human && d.blockT < .16 * (d.style.parryK || 1) * (1 + d.stats.def * .004) && !a.sp) { d.ctr = .9 * (d.style.ctrTime || 1); d.ctrBig = true; this.hype(d, 7); d.tot.perfect++; this.emit('parry', ev); c.queue = []; c.flinch = .38; c.act = null; return; }
      const wall = d.has('wall') ? .67 : 1, leak = (a.body ? .34 : .2) * (a.sp ? 2.2 : 1) * wall * (d.style.guardK ? 1.25 : 1) * (d.style.blockK || 1) * (1.15 - d.stats.def * .004), dm = this.damage(c, d, a) * leak;
      d.hp = Math.max(1, d.hp - dm); this.score(c, dm, false); d.st = Math.max(0, d.st - a.dmg * .75 * (d.style.blockSt || 1)); d.guardHp -= a.dmg * a.mult * (c.style.gbreak || 1) * (1.35 - d.stats.def * .006) * wall * (d.human ? 1.5 : 1.9) * (d.style.blockK ? .6 : 1); c.combo = 0;
      this.hype(c, 1); this.emit('block', { ...ev, dmg: dm });
      if (d.guardHp <= 0) { d.guardHp = 100; d.block = false; this.rock(d, 1.15); this.emit('gbreak', ev); } return;
    }
    // clean
    const counter = c.ctr > 0 || c.read > 0, open = d.act && d.act.t < d.act.at && !d.act.feint; let dm = this.damage(c, d, a), m = 1;
    if (counter) m *= (c.ctrBig ? 1.65 : 1.35) * (c.style.ctr || 1) * (c.has('king') ? 1.2 : 1); else if (open) m *= 1.25;
    if (d.stun > 0) m *= 1.3; if (ev.walked) m *= 1.35;
    c.combo = c.comboT > 0 ? c.combo + 1 : 1; c.comboT = 1.05; m *= 1 + Math.min(6, c.combo - 1) * .045;
    // named combos
    c.seq.push((a.lead ? 'l' : 'r') + a.type + (a.body ? 'b' : '')); if (c.seq.length > 4) c.seq.shift(); if (c.combo === 1) c.seq = c.seq.slice(-1);
    if (!a.sp) for (const k of c.style.combos) if (c.combo >= k.s.length && k.s.every((s, i) => c.seq[c.seq.length - k.s.length + i] === s)) { m *= k.x; ev.named = k.n; c.seq = []; this.hype(c, 8); break; }
    if (this.R.ctrOnly && c.human && !counter) m *= .1; dm *= m; c.ctr = 0; const heavy = dm > d.maxHp * .046;
    d.hp -= dm; if (a.body) { d.st = Math.max(0, d.st - dm * 1.5); d.stCap = Math.max(d.stFull * .42, d.stCap - dm * .62); c.tot.body++; } d.st = Math.min(d.st, d.stCap);
    c.tot.landed++; c.rnd.landed++; if (!a.lead || a.type !== 'S') c.tot.power++; if (counter) c.tot.counters++; if (dm > c.tot.best) { c.tot.best = dm; c.tot.bestName = a.name; } this.score(c, dm, true);
    this.hype(c, (counter ? 9 : 3.2) + dm * .32); this.hype(d, dm * .22);
    // stagger
    const armour = ev.armour || d.grit > 0 || d.act && d.act.t < 0 && !d.human && !heavy && !counter && (d.poise > 0 || a.lead && a.type === 'S' || Math.random() < .4);
    if (!armour) { const soft = a.lead && a.type === 'S' && !counter; if (d.act && (!soft || d.act.t < d.act.at)) { if (!(soft && d.act.t > d.act.at * .4)) { d.act = null; d.queue = []; d.special = 0; } } d.flinch = Math.max(d.flinch, soft ? .13 : heavy ? .34 : .22); if (d.human) d.flinch *= .62; d.dodge = null; }
    Object.assign(ev, { dmg: dm, counter, heavy, open, combo: c.combo });
    if (d.hp <= 0 && !this.practice) { ev.kd = true; this.emit('hit', ev); this.knock(c, d); return; } if (this.practice) d.hp = Math.max(d.hp, d.maxHp * .3);
    if (d.stunCd <= 0 && (a.stunHit || heavy && (d.hp < d.maxHp * .32 && Math.random() < .55 || counter && dm > d.maxHp * .068) || dm > d.maxHp * .1)) { this.rock(d, 1.25); ev.rocked = true; }
    const br = this.brains.find(b => b.c === d); if (br && br.tookHit) br.tookHit(a, c); this.emit('hit', ev);
  }
  damage(c, d, a) { let m = (this.R.dmg || 1) * (this.R.bodyOnly && !a.body ? .08 : 1) * (c.style.stepIn && c.mz > .3 ? c.style.stepIn : 1) * (1 + (c.style.rage || 0) * (1 - c.hp / c.maxHp)) * (a.type === 'U' && c.style.upDmg || 1) * (c.human ? .57 : .8) * c.pow * c.dmgK * d.tookK * a.mult * (1.06 - d.stats.chin * .0026) * (a.empty ? .32 : a.tired ? .55 : 1); if (a.lead && a.type === 'S') m *= (c.style.jabDmg || 1) * (c.has('cobra') ? 1.2 : 1); else if (c.has('heavy')) m *= 1.08; if (a.body) m *= .72 * (c.style.bodyMul || 1) * (c.has('body') ? 1.25 : 1); if (c.has('closer') && d.hp < d.maxHp / 3) m *= 1.15; return a.dmg * m * (.92 + Math.random() * .16); }
  whiff(c, a, why) { if (c.combo) c.combo = 0; c.whiff = .35; a.rec *= 1.25; this.emit('miss', { c, act: a, why }); }
  score(c, d, clean) { c.tot.dmg += d; c.rnd.dmg += d + (clean ? 1.2 : 0); }
  hype(c, n) { if (c.read > 0) return; const was = c.hype; c.hype = Math.min(100, c.hype + n * (c.style.hype || 1) * (c.has('crowd') ? 1.25 : 1) * (c.human ? 1 : .8)); if (was < 100 && c.hype >= 100) this.emit('ready', { c }); }
  rock(d, t) { d.stun = t * (d.has('iron') ? .5 : 1) * (1.15 - d.stats.chin * .003) * (d.human ? .85 : 1.15); d.stunCd = d.stun + 5; d.act = null; d.queue = []; d.block = false; d.dodge = null; d.special = 0; this.emit('rocked', { d }); }
  knock(c, d) {
    d.hp = 0; d.kds++; d.kdRound++; c.rnd.kd++; c.tot.kd++; Object.assign(d, { down: true, act: null, queue: [], block: false, dodge: null, stun: 0, flinch: 0, combo: 0, special: 0, buf: null }); c.act = null; c.queue = []; c.block = false; c.special = 0;
    this.phase = 'down'; const chin = d.stats.chin / 100, up = clamp(1.02 - d.kds * .3 + chin * .34 - (c.tot.best > d.maxHp * .17 ? .15 : 0), .04, .97);
    this.down = { d, c, t: -1.5, count: 0, prog: 0, need: d.kds, at: d.human ? 99 : Math.random() < up ? 4 + Math.random() * 5.2 : 99, tko: d.kdRound >= 3 || !!this.R.oneKd }; this.hype(c, 12); this.emit('kd', { c, d, n: d.kds });
  }
  mash() { const D = this.down; if (!D || !D.d.human || D.t < 0 || D.tko) return; D.prog += (.098 - Math.min(.052, .017 * D.need)) * (1 + D.d.stats.chin * .004); if (D.prog >= 1) this.rise(); }
  rise() { const D = this.down, d = D.d; d.down = false; const back = [.62, .48, .36, .26][Math.min(3, d.kds - 1)] + (d.has('wind') && d.kds === 1 ? .28 : 0) + (d.style.riseK || 0); d.hp = d.maxHp * back; d.st = d.stCap * .8; d.guardHp = 100; d.stunCd = 4; this.down = null; this.phase = 'rise'; this.riseT = 1.5; this.emit('rise', { d, count: D.count }); }
  end(w, how) { this.phase = 'over'; this.winner = w; this.how = how; this.emit('over', { w, how, round: this.round }); }
  closeRound() {
    const [a, b] = this.f; for (const j of this.judges) { const d = a.rnd.dmg - b.rnd.dmg + (a.rnd.kd - b.rnd.kd) * 60 + j.bias * .6; let A = 10, B = 10; if (d >= 0) B = 9 - a.rnd.kd; else A = 9 - b.rnd.kd; if (a.rnd.kd && b.rnd.kd) { const m = Math.min(a.rnd.kd, b.rnd.kd); d >= 0 ? B += m - (a.rnd.kd > b.rnd.kd ? 0 : 0) : A += m; } A = clamp(A, 6, 10); B = clamp(B, 6, 10); j.a += A; j.b += B; j.r.push([A, B]); }
    a.rounds.push(a.rnd); b.rounds.push(b.rnd); this.emit('bellEnd', { round: this.round });
    if (this.round >= this.o.rounds) { const va = this.judges.filter(j => j.a > j.b).length, vb = this.judges.filter(j => j.b > j.a).length; this.end(va > vb ? a : vb > va ? b : null, va === vb ? 'Draw' : va === 3 || vb === 3 ? 'Unanimous decision' : va + vb === 3 ? 'Split decision' : 'Majority decision'); } else this.phase = 'corner';
  }
  rest(choice) { // corner work, then next round
    for (const f of this.f) { const cut = f.human ? 1 + .35 * (f.team.cutman || 0) : 1; let h = .1 * cut, s = .3; if (f.human ? choice === 'cuts' : f.hp < f.maxHp * .5) h += .12 * cut; else if (f.human ? choice === 'breathe' : 1) s += .45; f.hp = Math.min(f.maxHp, f.hp + f.maxHp * h); f.stCap = Math.min(f.stFull, f.stCap + (f.stFull - f.stCap) * s); f.st = f.stCap; f.studied = f.human && choice === 'study'; if (f.human && choice === 'fire') this.hype(f, 45); }
    this.round++;
  }

  /* ---- tick ---- */
  update(dt) {
    this.t += dt;
    if (this.phase === 'down') { const D = this.down; D.t += dt; if (D.d.human) D.prog = Math.max(0, D.prog - dt * (.1 + .05 * D.need)); if (D.tko && D.t > .4) return this.end(D.c, 'TKO'); const n = Math.floor(D.t / 1.02) + 1; if (D.t > 0 && n > D.count) { D.count = n; if (n > 10) { this.end(D.c, 'KO'); return; } this.emit('count', { n, d: D.d }); if (n >= D.at) this.rise(); } return; }
    if (this.phase === 'rise') { this.riseT -= dt; const { c, d } = { c: this.f[0], d: this.f[1] }; for (const f of [c, d]) this.regen(f, dt); if (this.riseT <= 0) { this.phase = 'fight'; this.emit('box', {}); } return; }
    if (this.phase !== 'fight') return;
    if (!this.practice) { const w = this.clock; this.clock -= dt; if (w > 10 && this.clock <= 10) this.emit('ten', {}); if (this.clock <= 0) { this.clock = 0; return this.closeRound(); } }
    for (const b of this.brains) b.update(dt);
    for (const c of this.f) {
      for (const k of ['stun', 'stunCd', 'ctr', 'read', 'comboT', 'dodgeCd', 'flinch', 'duckSurge', 'whiff', 'grit']) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt); if (c.comboT <= 0) c.combo = 0;
      if (c.block) c.blockT += dt; if (c.dodge) { c.dodge.t += dt; if (c.dodge.t > c.dodge.dur) c.dodge = null; }
      if (c.buf) { const b = c.buf; b.t -= dt; c.buf = null; if (b.t > 0 && !this.punch(c, b.hand, b.type, b.body) && !c.buf) c.buf = b; }
      const a = c.act; if (a) { const p = a.t, slow = a.t < 0 && c.foe.read > 0 ? .55 : 1; a.t += dt * slow; if (p < 0 && a.t >= 0) { if (a.feint) { c.act = null; continue; } this.emit('throw', { c, act: a }); this.notice(c); } if (a.t >= a.at && !a.done) { a.done = true; this.land(c, a); if (this.phase !== 'fight') return; } if (c.act === a && a.t >= a.at + (c.queue.length ? a.rec * .25 : a.rec)) { c.act = null; if (c.queue.length) this.nextQ(c); else c.special = 0; } } else if (c.special && !c.flinch) c.special = 0;
      this.regen(c, dt);
    }
    this.move(dt);
  }
  regen(c, dt) { if (this.R.lungs) c.st = c.stCap = c.stFull; if (this.R.oppHype && !c.human) this.hype(c, dt * 9); c.st = Math.min(c.stCap, c.st + dt * (c.act ? 1.5 : c.block ? 5 : 10.5) * (.75 + c.stats.sta * .007) * (c.has('tank') ? 1.2 : 1)); c.guardHp = Math.min(100, c.guardHp + dt * (c.block ? 7 : 16)); }
  move(dt) {
    const [a, b] = this.f;
    for (const c of this.f) {
      const d = c.foe; let dx = d.x - c.x, dz = d.z - c.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; let f = c.mz, s = c.mx; const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; } if (c.duckSurge > 0 && c.dodge) f = Math.max(f, 1.6); if (c.special && L > 1.25) f = 1.5; if (c.flinch > 0) { f = -.7; s = 0; } const v = c.speed() * dt * (f < 0 ? .85 : 1); // right of facing = (-dz, dx)
      c.x += (dx * f - dz * s) * v; c.z += (dz * f + dx * s) * v;
    }
    const min = 1.08, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || .01; if (L < min) { const p = (min - L) / 2; a.x -= dx / L * p; a.z -= dz / L * p; b.x += dx / L * p; b.z += dz / L * p; }
    for (const c of this.f) { const M = RINGL; c.ropes = Math.abs(c.x) > M - .05 || Math.abs(c.z) > M - .05; c.x = clamp(c.x, -M, M); c.z = clamp(c.z, -M, M); }
    const e = Math.hypot(b.x - a.x, b.z - a.z); if (e < min) { const k = Math.hypot(a.x, a.z) < Math.hypot(b.x, b.z) ? a : b, q = k === a ? b : a, h = Math.hypot(k.x - q.x, k.z - q.z) || .01; k.x = q.x + (k.x - q.x) / h * min; k.z = q.z + (k.z - q.z) / h * min; }
  }
}
const RINGL = 2.45;

/* ---- opponent AI ---- */
class Brain {
  constructor(c, fight, diff = DIFFS.normal) {
    this.c = c; this.fight = fight; fight.brains.push(this); const s = c.stats, k = this.k = clamp((s.spd + s.def + s.pow) / 270); c.tellK = this.tell = lerp(.6, .27, clamp(k * .55 + s.spd / 220)) * diff.tell * (c.spec.style === 'slugger' ? 1.12 : 1);
    this.aggr = ({ outboxer: .95, slugger: .8, swarmer: 1.25, counter: .7, showman: 1 }[c.spec.style] || c.style.ag || 1) * diff.ai; this.wait = 1.2; this.plan = []; this.guardT = 0; this.reads = {}; this.pause = 0; this.strafe = 1; this.strafeT = 0; this.diff = diff; this.mode = 'fight'; c.guard = 'high';
  }
  react(a) { // the foe has just started a punch
    const c = this.c, f = c.foe; if (!a || c.stun > 0 || c.flinch > 0 || c.down || this.mode === 'mitts') return; if (this.fight.dist > a.range + .1) return;
    const key = a.hand + a.type + a.body, seen = this.reads[key] || 0; this.reads[key] = Math.min(.42, seen + .085 * (f.style.unread || 1) * (.5 + this.k)); if (a.sp || f.read > 0) return;
    if (this.mode !== 'fight') return; const fresh = c.st > c.stFull * .2 ? 1 : .5; let p = (lerp(.1, .52, c.stats.def / 100) * this.diff.ai + seen) * fresh * (f.combo > 1 && f.combo < 4 ? .72 : 1); const busy = c.act && c.act.t > -.12; if (busy) return; if (this.pause > 0) p *= .4; if (this.cover > 0) p += .3 + this.k * .2;
    if (Math.random() < p) {
      const dodge = Math.random() < ({ counter: .72, outboxer: .55, showman: .6, swarmer: .5, slugger: .15 }[c.spec.style] || c.style.dg || .4) && c.dodgeCd <= 0 && !c.act; if (dodge) { const d = a.body ? (Math.random() < .5 ? 'L' : 'R') : a.type === 'H' ? 'D' : a.type === 'U' ? (Math.random() < .5 ? 'L' : 'R') : 'LRD'[Math.random() * 3 | 0]; if (this.fight.dodgeTo(c, d)) { this.counterAt = lerp(.42, .24, this.k); return; } } if (!c.act) { c.guard = a.body ? 'body' : 'high'; this.guardT = .5; }
    }
  }
  tookHit(a, by) { // learn from it: cover what just got hit, and shell up when a flurry builds
    const c = this.c; if (this.mode !== 'fight' || c.stun > 0) return; if (Math.random() < .3 + this.k * .45) { c.guard = a.body ? 'body' : 'high'; this.guardT = .55 + this.k * .5; }
    this.heat = (this.heat || 0) + 1; if (this.heat >= 7 - this.k * 3.2 && !c.grit) { // bite down and fire back through a flurry
      this.heat = 0; c.grit = 1.15 + this.k * .5; this.fight.emit('grit', { c }); this.wait = 0; this.pause = 0; this.cover = 0; this.fire = 1; }
    if (by.combo >= 3 + (Math.random() * (3 - this.k * 2) | 0)) { this.cover = .8; this.plan = []; if (Math.random() < .25 + this.k * .5) this.wait = Math.min(this.wait, .5); }
  }
  pickGuard() { const r = Math.random(), k = this.k; const o = { outboxer: [.6, .2], slugger: [.46, .24], swarmer: [.62, .24], counter: [.52, .3], showman: [.42, .26] }[this.c.spec.style] || this.c.style.gd; const h = o[0] + k * .12, b = o[1] + k * .08; this.c.guard = r < h ? 'high' : r < h + b ? 'body' : 'open'; this.guardT = this.c.guard === 'open' ? lerp(1.5, .7, k) : .9 + Math.random() * 1.5; }
  update(dt) {
    const c = this.c, f = c.foe, F = this.fight; for (const k in this.reads) this.reads[k] = Math.max(0, this.reads[k] - dt * .05); if (this.mode === 'mitts' || this.mode === 'off') { c.mx = c.mz = 0; return; }
    this.heat = Math.max(0, (this.heat || 0) - dt * 1.5); const D = F.dist; this.guardT -= dt; if (this.pause > 0) this.pause -= dt; if (this.guardT <= 0 && !c.act) { this.pickGuard(); } if (c.stun > 0) { this.hurt = 1.6; this.plan = []; c.mx = c.mz = 0; return; }
    if (this.cover > 0) { this.cover -= dt; c.mz = -1; c.mx = this.strafe; if (!c.act && this.cover > .2 && !this.plan.length) return; }
    if (this.hurt > 0) { this.hurt -= dt; c.guard = 'high'; c.mz = -1; c.mx = this.strafe * .6; if (this.hurt > .3) return; }
    // counters after a slip
    if (this.counterAt > 0) { this.counterAt -= dt; if (this.counterAt <= 0) { this.counterAt = 0; if (D < 1.9 && !c.act) { const p = parse(c, ['rS', 'lH', 'rS', 'lU'][Math.random() * (D < 1.5 ? 4 : 1) | 0]); F.punch(c, p.hand, p.type, false, { tell: this.tell * .5 }); } } }
    // footwork
    const want = c.style.dist + (c.st < c.stFull * .25 ? .35 : 0); this.strafeT -= dt; if (this.strafeT <= 0) { this.strafeT = 1 + Math.random() * 2.4; this.strafe = Math.random() < .25 ? 0 : Math.random() < .5 ? -1 : 1; } if (c.ropes && this.strafe === 0) this.strafe = 1;
    const target = this.plan.length || this.wait < .3 ? Math.min(want, this.near || 1.4) : want; c.mz = D > target + .12 ? 1 : D < target - .16 ? -.8 : 0; c.mx = this.strafe * (c.spec.style === 'outboxer' ? .75 : c.spec.style === 'slugger' ? .3 : .5);
    // offence
    if (c.act || c.flinch > 0 || c.dodge || c.special) return;
    if (this.plan.length) { const n = this.plan[0]; if (D > n.range) { this.stall = (this.stall || 0) + dt; c.mz = 1; if (this.stall > 1) this.plan = []; return; } this.stall = 0; this.plan.shift(); F.punch(c, n.hand, n.type, n.body, n.o); if (!this.plan.length) { this.pause = lerp(.95, .4, this.k); this.wait = (lerp(1.35, .42, this.k) + Math.random() * .75) / this.aggr; if (c.st < c.stFull * .3) this.wait += 1; c.guard = Math.random() < .5 - this.k * .3 ? 'open' : 'high'; this.guardT = this.pause; } return; }
    this.wait -= dt * (f.st < f.stFull * .2 || f.stun > 0 ? 2 : 1); if (this.wait > 0 && !this.fire) return; const angry = this.fire; this.fire = 0;
    if (c.hype >= 100 && Math.random() < .7 && D < 1.9) { F.fireSpecial(c); this.wait = 1.6 / this.aggr; this.pause = 1; return; }
    const pool = c.style.ai.filter(s => s.length <= 1 + this.k * 4.2); const s = pool[Math.random() * pool.length | 0]; this.near = 1.9; this.plan = s.map((code, i) => { const p = parse(c, code), r = (p.type === 'S' ? 1.8 : 1.45) + c.style.reach * .6; this.near = Math.min(this.near, r - .1); return { ...p, range: r, o: { tell: this.tell * (angry ? .72 : 1) * (i ? .52 : 1) * (p.type === 'S' && p.hand === handOf(c, 'l') ? .8 : 1.08) * (.9 + Math.random() * .25) } }; });
    if (this.k > .5 && Math.random() < .16) this.plan.unshift({ ...this.plan[0], hand: 1 - this.plan[0].hand, o: { feint: 1, tell: .2 } });
  }
}
/* Two AI fighters settle it off screen: used for the other bouts in cups and leagues. */
function simBout(A, B, rounds = 3) {
  const a = new Fighter(A), b = new Fighter(B), F = new Fight(a, b, { rounds }); new Brain(a, F); new Brain(b, F); F.start();
  for (let i = 0; i < 40000 && F.phase !== 'over'; i++) { if (F.phase === 'corner') { F.rest(''); F.start(); } F.update(1 / 30); }
  const w = F.winner || (a.tot.dmg >= b.tot.dmg ? a : b); return { a: w === a, draw: !F.winner, how: F.how || 'Draw', round: F.round };
}
if (typeof module !== 'undefined') module.exports = { Fight, Fighter, Brain };
