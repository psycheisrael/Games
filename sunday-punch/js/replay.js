/* The knockout again, from ringside. Keeps the last few seconds of both fighters as plain numbers, then poses the two figures from them. */
const Replay = {
  buf: [], froze: 0, on: false,
  reset() { this.buf = []; this.froze = 0; this.on = false; this.k = 0; this.best = null; Clip.drop(); },
  snap(c) { const a = c.act, d = c.dodge; return { x: c.x, z: c.z, a: a && { hand: a.hand, type: a.type, body: a.body, t: a.t, at: a.at, tell: a.tell, rec: a.rec, sp: a.sp, swirl: a.swirl }, d: d && { dir: d.dir, t: d.t, dur: d.dur }, b: c.block, s: c.stun > 0 || c.down, f: c.flinch, g: c.guard }; },
  mark(foe) { this.froze = 1.1; this.k = 1; this.who = foe; }, // a knockdown just happened: keep a moment more, then hold on to it
  rec(F, me, foe, dt) { if (this.froze < 0) return; if (this.froze > 0 && (this.froze -= dt) <= 0) { this.froze = -1; if (this.who || !this.best) this.best = { buf: this.buf.slice(), foe: this.who }; return; } const B = this.buf; B.push({ dt, k: this.k, m: this.snap(me), f: this.snap(foe) }); this.k = 0; let T = 0; for (const q of B) T += q.dt; while (T > 3 && B.length > 2) T -= B.shift().dt; },
  release() { this.froze = 0; },
  start(loserIsFoe, done) {
    this.on = true; this.i = 0; this.u = 0; this.T = 0; this.lose = loserIsFoe; this.done = done; this.fallen = false; const h = View.hero, b = View.opp; for (const q of [h, b]) { q.group.visible = true; q.fall = 0; q.fallT = null; q.fallV = 0; q.landed = 0; q.act = null; } b.guard = b.style.guard; h.guard = h.style.guard; View.ref.group.visible = false; View.glint.visible = false;
    const s = this.buf[0]; this.side = Math.random() < .5 ? 1 : -1; for (const [q, me, ot] of [[h, s.m, s.f], [b, s.f, s.m]]) { q.group.position.set(me.x, 0, me.z); q.group.rotation.y = Math.atan2(ot.x - me.x, ot.z - me.z); q.update(.01, true); }
    let last = this.buf.length - 1; const L = loserIsFoe ? 'm' : 'f'; const B = this.buf, crossed = i => { const a = B[i][L].a, p = B[i - 1][L].a; return p && p.t < p.at && p.t > 0 && (!a || a.t >= a.at); }; let at = B.findLastIndex(q => q.k); if (at < 0) { at = last; for (let i = last; i > 0; i--) if (crossed(i)) { at = i; break; } } this.hitAt = Math.max(1, at);
    const p = B[this.hitAt - 1][L].a || B[this.hitAt][L].a; if (p) { let t = p.at; for (let i = this.hitAt; i <= last && t < p.at + p.rec; i++) { B[i][L].a = { ...p, t }; t += B[i].dt; } } // the punch carries on through, even though the bout stopped
  },
  pose(b, s, o, other, dt) {
    const g = b.group; g.position.set(s.x, 0, s.z); const want = Math.atan2(o.x - s.x, o.z - s.z); g.rotation.y = want; const a = s.a; if (a && a.t > 0) { const e = a.t < a.at ? a.t / a.at : Math.max(0, 1 - (a.t - a.at) / a.rec), L = Math.hypot(o.x - s.x, o.z - s.z) || 1, k = (.06 + clamp(L - 1.3, 0, .4)) * e; g.position.x += (o.x - s.x) / L * k; g.position.z += (o.z - s.z) / L * k; }
    if (a) { const tell = a.t < 0, u = tell ? 1 + a.t / a.tell : a.t < a.at ? a.t / a.at : Math.min(1, (a.t - a.at) / a.rec), aim = (a.body ? other.chestW : other.headW).clone(); b.act = { hand: a.hand, type: a.type, body: a.body, phase: tell ? 'tell' : a.t < a.at ? 'hit' : 'rec', u: tell ? u : a.t < a.at ? u * u * (3 - 2 * u) : u, aim: b.act && !tell ? b.act.aim : aim, big: a.sp ? 1.5 : 1.15, swirl: a.swirl }; } else b.act = null;
    let q = null; if (s.d) { const k = Math.sin(Math.min(1, s.d.t / s.d.dur) * Math.PI) ** .6; q = s.d.dir === 'D' ? { duck: k } : { lean: (s.d.dir === 'L' ? 1 : -1) * k }; } b.guard = s.s ? 'dazed' : s.b ? 'high' : b.style.guard; b.update(dt, false, q);
  },
  step(dt) {
    const B = this.buf, h = View.hero, b = View.opp; this.T += dt; const near = this.i >= this.hitAt - 14 && this.i < this.hitAt + 24; dt *= near ? .28 : .8; this.u += dt; while (this.i < B.length - 1 && this.u >= B[this.i].dt) { this.u -= B[this.i].dt; this.i++;
      if (this.i === this.hitAt) { const l = this.lose ? b : h, p = l.headW; View.burst(p.clone(), .6, 1); View.spray(p, V(0, .5, 0), 26, 2.4, '#d8f0f2', .02); Snd.hit(1, 0); View.shake += .7; l.setFace('ko', .8); l.kick('hp', -16); l.kick('pitch', -8); } }
    const s = B[this.i]; this.pose(h, s.m, s.f, b, dt); this.pose(b, s.f, s.m, h, dt); if (this.i >= this.hitAt + 2) { const l = this.lose ? b : h; if (!this.fallen) { this.fallen = true; View.fall(l, -1); } View.stepFall(l, dt); }
    const lg = (this.lose ? b : h).group.position; this.pan = this.fallen ? Math.min(1, (this.pan || 0) + dt * 1.4) : 0; const pk = this.pan * .45, mx = (s.m.x + s.f.x) / 2 * (1 - pk) + lg.x * pk, mz = (s.m.z + s.f.z) / 2 * (1 - pk) + lg.z * pk, dx = s.f.x - s.m.x, dz = s.f.z - s.m.z, L = Math.hypot(dx, dz) || 1, tall = View.clip || innerWidth < innerHeight ? 3.5 : 2.7, w = View.reduce ? 0 : this.T * .1, c = View.cam, nx = dz / L * this.side, nz = -dx / L * this.side, px = mx + (nx * Math.cos(w) + dx / L * Math.sin(w)) * tall, pz = mz + (nz * Math.cos(w) + dz / L * Math.sin(w)) * tall; c.position.set(px, 1.35, pz); c.lookAt(mx, 1.2 - this.pan * .3, mz); for (const r of View.arena.ropes) { const a = r.userData.a; r.visible = px * Math.sin(a) + pz * Math.cos(a) < RING - 1.2; } // the camera sits outside the ropes: nothing across the picture
    if (this.i >= B.length - 1 && (this.end = (this.end || 0) + dt) > .5 || this.T > 9) this.stop();
  },
  stop() { if (!this.on) return; this.on = false; this.end = 0; for (const r of View.arena.ropes) r.visible = true; const d = this.done; this.done = null; if (d) d(); }
};
