/* Every sound is synthesised: thuds, leather, bell, crowd, and a small step sequencer for the music. */
const Snd = {
  ctx: null, vol: { sfx: .9, music: .5 },
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const c = this.ctx, comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination); this.out = comp;
    this.sfx = c.createGain(); this.mus = c.createGain(); this.sfx.connect(comp); this.musF = c.createBiquadFilter(); this.musF.type = 'lowpass'; this.musF.frequency.value = 18000; this.mus.connect(this.musF); this.musF.connect(comp);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // arena echo
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = this.echo = c.createGain(); rg.gain.value = .32; this.rev.connect(rg); rg.connect(this.sfx);
    // crowd bed: two noise bands that swell
    this.bands = []; this.cr = [420, 1100].map((f, i) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; s.playbackRate.value = .7 + i * .2; this.bands.push(b); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.sfx); s.start(0, i); return g; });
    if (this.house) this.room(HOUSE.indexOf(this.house)); this.setVol(); this.tick();
  },
  setVol() { if (this.ctx) { this.sfx.gain.value = this.vol.sfx; this.mus.gain.value = this.vol.music * .55; } },
  crowd(level) { if (!this.ctx) return; level *= Math.sqrt((this.vol.crowd ?? .8) / .8); const t = this.ctx.currentTime; this.cr[0].gain.setTargetAtTime(level * .13, t, .5); this.cr[1].gain.setTargetAtTime(level * level * .09, t, .35); },
  osc(type, f0, f1, dur, g, o = {}) { const c = this.ctx; if (!c) return; const t = c.currentTime + (o.at || 0), s = c.createOscillator(), a = c.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (o.a || .003)); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(a); a.connect(o.to || this.sfx); if (o.rev) a.connect(this.rev); s.start(t); s.stop(t + dur + .02); },
  nz(type, f0, f1, q, dur, g, o = {}) { const c = this.ctx; if (!c) return; const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (o.a || .002)); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(a); a.connect(o.to || this.sfx); if (o.rev) a.connect(this.rev); s.start(t, Math.random()); s.stop(t + dur + .02); },
  hit(p, body) { // p 0..1 weight
    this.osc('sine', body ? 120 : 170 - p * 40, 42, .16 + p * .14, .55 + p * .5, { rev: 1 }); this.nz('lowpass', body ? 900 : 2600 + p * 1500, 180, .8, .09 + p * .07, .7 + p * .3, { rev: p > .5 }); if (!body) this.nz('bandpass', 3400, 1200, 1.2, .035, .5 + p * .3); if (p > .6) this.osc('triangle', 80, 30, .4, .6, { rev: 1 });
  },
  block() { this.nz('lowpass', 1300, 260, 1, .08, .55); this.osc('sine', 130, 70, .09, .35); },
  parry() { this.nz('bandpass', 2600, 900, 2, .07, .6); this.osc('triangle', 660, 990, .16, .16, { rev: 1 }); },
  whoosh(p = .5) { this.nz('bandpass', 700 + p * 300, 2100, 1.4, .13, .12 + p * .12, { a: .04 }); },
  slip() { this.nz('bandpass', 2400, 600, 2, .2, .2, { a: .03 }); this.osc('sine', 520, 1180, .18, .1, { rev: 1 }); },
  bell(n = 1) { for (let i = 0; i < n; i++) for (const [f, g, d] of [[830, .34, 1.7], [1264, .2, 1.3], [2093, .16, .9], [3370, .09, .5], [415, .12, 1.9]]) this.osc('sine', f * (this.house ? this.house.bell : 1), f * .997 * (this.house ? this.house.bell : 1), d, g, { at: i * .26, rev: 1 }); },
  count(n) { this.osc('square', 196 + n * 9, 180 + n * 9, .13, .12, { rev: 1 }); this.nz('bandpass', 900, 500, 3, .12, .4, { rev: 1 }); },
  clap() { for (let i = 0; i < 3; i++) this.nz('bandpass', 1500, 1200, 1.5, .03, .4, { at: i * .012 }); },
  ooh(g = 1) { this.nz('bandpass', 380, 640, 2.2, .9, .38 * g, { a: .12, rev: 1 }); this.nz('bandpass', 900, 700, 3, .7, .15 * g, { a: .1 }); },
  cheer(g = 1) { g *= (this.vol.crowd ?? .8) / .8 * (this.house ? this.house.cheer : 1); this.nz('bandpass', 700, 1500, .7, 2.4, .34 * g, { a: .25, rev: 1 }); this.nz('highpass', 2600, 3400, .5, 1.8, .07 * g, { a: .3 }); for (let i = 0; i < 4; i++) this.osc('sine', 1500 + Math.random() * 500, 2300 + Math.random() * 400, .35, .02 * g, { at: .15 + Math.random(), a: .05, rev: 1 }); },
  heart() { this.osc('sine', 62, 38, .16, .7); this.osc('sine', 56, 34, .18, .5, { at: .2 }); },
  ui(k) { const f = { move: [520, 560, .05, .05], ok: [440, 880, .11, .1], back: [440, 260, .1, .08], buy: [660, 1320, .2, .1], no: [190, 140, .16, .12] }[k]; if (f) this.osc('square', ...f); if (k === 'buy') this.osc('square', 990, 1980, .22, .07, { at: .08 }); },
  ready() { [392, 523, 659, 784].forEach((f, i) => this.osc('sawtooth', f, f, .16, .07, { at: i * .05, rev: 1 })); },
  special() { this.osc('sawtooth', 70, 420, .4, .3, { rev: 1 }); this.nz('bandpass', 300, 3000, 1, .45, .4, { a: .2, rev: 1 }); },
  fanfare() { const n = [[0, 392], [.14, 392], [.28, 392], [.42, 523], [.78, 466], [.96, 523], [1.14, 659], [1.5, 784]]; for (const [t, f] of n) for (const m of [1, 1.5, 2]) this.osc('sawtooth', f * m * .5, f * m * .5, t === 1.5 ? 1.2 : .26, .06, { at: t, a: .012, rev: 1 }); },
  level() { [523, 659, 784, 1046, 1318].forEach((f, i) => { this.osc('triangle', f, f, .3, .16, { at: i * .08, rev: 1 }); this.osc('square', f, f, .12, .04, { at: i * .08 }); }); },
  muffle(on) { if (this.ctx) this.musF.frequency.setTargetAtTime(on ? 380 : 18000, this.ctx.currentTime, .15); },

  /* music: 16-step patterns, note numbers are midi */
  track: null, step: 0, next: 0, heat: 0,
  songs: {
    neon: { calm: 1, bpm: 106, sw: 0, kick: 'x...x...x...x...', snr: '....x.......x...', hat: '..x...x...x...xx', arp: [0, 1, 2, 3, 2, 1, 3, 2], bass: [[33, 0, 33, 33, 0, 33, 33, 0, 33, 0, 33, 33, 0, 33, 45, 0], [29, 0, 29, 29, 0, 29, 29, 0, 29, 0, 29, 29, 0, 29, 41, 0], [36, 0, 36, 36, 0, 36, 36, 0, 36, 0, 36, 36, 0, 36, 48, 0], [31, 0, 31, 31, 0, 31, 31, 0, 31, 0, 31, 31, 0, 43, 35, 0]], ch: [[57, 60, 64, 71], [53, 57, 60, 67], [55, 60, 64, 67], [55, 59, 62, 69]], stab: '................', lead: [0, 0, 76, 0, 0, 0, 79, 0, 0, 81, 0, 0, 79, 0, 0, 0, 0, 0, 76, 0, 0, 0, 72, 0, 0, 74, 0, 0, 76, 0, 0, 0, 0, 0, 79, 0, 0, 0, 76, 0, 0, 84, 0, 0, 83, 0, 79, 0, 81, 0, 0, 0, 79, 0, 0, 0, 74, 0, 0, 0, 0, 0, 0, 0] },
    bag: { calm: 1, bpm: 120, sw: 0, kick: 'x...x...x...x...', snr: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', arp: [0, 2, 1, 3], bass: [[38, 0, 0, 38, 0, 0, 38, 0, 38, 0, 0, 38, 0, 0, 50, 0], [34, 0, 0, 34, 0, 0, 34, 0, 34, 0, 0, 34, 0, 0, 46, 0], [41, 0, 0, 41, 0, 0, 41, 0, 41, 0, 0, 41, 0, 0, 53, 0], [36, 0, 0, 36, 0, 0, 36, 0, 36, 0, 0, 36, 0, 48, 40, 0]], ch: [[62, 65, 69, 74], [58, 62, 65, 70], [60, 65, 69, 72], [60, 64, 67, 72]], stab: '..x..x....x..x..', lead: null },
    run: { calm: 1, bpm: 132, sw: 0, kick: 'x...x...x...x..x', snr: '....x.......x...', hat: '..x...x...x...x.', arp: [0, 1, 2, 1, 3, 2, 1, 2], bass: [[40, 40, 0, 40, 40, 0, 40, 0, 40, 40, 0, 40, 43, 0, 45, 0], [36, 36, 0, 36, 36, 0, 36, 0, 36, 36, 0, 36, 40, 0, 43, 0], [31, 31, 0, 31, 31, 0, 31, 0, 31, 31, 0, 31, 35, 0, 38, 0], [38, 38, 0, 38, 38, 0, 38, 0, 38, 38, 0, 38, 42, 0, 45, 0]], ch: [[52, 59, 64, 67], [48, 55, 60, 64], [55, 59, 62, 67], [50, 57, 62, 66]], stab: '................', lead: null },
    walkFunk: { calm: 1, bpm: 104, sw: .16, kick: 'x..x..x...x..x..', snr: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx', bass: [[33, 0, 0, 33, 0, 45, 0, 43, 0, 0, 40, 0, 43, 0, 45, 0], [33, 0, 0, 33, 0, 45, 0, 43, 0, 0, 38, 0, 40, 0, 31, 0]].concat([[33, 0, 0, 33, 0, 45, 0, 43, 0, 0, 40, 0, 43, 0, 45, 0], [38, 0, 0, 38, 0, 50, 0, 48, 0, 0, 40, 0, 40, 0, 40, 0]]), ch: [[57, 61, 64, 67], [57, 61, 64, 67], [57, 61, 64, 67], [62, 66, 69, 72]], stab: '..x...x...xx..x.', lead: null },
    walkDoom: { calm: 1, bpm: 76, sw: 0, kick: 'x.......x.x.....', snr: '....x.......x...', hat: 'x...x...x...x...', bass: [[28, 0, 0, 0, 28, 0, 0, 0, 28, 0, 29, 0, 0, 0, 0, 0], [28, 0, 0, 0, 28, 0, 0, 0, 31, 0, 29, 0, 0, 0, 27, 0], [28, 0, 0, 0, 28, 0, 0, 0, 28, 0, 29, 0, 0, 0, 0, 0], [35, 0, 0, 0, 34, 0, 0, 0, 31, 0, 29, 0, 0, 0, 27, 0]], ch: [[52, 55, 59, 64], [52, 55, 59, 64], [52, 55, 59, 64], [51, 54, 57, 63]], stab: 'x.......x.......', lead: null },
    walkDisco: { calm: 1, bpm: 122, sw: 0, kick: 'x...x...x...x...', snr: '....x.......x...', hat: '..x...x...x...x.', arp: [3, 2, 3, 1], bass: [[36, 0, 48, 0, 36, 0, 48, 0, 36, 0, 48, 0, 36, 0, 48, 0], [41, 0, 53, 0, 41, 0, 53, 0, 41, 0, 53, 0, 41, 0, 53, 0], [38, 0, 50, 0, 38, 0, 50, 0, 38, 0, 50, 0, 38, 0, 50, 0], [43, 0, 55, 0, 43, 0, 55, 0, 43, 0, 55, 0, 43, 0, 47, 0]], ch: [[60, 64, 67, 71], [60, 65, 69, 72], [57, 62, 65, 69], [59, 62, 67, 74]], stab: '..x..x..x..x..x.', lead: null },
    menu: { calm: 1, bpm: 98, sw: .14, kick: 'x..x..x...x.....', snr: '....x.......x..x', hat: 'x.x.x.xxx.x.x.x.', bass: [[40, 0, 0, 40, 0, 0, 43, 0, 0, 45, 0, 40, 0, 0, 38, 0], [40, 0, 0, 40, 0, 0, 43, 0, 0, 45, 0, 47, 0, 45, 43, 0], [36, 0, 0, 36, 0, 0, 40, 0, 0, 43, 0, 36, 0, 0, 35, 0], [38, 0, 0, 38, 0, 0, 42, 0, 0, 45, 0, 47, 0, 42, 39, 0]], ch: [[52, 59, 62, 67], [52, 59, 62, 67], [48, 55, 59, 64], [50, 57, 60, 66]], stab: '..x..x....x..x..', lead: [0, 0, 0, 0, 76, 0, 74, 0, 71, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 71, 0, 0, 0, 0, 0, 76, 0, 74, 0, 71, 0, 67, 0, 0, 0, 0, 0, 69, 0, 0, 71, 0, 0, 74, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    fight: { bpm: 126, sw: .05, kick: 'x.....x.x.x.....', snr: '....x..x.x..x...', hat: 'xxxxxxxxxxxxxxxx', bass: [[33, 0, 33, 0, 0, 33, 0, 36, 0, 33, 0, 0, 40, 0, 38, 0], [33, 0, 33, 0, 0, 33, 0, 36, 0, 33, 0, 31, 0, 31, 28, 0], [29, 0, 29, 0, 0, 29, 0, 33, 0, 29, 0, 0, 36, 0, 33, 0], [31, 0, 31, 0, 0, 31, 0, 35, 0, 31, 0, 0, 38, 0, 35, 32]], ch: [[57, 60, 64, 67], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], stab: 'x.....x.........', lead: null },
    final: { bpm: 138, sw: 0, kick: 'x...x...x...x.x.', snr: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xx', bass: [[38, 38, 0, 38, 38, 0, 38, 0, 41, 0, 38, 0, 45, 0, 43, 0], [38, 38, 0, 38, 38, 0, 38, 0, 41, 0, 38, 0, 36, 0, 33, 0], [34, 34, 0, 34, 34, 0, 34, 0, 38, 0, 34, 0, 41, 0, 38, 0], [33, 33, 0, 33, 33, 0, 33, 0, 37, 0, 33, 0, 40, 0, 37, 0]], ch: [[50, 57, 62, 65], [50, 57, 62, 65], [46, 53, 58, 62], [45, 52, 57, 61]], stab: 'x..x..x...x.....', lead: null }
  },
  /* 1 on each kick drum, falling to 0: everything that glows listens to this */
  kicks: [], pulse() { const c = this.ctx; if (c && c.state === 'running' && this.track && this.vol.music > 0) { const t = c.currentTime; while (this.kicks.length > 1 && this.kicks[1] <= t) this.kicks.shift(); return this.kicks.length && this.kicks[0] <= t ? Math.exp(-(t - this.kicks[0]) * 6) : 0; } const p = performance.now() / 1000 % .6; return Math.exp(-p * 5) * .8; },
  play(n) { if (n === 'menu' && Lights.on) n = 'neon'; if (this.track === n) return; this.track = n; this.step = 0; if (this.ctx) this.next = this.ctx.currentTime + .1; },
  tick() {
    clearTimeout(this.tm); this.tm = setTimeout(() => this.tick(), 60); const c = this.ctx, s = this.songs[this.track]; if (!c || !s || c.state !== 'running' || this.vol.music <= 0) { if (c) this.next = c.currentTime + .1; return; }
    if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .16) { this.note(s, this.step, this.next - c.currentTime); this.next += 60 / s.bpm / 4 * (this.step % 2 ? 1 - s.sw : 1 + s.sw); this.step = (this.step + 1) % 256; }
  },
  note(s, n, at) {
    const i = n % 16, bar = (n / 16 | 0), b = bar % 4, to = this.mus, hz = m => 440 * 2 ** ((m - 69) / 12), hot = !s.calm, full = !hot || this.heat > .33 || bar % 8 > 3; at = Math.max(0, at);
    if (s.arp) { const q = s.ch[b], m = q[s.arp[i % s.arp.length]] + (i % 4 === 3 ? 24 : 12); this.osc('sawtooth', hz(m), hz(m), .16, .035, { at, to: this.arpBus(), a: .004 }); if (i % 16 === 0) for (const z of q) { this.osc('sawtooth', hz(z), hz(z), 60 / s.bpm * 4, .018, { at, to: this.bassBus(), a: .3 }); } }
    if (s.kick[i] === 'x') { this.kicks.push(this.ctx.currentTime + at); if (this.kicks.length > 12) this.kicks.shift(); this.osc('sine', 150, 42, .2, .8, { at, to }); this.nz('lowpass', 1800, 300, 1, .02, .3, { at, to }); }
    if (s.snr[i] === 'x' || (bar % 8 === 7 && i > 12)) { this.nz('bandpass', 1900, 1400, .7, .15, .42, { at, to }); this.osc('triangle', 210, 140, .09, .3, { at, to }); }
    if (s.hat[i] === 'x' && full) this.nz('highpass', 7600, 8200, .8, i % 4 === 2 ? .09 : .03, i % 2 ? .07 : .12, { at, to });
    const bn = s.bass[b][i]; if (bn) { this.osc('sawtooth', hz(bn), hz(bn), .19, .2, { at, to: this.bassBus(), a: .006 }); this.osc('sine', hz(bn), hz(bn), .22, .34, { at, to }); }
    if (s.stab[i] === 'x' && full && (!hot || this.heat > .5 || bar % 2)) for (const m of s.ch[b]) { this.osc('square', hz(m), hz(m), .13, .026, { at, to, a: .006 }); this.osc('sawtooth', hz(m + 12) * 1.004, hz(m + 12), .11, .014, { at, to, a: .004 }); }
    if (s.lead && bar % 8 > 3) { const l = s.lead[n % 64]; if (l) this.osc('square', hz(l), hz(l), .22, .05, { at, to, a: .01, rev: 0 }); }
    if (hot && this.heat > .6 && i % 2 === 0) { const m = s.ch[b][(n / 2 | 0) % 4] + 12; this.osc('sawtooth', hz(m), hz(m), .1, .04, { at, to }); }
  },
  arpBus() { if (!this._ab) { const c = this.ctx, f = this._ab = c.createBiquadFilter(), d = c.createDelay(1), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 2400; f.Q.value = 4; d.delayTime.value = .32; g.gain.value = .38; f.connect(this.mus); f.connect(d); d.connect(g); g.connect(d); g.connect(this.mus); } return this._ab; },
  bassBus() { if (!this._bb) { const f = this._bb = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 5; f.connect(this.mus); } return this._bb; }
};
