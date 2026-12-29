/* The show around the fight: each venue's announcer, ambience and victory, each cup's trophy and colours, and knockout clips you can keep. */

/* ---- venues: who holds the microphone, what the room sounds like, how it celebrates ----
   opp / me: walk-in lines. win: said over the victor. say: extra ringside lines. voice: [pitch, rate]. crowd: two filter bands. bell, echo and cheer scale the shared sounds. */
const HOUSE = [
  { mc: 'Walt, through a traffic cone', voice: [.7, .95], opp: 'Right. Over there, from {from}', me: 'And over here, one of ours', win: ['{name} wins. Mind the bucket.', 'That\u2019s {name}. Kettle\u2019s on.'], title: 'Somebody find a belt', say: ['The kettle\u2019s boiled over and nobody has moved.', 'Someone\u2019s stopped skipping to watch.', 'Walt\u2019s chewing his towel again.'], crowd: [300, 760], bell: 1.22, echo: .1, cheer: .55, amb: ['skip', 'bag'], fx: ['#f2ead6', '#e9dfc7'], n: 3 },
  { mc: 'Maureen, bingo caller', voice: [1.25, 1.05], opp: 'Eyes down! In blue, from {from}', me: 'And in the red, legs eleven', win: ['House! {name} takes it!', 'Full house for {name}!'], title: 'The big prize tonight', say: ['They\u2019re stamping on the floorboards!', 'Two fat ladies in row three are furious.', 'The raffle has been postponed.'], crowd: [420, 980], bell: 1.06, echo: .26, cheer: .85, amb: ['stomp', 'organ'], fx: ['#c7382a', '#e8dfc8', '#1d6f73'], n: 6 },
  { mc: 'Ricky Diamante, two shows nightly', voice: [.9, .9], opp: 'Ladies and high rollers\u2026 from {from}', me: 'And the house favourite', win: ['Pay the lady at the window: {name}!', 'Jackpot, baby! {name}!'], title: 'Everything on red', say: ['Somebody just stopped winning at the slots to watch this.', 'The band have put their drinks down.', 'You can smell the prawn cocktail from here.'], crowd: [520, 1300], bell: 1.12, echo: .2, cheer: .9, amb: ['slots', 'chips'], fx: ['#ffc21a', '#ffe28a', '#f5c945'], n: 9 },
  { mc: 'Captain Bev Stannard', voice: [.8, 1.05], opp: 'Off the port bow, from {from}', me: 'And to starboard, all hands', win: ['Land ahoy! {name}!', 'Bring them home, {name}!'], title: 'Every ship in the harbour is listening', say: ['Thirteen hundred voices off the water.', 'That was a foghorn. Nobody jumped.', 'The gulls have gone quiet.'], crowd: [380, 1100], bell: .86, echo: .42, cheer: 1.15, amb: ['horn', 'gull'], fx: ['#3fd6dc', '#f3fbff', '#ff6a48'], n: 9 },
  { mc: 'Maximilian Voss', voice: [.5, .8], opp: 'From the far gate\u2026 out of {from}', me: 'And from the near gate', win: ['History will say it was {name}.', 'Kneel or cheer. {name}!'], title: 'For everything there is', say: ['The drums haven\u2019t stopped since sundown.', 'Seventeen hundred people, one breath.', 'They\u2019ll be talking about this on the train.'], crowd: [330, 900], bell: .72, echo: .6, cheer: 1.35, amb: ['drums', 'horns'], fx: ['#d92f20', '#ffd23c', '#f0e6cc'], n: 14 },
  { mc: 'DJ Forty Vine', voice: [1.1, 1.2], opp: 'Up from the street, out of {from}', me: 'And on home turf, make some noise', win: ['Rewind that! {name}!', 'Tell the whole block: {name}!'], title: 'Whole city\u2019s looking up', say: ['People are leaning out of windows across the road.', 'Somebody\u2019s pizza just went over the edge.', 'You can hear a siren. It can probably hear us.'], crowd: [600, 1500], bell: 1, echo: .14, cheer: 1, amb: ['wind', 'siren'], fx: ['#ff7a3d', '#59c7e8', '#ffcf3f'], n: 8, sky: 1 }
];
const houseOf = i => HOUSE[i] || HOUSE[3], // champions and legends carry a title where others have a home town
  placeOf = f => /^Belt/.test(f.from) ? 'the top of the rankings' : /^Legend/.test(f.from) ? 'the history books' : f.from || 'parts unknown', fillIn = (t, f) => t.replace('{from}', placeOf(f)).replace('{name}', f.name);

Object.assign(Snd, {
  house: null, ambT: 3,
  room(i) { const h = this.house = houseOf(i); this.ambT = 1.5; if (!this.ctx) return; const t = this.ctx.currentTime; this.bands.forEach((b, k) => b.frequency.setTargetAtTime(h.crowd[k], t, .4)); this.echo.gain.setTargetAtTime(h.echo, t, .3); },
  ambient(dt, busy) { if (!this.ctx || !this.house || (this.ambT -= dt * (busy ? 1.6 : 1)) > 0) return; this.ambT = 4 + Math.random() * 6; const g = this.vol.crowd ?? .8; if (g > 0) this.amb[pick(this.house.amb)].call(this, g); },
  amb: {
    skip(g) { for (let i = 0; i < 9; i++) this.nz('highpass', 3200, 2400, 1, .03, .07 * g, { at: i * .21 }); },
    bag(g) { for (let i = 0; i < 15; i++) this.nz('lowpass', 700, 240, 1, .05, (i % 3 ? .1 : .18) * g, { at: i * .105 }); },
    stomp(g) { for (let r = 0; r < 3; r++) { for (const a of [0, .27]) { this.osc('sine', 78, 40, .16, .32 * g, { at: r * 1.08 + a, rev: 1 }); this.nz('lowpass', 420, 120, 1, .09, .2 * g, { at: r * 1.08 + a }); } this.nz('bandpass', 1500, 1100, 1.2, .07, .26 * g, { at: r * 1.08 + .54, rev: 1 }); } },
    organ(g) { [[0, 262], [.2, 330], [.4, 392], [.6, 523], [1, 392], [1.2, 523]].forEach(([t, f]) => { for (const m of [1, 2, 3]) this.osc('sine', f * m, f * m, t === 1.2 ? .7 : .18, .035 * g / m, { at: t, a: .01, rev: 1 }); }); },
    slots(g) { for (let i = 0; i < 12; i++) this.osc('square', [1047, 1319, 1568, 2093][i % 4], [1047, 1319, 1568, 2093][i % 4], .07, .012 * g, { at: i * .075, rev: 1 }); for (let i = 0; i < 8; i++) this.osc('triangle', 2600 + Math.random() * 900, 2500, .06, .02 * g, { at: .95 + i * .06 + Math.random() * .03 }); },
    chips(g) { for (let i = 0; i < 7; i++) this.nz('bandpass', 4200 + Math.random() * 900, 3600, 6, .03, .16 * g, { at: i * .05 + Math.random() * .02 }); },
    horn(g) { for (const f of [92, 138, 184]) this.osc('sawtooth', f, f * .985, 1.9, .045 * g, { a: .25, rev: 1 }); },
    gull(g) { for (let i = 0; i < 3; i++) this.osc('triangle', 1750, 980, .24, .03 * g, { at: i * .33, a: .04, rev: 1 }); },
    drums(g) { [0, .36, .54, .72, 1.08, 1.44, 1.62, 1.8, 1.98, 2.16].forEach((t, i) => { this.osc('sine', i % 3 ? 96 : 72, 38, .32, .3 * g, { at: t, rev: 1 }); this.nz('lowpass', 500, 120, 1, .05, .12 * g, { at: t }); }); },
    horns(g) { for (const f of [147, 220, 294]) this.osc('sawtooth', f * .97, f, 1.3, .03 * g, { a: .12, rev: 1 }); },
    wind(g) { this.nz('bandpass', 300, 720, 2.4, 1.9, .16 * g, { a: .8 }); },
    siren(g) { for (let i = 0; i < 3; i++) { this.osc('sine', 640, 960, .55, .016 * g, { at: i * 1.1, a: .1, rev: 1 }); this.osc('sine', 960, 640, .55, .016 * g, { at: i * 1.1 + .55, a: .1, rev: 1 }); } }
  },
  /* the announcer out loud, in whatever voice the device has */
  canTalk: typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined',
  talk(t) { if (!this.canTalk || !Save.s.set.mc || this.vol.sfx <= 0) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), v = (this.house || HOUSE[3]).voice; u.lang = 'en-GB'; u.pitch = v[0]; u.rate = v[1]; u.volume = Math.min(1, this.vol.sfx); speechSynthesis.speak(u); } catch { } },
  hush() { if (this.canTalk) try { speechSynthesis.cancel(); } catch { } }
});

/* ---- cups: a trophy, colours, a promise and a format of their own ---- */
const CUPX = {
  street: { t: 'The Dented Kettle', m: 'Win it and you make the tea for a year.', by: 'Put up by the Marlow Street Tenants\u2019 Association', c: ['#e0702f', '#ffe2b8'], r: [2, 3], f: 'Two-round fights, three in the final.', v: 'M14 18h20l3 20H11zM17 18q0-8 7-8t7 8M37 22l6-5M12 22q-7 2-5 9l5 3M22 10V6h4v4' },
  open: { t: 'The City Key', m: 'It opens one door. Nobody will say which.', by: 'Put up by the Mayor, who hasn\u2019t been seen since', c: ['#2f7fe0', '#dcecff'], r: [3, 4], f: 'Three-round fights, four in the final.', v: 'M24 5a9 9 0 1 0 .1 0M24 11a3 3 0 1 0 .1 0M24 23v20M24 32h8M24 39h6' },
  house: { t: 'The Loaded Die', m: 'Every round, a new rule. Every rule, a bad idea.', by: 'Put up by Ricky Diamante, who denies it', c: ['#b23ae0', '#f6dcff'], r: [3, 4], f: 'Three-round fights with a different rule each stage.', v: 'M24 5l17 9v20l-17 9-17-9V14zM7 14l17 9 17-9M24 23v20M24 13v1M15 27v1M15 33v1M33 27v1M30 32v1M36 26v1' },
  grand: { t: 'The Silver Turbine', m: 'Sixteen go in. It makes a noise like that.', by: 'Put up by the Harbour Authority', c: ['#12a5a0', '#d6fffb'], r: [3, 5], f: 'Three-round fights, five in the final.', v: 'M24 19a5 5 0 1 0 .1 0M24 19Q18 9 27 5q6 6 0 14M28 27q12-1 11 9-8 2-12-7M20 27Q14 38 7 32q1-8 12-8' },
  masters: { t: 'The Last Glove', m: 'Bronzed. Still warm, some say.', by: 'Put up by nobody. It was just there one morning', c: ['#d9a514', '#fff3c4'], r: [4, 6], f: 'Four-round fights, six in the final.', v: 'M17 42V31q-8-4-8-14Q9 6 21 5h6q11 0 11 12 0 7-5 11v14zM17 36h16M31 17q-7 0-9 6' }
};
const crest = (k, c = '') => `<svg class="trophy crest ${c}" style="--k:${CUPX[k].c[0]}" viewBox="0 0 48 48" aria-hidden="true"><path d="${CUPX[k].v}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const cupHolder = k => { const h = Save.s.hist.find(h => h[0] === CUPS[k].n); return h ? h[1] : null; };
{
  const cs = UI.cups, cset = UI.cupset, cn = UI.cupNew, br = UI.bracket, note = UI.modeNote;
  Object.assign(UI, {
    cups() { let h = cs.call(this); for (const k in CUPS) { const own = cupHolder(k); h = h.replace(new RegExp(`(data-do="cupset:${k}">)<svg.*?</svg>(<span><b>[^<]*</b>)<small>[^<]*</small>`), (_, a, b) => `${a}${crest(k, Save.s.won[k] ? 'got' : '')}${b}<small>${CUPX[k].t}. ${CUPS[k].d}</small><small>${own ? `Holder: ${esc(own)}` : 'Never been won'}</small>`); } return h; },
    cupset() { const k = this.cupId, X = CUPX[k], own = cupHolder(k), past = Save.s.hist.filter(h => h[0] === CUPS[k].n); return cset.call(this).replace('<p class="lead">', () => `<div class="cuphead" style="--k:${X.c[0]}">${crest(k, 'got')}<div><h3>${X.t}</h3><p>${X.m}</p><small>${X.by}. ${X.f}</small></div></div>${own ? `<p class="hint">Holder: ${esc(own)}.${past.length > 1 ? ` Before that: ${past.slice(1, 4).map(p => esc(p[1])).join(', ')}.` : ''}</p>` : ''}<p class="lead">`); },
    /* whoever holds it comes back to defend it, from the far side of the draw */
    cupNew() { const c = cn.call(this), own = cupHolder(this.cupId), K = CUPS[this.cupId], h = own && ROSTER.find(r => r.name === own && K.tiers.includes(r.tier) && r.id !== c.me); if (h) { const S = c.rounds[0], i = S.indexOf(h.id), z = S.length - 1; if (i > 0) [S[i], S[z]] = [S[z], S[i]]; else S[z] = h.id; c.holder = h.id; } return c; },
    bracket() { const c = Save.s.cup, h = br.call(this); return c ? h.replace(/<svg class="trophy.*?<\/svg>/, () => crest(c.id, 'got')).replace('<div class="brk">', () => `<p class="hint">Fighting for ${CUPX[c.id].t}.${c.holder && !c.done ? ` ${esc(this.find(c.holder).name)} is defending it.` : ''}</p><div class="brk">`) : h; },
    modeNote(c, won, draw) { return c.mode === 'cup' && won && Save.s.cup.done ? `<div class="cuphead" style="--k:${CUPX[Save.s.cup.id].c[0]}">${crest(Save.s.cup.id, 'got')}<div><h3>${CUPX[Save.s.cup.id].t} is yours</h3><p>${CUPX[Save.s.cup.id].m}</p></div></div>` : note.call(this, c, won, draw); }
  });
}

/* ---- clips: the knockout again, upright, recorded as it plays ---- */
const Clip = {
  W: 720, H: 1280, last: null,
  type() { if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null; return ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || null; },
  source() { const F = Game.F; if (!F || Game.cfg.practice) return null; const ko = /KO/.test(F.how || ''); return ko && Replay.buf.length > 20 ? { buf: Replay.buf, foe: F.winner === Game.me } : Replay.best; },
  can() { return !!(this.type() && this.source()); },
  /* resolves with the finished file; the page keeps its place underneath */
  async make() {
    const src = this.source(), type = this.type(); if (!src || !type || this.on) return null; this.on = true; await document.fonts.load('60px "Bowlby One"').catch(() => { });
    const { opp: b, hero: h, ref: r } = View, keep = [b, h, r].map(q => ({ q, p: q.group.position.clone(), y: q.group.rotation.y, g: q.guard, f: q.fall, ft: q.fallT, v: q.group.visible, m: q.mood, d: q.dmgL })), after = Game.after, cine = View.cine, buf = Replay.buf, walk = $('#walk').hidden, dark = View.fx.dark;
    const cv = document.createElement('canvas'); cv.width = this.W; cv.height = this.H; this.cv = cv; this.c = cv.getContext('2d'); const st = cv.captureStream(30); if (Snd.ctx) { const d = this.dest = Snd.ctx.createMediaStreamDestination(); Snd.out.connect(d); d.stream.getAudioTracks().forEach(t => st.addTrack(t)); }
    const F = Game.F, c = Game.cfg, ko = /KO/.test(F.how || '') && src.buf === buf; this.txt = ko ? [F.how === 'TKO' ? 'T.K.O.' : 'K.O.', `Round ${F.round}`] : ['Down!', 'Knockdown']; this.when = ko ? `Round ${F.round}` + (F.clock > 0 ? `, ${Math.floor((F.o.len - F.clock) / 60)}:${String(Math.floor((F.o.len - F.clock) % 60)).padStart(2, '0')}` : '') : c.title || 'Knockdown'; this.names = src.foe ? [c.me.name, c.opp.name] : [c.opp.name, c.me.name]; this.where = VENUES[c.venue].name;
    const chunks = []; let rec; const out = new Promise((ok, no) => { try { rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 5e6 }); rec.ondataavailable = e => e.data.size && chunks.push(e.data); rec.onstop = () => ok(new Blob(chunks, { type: type.split(';')[0] })); rec.onerror = e => no(e.error || e); } catch (e) { no(e); } });
    out.catch(() => { }); const undo = () => { this.on = false; this.rolling = 0; this.card = null; if (Replay.on) Replay.tidy(); View.clip = null; View.resize(); $('#view').style.objectFit = ''; Game.after = after; View.cine = cine; Replay.buf = buf; Replay.on = false; if (this.dest) { try { Snd.out.disconnect(this.dest); } catch { } this.dest = null; } st.getTracks().forEach(t => t.stop()); for (const k of keep) { const q = k.q; q.group.position.copy(k.p); q.group.rotation.y = k.y; q.guard = k.g; q.fall = k.f; q.fallT = k.ft; q.act = null; q.group.visible = k.v; q.setFace(k.m, k.d); q.update(.01, true); } $('#walk').hidden = walk; View.fx.dark = dark; };
    try {
      if (!rec) await out; // the recorder refused to start
      View.clip = [this.W, this.H]; $('#view').style.objectFit = 'contain'; View.resize(); View.cine = () => { }; $('#walk').hidden = true; Replay.buf = src.buf; this.t = 0; this.age = null; this.poster = ''; Object.assign(View.fx, { blur: 0, white: 0, ab: 0, hurt: 0, gray: 0, focus: 0 }); View.shake = 0;
      await new Promise((ok, no) => { const t0 = performance.now(); this.fail = no; this.guard = setInterval(() => { if (performance.now() - t0 > 45000 || Game.F !== F) no(new Error('stopped')); }, 500); Replay.start(src.foe, () => { Game.after = dt => { for (const q of [h, b]) q.update(dt); View.stepFall(src.foe ? b : h, dt); }; this.card = 0; setTimeout(ok, 1900); }, true); Game.after = dt => { Replay.step(dt); if (rec.state === 'inactive' && !this.rolling) { this.rolling = 1; this.frame(0); rec.start(500); } }; });
      rec.stop(); const blob = await out; this.last = { blob, ext: blob.type.includes('mp4') ? 'mp4' : 'webm' }; return this.last;
    } finally { clearInterval(this.guard); if (rec && rec.state !== 'inactive') rec.stop(); undo(); }
  },
  /* called straight after each render, while the picture is still there */
  frame(dt) {
    if (!this.on || !View.clip) return; this.t += dt; const c = this.c, W = this.W, H = this.H, col = Lights.cols(View.arena.i), R = Replay, disp = '"Bowlby One",Impact,sans-serif', body = '"Barlow Condensed","Arial Narrow",sans-serif';
    const text = (t, x, y, s, f, o = {}) => { c.font = `${o.w || 400} ${s}px ${o.f || disp}`; c.textAlign = o.a || 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(t).width, k = Math.min(1, (o.max || W - 96) / m); c.save(); c.translate(x, y); c.scale(k, k); if (o.neon) { for (const [q, d] of [[col[1], 1], [col[0], -1]]) { c.fillStyle = q; c.fillText(t, d * s * .045, d * s * .03); } } c.fillStyle = f; c.fillText(t, 0, 0); c.restore(); return m * k; };
    if (this.card != null) { this.card += dt; this.end(c, text, col, this.card); return; }
    c.drawImage($('#view'), 0, 0, W, H); const sh = R.sh, cam = sh && sh.cam, hit = cam === 'side' && R.time >= R.tH || cam === 'low' && R.time >= R.tH, was = this.age; this.age = hit ? (this.shotN === R.n && was != null ? was + dt : 0) : null; this.shotN = R.n; const age = this.age;
    const fade = (y0, y1, a) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#05030c00'); g.addColorStop(1, `rgba(5,3,12,${a})`); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }; fade(210, 0, .75); fade(H * .72, H, cam === 'win' ? .95 : .7);
    if (age != null && age < .42) { // the punch: speed lines from the point of contact, then gone
      const p = (R.body ? (R.lose ? View.opp : View.hero).chestW : (R.lose ? View.opp : View.hero).headW).clone().project(View.cam), x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H, k = age / .42; c.save(); c.translate(x, y); for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + Math.sin(i * 7.3 + (age * 24 | 0)) * .06, r0 = 210 + (i * 97 % 130) + k * 420, th = .008 + (i * 31 % 10) * .0014; c.fillStyle = i % 5 ? '#ffffff' : col[i % 2]; c.globalAlpha = (1 - k) * .75; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a - th * (1 - k)) * 1700, Math.sin(a - th * (1 - k)) * 1700); c.lineTo(Math.cos(a + th * (1 - k)) * 1700, Math.sin(a + th * (1 - k)) * 1700); c.fill(); } c.restore(); }
    text('Sunday Punch', 44, 92, 36, '#ffffff'); text(this.where, 44, 128, 30, col[1], { f: body, w: 700 });
    if (cam === 'low') { const on = (this.t * 2 | 0) % 2; c.fillStyle = col[0]; if (on) { c.beginPath(); c.arc(W - 176, 82, 9, 0, TAU); c.fill(); } text('Replay', W - 156, 92, 32, '#ffffff', { f: body, w: 700 }); }
    if (cam === 'side' && age != null && !this.poster && age > .1) this.poster = this.cv.toDataURL('image/jpeg', .85);
    if (age != null && cam === 'side') this.slam(c, text, age); if (cam === 'win') { const e = 1 - Math.pow(1 - Math.min(1, R.st / .35), 3); c.save(); c.translate((1 - e) * -W, 0); c.fillStyle = col[0]; c.fillRect(0, H - 316, 14, 212); text(this.names[0], 44, H - 226, 82, '#ffffff', { neon: 1, max: W - 90 }); text(`${this.txt[1] === 'Knockdown' ? 'dropped' : this.txt[0] === 'T.K.O.' ? 'stopped' : 'knocked out'} ${this.names[1]}`, 46, H - 170, 44, '#ffffff', { f: body, w: 700, max: W - 90 }); text(this.when, 46, H - 122, 36, col[1], { f: body, w: 700, max: W - 90 }); c.restore(); }
    if (age != null && age < .16) { c.fillStyle = `rgba(255,250,240,${(View.reduce ? .15 : .8) * (1 - age / .16)})`; c.fillRect(0, 0, W, H); }
  },
  slam(c, text, age) { const u = Math.max(0, age - .12); if (!u) return; const k = Math.min(1, u / .16), z = 1 + (1 - k) * (1 - k) * 1.6 + Math.sin(Math.min(1, u / .4) * Math.PI) * .05; c.save(); c.translate(this.W / 2, this.H * .86); c.rotate(-.07); c.scale(z, z); c.globalAlpha = k; text(this.txt[0].replace(/!$/, '') + (this.txt[1] === 'Knockdown' ? '!' : ''), 0, 0, 236, '#ffffff', { a: 'center', neon: 1, max: this.W - 90 }); c.restore(); },
  /* last page: whose game it was */
  end(c, text, col, t) {
    const W = this.W, H = this.H, e = x => { x = Math.max(0, Math.min(1, x)); return 1 - (1 - x) ** 3; }; c.fillStyle = '#07070f'; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H * .4); for (let i = 0; i < 7; i++) { const r = ((i / 7 + t * .16) % 1); c.strokeStyle = col[i % 2]; c.globalAlpha = (1 - r) * .5 * e(t * 4); c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 70 + r * 640, 0, TAU); c.stroke(); } c.restore();
    const k = 1 + (1 - e(t / .3)) * .5; c.save(); c.globalAlpha = e(t / .2); c.translate(W / 2, H * .4); c.rotate(-.05); c.scale(k, k); text('SUNDAY', 0, -8, 132, '#ffffff', { a: 'center', neon: 1, max: W - 100 }); text('PUNCH', 0, 124, 150, '#ffffff', { a: 'center', neon: 1, max: W - 100 }); c.restore();
    c.save(); c.globalAlpha = e((t - .3) / .35); this.logo(c, W / 2, H * .72, 150); c.restore();
  },
  logo(c, x, y, h) { // drawn from the same badge the menus use
    if (!this.lg) { const d = document.createElement('div'); d.innerHTML = window.mindGamesBadge || ''; this.lg = [...d.querySelectorAll('svg')].map(s => ({ v: s.getAttribute('viewBox').split(' ').map(Number), p: [...s.querySelectorAll('path')].map(q => [q.getAttribute('fill'), new Path2D(q.getAttribute('d')), q.getAttribute('fill-rule') || 'nonzero']) })); }
    let top = y - h / 2; this.lg.forEach((s, i) => { const k = i ? 300 / s.v[2] : h / s.v[3], w = s.v[2] * k; c.save(); c.translate(x - w / 2, top); c.scale(k, k); c.translate(-s.v[0], -s.v[1]); for (const [f, p, r] of s.p) { c.fillStyle = f; c.fill(p, r); } c.restore(); top += s.v[3] * k + 26; });
  },
  async save() {
    const L = this.last, name = `sunday-punch-knockout.${L.ext}`; if (window.claude && window.claude.use) { const d = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 4000))]).catch(() => null); if (!d) return 'none'; try { await d.save({ filename: name, data: L.blob }); return 'ok'; } catch (e) { return e && e.code === 'declined' ? 'no' : e && e.code === 'rate_limited' ? 'wait' : 'none'; } }
    const f = new File([L.blob], name, { type: L.blob.type }); if (Input.touch && navigator.canShare && navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return 'ok'; } catch (e) { if (e.name === 'AbortError') return 'no'; } const a = document.createElement('a'); a.href = this.url; a.download = name; a.click(); return 'ok';
  },
  drop() { if (this.url) URL.revokeObjectURL(this.url); this.url = null; this.last = null; }
};
{
  const af = UI.after, sg = UI.settings; Object.assign(UI, {
    after(a) { const h = af.call(this, a); return Clip.can() ? h.replace(/<div class="foot">(?![\s\S]*<div class="foot">)/, () => `<div class="codebox"><small>${/KO/.test(a.x.how) ? 'Keep the knockout' : 'Keep the knockdown'}, as an upright video</small>${btn('Make a clip', 'clip', 'ghost')}</div><div class="foot">`) : h; },
    clip() { return `<div class="scr clipscr"><div class="cliptv"><video id="clipv" src="${Clip.url}" poster="${Clip.poster || ''}" playsinline loop aria-label="Your clip"></video><button class="cliptap" data-do="clipplay" aria-label="Play or pause"></button>${btn('Sound on', 'clipsound', 'clipsnd', 'hidden')}</div><div class="clipbar"><h2>Your clip</h2><p class="hint" id="clipmsg">Upright, so it fills a phone screen.</p>${btn('Save the video', 'clipsave', 'main hot')}${btn('Film it again', 'clipagain')}${btn('Back to the result', 'clipback', 'ghost')}</div></div>`; },
    settings() { return sg.call(this).replace(/<h3>Sound<\/h3>/, () => `<h3>Sound</h3>${Snd.canTalk ? `<label class="row"><span>Spoken announcer<small>Reads the introductions and the verdict aloud</small></span><input id="set-mc" type="checkbox" ${Save.s.set.mc ? 'checked' : ''} data-in="set:mc"></label>` : ''}`); }
  });
  Object.assign(UI.act, {
    async clip() { const a = this.a, el = this.el; el.classList.add('filming'); Snd.init(); let r = null; try { r = await Clip.make(); } catch (e) { console.warn(e); } el.classList.remove('filming'); if (this.cur !== 'after' || this.a !== a) return; if (!r || !r.blob.size) { const b = el.querySelector('[data-do="clip"]'); if (b) { b.textContent = 'This browser couldn\u2019t record it'; b.disabled = true; } return; } if (Clip.url) URL.revokeObjectURL(Clip.url); Clip.url = URL.createObjectURL(r.blob); this.go('clip', { back: a }); this.act.cliproll.call(this); },
    cliproll() { const v = $('#clipv'), b = $('.clipsnd'); v.muted = false; v.play().catch(() => { v.muted = true; b.hidden = false; return v.play(); }).catch(() => { }); }, // some browsers only start it silent
    clipplay() { const v = $('#clipv'); v.paused ? v.play().catch(() => { }) : v.pause(); }, clipsound() { const v = $('#clipv'); v.muted = false; v.play().catch(() => { }); $('.clipsnd').hidden = true; }, async clipagain() { const a = this.a.back; this.go('after', a); await this.act.clip.call(this); },
    async clipsave() { const r = await Clip.save(), m = $('#clipmsg'); if (m) m.textContent = { ok: 'Saved.', no: 'Not saved.', wait: 'Give it a moment, then try again.', none: 'Saving isn\u2019t available here. This one can\u2019t leave the page, but a screen recording will catch it.' }[r]; }, clipback() { this.go('after', this.a.back); }
  });
}
