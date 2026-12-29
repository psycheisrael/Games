/* The bout: input, timing, event feedback, cinematics, drills. */
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), pick = a => a[Math.random() * a.length | 0];
const KEYS = { KeyJ: [0, 'S'], KeyK: [1, 'S'], KeyU: [0, 'H'], KeyI: [1, 'H'], KeyN: [0, 'U'], KeyM: [1, 'U'] };
const Input = {
  down: new Set(), touch: false, bodyLock: false, drag: null,
  init() {
    addEventListener('keydown', e => { if (Mini.on) return Mini.key(e); if (e.target.matches && e.target.matches('input,select,textarea')) return; if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) Game.esc(); return; }
      if (!Game.live()) { UI.key(e); return; } if (/^(Space|Arrow|Key|Shift|Tab|Slash)/.test(e.code) && !e.ctrlKey && !e.metaKey) e.preventDefault(); if (e.repeat) return; this.down.add(e.code); this.act(e.code, e.shiftKey); });
    addEventListener('keyup', e => { this.down.delete(e.code); }); addEventListener('blur', () => { this.down.clear(); if (Game.live()) Game.esc(true); });
    const cv = $('#view'); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerdown', e => { Snd.init(); if (!Game.live()) { Game.skip(); return; } if (e.pointerType === 'mouse') { const body = e.shiftKey || e.clientY > innerHeight * .62; Game.punch(e.button === 2 ? 1 : 0, 'S', body); } else { this.setTouch(); this.drag = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, dx: 0, dy: 0 }; } });
    addEventListener('pointermove', e => { const d = this.drag; if (d && d.id === e.pointerId) { d.dx = e.clientX - d.x; d.dy = e.clientY - d.y; } });
    const up = e => { const d = this.drag; if (d && d.id === e.pointerId) { const fast = performance.now() - d.t < 260; if (fast && Math.hypot(d.dx, d.dy) > 28) { if (Math.abs(d.dx) > Math.abs(d.dy)) Game.dodge(d.dx < 0 ? 'L' : 'R'); else if (d.dy > 0) Game.dodge('D'); } this.drag = null; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    $('#pad').addEventListener('pointerdown', e => { const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault(); Snd.init(); const a = b.dataset.a; b.classList.add('on'); if (a === 'block') { this.down.add('TBlock'); b.setPointerCapture(e.pointerId); } else if (a === 'body') { this.bodyLock = !this.bodyLock; b.classList.toggle('lock', this.bodyLock); } else if (a === 'sp') Game.special(); else if (a.length === 1) Game.dodge(a); else Game.punch(+a[0], a[1], this.bodyLock); });
    const off = e => { const b = e.target.closest && e.target.closest('[data-a]'); if (b) { b.classList.remove('on'); if (b.dataset.a === 'block') this.down.delete('TBlock'); } }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('#pad').addEventListener(n, off, true);
    if (matchMedia('(pointer: coarse)').matches) this.setTouch();
  },
  setTouch() { if (this.touch) return; this.touch = true; document.body.classList.add('touch'); },
  act(c, shift) { const p = KEYS[c]; if (p) return Game.punch(p[0], p[1], shift); if (c === 'KeyQ' || c === 'ArrowLeft') Game.dodge('L'); else if (c === 'KeyE' || c === 'ArrowRight') Game.dodge('R'); else if (c === 'KeyC' || c === 'ArrowDown') Game.dodge('D'); else if (c === 'KeyL' || c === 'KeyF') Game.special(); },
  poll() {
    const D = this.down, h = (...a) => a.some(k => D.has(k)); let mx = (h('KeyD') ? 1 : 0) - (h('KeyA') ? 1 : 0), mz = (h('KeyW', 'ArrowUp') ? 1 : 0) - (h('KeyS') ? 1 : 0), block = h('Space', 'TBlock');
    const d = this.drag; if (d) { if (Math.abs(d.dy) > 18) mz = d.dy < 0 ? 1 : -1; if (Math.abs(d.dx) > 24) mx = Math.sign(d.dx) * .8; } else if (this.touch && !mz && Game.F && !D.has('GP')) { const q = Game.F.dist; mz = q > 1.55 ? 1 : q < 1.15 ? -.6 : 0; }
    // gamepad
    const g = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (g) { const B = i => g.buttons[i] && g.buttons[i].pressed, was = this.gb || [], hit = i => B(i) && !was[i], live = Game.live(); const lx = g.axes[0] || 0, ly = g.axes[1] || 0, rx = g.axes[2] || 0, ry = g.axes[3] || 0;
      if (live) { if (Math.abs(lx) > .25) mx = lx; if (Math.abs(ly) > .25) mz = -ly; if (B(5)) block = true; const body = B(4); [[2, 0, 'S'], [3, 1, 'S'], [6, 0, 'H'], [7, 1, 'H'], [0, 0, 'U'], [1, 1, 'U']].forEach(([i, hd, t]) => hit(i) && Game.punch(hd, t, body)); if (hit(14)) Game.dodge('L'); if (hit(15)) Game.dodge('R'); if (hit(13)) Game.dodge('D'); if (hit(11) || hit(10)) Game.special(); const f = Math.hypot(rx, ry) > .65; if (f && !this.fl) Game.dodge(Math.abs(rx) > Math.abs(ry) ? rx < 0 ? 'L' : 'R' : ry > 0 ? 'D' : 'D'); this.fl = f; } else { const v = (hit(13) || hit(15) ? 1 : 0) - (hit(12) || hit(14) ? 1 : 0); if (v) UI.focus(v); if (hit(0)) { Snd.init(); if (UI.cur) document.activeElement && document.activeElement.click(); else Game.skip(); } }
      if (hit(9)) Game.esc(); this.gb = g.buttons.map(b => b.pressed); }
    return { mx, mz, block };
  }
};

const SAY = {
  hit: ['Clean shot!', 'That one landed flush.', 'Good work inside.', 'Right on the button!', 'You could hear that in the car park.'], body: ['To the ribs!', 'Investment in the body.', 'That steals the legs.'], counter: ['Beautiful counter!', 'Made them miss, made them pay!', 'Walked right onto it!'],
  took: ['Ooh, that got through.', 'Hands up! Hands up!', 'You don\u2019t want many of those.', 'That one moved your head.'], slip: ['Gone! Nothing there but air.', 'Silky head movement.', 'Read it like a bus timetable.'], kd: ['DOWN! They\u2019re down!', 'The floor came up to say hello!'], me: ['You\u2019re on the canvas! Get up!', 'Clear your head. Beat the count!'], gassed: ['Breathe! You\u2019re punching on empty.', 'Arms like wet rope. Back off a second.']
};

const Game = {
  F: null, state: 'menu', hold: 0, slow: 1, slowT: 0, paused: false, last: 0,
  boot() {
    View.init($('#view')); this.settings(); Input.init(); Input.init = null; addEventListener('pointerdown', () => { Snd.init(); }, true); addEventListener('keydown', () => Snd.init(), true); this.last = performance.now(); requestAnimationFrame(t => this.loop(t));
  },
  settings() { const s = Save.s.set; if (View.look !== s.look) { View.look = s.look; View.resize(); } Lights.set(s.lights); View.reduce = s.reduce; View.showTells = s.tells && !(this.F && this.F.R.dark); Snd.vol.sfx = s.sfx; Snd.vol.music = s.music; Snd.setVol(); },
  live() { return !Mini.on && this.F && !this.paused && !UI.cur && ['fight', 'down', 'rise'].includes(this.F.phase); },

  /* ---- menu stage: one boxer, shadowboxing ---- */
  stage(spec, where, venue) {
    this.F = null; this.drill = null; $('#task').hidden = true; this.state = 'menu'; $('#hud').hidden = true; $('#pad').hidden = true; if (venue != null) View.arena.build(venue); else if (View.arena.i == null) View.arena.build(4);
    const key = JSON.stringify([spec.look, spec.style, spec.stance, spec.name]); if (this.stageKey !== key || !View.hero) { View.clear(); View.hero = View.actor(spec); this.stageKey = key; } const b = View.hero; b.group.position.set(0, 0, this.stZ = innerWidth / innerHeight < .95 ? -1.9 : -.9); b.group.rotation.set(0, 0, 0); b.fall = 0; b.fallT = null; b.guard = b.style.guard; b.update(.01, true); this.sb = { t: .8, q: [] }; View.fx.hurt = View.fx.gray = View.fx.focus = 0; View.fx.darkT = 0; Object.values(View.bursts).forEach(s => s.visible = false); View.glint.visible = false; View.guardPiece.visible = false; if (View.arms) View.arms.forEach(a => a.visible = false);
    this.where = where; View.cine = dt => { const a = innerWidth / innerHeight, t = View.t, c = View.cam, W = this.where; let to, at; const tall = a < .95; if (W === 'face') { to = [.55, 1.62, 2.1]; at = tall ? [0, .98, 0] : [-.42 * Math.min(1.5, a), 1.42, 0]; if (tall) to = [.3, 1.65, 1.55]; } else if (W === 'body') { to = [.7, 1.5, 3.7]; at = tall ? [0, -.15, 0] : [-.62 * Math.min(1.7, a), 1.08, 0]; if (tall) to = [.4, 1.5, 3.5]; } else { to = [Math.sin(t * .1) * .5 + .4, 1.25, 3.15]; at = tall ? [0, .72, 0] : [-.56 * Math.min(1.8, a), 1.24, 0]; if (tall) to = [.35, 1.45, 3.3]; }
      const k = this.camSnap ? 1 : 1 - Math.exp(-dt * 4); this.camSnap = false; to[2] += this.stZ; at[2] += this.stZ; this.cp = this.cp || V(...to); this.ca = this.ca || V(...at); this.cp.lerp(View.tmp[0].set(...to), k); this.ca.lerp(View.tmp[0].set(...at), k); c.position.copy(this.cp); c.lookAt(this.ca); };
  },
  stepStage(dt) {
    const b = View.hero; if (!b) return; const s = this.sb; s.t -= dt; if (s.a) { s.a.t += dt; const a = s.a, T = .16, H = .13, R = .26, ph = a.t < T ? ['tell', a.t / T] : a.t < T + H ? ['hit', (a.t - T) / H] : ['rec', (a.t - T - H) / R]; if (ph[1] >= 1 && ph[0] === 'rec') { s.a = null; b.act = null; } else { if (ph[0] === 'hit' && !a.w) { a.w = 1; } b.act = { ...a, phase: ph[0], u: ph[0] === 'hit' ? ph[1] ** 2 * (3 - 2 * ph[1]) : ph[1] }; } }
    if (!s.a && s.q.length) { const p = parse(b.spec, s.q.shift()); s.a = { ...p, t: 0, aim: V(p.hand ? -.03 : .03, p.body ? 1.2 : 1.55, .78 + this.stZ) }; } else if (!s.a && s.t <= 0 && this.where !== 'face') { s.q = [...pick(b.style.ai)]; s.t = 1.6 + Math.random() * 2.2; } b.setFace(s.a ? 'mad' : 'calm', 0); b.update(dt, false, null);
  },

  /* ---- set up a bout ---- */
  async prepare(cfg) { // cfg: me, opp, venue, rounds, len, diff, mode
    this.cfg = cfg; this.stageKey = null; await new Promise(r => setTimeout(r, 30)); View.clear(); View.arena.build(cfg.venue); View.makeArms(cfg.me); await new Promise(r => setTimeout(r, 10)); View.opp = View.actor(cfg.opp, { cell: .0115 }); await new Promise(r => setTimeout(r, 10)); View.hero = View.actor(cfg.me); await new Promise(r => setTimeout(r, 10)); View.ref = View.makeRef(); View.opp.fall = 0; if (cfg.opp.look.boss) View.arena.key.intensity *= .8;
    this.camSnap = true; View.cine = dt => { const a = View.t * .16; View.cam.position.set(Math.sin(a) * 4.6, 2.1, Math.cos(a) * 4.6); View.cam.lookAt(0, .95, 0); }; this.corners();
  },
  corners() { const o = View.opp, h = View.hero, r = View.ref; h.group.visible = o.group.visible = r.group.visible = true; h.group.position.set(1.5, 0, 1.5); h.group.rotation.y = Math.PI * 1.25; o.group.position.set(-1.5, 0, -1.5); o.group.rotation.y = Math.PI * .25; r.group.position.set(-1, 0, 1); r.group.rotation.y = Math.PI * .75; for (const b of [o, h, r]) { b.fall = 0; b.fallT = null; b.act = null; b.setFace('calm', b.dmgL); b.update(.01, true); } },
  begin() {
    const c = this.cfg, d = DIFFS[c.diff || 'normal'], e = c.edge ? tierEdge(c.opp.tier) : { dmgK: 1, tookK: 1 }; const a = new Fighter(c.me, { human: 1 }), b = new Fighter(c.opp, { dmgK: e.dmgK * d.dmg, tookK: e.tookK * d.out }); if (c.hp) a.hp = a.maxHp * c.hp;
    const F = this.F = new Fight(a, b, { rounds: c.rounds, len: c.len || 60, practice: c.practice, rules: c.rules, emit: (n, x) => this.on(n, x) }); this.me = a; this.foe = b; this.brain = new Brain(b, F, d); this.state = 'intro'; this.oppMood0(); Input.down.clear(); this.camSnap = true; this.hudInit(); UI.close(); this.stat = { sig: 0, named: 0 }; this.song = c.final || c.mode === 'career' && c.opp.tier >= 4 ? 'final' : 'fight'; Snd.play(!c.practice && c.me.walk || this.song); if (c.mode === 'career') a.hype = Math.min(60, Life.mod(Career.me, 'hype')); Snd.heat = .2; View.fx.darkT = F.R.dark ? .5 : 0; View.showTells = Save.s.set.tells && !F.R.dark; View.fx.gray = 0; this.say(''); if (c.practice) { this.startRound(); return; }
    // ring walk
    let t = 0; const N = $('#walk'); N.hidden = false; const card = (s, tag) => { N.innerHTML = `<small>${esc(tag)}</small><b>${esc(s.name)}</b>${s.nick ? `<i>\u201c${esc(s.nick)}\u201d</i>` : ''}`; N.style.animation = 'none'; N.offsetWidth; N.style.animation = ''; }; View.arena.excite = .8; Snd.cheer(.6);
    let stage = 0; this.introEnd = () => { N.hidden = true; this.introEnd = null; this.startRound(); };
    View.cine = dt => { t += dt; const cam = View.cam; if (t < 2.7) { if (!stage) { stage = 1; card(c.opp, `From ${c.opp.from}`); View.opp.guard = 'open'; View.opp.setFace(c.opp.line === '\u2026' ? 'calm' : 'grin', 0); } const k = t / 2.7; cam.position.set(-1.5 + .9 + k * .5, 1.5 + k * .12, -1.5 + 1.35 - k * .2); cam.lookAt(-1.5 + .12, 1.45, -1.5); } else if (t < 5.2) { if (stage < 2) { stage = 2; card(c.me, 'And in the red corner'); Snd.cheer(.9); View.hero.guard = 'win'; } const k = (t - 2.7) / 2.5; cam.position.set(1.5 - 1.5 + k * .4, 1.25 + k * .3, 1.5 - 1.3); cam.lookAt(1.5 - .1, 1.45, 1.5); } else if (t < 6.4) { if (stage < 3) { stage = 3; N.hidden = true; } const k = (t - 5.2) / 1.2; cam.position.set(3.4 - k * 2, 3.4 - k * 1.4, 3.6 - k * 1.7); cam.lookAt(0, .9, 0); } else if (this.introEnd) this.introEnd(); };
  },
  oppMood0() { View.oppMood = null; View.oppPose = null; },
  skip() { if (this.introEnd) this.introEnd(); else if (this.outroEnd) this.outroEnd(); },
  startRound() {
    const F = this.F; this.state = 'fight'; Snd.play(this.song); View.cine = null; View.hero.group.visible = false; View.opp.group.visible = View.ref.group.visible = true; View.yaw = View.oppYaw = undefined; View.floor = 0; View.opp.fall = 0; View.opp.fallT = null; View.opp.act = null; F.start(); this.brain.tell = this.foe.tellK * (this.me.studied ? 1.22 : 1) * (this.cfg.mode === 'career' ? 1 + .07 * (Career.me.team.scout || 0) : 1); View.stepCam(0, F, this.me); View.opp.group.position.set(this.foe.x, 0, this.foe.z); View.opp.update(.01, true); $('#hud').hidden = false; $('#pad').hidden = false; if (!this.cfg.practice) { this.shout('Round ' + F.round, F.round === F.o.rounds ? 'Final round' : '', 'rnd'); View.arena.excite = .7; } Snd.muffle(false);
  },

  /* ---- player verbs ---- */
  punch(h, t, body) { const F = this.F; if (!this.live()) return; if (F.phase === 'down') { if (this.me.down && this.lastMash !== h) { this.lastMash = h; F.mash(); Snd.osc('sine', 90, 60, .08, .3); View.shake += .15; } return; } F.punch(this.me, h, t, body); },
  dodge(d) { if (this.live() && this.F.phase === 'fight') this.F.dodgeTo(this.me, d); },
  special() { if (this.live() && this.F.phase === 'fight') { if (this.me.hype < 100) { this.flash('#sig', 'no'); return; } this.F.fireSpecial(this.me); } },
  esc(only) { if (this.introEnd || this.outroEnd) { if (!only) this.skip(); return; } if (this.paused) { if (!only) this.resume(); return; } if (this.F && ['fight', 'down', 'rise'].includes(this.F.phase) && !UI.cur) { this.paused = true; Snd.muffle(true); UI.pause(); } else if (!only) UI.back(); },
  resume() { this.paused = false; Snd.muffle(false); UI.close(); this.last = performance.now(); },
  quit() { this.paused = false; this.drill = null; View.oppPose = null; $('#task').hidden = true; this.F = null; View.fx.darkT = 0; View.showTells = Save.s.set.tells; Snd.muffle(false); $('#walk').hidden = true; $('#count').hidden = true; $('#hud').hidden = $('#pad').hidden = true; this.introEnd = this.outroEnd = null; },

  /* ---- events ---- */
  stop(t) { this.hold = Math.max(this.hold, t); }, slowmo(k, t) { this.slow = k; this.slowT = t; },
  on(n, x) {
    const me = this.me, foe = this.foe, A = View.arena, mine = x.c === me, b = View.opp; if (this.drill) this.drill.on(n, x);
    switch (n) {
      case 'bell': Snd.bell(x.round === 1 ? 1 : 1); break;
      case 'throw': Snd.whoosh(x.act.lead ? .3 : .8); if (mine) { const s = x.act.hand ? 1 : -1; View.impulse(x.act.body ? -.25 : x.act.type === 'U' ? .25 : 0, 0, 0, 0); if (this.cfg.practice !== 1 && x.act.type === 'H') View.impulse(0, s * .35, 0, 0); } break;
      case 'hit': {
        const a = x.act, w = clamp(x.dmg / (x.d.maxHp * .1)), T = View.tmp[0]; Snd.hit(.25 + w * .75, a.body); A.excite = Math.min(1, A.excite + .06 + w * .28);
        if (mine) {
          const s = a.hand ? 1 : -1; T.copy(a.body ? b.chestW : b.headW); const n = View.tmp[1].subVectors(View.cam.position, T).normalize(); T.addScaledVector(n, .16); View.burst(T, .22 + w * .5, x.counter || x.heavy); const dir = View.tmp[2].set(-Math.cos(View.yaw) * s * (a.type === 'H' ? 1.4 : .2), a.type === 'U' ? 1 : .15, Math.sin(View.yaw) * s * (a.type === 'H' ? 1.4 : .2)).addScaledVector(n, -.7); View.spray(T, dir, 5 + w * 16, 1.6 + w * 1.6, '#d8f0f2', .018);
          const p = 4 + w * 13; if (a.body) { b.kick('pitch', p * .55); b.kick('py', p * .22); b.kick('hp', p * .3); b.kick('pz', -p * .08); } else if (a.type === 'S') { b.kick('hp', -p * 1.1); b.kick('pitch', -p * .4); b.kick('pz', -p * .12); b.kick('hy', -s * p * .35); } else if (a.type === 'H') { b.kick('hy', -s * p * 1.5); b.kick('hr', s * p * .55); b.kick('yaw', -s * p * .4); b.kick('px', -s * p * .06); } else { b.kick('hp', -p * 1.6); b.kick('pitch', -p * .55); b.kick('py', -p * .12); }
          if (w > .3) Lights.wave(T, .35 + w * .9, x.counter || x.heavy); b.flash = .5 + w * .5; this.stop(.025 + w * .075 + (x.counter ? .05 : 0)); View.shake += .15 + w * .5; View.fx.ab = Math.max(View.fx.ab, w * .6); if (x.counter) { View.fx.white = .35; View.fx.blur = .8; this.slowmo(.45, .28); }
          if (a.sp) this.stat.sig++; if (x.named) this.stat.named++; if (x.named) { this.call(x.named, 'combo'); Snd.clap(); } else if (x.counter) this.call(pick(['Counter!', 'Paid!', 'Right back!']), 'ctr'); else if (x.walked) this.call('Walked into it!', 'ctr'); if (x.combo > 1) this.combo(x.combo); if (Math.random() < .16 + w * .3) this.say(pick(SAY[x.counter ? 'counter' : a.body ? 'body' : 'hit'])); if (w > .75) Snd.ooh(.9);
        } else {
          const s = a.hand ? -1 : 1; View.impulse(a.body ? -2 - w * 2 : a.type === 'U' ? 4 + w * 6 : 1.5 + w * 3, a.type === 'H' ? s * (2 + w * 5) : 0, s * (1.2 + w * 4) * (a.type === 'H' ? 1.4 : .6), 1.2 + w * 2.2); View.shake += .5 + w * 1.4; View.fx.hurt = Math.min(1, View.fx.hurt + .3 + w * .6); View.fx.ab = .5 + w; this.stop(.03 + w * .07); View.spray(View.tmp[3].copy(View.cam.position).addScaledVector(View.cam.getWorldDirection(View.tmp[1]), .4), View.tmp[2].set(0, .4, 0), 5 + w * 10, 1, '#d8f0f2', .01); if (navigator.vibrate) try { navigator.vibrate(20 + w * 60); } catch { } if (Math.random() < .2 + w * .3) this.say(pick(SAY.took)); if (x.walked) this.call('Ducked into it', 'bad');
        } this.flash(mine ? '#hf' : '#hm', 'hit'); break;
      }
      case 'block': Snd.block(); if (mine) { b.kick('pz', -.7); b.kick('pitch', -.8); View.shake += .1; const g = View.tmp[0]; b.gloveWorld(x.act.hand ? 0 : 1, g); View.spray(g, View.tmp[2].set(0, .3, 0), 3, .8, '#f2ead6', .012); if (!this.saidGuard || View.t - this.saidGuard > 6) { this.saidGuard = View.t; this.call('Blocked', 'dim'); } } else { View.impulse(-.6, 0, (Math.random() - .5) * 1.5, .8); View.shake += .4; } break;
      case 'parry': Snd.parry(); if (!mine) { this.call('Parry! Counter now', 'ctr'); b.kick('pitch', -5); b.kick('yaw', 5); View.fx.white = .25; this.slowmo(.5, .3); } break;
      case 'miss': if (!mine && x.why === 'short') this.say(''); if (mine && x.why === 'short') this.call('Out of range', 'dim'); break;
      case 'slip': if (mine) { Snd.slip(); } else if (x.perfect) { Snd.slip(); View.fx.blur = 1; View.fx.focus = 1; this.slowmo(.32, .42); this.call('Perfect! Counter now', 'ctr'); if (Math.random() < .4) this.say(pick(SAY.slip)); } else this.call('Slipped', 'dim'); break;
      case 'gbreak': this.call(mine ? 'Guard broken!' : 'Your guard broke!', mine ? 'ctr' : 'bad'); Snd.osc('sawtooth', 320, 60, .3, .3); break;
      case 'rocked': A.excite = 1; Snd.ooh(1.2); if (x.d === foe) { this.call('Rocked! Finish it', 'ctr'); this.slowmo(.4, .5); View.fx.blur = 1; } else { this.call('You\u2019re hurt! Hold on', 'bad'); View.fx.hurt = 1; View.fx.gray = .7; } break;
      case 'grit': if (x.c === foe) this.call('Firing back! Hands up', 'bad'); break;
      case 'ready': if (x.c === me) { Snd.ready(); this.call(STYLES[me.spec.style].special.name + ' ready', 'combo'); } break;
      case 'special': Snd.special(); View.fx.white = .4; View.fx.blur = 1; if (x.c === me) { this.shout(x.s.name, '', 'sp'); this.slowmo(.5, .35); A.excite = 1; } else { this.shout(x.s.name, 'Defend yourself!', 'bad'); this.slowmo(.6, .4); } break;
      case 'gassed': if (x.c === me && (!this.gt || View.t - this.gt > 4)) { this.gt = View.t; this.call('Gassed out', 'bad'); this.say(pick(SAY.gassed)); this.flash('#sm', 'no'); } break;
      case 'rule': if (!this.rl || View.t - this.rl > 1.5) { this.rl = View.t; this.call(x.t, 'bad'); } break;
      case 'ten': Snd.clap(); Snd.clap(); this.say('Ten seconds!'); break;
      case 'kd': A.excite = 1; Snd.cheer(1.3); Snd.ooh(1.4); Snd.muffle(x.d === me); this.stop(.16); this.slowmo(.22, 1.25); View.fx.white = .8; View.fx.blur = 1.4; if (x.d === foe) { View.fall(b, -1); b.kick('pitch', -9); b.kick('hp', -16); this.shout('Down!', '', 'sp'); this.say(pick(SAY.kd)); const g = View.guardPiece; g.visible = true; g.position.copy(b.headW); g.userData.v = V((Math.random() - .5) * 2, 2.4, -.6); A.bumpRope(foe.x, foe.z, 2); } else { View.fx.hurt = 1; View.impulse(5, 0, 5, 3); this.lastMash = -1; this.say(pick(SAY.me)); View.fx.gray = .85; } break;
      case 'count': $('#count').hidden = false; $('#cn').textContent = x.n; this.flash('#count', 'pop'); Snd.count(x.n); if (x.d === me) Snd.heart(); break;
      case 'rise': $('#count').hidden = true; Snd.muffle(false); if (x.d === foe) { b.fallT = 0; this.say(`Up at ${x.count}. The referee takes a look\u2026`); } else { this.shout('You\u2019re up!', 'Keep your hands high'); View.fx.gray = .2; Snd.cheer(1); } break;
      case 'box': this.shout('Box!', '', 'rnd'); break;
      case 'bellEnd': Snd.bell(3); Snd.muffle(true); $('#count').hidden = true; setTimeout(() => { if (this.F && this.F.phase === 'corner') this.corner(); }, 1300); this.say('And there\u2019s the bell.'); break;
      case 'over': this.finish(x); break;
    }
  },
  corner() { $('#hud').hidden = $('#pad').hidden = true; this.corners(); const h = View.hero; h.guard = 'rest'; View.opp.guard = 'rest'; View.fx.hurt = 0; View.fx.gray = 0; View.cine = () => { const a = .4 + View.t * .05; View.cam.position.set(Math.sin(a) * 2.6, 1.75, Math.cos(a) * 2.6); View.cam.lookAt(-.5, 1.05, -.4); }; View.glint.visible = false; UI.corner(this.F); },
  nextRound(choice) { this.F.rest(choice); UI.close(); this.startRound(); },
  finish(x) {
    const F = this.F, won = x.w === this.me, ko = /KO/.test(x.how); $('#count').hidden = true; Snd.muffle(false); View.glint.visible = false; Snd.bell(3); if (won) { Snd.cheer(1.6); View.arena.excite = 1; } else Snd.ooh(1);
    if (ko) { this.shout(x.how === 'TKO' ? 'T.K.O.' : 'K.O.!', won ? pick(['Goodnight!', 'Turn the lights off!', 'That\u2019s all, folks!']) : 'Counted out', won ? 'sp' : 'bad'); }
    let t = 0; const b = View.opp, h = View.hero, r = View.ref, wait = ko ? 1.9 : 1.2; this.outroEnd = null; this.state = 'outro'; const over = () => { if (!this.outroEnd) return; this.outroEnd = null; $('#walk').hidden = true; UI.result(F, x); }; let set = false; const keep = !View.cine && ko;
    this.after = dt => { t += dt; if (t > wait && !set) { set = true; $('#hud').hidden = $('#pad').hidden = true; View.fx.hurt = View.fx.gray = 0; h.group.visible = true; const win = won ? h : x.w ? b : null, lose = won ? b : h; h.fall = b.fall = 0; h.fallT = b.fallT = null; b.act = h.act = null; View.oppYaw = undefined; h.group.position.set(-.42, 0, 0); b.group.position.set(.62, 0, -.1); r.group.position.set(.12, 0, -.35); if (win === b) { h.group.position.set(-.75, 0, -.25); b.group.position.set(.35, 0, .1); r.group.position.set(-.18, 0, -.3); } if (ko) { lose.group.position.set(won ? .7 : -.6, 0, -1.7); lose.fall = 1; lose.fallDir = -1; }
        for (const q of [h, b, r]) { q.group.rotation.y = 0; q.guard = q === win ? 'win' : 'rest'; q.setFace(q === win ? 'grin' : q === r ? 'calm' : ko ? 'ko' : 'hurt', q.dmgL); q.update(.01, true); } this.outroEnd = over; if (won && ko && this.cfg.me.ko) Life.koFx(this.cfg.me.ko); if (won) { Snd.fanfare(); for (let i = 0; i < 6; i++) setTimeout(() => View.spray(V((Math.random() - .5) * 3, 3.2, (Math.random() - .5) * 2), V(0, .2, 0), 20, 1.4, pick(['#f5c62e', '#d92f20', '#f2ead6', '#1f8f96']), .035), i * 260); } if (!ko) { const N = $('#walk'); N.hidden = false; N.innerHTML = `<small>${esc(x.how)}</small><b>${x.w ? esc(x.w.name) : 'A draw'}</b><i>${F.judges.map(j => j.a + '\u2013' + j.b).join(' \u00b7 ')}</i>`; }
        View.cine = d => { const k = Math.min(1, (t - wait) / 5); View.cam.position.set(.7 - k * .7, 1.2 + k * .2, (innerWidth < innerHeight ? 2.6 : 2) + k * .55); View.cam.lookAt(0, 1.25, 0); }; }
      if (set) { for (const q of [h, b, r]) q.update(dt); if (t > wait + 3.6) this.outroEnd && this.outroEnd(); } else { View.stepFall(b, dt); View.poseFoe(b, this.foe, dt); if (this.me.down) View.stepCam(dt, F, this.me); else View.stepCam(dt, F, this.me); View.stepArms(dt, this.me, b); } };
  },

  /* ---- HUD ---- */
  hudInit() {
    const c = this.cfg; $('#nm').textContent = c.me.name; $('#nf').textContent = c.opp.name; $('#rd').textContent = c.practice ? 'Training' : `Round 1 of ${c.rounds}`; $('#cn').textContent = ''; $('#count').hidden = true; $('#call').textContent = ''; $('#cmb').textContent = ''; this.gh = { m: 1, f: 1 }; const l = View.south ? 1 : 0; for (const [q, n] of [['0S', l ? 'Cross' : 'Jab'], ['1S', l ? 'Jab' : 'Cross']]) $(`#pad [data-a="${q}"]`).textContent = n; $('#sig b').textContent = STYLES[c.me.style].special.name; $('#legend').hidden = Save.s.fights > 2 && !c.practice; this.hc = {};
  },
  setv(k, v, fn) { if (this.hc[k] !== v) { this.hc[k] = v; fn(v); } },
  hud(dt) {
    const F = this.F, me = this.me, f = this.foe; const w = (id, v) => this.setv(id, Math.round(v * 500) / 500, x => { $(id).style.transform = `scaleX(${x})`; }); const m = Math.max(0, me.hp / me.maxHp), o = Math.max(0, f.hp / f.maxHp); this.gh.m += (m - this.gh.m) * Math.min(1, dt * (me.flinch > 0 ? .4 : 2.4)); this.gh.f += (o - this.gh.f) * Math.min(1, dt * (f.flinch > 0 ? .4 : 2.4));
    w('#hm i', m); w('#hm u', Math.max(m, this.gh.m)); w('#hf i', o); w('#hf u', Math.max(o, this.gh.f)); w('#sm i', me.st / me.stFull); w('#sm u', me.stCap / me.stFull); w('#sf i', f.st / f.stFull); w('#sf u', f.stCap / f.stFull); w('#sig i', me.hype / 100); this.setv('sig', me.hype >= 100, v => { $('#sig').classList.toggle('full', v); $('#pad [data-a="sp"]').classList.toggle('full', v); });
    this.setv('low', m < .3, v => $('#hm').classList.toggle('low', v)); this.setv('cl', F.practice ? '' : Math.ceil(F.clock), v => { $('#clk').textContent = v === '' ? '\u2013' : `${v / 60 | 0}:${String(v % 60).padStart(2, '0')}`; $('#clk').classList.toggle('late', v !== '' && v <= 10); }); this.setv('rd', F.round, v => { if (!F.practice) $('#rd').textContent = `Round ${v} of ${F.o.rounds}`; });
    const a = f.act, tell = View.showTells && a && a.t < 0 && !a.feint && F.phase === 'fight', cue = tell ? (a.body ? (a.type === 'H' ? 'block' : 'slip') : a.type === 'S' ? 'slip' : a.type === 'H' ? 'duck' : 'slip') : me.ctr > 0 || me.read > 0 ? 'punch' : ''; this.setv('cue', cue, v => { const e = $('#cue'); e.className = v; e.textContent = { slip: 'Slip', duck: 'Duck', block: 'Block', punch: 'Counter!' }[v] || ''; });
    const g = !View.showTells || F.phase !== 'fight' ? '' : f.stun > 0 ? 'Wide open!' : a || f.dodge ? '' : f.guard === 'high' ? 'Guard high: go to the body' : f.guard === 'body' ? 'Guard low: go to the head' : 'Open'; this.setv('grd', g, v => { $('#grd').textContent = v; $('#grd').className = /open/i.test(v) ? 'hot' : ''; });
    if (me.down && F.down) { this.setv('mash', Math.round(clamp(F.down.prog) * 100), v => { $('#mash i').style.transform = `scaleX(${v / 100})`; }); } this.setv('md', !!(me.down && F.down && !F.down.tko), v => { $('#mash').hidden = !v; }); if (this.cT > 0 && (this.cT -= dt) <= 0) $('#call').textContent = ''; if (this.bT > 0 && (this.bT -= dt) <= 0) $('#cmb').textContent = ''; if (this.sT > 0 && (this.sT -= dt) <= 0) this.say('');
  },
  flash(q, c) { const e = $(q); e.classList.remove(c); e.offsetWidth; e.classList.add(c); }, call(t, c) { const e = $('#call'); e.textContent = t; e.className = c; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; this.cT = c === 'dim' ? .5 : .95; }, combo(n) { const e = $('#cmb'); e.textContent = n + ' hits'; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; this.bT = 1; }, say(t) { $('#say').textContent = t; this.sT = t ? 2.8 : 0; }, shout(t, s, c = '') { const e = $('#shout'); e.innerHTML = `<b>${esc(t)}</b>${s ? `<i>${esc(s)}</i>` : ''}`; e.className = c; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; },

  /* ---- loop ---- */
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); let dt = Math.min(.05, (now - this.last) / 1000); this.last = now; if (dt <= 0 || document.hidden) return; try { this.step(dt); } catch (e) { if (!this.err) { this.err = 1; console.error(e); } }
  },
  step(dt) {
    if (Mini.on) { Mini.step(dt); return; } const inp = Input.poll(); if (this.paused) { View.render(0); return; } const real = dt; if (this.slowT > 0) { this.slowT -= dt; dt *= this.slow; } if (this.hold > 0) { this.hold -= real; dt *= .04; } const F = this.F, me = this.me;
    if (!F) { if (this.state === 'menu') this.stepStage(dt); else for (const a of View.actors) a.update(dt); } else if (this.state === 'intro' || F.phase === 'corner' && View.cine) { for (const a of View.actors) a.update(dt); } else if (this.state === 'outro') { this.after(dt); }
    else {
      if (F.phase === 'fight') { me.mx = inp.mx; me.mz = inp.mz; if (inp.block !== me.block) F.setBlock(me, inp.block); } if (this.drill) this.drill.update(dt); F.update(dt); if (!this.F) return; const b = View.opp, f = this.foe; View.stepFall(b, dt); View.poseFoe(b, f, dt); View.stepCam(dt, F, me); this.cam2 = 1; View.cam.updateMatrixWorld(); View.stepArms(dt, me, b);
      const r = View.ref; if (r) { const mx = (me.x + f.x) / 2, mz = (me.z + f.z) / 2, dx = f.x - me.x, dz = f.z - me.z, L = Math.hypot(dx, dz), cnt = F.phase === 'down'; let tx = mx + dz / L * 1.55 + dx / L * .5, tz = mz - dx / L * 1.55 + dz / L * .5; if (cnt) { const q = F.down.d; const s = q === me ? .55 : .75; tx = q.x + dz / L * s + (q === me ? dx / L * .9 : 0); tz = q.z - dx / L * s + (q === me ? dz / L * .9 : 0); } tx = clamp(tx, -2.7, 2.7); tz = clamp(tz, -2.7, 2.7); const p = r.group.position, k = Math.min(1, dt * (cnt ? 3 : 1.6)); p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; r.group.rotation.y = Math.atan2((cnt ? F.down.d.x : mx) - p.x, (cnt ? F.down.d.z : mz) - p.z); r.guard = cnt && (F.down.t % 1.02) < .4 ? 'open' : 'rest'; r.update(dt); }
      if (f.ropes && f.flinch > 0) View.arena.bumpRope(f.x, f.z, .12); if (me.ropes && me.flinch > 0) View.arena.bumpRope(me.x, me.z, .12);
      const lo = me.hp / me.maxHp; View.fx.hurt += ((lo < .3 ? .32 + Math.sin(View.t * 5) * .08 : 0) - View.fx.hurt) * Math.min(1, real * 2.6); View.fx.gray += ((me.down ? .8 : me.stun > 0 ? .6 : 0) - View.fx.gray) * Math.min(1, real * 3); View.fx.focus += ((me.ctr > 0 || me.read > 0 ? .9 : 0) - View.fx.focus) * Math.min(1, real * 5); Snd.heat += ((F.clock < 15 || lo < .35 || f.hp < f.maxHp * .35 ? 1 : .4) - Snd.heat) * real; Snd.crowd(View.arena.v.wall === 'brick' ? .12 : .25 + View.arena.excite * .8); this.hud(real);
    }
    if (View.cine && (!F || this.state !== 'fight' || F.phase === 'corner')) View.cine(dt); if (!F) Snd.crowd(.12); View.render(real);
  }
};

/* ---- drills and the first lesson: same engine, scripted partner ---- */
GUARDS.mitts = { g: [.24, .2, .36, -.24, .2, .36], yaw: 0, crouch: .04, pitch: 0, flare: [.5, .5] };
const PN = { S: 'straight', H: 'hook', U: 'uppercut' }, keyOf = (h, t) => Object.entries(KEYS).find(([, v]) => v[0] === h && v[1] === t)[0].slice(3);
class Drill {
  constructor(kind) { this.kind = kind; this.t = 0; this.score = 0; this.streak = 0; this.len = kind === 'lesson' ? 1e9 : 32; this.n = 0; this.wait = 1.2; const b = Game.brain; b.mode = 'mitts'; this.card = $('#task'); this.card.hidden = false; if (kind === 'mitts') { View.oppPose = 'mitts'; this.next(); } if (kind === 'lesson') this.step(0); this.show(); }
  show() { if (this.kind === 'lesson') return; const txt = { mitts: 'Hit what Walt calls', slip: 'Make Walt miss: slip straights, duck hooks', guard: 'Hit whatever Walt leaves open' }[this.kind]; this.card.innerHTML = `<b>${this.kind === 'mitts' && this.want ? esc((this.want.h ? 'Right ' : 'Left ') + PN[this.want.t] + (this.want.b ? ' to the body' : '')) + (Input.touch ? '' : ` <kbd>${this.want.b ? 'Shift + ' : ''}${keyOf(this.want.h, this.want.t)}</kbd>`) : txt}</b><span>${this.kind === 'mitts' ? txt + ' \u00b7 ' : ''}Score ${this.score} \u00b7 ${Math.max(0, Math.ceil(this.len - this.t))}s</span>`; }
  next() { this.want = { h: Math.random() * 2 | 0, t: 'SSHHU'[Math.random() * 5 | 0], b: Math.random() < .22 && this.score > 5 }; this.wt = 0; this.show(); }
  throwAt(code, tell) { const F = Game.F, c = Game.foe; if (c.act || c.flinch > 0) return false; const p = parse(c, code); return F.punch(c, p.hand, p.type, p.body, { tell }); }
  update(dt) {
    const F = Game.F, me = Game.me, c = Game.foe; if (F.phase !== 'fight') return; me.hp = Math.max(me.hp, me.maxHp * .6); c.hp = c.maxHp; this.t += dt; this.wait -= dt; const far = F.dist - 1.42; c.mz = far > .15 ? 1 : far < -.25 ? -.6 : 0; if (this.kind === 'lesson') return this.lesson(dt);
    const s = Math.ceil(this.t); if (s !== this.ls) { this.ls = s; this.show(); } if (this.t >= this.len) { this.end(); return; } if (this.kind === 'mitts') { c.guard = 'open'; this.wt += dt; me.st = Math.max(me.st, 30); } if (this.kind === 'slip' && this.wait <= 0) { const h = clamp(this.t / this.len); if (this.throwAt(pick(['lS', 'rS', 'lH', 'rH', 'lU', 'rU']), lerp(.62, .34, h))) this.wait = lerp(1.35, .85, h); } if (this.kind === 'guard') { me.st = Math.max(me.st, 14); if (this.wait <= 0) { c.guard = c.guard === 'high' ? 'body' : 'high'; this.wait = 1.1 + Math.random() * 1.3; } }
  }
  on(n, x) {
    const mine = x.c === Game.me; if (this.kind === 'mitts' && n === 'throw' && mine) { const a = x.act, w = this.want; if (a.hand === w.h && a.type === w.t && a.body === w.b) { this.streak++; const q = this.wt < .75 ? 3 : this.wt < 1.2 ? 2 : 1; this.score += q; Game.call(['', 'Slow', 'Good', 'Sharp!'][q], q === 3 ? 'ctr' : 'dim'); this.next(); } else { this.streak = 0; this.score = Math.max(0, this.score - 1); Game.call('Wrong punch', 'bad'); } }
    if (this.kind === 'slip' && !mine) { if (n === 'slip') this.score += x.perfect ? 3 : 2; if (n === 'parry') this.score += 2; if (n === 'hit') this.score = Math.max(0, this.score - 1); } if (this.kind === 'guard' && mine && n === 'hit') this.score += 1; if (this.kind === 'lesson') this.le(n, x);
  }
  end() { this.card.hidden = true; const top = { mitts: 62, slip: 52, guard: 44 }[this.kind], g = clamp(this.score / top); Game.drill = null; View.oppPose = null; Game.F.phase = 'over'; $('#hud').hidden = $('#pad').hidden = true; View.glint.visible = false; Snd.bell(2); UI.drillDone(this.kind, this.score, g); }
  /* lesson */
  step(i) {
    this.i = i; this.n = 0; const T = Input.touch, k = s => `<kbd>${s}</kbd>`; const S = this.steps = [
      ['Close the distance', T ? 'Drag up on the screen to step in, down to step out.' : `${k('W')} steps in, ${k('S')} steps out, ${k('A')} ${k('D')} circle.`, 1], ['Throw three jabs', T ? 'Tap Jab. It\u2019s fast, cheap and starts everything.' : `${k('J')} is your left straight. Fast, cheap, starts everything.`, 3], ['Now the rest: straight, hook, uppercut', T ? 'Left column is your left hand, right column is your right.' : `Left hand ${k('J')} ${k('U')} ${k('N')}. Right hand ${k('K')} ${k('I')} ${k('M')}. Land six.`, 6],
      ['His guard is high, so go to the body', T ? 'Tap Body, then punch. Land two.' : `Hold ${k('Shift')} with any punch. Land two.`, 2], ['Block two punches', T ? 'Hold Block. Tap it at the last moment to parry.' : `Hold ${k('Space')}. Tap it at the last moment to parry.`, 2], ['Slip two straights', T ? 'Use the slip buttons or flick sideways. Late is perfect.' : `${k('Q')} or ${k('E')}. The later you go, the better the counter.`, 2], ['Duck two hooks', T ? 'Tap Duck under the wide ones. Never duck an uppercut.' : `${k('C')} goes under the wide ones. Never duck an uppercut.`, 2],
      ['Slip, then counter', 'Make him miss, then punch while it says Counter.', 1], ['Signature punch', T ? 'The meter is full. Tap Signature.' : `The meter is full. Press ${k('L')}.`, 1]];
    if (i >= S.length) { this.card.hidden = true; Game.drill = null; Save.s.taught = true; Save.put(); Game.F.phase = 'over'; $('#hud').hidden = $('#pad').hidden = true; View.glint.visible = false; Snd.level(); UI.taught(); return; } if (i === 8) Game.me.hype = 100; this.draw(); this.wait = 1;
  }
  draw() { const s = this.steps[this.i]; this.card.innerHTML = `<b>${s[0]}</b><span>${s[1]}</span><em>${this.steps.map((_, i) => `<i class="${i < this.i ? 'd' : i === this.i ? 'n' : ''}"></i>`).join('')}</em>`; }
  tick() { if (this.gap) return; if (++this.n >= this.steps[this.i][2]) { Snd.ui('ok'); Game.call('Good!', 'ctr'); this.gap = 1; setTimeout(() => { this.gap = 0; if (Game.drill === this) this.step(this.i + 1); }, 700); } }
  lesson(dt) { const F = Game.F, c = Game.foe, me = Game.me, i = this.i; me.st = Math.max(me.st, 40); c.guard = i === 3 ? 'high' : 'open'; if (i === 0) { c.mz = 0; if (me.mz > 0 && (!Input.touch || Input.drag)) this.d0 = (this.d0 || 0) + dt; if (this.d0 > .35) this.tick(); } const thr = { 4: 'rS', 5: 'rS', 6: 'lH', 7: 'rS' }[i]; if (thr && this.wait <= 0 && !this.gap && this.throwAt(thr, .72)) this.wait = 2.1; }
  le(n, x) { const mine = x.c === Game.me, i = this.i; if (i === 1 && mine && n === 'throw' && x.act.lead && x.act.type === 'S') this.tick(); if (i === 2 && mine && n === 'hit') this.tick(); if (i === 3 && mine && n === 'hit' && x.act.body) this.tick(); if (i === 4 && !mine && (n === 'block' || n === 'parry')) this.tick(); if ((i === 5 || i === 6) && !mine && n === 'slip') this.tick(); if (i === 7 && mine && n === 'hit' && x.counter) this.tick(); if (i === 8 && n === 'special') this.tick(); }
}
