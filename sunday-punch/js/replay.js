/* The knockout again, from ringside. Keeps the last few seconds of both fighters as plain numbers, then poses the two figures from them. */
const Replay = {
  buf: [], froze: 0, on: false,
  reset() { if (this.on) this.tidy(); this.buf = []; this.froze = 0; this.on = false; this.k = 0; this.best = null; this.impact = null; Clip.drop(); },
  snap(c) { const a = c.act, d = c.dodge; return { x: c.x, z: c.z, a: a && { hand: a.hand, type: a.type, body: a.body, t: a.t, at: a.at, tell: a.tell, rec: a.rec, sp: a.sp, swirl: a.swirl }, d: d && { dir: d.dir, t: d.t, dur: d.dur }, b: c.block, s: c.stun > 0 || c.down, f: c.flinch, g: c.guard }; },
  mark(foe) { this.froze = 1.1; this.k = 1; this.who = foe; }, // a knockdown just happened: keep a moment more, then hold on to it
  rec(F, me, foe, dt) { if (this.froze < 0) return; if (this.froze > 0 && (this.froze -= dt) <= 0) { this.froze = -1; if (this.who || !this.best) this.best = { buf: this.buf.slice(), foe: this.who }; return; } const B = this.buf; B.push({ dt, k: this.k, m: this.snap(me), f: this.snap(foe) }); this.k = 0; let T = 0; for (const q of B) T += q.dt; while (T > 3 && B.length > 2) T -= B.shift().dt; },
  release() { this.froze = 0; },
  /* A short film in shots. Each one runs a stretch of the buffer at its own speed, from its own camera; `film` adds the winner at the end. */
  start(loserIsFoe, done, film) {
    this.on = true; this.T = 0; this.lose = loserIsFoe; this.done = done; View.ref.group.visible = false; View.glint.visible = false; View.guardPiece.visible = false; for (const q of [View.hero, View.opp]) q.group.visible = true;
    const B = this.buf, last = B.length - 1, L = loserIsFoe ? 'm' : 'f', crossed = i => { const a = B[i][L].a, p = B[i - 1][L].a; return p && p.t < p.at && p.t > 0 && (!a || a.t >= a.at); }; let at = B.findLastIndex(q => q.k); if (at < 0) { at = last; for (let i = last; i > 0; i--) if (crossed(i)) { at = i; break; } } this.hitAt = Math.max(1, at);
    const p = B[this.hitAt - 1][L].a || B[this.hitAt][L].a; this.body = !!(p && p.body); if (p) { let t = p.at; for (let i = this.hitAt; i <= last && t < p.at + p.rec; i++) { B[i][L].a = { ...p, t }; t += B[i].dt; } } // the punch carries on through, even though the bout stopped
    let t = 0; this.tt = B.map(q => (t += q.dt)); const H = this.tH = this.tt[this.hitAt], E = this.tE = Math.max(H + .3, this.tt[last]), z = Math.max(0, H - (film ? 1.45 : .95)), m = Math.max(z, H - .4);
    this.shots = [{ a: z, b: m, v: () => 1, cam: 'track' }, { a: m, b: H + .3, v: t => t < H ? .5 : .3, cam: 'side' }, { a: Math.max(z, H - .15), b: Math.min(E, H + 1.25), v: t => t < H + .12 ? .3 : .8, cam: 'low', hold: film ? .25 : .5 }].filter(s => s.b - s.a > .02); if (film) this.shots.push({ a: E, b: E, v: () => 0, cam: 'win', hold: 2.1 });
    this.side = this.pickSide(); this.gear = View.arena.g.children.filter(m => m.isMesh && !View.arena.ropes.includes(m) && m.position.y > .02 && m.position.y < 1.85 && Math.max(Math.abs(m.position.x), Math.abs(m.position.z)) > 2.7 && Math.max(Math.abs(m.position.x), Math.abs(m.position.z)) < 3.8); this.cut(0);
  },
  cut(n) { // begin a shot: put both figures back where the buffer says, standing or down
    const s = this.sh = this.shots[n]; this.n = n; this.time = s.a; this.held = 0; this.st = 0; this.froze2 = 0; this.i = this.idx(s.a); const h = View.hero, b = View.opp, q = this.buf[this.i], l = this.lose ? b : h, w = this.lose ? h : b, end = s.cam === 'win';
    for (const f of [h, b]) { f.act = null; f.fallV = 0; f.landed = 0; f.fall = 0; f.fallT = null; f.setFace('mad', f.dmgL); } l.setFace('hurt', l.dmgL); if (end) { l.fall = 1; l.fallDir = -1; l.setFace('ko', .8); w.setFace('grin', w.dmgL); } this.fallen = end; this.pose(h, q.m, q.f, b, .01); this.pose(b, q.f, q.m, h, .01); if (end) { l.guard = 'dazed'; w.guard = 'win'; w.act = null; } h.update(.01, true); b.update(.01, true);
    if (!this.fallen && this.time > this.tH) { this.fallen = true; View.fall(l, -1); } for (const x of View.bursts) x.visible = false; this.shoot(0);
  },
  idx(t) { const T = this.tt; let i = 0; while (i < T.length - 1 && T[i] < t) i++; return i; },
  ends() { const q = this.buf[this.i], W = this.lose ? q.m : q.f, L = this.lose ? q.f : q.m, d = Math.hypot(L.x - W.x, L.z - W.z) || 1; return { W, L, ux: (L.x - W.x) / d, uz: (L.z - W.z) / d }; },
  pickSide() { this.i = this.hitAt; let best = 1, bad = 1e9; for (const s of [1, -1]) { let o = 0; for (const k of ['track', 'side', 'low', 'win']) { this.side = s; const c = this.plan(k, 0, 0); o += Math.max(0, Math.abs(c.x) - 2.7) + Math.max(0, Math.abs(c.z) - 2.7); } if (o < bad - .01) { bad = o; best = s; } } return best; },
  /* where the camera stands (x y z), what it looks at (X Y Z), and how much it must fit in, in metres: w across, h up */
  plan(k, t, u) {
    const { W, L, ux, uz } = this.ends(), S = this.side, nx = uz * S, nz = -ux * S, mx = (W.x + L.x) / 2, mz = (W.z + L.z) / 2, gap = Math.hypot(L.x - W.x, L.z - W.z), from = (px, pz, a, d, y) => ({ x: px + (nx * Math.cos(a) + ux * Math.sin(a)) * d, y, z: pz + (nz * Math.cos(a) + uz * Math.sin(a)) * d }); let c;
    if (k === 'track') { const a = -.95 + t * .16; c = from(mx, mz, a, 2.75, 1.3); Object.assign(c, { X: mx, Y: .98, Z: mz, w: gap * Math.cos(a) + .95, h: 2.05 }); }
    else if (k === 'side') { const a = -.72 + t * .1; c = from(mx, mz, a, 2.2, this.body ? 1.15 : 1.42); const p = u * .28; Object.assign(c, { X: mx + ux * p, Y: (this.body ? 1.2 : 1.42) - u * .1, Z: mz + uz * p, w: (gap * Math.cos(a) + .72) * (1 - u * .16), h: 1.15 - u * .12 }); }
    else if (k === 'low') { c = from(L.x, L.z, .92 - t * .06, 2.7 + u * .3, .5 + u * .35); const p = u * .85; Object.assign(c, { X: L.x - ux * (.3 - p), Y: 1.02 - u * .42, Z: L.z - uz * (.3 - p), w: 1.5 + u * .85, h: 2.15 }); }
    else { c = from(W.x, W.z, .95 - t * .08, 3.1 - t * .2, .8); Object.assign(c, { X: W.x + ux * .1, Y: 1.16, Z: W.z + uz * .1, w: 1.5, h: 2.62 }); }
    const R = 4.1; c.x = clamp(c.x, -R, R); c.z = clamp(c.z, -R, R); return c;
  },
  shoot(dt) {
    this.st += dt; const s = this.sh, u = clamp((this.time - this.tH) / (s.cam === 'side' ? .22 : .8)), e = u * u * (3 - 2 * u), p = this.plan(s.cam, View.reduce ? 0 : this.st, s.cam === 'win' ? 0 : e), c = View.cam, D = Math.hypot(p.x - p.X, p.y - p.Y, p.z - p.Z), tall = Math.max(p.h / 2, p.w / 2 / c.aspect); c.fov = clamp(2 * Math.atan(tall / D) * 57.2958, 20, 84); c.updateProjectionMatrix();
    const k = View.reduce ? 0 : View.shake * .035; c.position.set(p.x + (Math.random() - .5) * k, p.y + (Math.random() - .5) * k, p.z + (Math.random() - .5) * k); c.lookAt(p.X, p.Y, p.Z);
    // nothing in front of the fighters: ropes, posts and pads on the camera's side step out of the way
    const fx = (p.X - p.x) / D, fy = (p.Y - p.y) / D, fz = (p.Z - p.z) / D; for (const m of this.gear) { const q = m.position; m.visible = (q.x - p.x) * fx + (q.y - p.y) * fy + (q.z - p.z) * fz > D + .3; } for (const r of View.arena.ropes) { const a = r.userData.a; r.visible = p.x * Math.sin(a) + p.z * Math.cos(a) < RING - .25; }
  },
  pose(b, s, o, other, dt) {
    const g = b.group; g.position.set(s.x, 0, s.z); const want = Math.atan2(o.x - s.x, o.z - s.z); g.rotation.y = want; const a = s.a; if (a && a.t > 0) { const e = a.t < a.at ? a.t / a.at : Math.max(0, 1 - (a.t - a.at) / a.rec), L = Math.hypot(o.x - s.x, o.z - s.z) || 1, k = (.06 + clamp(L - 1.3, 0, .4)) * e; g.position.x += (o.x - s.x) / L * k; g.position.z += (o.z - s.z) / L * k; }
    if (a) { const tell = a.t < 0, u = tell ? 1 + a.t / a.tell : a.t < a.at ? a.t / a.at : Math.min(1, (a.t - a.at) / a.rec), aim = (a.body ? other.chestW : other.headW).clone(); b.act = { hand: a.hand, type: a.type, body: a.body, phase: tell ? 'tell' : a.t < a.at ? 'hit' : 'rec', u: tell ? u : a.t < a.at ? u * u * (3 - 2 * u) : u, aim: b.act && !tell ? b.act.aim : aim, big: a.sp ? 1.5 : 1.15, swirl: a.swirl }; } else b.act = null;
    let q = null; if (s.d) { const k = Math.sin(Math.min(1, s.d.t / s.d.dur) * Math.PI) ** .6; q = s.d.dir === 'D' ? { duck: k } : { lean: (s.d.dir === 'L' ? 1 : -1) * k }; } b.guard = s.s ? 'dazed' : s.b ? 'high' : b.style.guard; b.update(dt, false, q);
  },
  step(dt) {
    const h = View.hero, b = View.opp, B = this.buf, s = this.sh, l = this.lose ? b : h; this.T += dt; if (this.froze2 > 0) { this.froze2 -= dt; this.shoot(dt); return; } // a held breath on the punch
    const was = this.time, k = s.v(was); this.time = Math.min(s.b, was + dt * k); const d = s.b > s.a ? dt * k : dt; this.i = this.idx(this.time);
    if (was < this.tH && this.time >= this.tH) { const p = (this.body ? l.chestW : l.headW).clone(); View.burst(p, .5, 1); View.spray(p, V(0, .5, 0), 26, 2.4, '#d8f0f2', .02); View.spray(p, V(0, .3, 0), 14, 1.6, Lights.cols(View.arena.i)[0], .026); Snd.hit(1, 0); if (this.sh.cam === 'side') Snd.ooh(1); View.shake += .7; View.fx.white = .4; View.fx.ab = .8; l.setFace('ko', .8); if (this.body) { l.kick('pitch', 10); l.kick('hp', 5); } else { l.kick('hp', -16); l.kick('pitch', -8); } this.froze2 = .1; this.impact = this.T; }
    const q = B[this.i]; if (s.cam === 'win') { h.update(d); b.update(d); } else { this.pose(h, q.m, q.f, b, d); this.pose(b, q.f, q.m, h, d); if (this.time > this.tH + .03) { if (!this.fallen) { this.fallen = true; View.fall(l, -1); } View.stepFall(l, d); } } this.shoot(dt);
    if (this.time >= s.b && (this.held += dt) > (s.hold || 0)) { if (this.n < this.shots.length - 1) this.cut(this.n + 1); else this.stop(); } else if (this.T > 14) this.stop();
  },
  tidy() { for (const r of [...View.arena.ropes, ...(this.gear || [])]) r.visible = true; View.cam.fov = View.fov(); View.cam.updateProjectionMatrix(); },
  stop() { if (!this.on) return; this.on = false; this.tidy(); const d = this.done; this.done = null; if (d) d(); }
};
