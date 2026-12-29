/* Fight rules. No rendering here: the view listens to `emit`, and the same code runs headless for balancing. */
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
/* touch: how far apart two fighters can stand and still have leather on skin. step: how far a punch carries you forward to get there. */
const PUNCH = {
  lead: { name: 'Jab', dmg: 3.5, hit: .11, rec: .16, cost: 3.2, touch: 1.52, step: .4 },
  rear: { name: 'Cross', dmg: 7.6, hit: .17, rec: .3, cost: 7.6, touch: 1.52, step: .36 },
  H: { name: 'Hook', dmg: 9, hit: .2, rec: .34, cost: 8.8, touch: 1.34, step: .24 },
  U: { name: 'Uppercut', dmg: 10.8, hit: .23, rec: .4, cost: 10, touch: 1.3, step: .18 }
};
const STEP = 1 / 120; // the simulation always advances in slices of this size, whatever the screen is doing
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* Three judges, three published ideas of who won a round. No dice. */
const JUDGES = [{ n: 'Hale', d: 'Clean damage', f: r => r.dmg }, { n: 'Okonjo', d: 'Punches landed and accuracy', f: r => r.landed * 5.2 * (.6 + .8 * r.landed / Math.max(1, r.thrown)) + r.dmg * .25 }, { n: 'Petrov', d: 'Defence, counters and damage', f: r => r.def * 6 + r.ctr * 9 + r.dmg * .6 }];
const handOf = (c, lr) => (lr === 'l') === (c.stance !== 's') ? 0 : 1; // lead/rear -> 0 left, 1 right
const parse = (c, code) => ({ hand: handOf(c, code[0]), type: code[1], body: code[2] === 'b' });

const hyp = (x, y) => Math.sqrt(x * x + y * y); // Math.hypot rounds differently from browser to browser; two players must agree to the last bit
class Fighter {
  constructor(spec, o = {}) {
    Object.assign(this, { name: spec.name, spec, stance: spec.stance, style: STYLES[spec.style], sig: typeof sigOf === 'undefined' ? STYLES[spec.style].special : sigOf(spec), stats: spec.stats, perks: new Set(spec.perks || []), human: !!o.human, corner: o.corner || 0, team: spec.team || {} });
    const s = spec.stats; this.maxHp = 175 + s.chin * 1.15; this.hp = this.maxHp; this.stFull = 84 + s.sta * .55; this.stCap = this.stFull; this.st = this.stFull;
    this.pow = (.76 + s.pow * .0068) * (this.style.power || 1); this.tempo = (1.1 - s.spd * .0032) * (this.style.speed || 1);
    this.x = 0; this.z = 0; this.hype = 0; this.kds = 0; this.kdRound = 0; this.mx = this.mz = 0; this.tot = { slips: 0, parries: 0, blocks: 0, faced: 0, named: 0, sig: 0, gas: 0, combo: 0, tk: { S: 0, H: 0, U: 0, b: 0 }, thrown: 0, landed: 0, dmg: 0, power: 0, body: 0, counters: 0, perfect: 0, kd: 0, best: 0 }; this.rounds = []; this.uses = {};
    this.poise = (this.style.poise || 0) + (o.poise || 0); this.dmgK = o.dmgK || 1; this.tookK = o.tookK || 1; this.reset();
  }
  reset() { this.act = null; this.dodge = null; this.block = false; this.blockT = 9; this.stun = 0; this.stunCd = 0; this.ctr = 0; this.read = 0; this.guardHp = 100; this.combo = 0; this.comboT = 0; this.seq = []; this.buf = null; this.queue = []; this.dodgeCd = 0; this.lastHand = -1; this.flinch = 0; this.down = false; this.guard = 'high'; this.rnd = { dmg: 0, landed: 0, kd: 0, thrown: 0, def: 0, ctr: 0, took: 0 }; this.chain = 0; this.idle = 1; this.dbuf = null; this.last3 = []; this.special = 0; this.tired = 0; }
  has(p) { return this.perks.has(p); }
  get rocked() { return this.stun > 0; }
  speed() { return 1.55 * (1 + this.stats.spd * .002) * this.style.foot * (this.has('feet') ? 1.15 : 1) * (this.block ? .65 : 1) * (this.st < 15 ? .75 : 1) * (this.stun > 0 ? .35 : 1) * (this.act ? .55 : 1); }
}

class Fight {
  constructor(a, b, o = {}) {
    this.f = [a, b]; a.foe = b; b.foe = a; this.o = { rounds: 3, len: 60, ...o }; this.R = o.rules || {}; for (const c of [a, b]) if (this.R.tank && c.human) c.stFull = c.stCap = c.st = c.stFull * this.R.tank; this.round = 1; this.clock = this.o.len; this.phase = 'wait'; this.t = 0; this.emit = o.emit || (() => { }); this.brains = []; this.seed = o.seed ?? (Math.random() * 2 ** 31 | 0); this.rand = seeded(this.seed); this.ids = 0; this.mom = 0; this.judges = JUDGES.map(j => ({ j, a: 0, b: 0, r: [] })); this.place(); this.practice = !!o.practice;
  }
  place() { const [a, b] = this.f; a.x = 0; a.z = 1.05; b.x = 0; b.z = -1.05; }
  get dist() { return hyp(this.f[0].x - this.f[1].x, this.f[0].z - this.f[1].z); }
  start() { for (const f of this.f) { f.reset(); f.kdRound = 0; } this.place(); this.clock = this.o.len; this.phase = 'fight'; this.emit('bell', { round: this.round }); }

  /* ---- actions ---- */
  canAct(c) { return this.phase === 'fight' && !c.down && c.stun <= 0 && c.flinch <= 0; }
  punch(c, hand, type, body, o = {}) {
    if (!this.canAct(c)) return false; if (this.R.bodyOnly && !c.human) body = true; if (this.R.oneHand && c.human && hand) { if (!o.sp) { this.emit('rule', { c, t: 'Left hand only' }); return false; } hand = 0; }
    if (c.act && !o.force) {
      const a = c.act, same = a.hand === hand, need = a.at + a.rec * (same ? c.style.same || .8 : .42) * (c.style.flow || 1);
      if (a.t < need) { if (c.human && a.t > a.at * .3) c.buf = { hand, type, body, t: .28 }; return false; }
    }
    if (c.dodge && c.dodge.t < .2 && !o.force) { if (c.human) c.buf = { hand, type, body, t: .28 }; return false; }
    if (c.st < 2 && !o.sp) { if (!c.gasT || c.gasT < this.clock0() - 4) c.tot.gas++; c.gasT = this.clock0(); this.emit('gassed', { c }); }
    const lead = hand === handOf(c, 'l'), P = type === 'S' ? (lead ? PUNCH.lead : PUNCH.rear) : PUNCH[type], tired = c.st < c.stFull * .24;
    let k = c.tempo * (c.st < 6 ? 1.6 : tired ? 1.28 : 1) * (o.speed || 1) * (type === 'S' && lead && c.has('cobra') ? .85 : 1); if (!o.sp && !o.feint) { c.chain = c.idle < .3 ? c.chain + 1 : 1; c.idle = 0; } const over = o.sp ? 0 : Math.max(0, c.chain - 4), cost = P.cost * (1 + over * .07) * (type === 'S' && lead ? c.style.jabCost || 1 : 1) * (o.sp ? 0 : 1);
    const touch = P.touch + (type === 'S' ? c.style.reach : c.style.reach * .5) * .35, step = P.step + (type === 'S' ? c.style.reach : c.style.reach * .5) * .65 + (type === 'U' ? c.style.upReach || 0 : 0) + (o.reach || 0) + (c.duckSurge > 0 ? .25 : 0), range = touch + step;
    if (type === 'S' && !lead && c.style.quickRear) k *= c.style.quickRear; const tell = o.tell || (this.R.pvp && !o.sp ? (lead && type === 'S' ? .05 : .17) * (c.foe.studied ? 1.25 : 1) : 0); // between two people, big punches are drawn back far enough to see
    c.dodge = null; c.block = false; c.queueT = 0;
    c.act = { hand, type, body: !!body, lead, name: type === 'S' ? P.name : P.name, dmg: P.dmg, tell, t: -tell, at: P.hit * k, rec: P.rec * k * (lead && type === 'S' ? 1 : c.style.heavyRec || 1) * (1 + Math.min(.4, over * .04)), cost, range, touch, step, used: 0, over, tired, sp: o.sp, mult: o.mult || 1, armour: o.armour, last: o.last, empty: c.st < 6 && !o.sp, stunHit: o.stun, swirl: o.swirl, id: ++this.ids, feint: o.feint };
    c.st = Math.max(0, c.st - cost); if (!o.feint) { c.tot.thrown++; c.rnd.thrown++; }
    this.emit(tell ? 'tell' : 'throw', { c, act: c.act }); if (!tell) this.notice(c); return true;
  }
  notice(c) { const b = this.brains.find(b => b.c === c.foe); if (b && b.react) b.react(c.act); }
  dodgeTo(c, dir) { // 'L' 'R' 'D' in the dodger's own frame
    const wait = () => { if (c.human) c.dbuf = { dir, t: .2 }; return false; }; if (!this.canAct(c) || c.dodgeCd > 0) return wait(); if (c.act) { const a = c.act; if (a.sp || a.t > 0 && a.t < a.at + a.rec * .35) return wait(); c.act = null; } c.dbuf = null;
    c.block = false; c.dodge = { dir, t: 0, dur: dir === 'D' ? .5 : .44 }; c.dodgeCd = c.style.slipCd || .56; c.st = Math.max(0, c.st - 2.5); if (dir === 'D' && c.style.duckIn) c.duckSurge = .55; this.emit('duck', { c, dir }); return true;
  }
  setBlock(c, on) { if (on && this.R.noBlock && c.human) { this.emit('rule', { c, t: 'No blocking!' }); return; } if (on && (!this.canAct(c) || c.act && c.act.t < c.act.at + c.act.rec * .4 || c.dodge && c.dodge.t < .2)) return; if (on && !c.block) { c.blockT = 0; if (c.act) c.act = null; c.dodge = null; } c.block = on; }
  fireSpecial(c) {
    if (c.hype < 100 || !this.canAct(c)) return false; const s = c.sig; c.hype = 0; c.buf = null; c.tot.sig++; this.emit('special', { c, s });
    if (s.read && c.human) { c.read = s.read; return true; }
    const T = this.R.pvp ? .28 : c.human ? 0 : c.tellK * .75 + .12; c.queue = s.steps.map((st, i) => { const p = parse(c, st), last = i === s.steps.length - 1; return { ...p, o: { force: 1, sp: 1, mult: s.mult * (last && s.steps.length > 1 ? 1.35 : 1), speed: s.speed, reach: s.reach, armour: 1, last, stun: s.stun && !i, swirl: s.stun && !i, tell: i ? 0 : (s.stun ? .35 : 0) + T } }; }); c.act = null; c.special = s.steps.length; this.nextQ(c); return true;
  }
  nextQ(c) { const q = c.queue.shift(); if (q) this.punch(c, q.hand, q.type, q.body, q.o); else c.special = 0; }

  /* ---- resolution ---- */
  land(c, a) {
    const d = c.foe, dist = this.dist, ev = { c, d, act: a };
    if (a.feint) return;
    if (d.down) return;
    if (dist > a.touch + .06) { this.whiff(c, a, 'short'); return; } d.tot.faced++;
    // evasion: only while the head is visibly off the line
    if (d.dodge && !(d.dodge.t > .05 && d.dodge.t < d.dodge.dur * .82)) ev.why = d.dodge.t <= .05 ? 'late' : 'early';
    else if (d.dodge) {
      const D = d.dodge.dir, beats = a.body ? D !== 'D' && a.type !== 'H' : a.type === 'S' ? true : a.type === 'H' ? D === 'D' : D !== 'D';
      if (beats) {
        const win = .235 * (d.style.window || 1) * (d.has('slick') ? 1.3 : 1) * (1 + d.stats.def * .003), perfect = d.dodge.t < win;
        d.ctr = (perfect ? 1.15 : .6) * (d.style.ctrTime || 1); d.ctrBig = perfect; if (perfect) { d.tot.perfect++; this.hype(d, 11); d.st = Math.min(d.stCap, d.st + 9); d.dodgeCd = 0; } else this.hype(d, 4); d.tot.slips++; d.rnd.def += perfect ? 1.6 : 1; this.swing(d, perfect ? 7 : 3);
        this.whiff(c, a, 'slip'); this.emit('slip', { ...ev, perfect }); return;
      }
      ev.why = a.type === 'H' ? 'hook' : a.type === 'U' ? 'upper' : 'body'; if (a.type === 'U' && D === 'D') ev.walked = true;
    }
    // guards
    let guarded = false;
    if (d.block) guarded = true; else if (!d.human && !d.stun && !d.act && !d.dodge) guarded = d.guard === 'high' ? !a.body : d.guard === 'body' ? a.body : false;
    if (d.act && d.act.sp && d.act.armour && !a.sp) ev.armour = true;
    if (guarded && d.stun <= 0) {
      if (d.human && d.blockT < .16 * (d.style.parryK || 1) * (1 + d.stats.def * .004) && !a.sp) { d.ctr = .9 * (d.style.ctrTime || 1); d.ctrBig = true; this.hype(d, 10); d.tot.perfect++; d.tot.parries++; d.rnd.def += 1.8; this.swing(d, 7); this.emit('parry', ev); c.queue = []; c.flinch = .38; c.act = null; return; }
      const wall = d.has('wall') ? .67 : 1, leak = (a.body ? .34 : .2) * (a.sp ? 2.2 : 1) * wall * (d.style.guardK ? 1.25 : 1) * (d.style.blockK || 1) * (1.15 - d.stats.def * .004), dm = this.damage(c, d, a) * leak;
      d.hp = Math.max(1, d.hp - dm); d.tot.blocks++; d.rnd.def += .5; this.hype(d, 1.2); this.score(c, dm, false); if (!a.lead || a.type !== 'S') a.rec *= 1.2; d.st = Math.max(0, d.st - a.dmg * .75 * (d.style.blockSt || 1)); d.guardHp -= a.dmg * a.mult * (c.style.gbreak || 1) * (1.35 - d.stats.def * .006) * wall * (d.human ? 1.8 : 1.9) * (d.human && d.blockT > 1.6 ? 1.5 : 1) * (d.style.blockK ? .6 : 1); c.combo = 0;
      this.emit('block', { ...ev, dmg: dm });
      if (d.guardHp <= 0) { d.guardHp = 100; d.block = false; this.rock(d, 1.15); this.emit('gbreak', ev); } return;
    }
    // clean
    const counter = c.ctr > 0 || c.read > 0, open = d.act && d.act.t < d.act.at && !d.act.feint; let dm = this.damage(c, d, a), m = 1;
    if (counter) m *= (c.ctrBig ? 1.65 : 1.35) * (c.style.ctr || 1) * (c.has('king') ? 1.2 : 1); else if (open) m *= 1.25;
    if (d.stun > 0) m *= 1.3; if (ev.walked) m *= 1.35;
    c.combo = c.comboT > 0 ? c.combo + 1 : 1; c.comboT = 1.05; m *= 1 + Math.min(4, c.combo - 1) * .05; m *= 1 - Math.min(.55, a.over * .07); const key = a.hand + a.type + a.body, stale = c.last3.filter(k => k === key).length; c.last3.push(key); if (c.last3.length > 3) c.last3.shift();
    // named combos
    c.seq.push((a.lead ? 'l' : 'r') + a.type + (a.body ? 'b' : '')); if (c.seq.length > 4) c.seq.shift(); if (c.combo === 1) c.seq = c.seq.slice(-1);
    if (!a.sp) for (const k of c.style.combos) if (c.combo >= k.s.length && k.s.every((s, i) => c.seq[c.seq.length - k.s.length + i] === s)) { m *= k.x; ev.named = k.n; c.tot.named++; c.seq = []; this.hype(c, 12); this.swing(c, 6); break; }
    if (this.R.ctrOnly && c.human && !counter) m *= .1; dm *= m; c.ctr = 0; const heavy = dm > d.maxHp * .046;
    d.hp -= dm; if (a.body) { d.st = Math.max(0, d.st - dm * 1.5); d.stCap = Math.max(d.stFull * .42, d.stCap - dm * .62); c.tot.body++; } d.st = Math.min(d.st, d.stCap);
    c.tot.landed++; c.rnd.landed++; c.tot.combo = Math.max(c.tot.combo, c.combo); d.tot.tk[a.type]++; if (a.body) d.tot.tk.b++; c.uses[a.hand + a.type + a.body] = (c.uses[a.hand + a.type + a.body] || 0) + 1; if (!a.lead || a.type !== 'S') c.tot.power++; if (counter) c.tot.counters++; if (dm > c.tot.best) { c.tot.best = dm; c.tot.bestName = a.name; } this.score(c, dm, true);
    if (counter) c.rnd.ctr++; d.rnd.took++; this.hype(c, ((counter ? 13 : 1.4) + dm * .2) * [1, .7, .35, .15][stale] * (a.over ? .3 : 1)); this.hype(d, dm * .12); this.swing(c, dm / d.maxHp * 130 + (counter ? 6 : 0));
    // stagger
    const armour = ev.armour || d.grit > 0 || d.act && d.act.t < 0 && !d.human && !heavy && !counter && (d.poise > 0 || a.lead && a.type === 'S' || this.rand() < .4);
    if (!armour) { const soft = a.lead && a.type === 'S' && !counter; if (d.act && (!soft || d.act.t < d.act.at)) { if (!(soft && d.act.t > d.act.at * .4)) { d.act = null; d.queue = []; d.special = 0; } } d.flinch = Math.max(d.flinch, soft ? .13 : heavy ? .34 : .22); if (d.human) d.flinch *= .62; d.dodge = null; }
    Object.assign(ev, { dmg: dm, counter, heavy, open, combo: c.combo });
    if (d.hp <= 0 && !this.practice) { ev.kd = true; this.emit('hit', ev); this.knock(c, d); return; } if (this.practice) d.hp = Math.max(d.hp, d.maxHp * .3);
    if (d.stunCd <= 0 && (a.stunHit || heavy && (d.hp < d.maxHp * .32 && this.rand() < .55 || counter && dm > d.maxHp * .068) || dm > d.maxHp * .1)) { this.rock(d, 1.25); ev.rocked = true; }
    const br = this.brains.find(b => b.c === d); if (br && br.tookHit) br.tookHit(a, c); this.emit('hit', ev);
  }
  damage(c, d, a) { let m = (this.R.dmg || 1) * (this.R.bodyOnly && !a.body ? .08 : 1) * (c.style.stepIn && c.mz > .3 ? c.style.stepIn : 1) * (1 + (c.style.rage || 0) * (1 - c.hp / c.maxHp)) * (a.type === 'U' && c.style.upDmg || 1) * (this.R.pvp ? .58 : c.human ? .57 : .8) * c.pow * c.dmgK * d.tookK * a.mult * (1.06 - d.stats.chin * .0026) * (a.empty ? .34 : a.tired ? .58 : 1); if (a.lead && a.type === 'S') m *= (c.style.jabDmg || 1) * (c.has('cobra') ? 1.2 : 1); else if (c.has('heavy')) m *= 1.08; if (a.body) m *= .72 * (c.style.bodyMul || 1) * (c.has('body') ? 1.25 : 1); if (c.has('closer') && d.hp < d.maxHp / 3) m *= 1.15; return a.dmg * m * (.92 + this.rand() * .16); }
  whiff(c, a, why) { if (c.combo) c.combo = 0; c.whiff = .35; a.rec *= a.lead && a.type === 'S' ? 1.2 : 1.4; const b = this.brains.find(b => b.c === c.foe); if (b && b.sawMiss) b.sawMiss(a, why); this.emit('miss', { c, act: a, why }); }
  swing(c, n) { const s = c === this.f[0] ? 1 : -1, was = this.mom; this.mom = clamp(this.mom + n * s, -100, 100); if (Math.abs(this.mom) >= 55 && Math.abs(was) < 55) this.emit('momentum', { c }); }
  score(c, d, clean) { c.tot.dmg += d; c.rnd.dmg += d + (clean ? 1.2 : 0); }
  clock0() { return this.sim || 0; }
  hype(c, n) { if (c.read > 0) return; const was = c.hype; c.hype = Math.min(100, c.hype + n * (c.style.hype || 1) * (c.has('crowd') ? 1.25 : 1) * (c.human ? 1 : .8)); if (was < 100 && c.hype >= 100) this.emit('ready', { c }); }
  rock(d, t) { d.stun = t * (d.has('iron') ? .5 : 1) * (1.15 - d.stats.chin * .003) * (d.human ? .85 : 1.15); d.stunCd = d.stun + 5; d.act = null; d.queue = []; d.block = false; d.dodge = null; d.special = 0; this.emit('rocked', { d }); }
  knock(c, d) {
    d.hp = 0; d.kds++; d.kdRound++; c.rnd.kd++; c.tot.kd++; Object.assign(d, { down: true, act: null, queue: [], block: false, dodge: null, stun: 0, flinch: 0, combo: 0, special: 0, buf: null }); c.act = null; c.queue = []; c.block = false; c.special = 0;
    this.phase = 'down'; const chin = d.stats.chin / 100, up = clamp(1.02 - d.kds * .3 + chin * .34 - (c.tot.best > d.maxHp * .17 ? .15 : 0), .04, .97);
    this.down = { d, c, t: -1.5, count: 0, prog: 0, need: d.kds, at: d.human ? 99 : this.rand() < up ? 4 + this.rand() * 5.2 : 99, tko: d.kdRound >= 3 || !!this.R.oneKd }; this.hype(c, 12); this.swing(c, 45); this.emit('kd', { c, d, n: d.kds });
  }
  mash(c) { const D = this.down; if (!D || c && D.d !== c || !D.d.human || D.t < 0 || D.tko) return; D.prog += (.098 - Math.min(.052, .017 * D.need)) * (1 + D.d.stats.chin * .004); if (D.prog >= 1) this.rise(); }
  rise() { const D = this.down, d = D.d; d.down = false; const back = [.62, .48, .36, .26][Math.min(3, d.kds - 1)] + (d.has('wind') && d.kds === 1 ? .28 : 0) + (d.style.riseK || 0); d.hp = d.maxHp * back; d.st = d.stCap * .8; d.guardHp = 100; d.stunCd = 4; this.down = null; this.phase = 'rise'; this.riseT = 1.5; this.emit('rise', { d, count: D.count }); }
  end(w, how) { for (const c of this.f) if (c.rounds.length < this.round) c.rounds.push(c.rnd); this.phase = 'over'; this.winner = w; this.how = how; this.emit('over', { w, how, round: this.round }); }
  closeRound() {
    const [a, b] = this.f; for (const j of this.judges) { const d = j.j.f(a.rnd) - j.j.f(b.rnd) + (a.rnd.kd - b.rnd.kd) * 60; let A = 10, B = 10; if (this.R.pvp && !d) { j.a += A; j.b += B; j.r.push([A, B]); continue; } if (d >= 0) B = 9 - a.rnd.kd; else A = 9 - b.rnd.kd; if (a.rnd.kd && b.rnd.kd) { const m = Math.min(a.rnd.kd, b.rnd.kd); d >= 0 ? B += m - (a.rnd.kd > b.rnd.kd ? 0 : 0) : A += m; } A = clamp(A, 6, 10); B = clamp(B, 6, 10); j.a += A; j.b += B; j.r.push([A, B]); }
    a.rounds.push(a.rnd); b.rounds.push(b.rnd); this.emit('bellEnd', { round: this.round });
    if (this.round >= this.o.rounds) { const va = this.judges.filter(j => j.a > j.b).length, vb = this.judges.filter(j => j.b > j.a).length; this.end(va > vb ? a : vb > va ? b : null, va === vb ? 'Draw' : va === 3 || vb === 3 ? 'Unanimous decision' : va + vb === 3 ? 'Split decision' : 'Majority decision'); } else this.phase = 'corner';
  }
  rest(ch) { // corner work, then next round; with two people in the ring, one choice each
    for (const f of this.f) { const choice = Array.isArray(ch) ? ch[this.f.indexOf(f)] : ch, cut = f.human ? 1 + .35 * (f.team.cutman || 0) : 1; let h = .1 * cut, s = .3; if (f.human ? choice === 'cuts' : f.hp < f.maxHp * .5) h += .12 * cut; else if (f.human ? choice === 'breathe' : 1) s += .45; f.hp = Math.min(f.maxHp, f.hp + f.maxHp * h); f.stCap = Math.min(f.stFull, f.stCap + (f.stFull - f.stCap) * s); f.st = f.stCap; f.studied = f.human && choice === 'study'; if (f.human && choice === 'fire') this.hype(f, 45); }
    this.round++;
  }

  /* ---- tick ---- */
  update(dt) { this.sim = (this.sim || 0) + dt;
    this.t += dt;
    if (this.phase === 'down') { const D = this.down; D.t += dt; if (D.d.human) D.prog = Math.max(0, D.prog - dt * (.1 + .05 * D.need)); if (D.tko && D.t > .4) return this.end(D.c, 'TKO'); const n = Math.floor(D.t / 1.02) + 1; if (D.t > 0 && n > D.count) { D.count = n; if (n > 10) { this.end(D.c, 'KO'); return; } this.emit('count', { n, d: D.d }); if (n >= D.at) this.rise(); } return; }
    if (this.phase === 'rise') { this.riseT -= dt; const { c, d } = { c: this.f[0], d: this.f[1] }; for (const f of [c, d]) this.regen(f, dt); if (this.riseT <= 0) { this.phase = 'fight'; this.emit('box', {}); } return; }
    if (this.phase !== 'fight') return;
    if (!this.practice) { const w = this.clock; this.clock -= dt; if (w > 10 && this.clock <= 10) this.emit('ten', {}); if (this.clock <= 0) { this.clock = 0; return this.closeRound(); } }
    for (const b of this.brains) b.update(dt);
    for (const c of this.R.pvp && (this.tick = (this.tick || 0) + 1) % 2 ? [this.f[1], this.f[0]] : this.f) { // take turns at going first, so nobody has the edge
      for (const k of ['stun', 'stunCd', 'ctr', 'read', 'comboT', 'dodgeCd', 'flinch', 'duckSurge', 'whiff', 'grit']) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt); if (c.comboT <= 0) c.combo = 0;
      if (!c.act) c.idle += dt; if (c.dbuf) { const b = c.dbuf; b.t -= dt; c.dbuf = null; if (b.t > 0 && !this.dodgeTo(c, b.dir)) c.dbuf = b; } if (c.block) c.blockT += dt; if (c.dodge) { c.dodge.t += dt; if (c.dodge.t > c.dodge.dur) c.dodge = null; }
      if (c.buf) { const b = c.buf; b.t -= dt; c.buf = null; if (b.t > 0 && !this.punch(c, b.hand, b.type, b.body) && !c.buf) c.buf = b; }
      const a = c.act; if (a) { const p = a.t, slow = a.t < 0 && c.foe.read > 0 ? .55 : 1; a.t += dt * slow; if (p < 0 && a.t >= 0) { if (a.feint) { c.act = null; continue; } this.emit('throw', { c, act: a }); this.notice(c); } if (!a.done && a.t > 0 && a.step > a.used) { const need = this.dist - (a.touch - .03); if (need > 0) { const v = Math.min(need, a.step / a.at * dt * 1.25, a.step - a.used), D = c.foe, L = this.dist || 1; a.used += v; c.x += (D.x - c.x) / L * v; c.z += (D.z - c.z) / L * v; } } else if (a.done && a.used > 0 && !c.queue.length) { const v = Math.min(a.used, a.step / a.rec * dt * .7), D = c.foe, L = this.dist || 1; a.used -= v; c.x -= (D.x - c.x) / L * v; c.z -= (D.z - c.z) / L * v; }
        if (a.t >= a.at && !a.done) { a.done = true; this.land(c, a); if (this.phase !== 'fight') return; } if (c.act === a && a.t >= a.at + (c.queue.length ? a.rec * .25 : a.rec)) { c.act = null; if (c.queue.length) this.nextQ(c); else c.special = 0; } } else if (c.special && !c.flinch) c.special = 0;
      this.regen(c, dt);
    }
    this.mom *= 1 - dt * .045; this.move(dt);
  }
  regen(c, dt) { if (this.R.lungs) c.st = c.stCap = c.stFull; if (this.R.oppHype && !c.human) this.hype(c, dt * 9); c.st = Math.min(c.stCap, c.st + dt * (c.act ? .6 : c.idle < .3 ? 4 : c.block ? 4.5 : 13) * (.75 + c.stats.sta * .007) * (c.has('tank') ? 1.2 : 1)); c.guardHp = Math.min(100, c.guardHp + dt * (c.block ? 7 : 16)); }
  move(dt) {
    const [a, b] = this.f;
    for (const c of this.f) {
      const d = c.foe; let dx = d.x - c.x, dz = d.z - c.z; const L = hyp(dx, dz) || 1; dx /= L; dz /= L; let f = c.mz, s = c.mx; const n = hyp(f, s); if (n > 1) { f /= n; s /= n; } if (c.duckSurge > 0 && c.dodge) f = Math.max(f, 1.6); if (c.special && L > 1.25) f = 1.5; if (c.dodge) c.hop = 0; if (c.hop > 0 && !c.act) { c.hop -= dt; if (c.hopS) { f = -.25; s = c.hopS * 2.5; } else { f = -2.6; s *= .5; } } if (c.flinch > 0) { f = -.7; s = 0; } const v = c.speed() * dt * (f < 0 ? .85 : 1); // right of facing = (-dz, dx)
      c.x += (dx * f - dz * s) * v; c.z += (dz * f + dx * s) * v;
    }
    const min = 1.08, dx = b.x - a.x, dz = b.z - a.z, L = hyp(dx, dz) || .01; if (L < min) { const p = (min - L) / 2; a.x -= dx / L * p; a.z -= dz / L * p; b.x += dx / L * p; b.z += dz / L * p; }
    for (const c of this.f) { const M = RINGL; c.ropes = Math.abs(c.x) > M - .05 || Math.abs(c.z) > M - .05; c.x = clamp(c.x, -M, M); c.z = clamp(c.z, -M, M); }
    const e = hyp(b.x - a.x, b.z - a.z); if (e < min) { const k = hyp(a.x, a.z) < hyp(b.x, b.z) ? a : b, q = k === a ? b : a, h = hyp(k.x - q.x, k.z - q.z) || .01; k.x = q.x + (k.x - q.x) / h * min; k.z = q.z + (k.z - q.z) / h * min; }
  }
}
const RINGL = 2.45;

/* ---- opponent AI ----
   A Brain only knows what a person across the ring could know: what has already been thrown, and what usually comes next.
   Reactions wait out a human delay before anything happens, so quick punches beat slow eyes. */
const MIND = { ag: 1, pat: .5, disc: .5, rt: .5, adapt: .5, conf: .5, wind: .5, lose: 'calm', fav: null };
const STYLE_MIND = {
  outboxer: { ag: .9, pat: .6, disc: .65, rt: .6, lose: 'fox' }, slugger: { ag: .8, pat: .55, disc: .35, rt: .3, wind: .6, lose: 'wild' }, swarmer: { ag: 1.35, pat: .15, disc: .5, rt: .5, wind: .15, lose: 'wild' }, counter: { ag: .62, pat: .9, disc: .75, rt: .8, adapt: .8, wind: .8, lose: 'calm' }, showman: { ag: 1, pat: .4, disc: .35, rt: .6, conf: .9, lose: 'fox' },
  puncher: { ag: 1, adapt: .75, disc: .6 }, switch: { ag: 1.05, adapt: .6, rt: .6, lose: 'fox' }, crab: { ag: .8, pat: .7, disc: .95, rt: .45, wind: .8, lose: 'shell' }, pendulum: { ag: 1.02, pat: .5, rt: .65, wind: .7 }, brawler: { ag: 1.25, pat: .1, disc: .1, rt: .3, conf: .8, wind: .2, lose: 'wild' }
};
const mindOf = spec => ({ ...MIND, ...STYLE_MIND[spec.style], ...(typeof MINDS === 'undefined' ? null : MINDS[spec.id]) });
class Brain {
  constructor(c, fight, diff = DIFFS.normal) {
    this.c = c; this.fight = fight; this.rand = () => fight.rand(); fight.brains.push(this); const s = c.stats, k = this.k = clamp((s.spd + s.def + s.pow) / 270), m = this.m = mindOf(c.spec); this.st = c.spec.style;
    c.tellK = this.tell = lerp(.6, .245, clamp(k * .62 + s.spd / 240)) * diff.tell * (this.st === 'slugger' ? 1.2 : 1); this.aggr = m.ag * diff.ai; this.shy = /outboxer|pendulum|counter/.test(this.st); this.inside = /swarmer|brawler|crab/.test(this.st); this.diff = diff;
    this.wait = 1.2; this.plan = []; this.guardT = 0; this.reads = {}; this.seen = { L: 0, R: 0, D: 0, B: 0, n: 0 }; this.pause = 0; this.strafe = 1; this.strafeT = 0; this.mode = 'fight'; this.t = 0; this.known = c.spec.knows; if (this.known) this.reads[this.known] = .35; this.flipT = 7 + this.rand() * 6; this.lookT = 0; this.gear = 1; c.guard = 'high';
  }
  /* how the night is going, from -1 (losing badly) to 1 */
  get mood() { const c = this.c, f = c.foe; return clamp((c.hp / c.maxHp - f.hp / f.maxHp) * 1.3 + (f.kds - c.kds) * .3 + (c === this.fight.f[0] ? 1 : -1) * this.fight.mom / 300, -1, 1); }
  react(a) { // a punch has visibly left the shoulder: decide, then act only once the eyes have caught up
    const c = this.c, f = c.foe, m = this.m; if (!a || c.stun > 0 || c.flinch > 0 || c.down || this.mode !== 'fight' || this.fight.dist > a.range + .1) return;
    const key = a.hand + a.type + a.body, seen = this.reads[key] || 0; this.reads[key] = Math.min(.55, seen + (.05 + .085 * m.adapt) * (f.style.unread || 1) * (.5 + this.k) * this.diff.ai); if (seen > .3 && !this.told) { this.told = 1; this.fight.emit('adapt', { c, act: a }); }
    if (a.sp || f.read > 0 || c.act && c.act.t > -.12) return; const fresh = c.st > c.stFull * .2 ? 1 : .5; let p = (lerp(.1, .95, c.stats.def / 100) * (.7 + m.disc * .6) * this.diff.ai + seen) * fresh; if (this.pause > 0) p *= .45; if (this.cover > 0) p += .3 + this.k * .2; if (f.chain > 4) p += this.k * .13 * (f.chain - 4);
    if (this.rand() < p) this.eye = { a, t: lerp(.17, .07, clamp(m.rt * .4 + this.k * .6)) * (1.25 - Math.min(.8, seen * 1.6)) };
  }
  see(a) {
    const c = this.c; if (!c.foe.act || c.foe.act !== a || a.done || c.stun > 0 || c.flinch > 0 || c.act && c.act.t > -.12) return; const R = this.rand;
    if (R() < (c.style.dg || { counter: .72, outboxer: .55, showman: .6, swarmer: .5, slugger: .15 }[this.st] || .4) && c.dodgeCd <= 0 && !c.act) { const d = a.body ? (R() < .5 ? 'L' : 'R') : a.type === 'H' ? 'D' : a.type === 'U' ? (R() < .5 ? 'L' : 'R') : 'LRD'[R() * 3 | 0]; if (this.fight.dodgeTo(c, d)) { this.counterAt = lerp(.42, .24, this.k); return; } }
    if (!c.act) { c.guard = a.body ? 'body' : 'high'; this.guardT = .5; if (this.st === 'crab' && R() < .5) this.counterAt = .42; }
  }
  sawMiss(a) { // the other fighter just hit air
    if (this.mode !== 'fight' || this.c.act || this.c.stun > 0) return; const heavy = !(a.lead && a.type === 'S'); if (this.fight.dist < 1.95 && this.rand() < (this.st === 'counter' ? .75 : .12 + this.m.adapt * .25) * (heavy ? 1 : .45) * this.diff.ai) this.counterAt = this.counterAt || lerp(.34, .16, this.m.rt);
  }
  tookHit(a, by) {
    const c = this.c, R = this.rand; if (this.mode !== 'fight' || c.stun > 0) return; if (R() < .2 + this.m.disc * .3 + this.k * .3) { c.guard = a.body ? 'body' : 'high'; this.guardT = .55 + this.k * .5; }
    if (this.st === 'brawler' && !c.act && R() < .3) { this.fire = 1; this.wait = 0; }
    this.heat = (this.heat || 0) + 1; if (this.heat >= 7 - this.k * 3.4 - this.m.conf && !c.grit) { this.heat = 0; c.grit = 1.15 + this.k * .5; this.fight.emit('grit', { c }); this.wait = 0; this.pause = 0; this.cover = 0; this.fire = 1; }
    if (by.combo >= 3 + (R() * (3 - this.k * 2) | 0) && this.m.disc > .2) { this.cover = .8; this.plan = []; if (R() < .25 + this.k * .5) this.wait = Math.min(this.wait, .5); }
  }
  pickGuard() { const k = this.k, m = this.m, r = this.rand(), o = { outboxer: [.6, .2], slugger: [.46, .24], swarmer: [.62, .24], counter: [.52, .3], showman: [.42, .26] }[this.st] || this.c.style.gd, d = (m.disc - .5) * .2; let h = o[0] + k * .12 + d, b = o[1] + k * .08; const f = this.c.foe, n = f.tot.landed + 6; if (f.tot.body / n > .45) { b += .2 * m.adapt; h -= .2 * m.adapt; } if (this.lose === 'shell') h += .15; this.c.guard = r < h ? 'high' : r < h + b ? 'body' : 'open'; this.guardT = this.c.guard === 'open' ? lerp(1.5, .7, k) : .9 + this.rand() * 1.5; }
  watch(dt) { // keep a tally of how the other fighter defends
    const f = this.c.foe, s = this.seen; if (f.dodge && f.dodge !== this.ld) { s[f.dodge.dir]++; s.n++; } this.ld = f.dodge; if (f.block) { s.B += dt * 1.5; s.n += dt * 1.5; } for (const k in s) s[k] *= 1 - dt * .03;
  }
  choose() {
    const c = this.c, m = this.m, R = this.rand, pool = c.style.ai.filter(s => s.length <= 1 + this.k * 4.2), s = this.seen; if (m.fav && R() < .38) { const F = m.fav.filter(x => x.split(' ').length <= 1.4 + this.k * 4.2); if (F.length) return F[R() * F.length | 0].split(' '); }
    if (s.n > 4 && R() < m.adapt * .6 * this.diff.ai) { if (s.B / s.n > .5) return [['lSb', 'rHb'], ['rHb', 'lH'], ['rU']][R() * 3 | 0]; if (s.D / s.n > .5) return [['lS', 'rU'], ['rU']][R() * 2 | 0]; if ((s.L + s.R) / s.n > .65) return [['lH'], ['rH'], ['lSb', 'lH']][R() * 3 | 0]; }
    return pool[R() * pool.length | 0];
  }
  update(dt) {
    const c = this.c, f = c.foe, F = this.fight, m = this.m, R = this.rand, st = this.st; this.t += dt; for (const k in this.reads) this.reads[k] = Math.max(k === this.known ? .2 : 0, this.reads[k] - dt * .05); if (this.mode === 'mitts' || this.mode === 'off') { c.mx = c.mz = 0; return; } if (this.passive) this.counterAt = this.fire = 0; this.watch(dt);
    if (this.eye) { this.eye.t -= dt; if (this.eye.t <= 0) { const a = this.eye.a; this.eye = null; this.see(a); } }
    if ((this.lookT -= dt) <= 0) { // once a second or so, take stock
      this.lookT = 1; const mood = this.mood; this.lose = mood < -.22 ? m.lose : null; const g = { wild: 1.35, shell: .75, fox: 1.05, calm: 1 }[this.lose] || 1 + Math.max(0, mood) * m.conf * .3; if (this.lose && !this.turned) { this.turned = 1; F.emit('turn', { c, how: this.lose }); } this.gear = g * (st === 'puncher' ? (mood < -.1 || F.round % 2 === 0 ? 1.25 : .85) : 1);
    }
    this.heat = Math.max(0, (this.heat || 0) - dt * 1.5); const D = F.dist; this.guardT -= dt; if (this.pause > 0) this.pause -= dt; if (this.guardT <= 0 && !c.act) this.pickGuard(); if (c.stun > 0) { this.hurt = 1.6; this.plan = []; c.mx = c.mz = 0; return; }
    if (this.cover > 0) { this.cover -= dt; c.mz = -1; c.mx = this.strafe; if (!c.act && this.cover > .2 && !this.plan.length) return; }
    if (this.hurt > 0) { this.hurt -= dt; c.guard = 'high'; c.mz = -1; c.mx = this.strafe * .6; if (this.hurt > .3 && m.lose !== 'wild') return; }
    if (st === 'switch' && !c.act && !this.plan.length && (this.flipT -= dt) <= 0) { this.flipT = 7 + R() * 7; c.stance = c.stance === 's' ? 'o' : 's'; F.emit('stance', { c }); }
    if (this.counterAt > 0) { this.counterAt -= dt; if (this.counterAt <= 0) { this.counterAt = 0; if (D < 1.9 && !c.act) { const p = parse(c, ['rS', 'lH', 'rS', 'lU'][R() * (D < 1.5 ? 4 : 1) | 0]); F.punch(c, p.hand, p.type, false, { tell: Math.max(.17, this.tell * .55) }); } } }
    // footwork: where this style wants to stand right now
    const spent = c.st < c.stFull * (.12 + m.wind * .22); let want = c.style.dist + (spent ? .35 : 0); if (st === 'pendulum') want += Math.sin(this.t * 2.6) * .26; if (this.away > 0) { this.away -= dt; want += .5; } if (st === 'puncher') want -= (this.gear - 1) * .4; if (this.lose === 'shell') want += .25; if (st === 'outboxer' && c.ropes) { this.trap = (this.trap || 0) + dt; } else this.trap = 0;
    this.strafeT -= dt; if (this.strafeT <= 0) { this.strafeT = 1 + R() * 2.4; this.strafe = R() < .25 ? 0 : R() < .5 ? -1 : 1; } if (c.ropes && this.strafe === 0) this.strafe = 1;
    this.hopT = (this.hopT || 0) - dt;
    // ring craft for the ones who box from outside: turn off the ropes, step back in open canvas. Both cost wind and have a cooldown, so cutting the ring off works
    if (this.shy) {
      const dx = c.foe.x - c.x, dz = c.foe.z - c.z, edge = Math.max(Math.abs(c.x), Math.abs(c.z)) > RINGL - .5; if (edge) { const q = dz * c.x - dx * c.z; if (Math.abs(q) > .25) this.strafe = Math.sign(q); else if (!this.strafe) this.strafe = 1; }
      if (!c.act && !c.dodge && c.stun <= 0 && this.hopT <= 0 && c.st > c.stFull * .15 && (edge ? D < 2 : st !== 'counter' && D < c.style.dist - .2)) { c.hop = edge ? .34 : .2; c.hopS = edge ? this.strafe : 0; this.hopT = lerp(2.1, 1.1, this.k) * (edge ? 1.25 : 1); c.st -= edge ? 4 : 2.5; }
    }
    const go = this.plan.length || this.wait < .3, target = go ? Math.min(want, this.shy && st !== 'counter' ? Math.max(this.near || 0, 1.62) : this.near || 1.4) : this.inside && !spent ? Math.min(want, 1.2) : want; c.mz = D > target + .12 ? 1 : D < target - (this.shy ? .06 : .16) ? (this.shy ? -1.25 : -.8) : 0; c.mx = this.strafe * ({ outboxer: .85, slugger: .25, showman: .6, pendulum: .6, crab: .25, brawler: .3, swarmer: .55 }[st] || .5);
    if (this.shy && c.dodge) c.mz = D > 1.45 ? .6 : 0; // slip in place, close enough to answer
    if (this.shy && c.ropes) { c.mz = Math.max(0, c.mz); c.mx = this.strafe; }
    if (c.act || c.flinch > 0 || c.dodge || c.special) return;
    if (this.bait > 0) { this.bait -= dt; c.guard = 'open'; if (this.bait <= 0) this.wait = Math.min(this.wait, .35); return; }
    if (this.passive) { this.plan = []; this.counterAt = 0; return; }
    if (this.plan.length) { const n = this.plan[0]; if (D > n.range) { this.stall = (this.stall || 0) + dt; c.mz = 1; if (this.stall > 1) this.plan = []; return; } this.stall = 0; this.plan.shift(); F.punch(c, n.hand, n.type, n.body, n.o); if (!this.plan.length) this.afterPlan(spent); return; }
    this.wait -= dt * (f.st < f.stFull * .2 || f.stun > 0 ? 2 : 1); if (this.wait > 0 && !this.fire) return; const angry = this.fire; this.fire = 0;
    if (st === 'counter' && !angry && R() < .35 * m.pat && f.stun <= 0) { this.wait = .5 + R() * .5; return; } if (st === 'pendulum' && Math.cos(this.t * 2.6) > 0 && !angry) return;
    if (c.hype >= 100 && R() < .7 && D < 1.9) { F.fireSpecial(c); this.wait = 1.6 / this.aggr; this.pause = 1; return; }
    if (st === 'showman' && !angry && D > 1.35 && R() < .12) { this.bait = .8; F.emit('taunt', { c }); return; }
    const beat = st === 'showman' ? .78 + R() * .55 : .9 + R() * .25; this.near = 1.9; this.plan = this.choose().map((code, i) => { const p = parse(c, code), P = PUNCH[p.type === 'S' ? p.hand === handOf(c, 'l') ? 'lead' : 'rear' : p.type], r = P.touch + P.step * .6 + c.style.reach * .5; this.near = Math.min(this.near, r - .1); return { ...p, range: r, o: { tell: Math.max(.15, this.tell * (angry ? .72 : 1) * (i ? .55 : 1) * (p.type === 'S' && p.hand === handOf(c, 'l') ? .8 : 1.08) * beat) } }; });
    const fe = (st === 'showman' ? .34 : .13) + (this.lose === 'fox' ? .15 : 0); if (this.k > (st === 'showman' ? .2 : .5) && R() < fe) this.plan.unshift({ ...this.plan[0], hand: 1 - this.plan[0].hand, o: { feint: 1, tell: .2 } });
  }
  afterPlan(spent) {
    const c = this.c, m = this.m, R = this.rand, st = this.st; if (st === 'swarmer' && !spent && R() < .45 + this.k * .2) { this.wait = .12; this.pause = .1; return; }
    this.pause = lerp(1.15, .26, this.k) * (st === 'slugger' ? 1.35 : 1); this.wait = (lerp(1.5, .2, this.k) + R() * (.5 + m.pat * .5)) / (this.aggr * this.gear); if (spent) { this.wait += .7 + (1 - m.wind) * 1.1; if (st === 'swarmer' || st === 'brawler') { this.pause += .8; this.fight.emit('blown', { c }); } } if (st === 'outboxer' && !(this.trap > .6) || st === 'pendulum') this.away = .8;
    c.guard = R() < .55 - this.k * .25 - m.disc * .2 ? 'open' : 'high'; this.guardT = this.pause;
  }
}
/* Two AI fighters settle it off screen: used for the other bouts in cups and leagues. */
function simBout(A, B, rounds = 3) {
  const a = new Fighter(A), b = new Fighter(B), F = new Fight(a, b, { rounds }); new Brain(a, F); new Brain(b, F); F.start();
  for (let i = 0; i < 40000 && F.phase !== 'over'; i++) { if (F.phase === 'corner') { F.rest(''); F.start(); } F.update(1 / 30); }
  const w = F.winner || (a.tot.dmg >= b.tot.dmg ? a : b); return { a: w === a, draw: !F.winner, how: F.how || 'Draw', round: F.round };
}
if (typeof module !== 'undefined') module.exports = { Fight, Fighter, Brain, mindOf };
