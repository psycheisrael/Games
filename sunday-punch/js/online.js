/* Two people, one ring. Both sides run the same fight from the same seed and trade nothing but button presses, so what you see is what they see.
   Net.Link  one shared room: every page in it keeps one small state object that the others can read. Inside Claude it's a live room; elsewhere it's a database room that hands over to a direct connection.
   Net       pairing, the inputs of both fighters frame by frame, and keeping the two fights in step. */
const NETV = 1, NFR = 1 / 60, clean = s => String(s == null ? '' : s).replace(/[^\p{L}\p{N} .'\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
const rid = (n, A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789') => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => A[x % A.length]).join(''); };

/* ---- ways to reach the other person ---- */
const Wire = {
  inClaude: () => !!(window.claude && window.claude.use),
  async open(name, on) { return Wire.test ? Wire.test(name, on) : Wire.inClaude() ? Wire.claude(name, on) : Wire.fire(name, on); },
  /* on.peers(Map key -> state), on.gone(message) */
  async claude(name, on) {
    const no = 'Live fights only reach people this page has been shared with, signed in to Claude.', R = this.ns = this.ns || await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 20000))]).catch(() => null); if (!R) throw new Error(no);
    let room; try { room = await R.join('sp-' + name.toLowerCase()); } catch (e) { throw new Error(/not_/.test(e && e.code) ? no : 'Couldn\u2019t reach the live room. Try again.'); }
    const un = room.onPeers(c => { const m = new Map(); for (const p of c.peers) if (!p.sameTab && p.kind === 'viewer' && p.presence && p.presence.v) m.set(p.peer, p.presence); on.peers(m); }, () => on.gone('The live room closed.'));
    let had = []; return { rate: 33, set(s) { const o = { ...s }; for (const k of had) if (!(k in s)) o[k] = null; had = Object.keys(s); room.presence(o).catch(() => { }); }, close() { un(); room.leave().catch(() => { }); } };
  },
  cfg: { apiKey: 'AIzaSyD-gMFrUXSgjWWf_TAAdZXubd4av-PkpLg', authDomain: 'stick-legends-622af.firebaseapp.com', databaseURL: 'https://stick-legends-eu.europe-west1.firebasedatabase.app', projectId: 'stick-legends-622af', appId: '1:189713862708:web:77db5daaa1d3693ffc3a61' }, // public by design; the database rules decide what it may touch
  async fire(name, on) {
    if (navigator.onLine === false) throw new Error('You\u2019re offline. Connect, then try again.'); const emu = /[?&]emu=1/.test(location.search);
    if (!window.SPFB) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/fb-net.js'; s.onload = ok; s.onerror = () => no(new Error('Couldn\u2019t load the online part. Check your connection.')); document.head.append(s); });
    const B = window.SPFB; if (!this.db) { const app = B.initializeApp(emu ? { apiKey: 'demo', projectId: 'demo-punch', databaseURL: 'http://127.0.0.1:9000/?ns=demo-punch-default-rtdb', appId: 'demo' } : this.cfg, 'sunday-punch'); this.auth = B.initializeAuth(app, { persistence: [B.browserLocalPersistence, B.inMemoryPersistence] }); const db = B.getDatabase(app); if (emu) { B.connectAuthEmulator(this.auth, 'http://127.0.0.1:9099', { disableWarnings: true }); B.connectDatabaseEmulator(db, '127.0.0.1', 9000); } this.db = db; }
    const slow = new Promise((_, no) => setTimeout(() => no(new Error('The online service didn\u2019t answer. Try again in a moment.')), 15000)); try { await Promise.race([(async () => { await this.auth.authStateReady(); if (!this.auth.currentUser) await B.signInAnonymously(this.auth); })(), slow]); } catch (e) { throw new Error(e.code ? 'Couldn\u2019t sign in to the online service. Try again in a moment.' : e.message); }
    const root = B.ref(this.db, 'rooms/sp_' + name), key = rid(12), mine = B.ref(this.db, `rooms/sp_${name}/${key}`), last = new Map(); let last0 = '', first = true;
    const od = B.onDisconnect(mine); od.remove().catch(() => { });
    const un = B.onValue(root, s => { const v = s.val() || {}, m = new Map(); for (const k in v) if (k !== key) { if (typeof v[k] !== 'string' || v[k].length > 9000) continue; let c = last.get(k); if (!c || c[0] !== v[k]) try { c = [v[k], JSON.parse(v[k])]; last.set(k, c); } catch { continue; } if (c[1] && typeof c[1] === 'object') m.set(k, c[1]); } on.peers(m); }, () => on.gone('The online service closed the room.'));
    return { rate: 60, direct: true, set(s) { const j = JSON.stringify(s); if (j === last0) return; last0 = j; const p = B.set(mine, j); if (first) { first = false; p.catch(() => on.gone('The online service refused the room.')); } else p.catch(() => { }); }, close() { un(); od.cancel().catch(() => { }); B.remove(mine).catch(() => { }); } };
  }
};

/* a direct line between the two browsers, once they've been introduced; if it can't be had, or drops, the room carries everything as before */
class Direct {
  constructor(host, hear) { this.host = host; this.hear = hear; this.up = false; this.heard = 0; const pc = this.pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] }); if (host) { this.wire(pc.createDataChannel('g', { ordered: false, maxRetransmits: 0 })); this.offer(); } else pc.ondatachannel = e => this.wire(e.channel); pc.onconnectionstatechange = () => { if (/failed|closed/.test(pc.connectionState)) this.up = false; }; }
  wire(c) { this.dc = c; c.onopen = () => { this.up = true; this.heard = performance.now(); }; c.onclose = () => { this.up = false; }; c.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 9000) return; this.heard = performance.now(); try { this.hear(JSON.parse(e.data)); } catch { } }; }
  async told() { if (this.pc.iceGatheringState !== 'complete') await new Promise(r => { const f = () => this.pc.iceGatheringState === 'complete' && r(); this.pc.addEventListener('icegatheringstatechange', f); setTimeout(r, 1800); }); return this.pc.localDescription.sdp; }
  async offer() { try { await this.pc.setLocalDescription(await this.pc.createOffer()); this.sdp = await this.told(); } catch { } }
  async take(sdp) { if (this.got || typeof sdp !== 'string') return; this.got = 1; try { await this.pc.setRemoteDescription({ type: this.host ? 'answer' : 'offer', sdp }); if (!this.host) { await this.pc.setLocalDescription(await this.pc.createAnswer()); this.sdp = await this.told(); } } catch { } }
  get ok() { return this.up && this.dc.readyState === 'open'; }
  send(s) { try { this.dc.send(JSON.stringify(s)); } catch { this.up = false; } }
  close() { try { this.pc.close(); } catch { } }
}

const Net = {
  link: null, other: null, st: null, k: 0,

  /* ---- a room of two ---- */
  async enter(code, host, say) { // say(event, data): peer, lost, full, gone
    this.leave(); const my = this.tok = {}; this.code = code; this.host = host; this.say = say; this.other = null; this.key = null; this.seq = 0; this.k = 0; this.match = null; this.rtt = 120; this.rtts = []; this.lastTx = 0; this.err = null;
    this.st = { v: NETV, h: host ? 1 : 0, id: rid(10), f: this.card(), n: 0, set: host ? this.set : null }; const link = await Wire.open(code, { peers: m => my === this.tok && this.peers(m), gone: t => my === this.tok && this.fail(t) }); if (my !== this.tok) { link.close(); return false; } this.link = link; this.t0 = performance.now(); this.tick(true); this.iv = setInterval(() => this.tick(), 16); return true;
  },
  leave() { this.tok = null; clearInterval(this.iv); if (this.d) this.d.close(); this.d = null; const l = this.link; if (l && this.st && this.st.p) { this.st.x = 1; this.st.q = ++this.seq; l.set({ ...this.st }); } this.link = null; this.other = null; this.key = null; this.match = null; if (l) l.close(); UI.netmsg(''); },
  fail(t) { if (this.match && !this.match.over) { this.gone = t; this.away(); } else { this.leave(); this.say('gone', t); } },
  /* who is in here with me? the host picks the first to arrive; everyone else is told it's taken */
  peers(m) {
    if (this.key && m.has(this.key)) { this.hear(m.get(this.key), 0); this.missing = 0; } else if (this.key && !this.missing) this.missing = performance.now();
    if (this.key) return; for (const [k, s] of m) { if (!s || typeof s !== 'object' || !!s.h === !!this.host || typeof s.id !== 'string') continue; if (s.v !== NETV) { this.say('version', s.v > NETV); continue; } if (this.host && s.p && s.p !== this.st.id) continue; if (!this.host && s.p && s.p !== this.st.id) { this.say('full'); return; } if (this.dead === s.id) continue; this.key = k; this.missing = 0; this.st.p = s.id; this.pid = s.id; this.rx = 0; this.heardAt = performance.now(); if (this.link && this.link.direct && window.RTCPeerConnection) this.d = new Direct(this.host, q => this.hear(q, 1)); this.hear(s, 0); this.say('peer'); break; }
  },
  hear(s, direct) {
    if (!s || typeof s !== 'object' || s.id !== this.pid) return; const now = performance.now(); if (this.d) { if (this.host ? s.an : s.of) this.d.take(this.host ? s.an : s.of); } if (!(s.q > this.rx)) return; this.rx = s.q; this.heardAt = now; const was = this.other; this.other = s; this.otherF = this.read(s.f, was && was.f);
    if (s.p && s.p !== this.st.id) { this.say('full'); return; } if (+s.t > 0) { this.echo = [+s.t, now]; } if (s.e && +s.e[0] > 0) { const r = now - s.e[0] - (+s.e[1] || 0); if (r >= 0 && r < 5000) { const L = this.rtts; L.push(r); if (L.length > 24) L.shift(); this.rtt = [...L].sort((a, b) => a - b)[L.length >> 2]; } } if (s.x) { this.away(1); return; } if (this.match) this.match.hear(s); const g = JSON.stringify([s.n, s.f, s.set]); if (g !== this.sig || !was) { this.sig = g; this.say('news'); } },
  away(quit) { // they've gone
    const M = this.match, nm = this.otherF ? this.otherF.name : 'They'; if (M && !M.over) { M.lost(quit); return; } if (!this.key) return; this.dead = this.pid; this.key = this.pid = null; this.other = this.otherF = null; this.st.p = null; this.st.n = this.k; if (this.d) this.d.close(); this.d = null; delete this.st.of; delete this.st.an; this.say('lost', nm);
  },
  tick(force) {
    if (!this.link) return; const now = performance.now(), M = this.match, live = M && !M.done, S = this.st; if (this.key && (this.missing && now - this.missing > 6000 && !(this.d && this.d.ok) || now - this.heardAt > 20000)) { this.away(); return; }
    if (this.d && this.d.sdp) { const k = this.host ? 'of' : 'an'; if (this.d.ok) delete S[k]; else S[k] = this.d.sdp; } const quick = this.d && this.d.ok && now - this.d.heard < 1500, gap = live ? 33 : 400; if (!force && now - this.lastTx < gap - 4) return; this.lastTx = now; S.q = ++this.seq; if (this.key) { S.t = Math.round(now * 10) / 10; if (this.echo) S.e = [this.echo[0], Math.round((now - this.echo[1]) * 10) / 10]; } if (M) M.write(S);
    if (this.d && this.d.ok) this.d.send(S); if (!quick) { if (force || now - (this.slow || 0) >= (live ? this.link.rate : 400) - 4) { this.slow = now; this.link.set({ ...S }); } } else if (now - (this.slow || 0) > 3000) { this.slow = now; this.link.set({ ...S }); }
  },
  push() { this.tick(true); },

  /* ---- who's fighting. What arrives is a stranger's word: every field is checked before it goes near the game ---- */
  card() { const f = UI.mine(), w = Net.name(); return f.id === 'me' ? { i: 'me', w, k: clean(f.name), s: f.style, t: f.stance, l: Object.fromEntries(['skin', 'hair', 'hairC', 'beard', 'build', 'belly', 'h', 'glove', 'trunk', 'trim', 'boots', 'frame', 'vest', 'fin', 'trail'].filter(k => f.look[k] != null && f.look[k] !== '').map(k => [k, typeof f.look[k] === 'boolean' ? +f.look[k] : f.look[k]])) } : { i: f.id, w }; },
  name() { return clean(Save.s.netName) || (Career.me && clean(Career.me.name)) || 'Challenger'; },
  read(c, was) {
    if (was === c && this.otherF) return this.otherF; const o = c && typeof c === 'object' ? c : {}, base = typeof o.i === 'string' && /^[rp]\d{1,2}$/.test(o.i) && (ROSTER.find(r => r.id === o.i) || PRESETS.find(r => r.id === o.i)), w = clean(o.w) || 'Challenger'; if (base) return { ...base, sid: base.id, nick: base.name, name: w };
    const l = o.l && typeof o.l === 'object' ? o.l : {}, n = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, col = (v, d) => typeof v === 'string' && /^#[0-9a-f]{3,6}$/i.test(v) ? v : d, one = (v, L, d) => L.includes(v) ? v : d;
    const look = { skin: Math.round(n(l.skin, 0, SKINS.length - 1, 2)), hair: one(l.hair, HAIRS, 'crop'), hairC: Math.round(n(l.hairC, 0, HAIR_COLOURS.length - 1, 0)), beard: one(l.beard, BEARDS, 'none'), build: n(l.build, 0, 1, .5), belly: n(l.belly, 0, .8, 0), h: n(l.h, .92, 1.1, 1), glove: col(l.glove, '#d92f20'), trunk: col(l.trunk, '#1b1614'), trim: col(l.trim, '#f2ead6'), boots: col(l.boots, '#1b1614'), frame: l.frame ? 1 : 0 }; if (l.vest) look.vest = true; if (Object.keys(COSMETICS.fin.L).includes(l.fin)) look.fin = l.fin; if (Object.keys(TRAILS).includes(l.trail)) look.trail = l.trail;
    return { id: 'me', sid: 'guest', name: w, nick: clean(o.k), style: Object.keys(STYLES).includes(o.s) ? o.s : 'outboxer', stance: o.t === 's' ? 's' : 'o', look };
  },
  fighter(f, side) { const s = STYLES[f.style], stats = {}; for (const k of STAT_KEYS) stats[k] = clamp(60 + s.mods[k], 8, 99); return { ...f, id: `on${side}-${this.code}-${this.k}`, sid: f.sid || 'guest', from: f.from || '', stats, perks: [], team: {}, rec: null, tier: 3, line: '' }; }, // everyone boxes on the same budget
  rules(s) { s = s && typeof s === 'object' ? s : {}; const n = (v, L, d) => L.includes(+v) ? +v : d; return { venue: n(s.v, VENUES.map((_, i) => i), 3), rounds: n(s.r, [1, 2, 3, 4, 6], 3), len: n(s.l, [45, 60, 90], 60), seed: Math.abs(+s.s | 0) }; },
  get set() { const q = Save.s.netSet || {}; return this._set || (this._set = { v: q.v ?? 3, r: q.r ?? 3, l: q.l ?? 60, s: 1 }); },
  get both() { return !!(this.other && this.key); },
  touchGloves() { this.st.n = this.k + 1; if (this.host) this.st.set = { ...this.set, s: crypto.getRandomValues(new Uint32Array(1))[0] >>> 1 }; this.push(); },
  get mine() { return this.st && this.st.n > this.k; }, get theirs() { return !!this.other && this.other.n > this.k; },
  begin() { this.k++; const r = this.rules(this.host ? this.st.set : this.other.set), side = this.host ? 0 : 1, me = this.fighter(this.read(this.st.f), side), opp = this.fighter(this.otherF, 1 - side); if (JSON.stringify([me.look.glove, me.look.trunk]) === JSON.stringify([opp.look.glove, opp.look.trunk])) opp.look = { ...opp.look, trunk: opp.look.trim, trim: opp.look.trunk, glove: opp.look.glove === '#d92f20' ? '#2456b8' : '#d92f20' }; this.match = new Match(this, side); return { me, opp, venue: r.venue, rounds: r.rounds, len: r.len, seed: r.seed, rules: { pvp: 1 }, rk: 'std', mode: 'online', net: this.match, title: `${me.name} v ${opp.name}` }; }
};

/* ---- one fight, kept in step ---- */
class Match {
  constructor(net, side) { this.net = net; this.side = side; this.k = net.k; this.rd = 0; this.want = 0; this.ch = ''; this.q = []; this.f = 0; this.stall = 0; this.moan = 0; this.late = 0; this.future = {}; this.sums = {}; this.heardF = 0; this.heardT = 0; this.ack = 0; this.a0 = 0; this.D = 4; this.extra = 0; this.mine = []; this.theirs = []; }
  aim() { return Math.round(clamp(this.net.rtt / 2 / 1000 / NFR + 4 + this.extra, 4, 26)); } // how many frames ahead my own presses are booked, so they arrive before they're needed
  /* moving feet and guard are one character a frame; punches, slips and the signature add one each */
  press(n) { if (this.q.length < 4) this.q.push(String.fromCharCode(97 + n)); }
  take(inp) { const q = v => Math.round(clamp(v || 0, -1, 1) * 2) + 2, s = String.fromCharCode(40 + q(inp.mx) + q(inp.mz) * 5 + (inp.block ? 25 : 0)) + this.q.splice(0, 2).join(''); return s; }
  apply(c, s) {
    const F = Game.F, m = s.charCodeAt(0) - 40, k = m % 25; if (F.phase === 'fight') { c.mx = (k % 5 - 2) / 2; c.mz = ((k / 5 | 0) - 2) / 2; const b = m >= 25; if (b !== c.block) F.setBlock(c, b); }
    for (let i = 1; i < s.length; i++) { const n = s.charCodeAt(i) - 97; if (n < 12) { const h = n % 2; if (F.phase === 'down') { if (c.down && c.lastMash !== h) { c.lastMash = h; F.mash(c); if (c === Game.me) { Snd.osc('sine', 90, 60, .08, .3); View.shake += .15; } } } else F.punch(c, h, 'SHU'[(n % 6) >> 1], n >= 6); } else if (F.phase === 'fight') { if (n < 15) F.dodgeTo(c, 'LRD'[n - 12]); else F.fireSpecial(c); } }
  }
  /* both corners say when they're ready for a round; it starts when they both have */
  ready(choice) { if (this.over) return; this.want = this.rd + 1; this.ch = ['cuts', 'breathe', 'study', 'fire'].includes(choice) ? choice : ''; clearTimeout(this.auto); if (Game.F && Game.F.phase === 'corner') { UI.close(); View.fx.darkT = 0; } this.net.push(); this.go(); }
  go() {
    const o = this.net.other; if (this.over || this.want !== this.rd + 1 || !Game.F || Game.introEnd) return; if (!o || o.k !== this.k || !(o.rd >= this.want)) { UI.netmsg(`Waiting for ${Net.otherF.name}\u2026`); return; }
    UI.netmsg(''); if (this.rd > 0) { const c = ['cuts', 'breathe', 'study', 'fire'].includes(o.ch) ? o.ch : ''; Game.F.rest(this.side ? [c, this.ch] : [this.ch, c]); } this.rd = this.want; this.f = 0; this.acc = 0; this.mine = []; this.q = []; this.theirs = this.future[this.rd] || []; this.future = {}; this.ack = this.a0 = 0; this.heardF = 0; this.heardT = performance.now(); this.sums = {}; this.stall = 0; this.late = 0; for (const c of Game.F.f) c.lastMash = -1;
    this.D = this.aim(); Game.startRound();
  }
  write(S) { // what the other side hasn't said it has yet, and how far along I am
    S.k = this.k; S.rd = Math.max(this.rd, this.want); S.ch = this.ch; while (this.theirs[this.a0] != null) this.a0++; S.fr = [this.rd, this.f, this.a0, this.moan]; const from = this.ack, L = this.mine.slice(from, from + 110); S.in = [this.rd, from, L.join('')]; const h = this.f - this.f % 120; if (this.sums[h]) S.hs = [this.rd, h, this.sums[h]]; else delete S.hs;
  }
  hear(s) {
    if (s.k !== this.k || this.over && this.done) return; const now = performance.now(), F = Array.isArray(s.fr) ? s.fr : null, I = Array.isArray(s.in) ? s.in : null;
    if (F && F[0] === this.rd) { if (F[2] > this.ack) this.ack = Math.min(this.mine.length, F[2] | 0); if (F[1] >= this.heardF) { this.heardF = F[1]; this.heardT = now; } if (F[3] > (this.theirMoan || 0)) { this.theirMoan = F[3]; this.extra = Math.min(12, this.extra + 1); this.D = Math.min(26, this.D + 1); } }
    if (I && typeof I[2] === 'string' && I[0] >= this.rd && I[0] <= this.rd + 1 && I[1] >= 0) { const L = I[0] === this.rd ? this.theirs : this.future[I[0]] = this.future[I[0]] || []; let i = I[1] | 0; if (i > 60000) return; for (const t of I[2].match(/[(-Y][a-p]{0,2}/g) || []) { if (L[i] == null) L[i] = t; i++; } }
    if (Array.isArray(s.hs) && s.hs[0] === this.rd && this.sums[s.hs[1]] && this.sums[s.hs[1]] !== s.hs[2]) this.split(); this.go();
  }
  sum() { let h = 7; for (const c of Game.F.f) for (const v of [c.x * 1e4, c.z * 1e4, c.hp * 100, c.st * 100, c.hype * 10]) h = Math.imul(h, 31) + Math.round(v) | 0; return h >>> 0; }
  /* the count runs slow for both, so the fall can be seen; and whoever is ahead eases off a touch */
  pace(real) { const F = Game.F; let k = F.phase === 'down' && F.down && F.down.t < -1.05 ? .3 : 1; const them = this.heardF + (performance.now() - this.heardT + this.net.rtt / 2) / 1000 / NFR, lead = this.f - them; if (k === 1 && lead > 2 && F.phase === 'fight') k = lead > 8 ? .85 : .95; return this.stuck ? real * .02 : real * k; }
  run(inp, dt) {
    const F = Game.F, on = () => Game.F === F && ['fight', 'down', 'rise'].includes(F.phase); if (!on()) return; const real = this.stuck ? dt * 50 : dt; this.acc = Math.min(.12, (this.acc || 0) + real); this.stuck = false; const idle = !!UI.cur || document.hidden;
    while (this.mine.length <= this.f + this.D) this.mine.push(this.take(idle ? {} : inp));
    while (this.acc >= NFR && on()) {
      const t = this.theirs[this.f], m = this.mine[this.f]; if (t == null) { this.stuck = true; break; } while (this.mine.length <= this.f + this.D) this.mine.push(this.take(idle ? {} : inp));
      const [a, b] = this.side ? [t, m] : [m, t]; this.apply(F.f[0], a); this.apply(F.f[1], b); this.acc -= NFR; this.f++; for (let i = 0; i < 2 && on(); i++) F.update(STEP); if (on() && this.f % 120 === 0) { this.sums[this.f] = this.sum(); if (this.extra > 0 && this.f % 600 === 0) this.extra--; } if (on() && this.f % 40 === 0) { const g = this.aim(); if (g < this.D) this.D--; else if (g > this.D + 1) this.D++; }
    }
    if (this.stuck) { this.stall += real; if (this.stall > .05 && !this.cried) { this.cried = 1; this.moan++; } if (this.stall > 1) UI.netmsg(`Waiting for ${Net.otherF ? Net.otherF.name : 'them'}\u2026${this.stall > 4 ? ' ' + Math.max(0, Math.ceil(16 - this.stall)) : ''}`); if (this.stall > 16) this.lost(); } else { if (this.stall > 1) UI.netmsg(''); this.stall = 0; this.cried = 0; }
    UI.netping(this.net.rtt);
  }
  lost(quit) { // the other corner is empty: the fight is yours
    if (this.over) return; const F = Game.F; this.over = this.done = true; clearTimeout(this.auto); UI.netmsg(''); this.why = quit ? 'left' : 'lost'; if (!F || F.phase === 'over' || Game.introEnd || F.phase === 'wait') { Net.key && Net.away(); Game.quit(); UI.netEnd(quit ? 'They left before the bell.' : 'The connection dropped before the bell.'); return; } UI.close(); F.emit = (n, x) => Game.on(n, x); Game.state = 'fight'; F.end(Game.me, 'Walkover'); setTimeout(() => { if (Net.match === this) Net.away(); }, 0);
  }
  split() { if (this.over) return; this.over = this.done = true; UI.netmsg(''); Game.quit(); UI.netEnd('The two sides stopped agreeing on what happened, so this one doesn\u2019t count.'); }
  end() { this.over = true; setTimeout(() => { this.done = true; }, 4000); } // keep talking a moment, so they see the last punch too
}

/* ---- screens ---- */
{
  ICONS.net = 'M12 3a9 9 0 1 0 .1 0M3 12h18M12 3q-8 9 0 18M12 3q8 9 0 18';
  const S = UI.show, B = UI.back, G = UI.go, foot = UI.modeFoot, note = UI.modeNote, res = UI.modeResult, tp = UI.tape, menu = UI.menu, corner = UI.corner, inp = UI.input, on0 = Game.on, quit = Game.quit;
  Object.assign(UI, {
    netmsg(t) { let e = $('#netmsg'); if (!e) { e = document.createElement('div'); e.id = 'netmsg'; e.setAttribute('role', 'status'); document.body.append(e); } if (e.textContent !== t) e.textContent = t; e.hidden = !t; }, netping(ms) { const v = Math.round(ms / 5) * 5; if (v !== this.pv && (this.pt || 0) < View.t) { this.pt = View.t + 1; this.pv = v; $('#rd').dataset.ping = v + ' ms'; } },
    menu() { return menu.call(this).replace(/<button class="tile[^"]*" data-do="show:quick">/, m => tile('net', 'Online', 'Fight a real person', 'show:online', 'hotnet') + m); },
    show(n, a) { if (Net.link && !['netroom', 'choose'].includes(n)) Net.leave(); if (this.hunt && n !== 'nethunt') this.hunt = null; if (n === 'netroom') { this.go('netroom'); return; } return S.call(this, n, a); },
    back() { const m = { online: 'menu', netroom: 'online', nethunt: 'online', netdone: 'online' }[this.cur]; if (this.cur === 'netleave') return this.close(); return m ? this.show(m) : B.call(this); },
    online() {
      const r = Save.s.netRec || { w: 0, l: 0 }, code = this.a.code || ''; return this.dock(this.top('Online', 'menu'), `<div class="netgo">${this.corner1(this.mine(), 'red', 'me')}<label class="fld"><span>Your name</span><input id="netname" maxlength="14" autocomplete="off" spellcheck="false" value="${esc(Net.name())}" data-in="netname"></label></div>${this.a.msg ? `<p class="lead netbad" role="alert">${esc(this.a.msg)}</p>` : ''}<div class="grid2">${btn('Find an opponent<small>Whoever else is looking right now</small>', 'nethunt', 'main big')}${btn('Fight a friend<small>Get a code and send it to them</small>', 'nethost', 'big')}</div><div class="netjoin"><label class="fld"><span>Got a code?</span><input id="netcode" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCDE" value="${esc(code)}"></label>${btn('Join', 'netjoin')}</div><p class="hint">Everyone fights on equal stats, whoever they pick.${r.w + r.l ? ` Your online record: ${r.w}\u2013${r.l}.` : ''}</p>`);
    },
    nethunt() { return `<div class="scr mid"><h2>Finding an opponent</h2><p class="lead" id="nethunt">${esc(this.a.msg || 'Looking\u2026')}</p><div class="foot">${btn('Get a code for a friend', 'nethost')}${btn('Stop looking', 'show:online', 'ghost')}</div></div>`; },
    netroom() {
      const N = Net, me = N.read(N.st.f), o = N.both ? N.otherF : null, r = N.rules(N.host ? N.set : N.other && N.other.set), side = (f, c, t, ok) => { const k = 'nr' + c; if (f) { const id = `${k}-${f.sid}-${JSON.stringify(f.look).length}-${f.look.glove}${f.look.skin}${f.look.hair}${f.look.trunk}`.replace(/[^\w-]/g, ''); this.pool[id] = { ...f, id }; f = this.pool[id]; } return `<div class="side ${c}">${f ? shot(f, 'lg') : '<span class="shot lg q">?</span>'}<span><b>${f ? esc(f.name) : 'Nobody yet'}</b><small>${f ? (f.nick ? esc(f.nick) + ', ' : '') + STYLES[f.style].name : t}</small><em>${f ? ok ? 'Gloves on' : 'Getting ready' : ''}</em></span></div>`; };
      const sel = (k, l, L) => `<label class="fld"><span>${l}</span><select data-in="net:${k}" ${N.mine ? 'disabled' : ''}>${L.map(([v, n]) => `<option value="${v}" ${+N.set[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`, link = this.netlink();
      return this.dock(`<div class="top">${btn('Leave', 'show:online', 'ghost')}<h2>${this.found ? 'Opponent found' : 'Fight a friend'}</h2></div>`, `${this.a.msg ? `<p class="lead netbad" role="alert">${esc(this.a.msg)}</p>` : ''}${!o ? `<div class="netcode"><small>Your code</small><b>${N.code}</b><p>${link ? 'Send the link, or have them type the code.' : 'Send your friend this page, then the code. They choose Online and type it in.'}</p>${btn(link && navigator.share && Input.touch ? 'Send the link' : link ? 'Copy the link' : 'Copy the code', 'netshare', 'main')}<p class="hint" id="netcp" role="status">Waiting for them to join\u2026</p></div>` : ''}<div class="vs">${side(me, 'red', '', N.mine)}<b>vs</b>${side(o, 'blue', 'Waiting', N.theirs)}</div>${said()}${N.host ? `<div class="opts">${sel('v', 'Venue', VENUES.map((v, i) => [i, v.name]))}${sel('r', 'Rounds', [1, 2, 3, 4, 6].map(n => [n, n]))}${sel('l', 'Round length', [[45, '45 seconds'], [60, 'One minute'], [90, '90 seconds']])}</div>` : `<p class="lead">${VENUES[r.venue].name}. ${r.rounds} ${r.rounds === 1 ? 'round' : 'rounds'} of ${r.len} seconds. ${o ? esc(o.name) + ' picks the terms.' : ''}</p>`}`, (N.mine ? '' : btn('Change fighter', 'choose:me')) + btn(N.mine ? 'Ready' : 'Touch gloves', 'netready', 'main hot', o && !N.mine ? '' : 'disabled'));
      function said() { return o ? `<p class="lead">${N.mine ? `Waiting for ${esc(o.name)} to touch gloves\u2026` : N.theirs ? `${esc(o.name)} is ready.` : 'Same stats for both. Big punches are easier to see coming than usual.'}</p>` : ''; }
    },
    netlink: () => location.protocol.startsWith('http') && !Wire.inClaude() && self === top && Net.code ? `${location.href.split('#')[0]}#fight=${Net.code}` : '',
    netleave() { return `<div class="scr mid"><h2>Leave the fight?</h2><p class="lead">It\u2019s still going on. If you leave, ${esc(Net.otherF ? Net.otherF.name : 'they')} win${Net.otherF ? 's' : ''}.</p><div class="stack">${btn('Keep fighting', 'netstay', 'main hot')}${btn('Leave', 'netquit')}</div></div>`; },
    netdone() { return `<div class="scr mid"><h2>No contest</h2><p class="lead">${esc(this.a.msg)}</p><div class="foot">${Net.both ? btn('Go again', 'netagain', 'main hot') : ''}${btn('Online', 'show:online', Net.both ? '' : 'main hot')}${btn('Menu', 'show:menu', 'ghost')}</div></div>`; },
    netEnd(msg) { this.go('netdone', { msg }); },
    netSay(e, d) { // what the room tells the page
      const inRoom = this.cur === 'netroom' || this.cur === 'choose'; if (e === 'news' || e === 'peer') { if (e === 'peer') { const d0 = this.hunt ? 1 : 0; this.hunt = null; Snd.ui('ok'); if (this.cur === 'nethunt') { this.found = d0; this.go('netroom'); return; } } if (this.cur === 'netroom') { this.a.msg = ''; this.redo(); } if (Net.mine && Net.theirs && Net.both && (inRoom || this.cur === 'nethunt')) this.netStart(); }
      if (e === 'lost') { if (this.cur === 'nethunt') return; if (inRoom) { if (this.found) { this.show('online'); this.a.msg = `${d} left.`; this.redo(); } else if (Net.host) { this.a.msg = `${d} left.`; if (this.cur === 'netroom') this.redo(); } else { this.go('online', { msg: `${d} closed the room.` }); Net.leave(); } } else if (this.cur === 'after' || this.cur === 'netdone') { const b = this.el.querySelector('[data-do="netagain"]'); if (b) { b.disabled = true; b.textContent = `${d} left`; } } }
      if (e === 'full' && !this.hunt) { Net.leave(); if (this.found) { this.netHunt(); return; } this.go('online', { msg: 'That room already has two people in it.' }); } if (e === 'version' && !this.hunt) { Net.leave(); this.go('online', { msg: d ? 'They have a newer version of the game. Reload this page, then try again.' : 'They have an older version of the game. Ask them to reload.' }); } if (e === 'gone') { if (inRoom || this.cur === 'nethunt') { this.hunt = null; this.go('online', { msg: d }); } }
    },
    async netStart() { if (this.starting) return; this.starting = 1; const cfg = Net.begin(), M = cfg.net; this.cfg = cfg; this.go('tape', { cfg, ready: false }); const wait = new Promise(r => setTimeout(r, 2600)); Snd.init(); try { await Game.prepare(cfg); await wait; } catch (e) { console.error(e); } this.starting = 0; if (M.over || Net.match !== M || this.cur !== 'tape') return; Game.begin(); },
    tape(a) { const h = tp.call(this, a); return a.cfg.net ? h.replace(/<div class="foot">[\s\S]*<\/div><\/div>$/, () => '<div class="foot"><p class="lead">The bell goes by itself. Gloves up.</p></div></div>') : h; },
    corner(F) { corner.call(this, F); const M = Game.cfg && Game.cfg.net; if (M) { const p = this.el.querySelector('h3'); if (p) p.textContent = 'What do you need? You have twenty seconds.'; clearTimeout(M.auto); M.auto = setTimeout(() => { if (Game.cfg && Game.cfg.net === M && M.want === M.rd) M.ready(''); }, 20000); } },
    modeResult(c, F, x, won, draw) { res.call(this, c, F, x, won, draw); if (c.mode === 'online') { const r = Save.s.netRec = Save.s.netRec || { w: 0, l: 0 }; if (won) r.w++; else if (!draw) r.l++; } },
    modeNote(c, won, draw) { return c.mode === 'online' ? `<p class="lead">${c.net.why ? `${esc(c.opp.name)} ${c.net.why === 'left' ? 'left the fight' : 'lost their connection'}.` : `Online record: <b>${Save.s.netRec.w}\u2013${Save.s.netRec.l}</b>.`}</p>` : note.call(this, c, won, draw); },
    modeFoot(c, won, draw) { return c.mode === 'online' ? (Net.both ? btn('Rematch', 'netagain', 'main hot') : '') + btn('Online', 'show:online', Net.both ? '' : 'main hot') + btn('Menu', 'show:menu', 'ghost') : foot.call(this, c, won, draw); },
    input(k, v, el) { if (k === 'netname') { Save.s.netName = clean(v); clearTimeout(this.nt); this.nt = setTimeout(() => Save.put(), 400); return; } if (k.startsWith('net:')) { Net.set[k[4]] = +v; Save.s.netSet = { v: Net.set.v, r: Net.set.r, l: Net.set.l }; Save.put(); if (Net.st) { Net.st.set = { ...Net.set }; Net.push(); } return; } return inp.call(this, k, v, el); },
    async netEnter(code, host) { this.found = 0; try { return await Net.enter(code, host, (e, d) => this.netSay(e, d)); } catch (e) { this.hunt = null; Net.leave(); this.go('online', { msg: e.message, code: host ? '' : code }); return false; } },
    /* Everybody looking stands in one lobby with a room of their own open. You wait in yours, and walk over to anyone who has been waiting longer. */
    async netHunt() {
      const H = this.hunt = { at: Date.now(), code: rid(5), no: {} }, live = () => this.hunt === H; let lobby = null, seen = new Map(); this.go('nethunt'); const msg = t => { const e = $('#nethunt'); if (e && live()) e.textContent = t; };
      try { lobby = await Wire.open('lobby', { peers: m => { seen = m; }, gone() { } }); if (!live()) { lobby.close(); return; } const mine = { v: NETV, c: H.code, t: H.at }; lobby.set(mine); if (!await this.netEnter(H.code, true)) return; if (!live()) return; let n = 0;
        while (live()) { await new Promise(r => setTimeout(r, 700)); if (!live()) break; if (++n % 5 === 0) lobby.set({ ...mine, q: n }); const L = [...seen].map(x => x[1]).filter(s => s && s.v === NETV && typeof s.c === 'string' && /^[A-Z2-9]{5}$/.test(s.c) && s.c !== H.code && !H.no[s.c] && +s.t > Date.now() - 36e5 && (+s.t < H.at || +s.t === H.at && s.c < H.code)).sort((a, b) => a.t - b.t); const o = L[0];
          if (o) { H.no[o.c] = 1; if (!await this.netEnter(o.c, false)) return; const t0 = Date.now(); while (live() && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 200)); if (live() && !await this.netEnter(H.code, true)) return; } else msg(n < 14 ? 'Looking\u2026' : 'Nobody else is looking yet. Leave this open and you\u2019ll be matched as soon as someone is, or send a friend a code.'); }
      } catch (e) { if (live()) { this.hunt = null; this.go('online', { msg: e.message }); } } finally { if (lobby) lobby.close(); }
    }
  });
  Object.assign(UI.act, {
    nethunt() { UI.netHunt(); }, async nethost() { UI.hunt = null; const c = rid(5); UI.go('nethunt', { msg: 'Opening a room\u2026' }); if (await UI.netEnter(c, true) && !Net.both) UI.go('netroom'); }, async netjoin() { const e = $('#netcode'), c = (e.value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) { UI.go('online', { msg: 'Codes are five letters and numbers.', code: c }); return; } await UI.netTry(c); },
    async netshare() { const l = UI.netlink(), t = `Fight me in Sunday Punch. The code is ${Net.code}.`, m = s => { const e = $('#netcp'); if (e) e.textContent = s; }; if (l && navigator.share && Input.touch) try { await navigator.share({ title: 'Sunday Punch', text: t, url: l }); m('Sent. Waiting for them to join\u2026'); return; } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(l ? `${t} ${l}` : Net.code); m('Copied. Waiting for them to join\u2026'); } catch { m(l || 'Copying isn\u2019t allowed here. Read the code out instead.'); } },
    netready() { if (!Net.both || Net.mine) return; Net.touchGloves(); UI.redo(); if (Net.theirs) UI.netStart(); }, netagain() { Game.quit(); UI.go('netroom'); if (Net.mine && Net.theirs) UI.netStart(); }, netstay() { UI.close(); }, netquit() { const N = Net, r = Save.s.netRec = Save.s.netRec || { w: 0, l: 0 }; r.l++; Save.put(); N.match.over = N.match.done = true; N.st.x = 1; N.push(); setTimeout(() => N.st && N.st.x && N.push(), 80); Game.quit(); UI.go('online', { msg: 'You left the fight.' }); setTimeout(() => { if (N.st && N.st.x) N.leave(); }, 400); }
  });
  const take = UI.act.take; UI.act.take = function (id) { take.call(this, id); if (Net.link) { Net.st.f = Net.card(); Net.push(); } };
  UI.netTry = async function (c) { UI.go('nethunt', { msg: 'Joining\u2026' }); if (!await UI.netEnter(c, false)) return; const my = Net.tok; await new Promise(r => setTimeout(r, 9000)); if (Net.tok === my && !Net.key && UI.cur === 'nethunt') { Net.leave(); UI.go('online', { msg: 'Nobody is waiting on that code. Check it with them and try again.', code: c }); } };
  Game.on = function (n, x) { on0.call(this, n, x); const M = this.cfg && this.cfg.net; if (n === 'over' && M && !M.over) M.end(); };
  Game.quit = function () { UI.netmsg(''); delete $('#rd').dataset.ping; UI.pv = null; return quit.call(this); };
  addEventListener('pagehide', () => { if (Net.link) { if (Net.st) { Net.st.x = 1; Net.push(); } Net.leave(); } });
}
