/* Lighting modes. Each one relights the ring, the menus and the picture grading. Classic is the original look. */
const LIGHTS = {
  neon: { n: 'Neon', c: ['#ff2e88', '#19e3ff'], grade: 1 },
  acid: { n: 'Acid', c: ['#b4ff1a', '#a43bff'], grade: 1 },
  blackout: { n: 'Blackout', c: ['#ffffff', '#ff2020'], grade: 2 },
  classic: { n: 'Classic', c: ['#d92f20', '#f3ead2'], grade: 0 }
};
const NEON_VENUES = [
  { c: ['#ff2e88', '#19e3ff', '#ffd23c'], haze: '#170a2a', signs: ['OPEN LATE', 'WORK THE JAB', 'NO CREDIT', 'MARLOW ST.'] },
  { c: ['#ff7a1a', '#7a5cff', '#19e3ff'], haze: '#150b2c', signs: ['BINGO', 'FIGHT NIGHT', 'HALL 88', 'LAST ORDERS'] },
  { c: ['#ffc21a', '#ff1fa8', '#19e3ff'], haze: '#22071f', signs: ['STARLITE', 'JACKPOT', 'STARLITE', 'LUCKY 7'] },
  { c: ['#19e3ff', '#ff2e88', '#b4ff1a'], haze: '#06142c', signs: ['HARBOUR', 'KNOCKOUT', 'PIER 9', 'KNOCKOUT'] },
  { c: ['#ff2b4d', '#3a7bff', '#ffd23c'], haze: '#120825', signs: ['MAIN EVENT', 'SUNDAY', 'MAIN EVENT', 'PUNCH'] },
  { c: ['#ff3ad0', '#19e3ff', '#ff7a1a'], haze: '#1a0b38', signs: ['ROOF BAR', '40 VINE', 'COCKTAILS', 'SKY HIGH'] }
];
const Lights = {
  id: 'neon', beat: 0,
  get on() { return this.id !== 'classic'; },
  get cfg() { return LIGHTS[this.id]; },
  cols(i) { return this.id === 'neon' ? NEON_VENUES[i ?? 3].c : this.id === 'acid' ? ['#b4ff1a', '#a43bff', '#19ffb0'] : this.id === 'blackout' ? ['#ffffff', '#ff2020', '#8a8a8a'] : ['#d92f20', '#1f8f96', '#f8cf3c']; },
  set(id) { this.id = LIGHTS[id] ? id : 'neon'; document.documentElement.dataset.lights = this.id; },
  /* recolour a venue for the current mode */
  venue(v, i) {
    if (!this.on) return v; const c = this.cols(i), noir = this.id === 'blackout', haze = noir ? '#060606' : this.id === 'acid' ? '#0f0a1e' : NEON_VENUES[i].haze;
    return { ...v, c, haze, mat: noir ? '#101010' : '#17102e', mat2: noir ? '#e9e9e9' : c[1], apron: noir ? '#050505' : '#0c0820', ropes: [c[0], c[1], c[0]], glow: noir ? 1.1 : 2.1, key: noir ? '#ffffff' : '#ffe9dc', keyI: noir ? .85 : .66, rimA: c[0], rimB: c[1], amb: noir ? '#4a4a4a' : '#6a58a8', ground: noir ? '#101010' : '#2a1648', tint: noir ? '#4a4a4a' : this.id === 'acid' ? '#6a55a0' : '#8a5fc0', signs: NEON_VENUES[i].signs };
  },
  tube(a, geo, c, k = 2.6) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false }); m.userData.base = m.color.clone(); a.tubes.push(m); return new THREE.Mesh(geo, m); },
  dress(a, v) {
    a.tubes = []; a.hyp = null; if (!this.on) return; const g = a.g, P = RING + .22, R = RING + .56, c = v.c, put = (m, x, y, z, r) => { m.position.set(x, y, z); if (r) m.rotation.set(...r); g.add(m); return m; };
    for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2, s = Math.sin(q), o = Math.cos(q); put(this.tube(a, new THREE.CylinderGeometry(.022, .022, R * 2, 6), c[k % 2]), s * R, .01, o * R, [0, 0, Math.PI / 2]).rotation.set(0, q, Math.PI / 2, 'YXZ'); put(this.tube(a, new THREE.CylinderGeometry(.022, .022, R * 2, 6), c[(k + 1) % 2]), s * R, -1.05, o * R).rotation.set(0, q, Math.PI / 2, 'YXZ'); }
    for (const [x, z, n] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 0], [1, -1, 1]]) { put(this.tube(a, new THREE.CylinderGeometry(.03, .03, 1.7, 8), c[n]), x * (P + .1), .8, z * (P + .1)); put(this.tube(a, new THREE.SphereGeometry(.07, 10, 8), c[2]), x * (P + .1), 1.7, z * (P + .1)); }
    [[2.5, 4.9, 0], [1.9, 5.15, 1]].forEach(([r, y, n]) => put(this.tube(a, new THREE.TorusGeometry(r, .035, 6, 4), c[n], 2.2), 0, y, 0, [Math.PI / 2, 0, Math.PI / 4]));
    // hypnotic floor: rings that crawl outwards and jump on the beat
    const u = a.hyp = { t: { value: 0 }, b: { value: 0 }, a: { value: new THREE.Color(c[0]) }, c: { value: new THREE.Color(c[1]) } };
    const f = new THREE.Mesh(new THREE.PlaneGeometry(R * 2 - .2, R * 2 - .2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,b;uniform vec3 a,c;varying vec2 p;void main(){float r=length(p),h=max(abs(p.x),abs(p.y)),q=mix(r,h,smoothstep(1.,3.,r));float w=fract(q*1.35-t*.35);float l=smoothstep(.86,.97,w)*(1.-smoothstep(.97,1.,w));vec2 g=abs(fract(p*1.4)-.5);float n=smoothstep(.485,.5,max(g.x,g.y))*.16;vec3 k=mix(a,c,.5+.5*sin(q*2.-t*.8));gl_FragColor=vec4(k*(l*(.34+b*.7)+n*(.5+b)),1.);}' }));
    put(f, 0, .006, 0, [-Math.PI / 2, 0, 0]);
    const D = v.wall === 'brick' ? 7.25 : v.wall === 'hall' ? 11.3 : v.wall === 'curtain' ? 13.2 : v.wall === 'sky' ? 13 : 15.6, y = v.wall === 'brick' ? 3.5 : v.wall === 'sky' ? 4.6 : v.wall === 'dark' ? 6.1 : 5.2, W = v.wall === 'brick' ? 2.7 : 5.4;
    for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2 + .16, s = put(new THREE.Mesh(new THREE.PlaneGeometry(W, W * .42), new THREE.MeshBasicMaterial({ map: this.sign(v.signs[k], c[k % 2], c[(k + 1) % 2]), transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })), Math.sin(q) * D, y, Math.cos(q) * D); s.material.color.setScalar(1.7); s.material.userData.base = s.material.color.clone(); a.tubes.push(s.material); s.lookAt(0, y, 0); }
  },
  sign(txt, a, b) {
    return paint(640, 270, (c, W, H) => {
      const tube = (col, fn) => { for (const [w, al, s] of [[26, .10, col], [15, .22, col], [7, 1, col], [2.4, .95, '#fff']]) { c.globalAlpha = al; c.strokeStyle = s; c.lineWidth = w; fn(); } c.globalAlpha = 1; }; c.lineJoin = c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
      tube(b, () => { c.beginPath(); c.roundRect(24, 24, W - 48, H - 48, 40); c.stroke(); }); c.font = '400 92px "Tilt Neon","Bowlby One",Impact'; tube(a, () => c.strokeText(txt, W / 2, H / 2 + 6, W - 110));
    });
  },
  /* the spinning backdrop behind the boxer on the menu */
  spiral(scene) {
    const u = this.su = { t: { value: 0 }, b: { value: 0 }, a: { value: new THREE.Color() }, c: { value: new THREE.Color() } };
    const m = this.sp = new THREE.Mesh(new THREE.CircleGeometry(5.2, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 p;void main(){p=position.xy/5.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,b;uniform vec3 a,c;varying vec2 p;void main(){float r=length(p),g=atan(p.y,p.x);float s=sin(g*4.+log(r+.02)*7.-t*1.5);float e=smoothstep(-.12,.12,s);float k=smoothstep(.0,.5,abs(s));float ed=1.-smoothstep(.0,.16,abs(s));vec3 q=mix(a*.32,c*.05,e)+mix(a,c,.5+.5*sin(g*2.+t*.7))*ed*(1.1+b*1.3);float f=(1.-smoothstep(.72,1.,r));gl_FragColor=vec4(q*(.75+b*.35)*f*smoothstep(.0,.12,r),f*.92);}' }));
    m.visible = false; m.renderOrder = -1; scene.add(m);
  },
  /* ribbons that follow your gloves */
  trails(cam) { this.tr = [0, 1].map(() => { const n = 14, g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, fog: false })); m.frustumCulled = false; m.userData = { n, h: Array.from({ length: n }, () => new THREE.Vector3()), k: 0 }; cam.add(m); return m; }); },
  trailCols(spec) { const t = spec && spec.look.trail && TRAILS[spec.look.trail]; return t ? t.c : this.on ? this.cols(View.arena.i).slice(0, 2) : null; },
  stepTrail(i, u, punching, dt) {
    const m = this.tr[i], d = m.userData; for (let j = d.n - 1; j > 0; j--) d.h[j].copy(d.h[j - 1]); d.h[0].copy(u.pos); const out = punching && u.vel.length() > 1.6 && u.vel.z < .4; d.k += ((out ? 1 : 0) - d.k) * Math.min(1, dt * (out ? 40 : 22)); m.visible = !!this.tc && d.k > .03; if (!m.visible) return;
    const p = m.geometry.attributes.position, c = m.geometry.attributes.color, C = this._c || (this._c = new THREE.Color()); for (let j = 0; j < d.n; j++) { const f = 1 - j / (d.n - 1), w = .046 * f + .004, q = d.h[j], near = Math.max(0, Math.min(1, (-q.z - .42) * 3.2)); p.setXYZ(j * 2, q.x - w * .5, q.y + w, q.z + .03); p.setXYZ(j * 2 + 1, q.x + w * .5, q.y - w, q.z + .03); if (this.tc.length > 2) C.set(this.tc[(j + (View.t * 14 | 0)) % this.tc.length]); else C.set(this.tc[i]); C.multiplyScalar(f * f * d.k * .7 * near); c.setXYZ(j * 2, C.r, C.g, C.b); c.setXYZ(j * 2 + 1, C.r * .5, C.g * .5, C.b * .5); } p.needsUpdate = c.needsUpdate = true;
  },
  waves(scene) { this.wv = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, fog: false })); m.visible = false; m.renderOrder = 8; scene.add(m); return m; }); this.wi = 0; },
  wave(p, w, hot) { if (!this.on) return; const m = this.wv[this.wi = (this.wi + 1) % 3]; m.position.copy(p); m.quaternion.copy(View.cam.quaternion); m.visible = true; m.userData = { t: 0, w }; m.material.color.set(this.cols(View.arena.i)[hot ? 0 : 1]).multiplyScalar(1.7); },
  init(view) { this.spiral(view.scene); this.trails(view.cam); this.waves(view.scene); },
  step(dt) {
    const r = View.reduce, b = this.beat = r ? .2 : Snd.pulse(), a = View.arena; const k = .72 + b * .55; for (const m of a.tubes || []) m.color.copy(m.userData.base).multiplyScalar(k); if (a.hyp) { a.hyp.t.value += dt * (r ? .15 : 1); a.hyp.b.value = b; }
    if (this.on && a.ropes) for (const q of a.ropes) q.material.emissiveIntensity = (a.v.glow || 0) * k;
    const s = this.sp; s.visible = this.on && !Game.F && Game.state === 'menu' && !!View.hero; if (s.visible) { const c = this.cols(a.i); this.su.t.value += dt * (r ? .12 : 1); this.su.b.value = b; this.su.a.value.set(c[0]); this.su.c.value.set(c[1]); s.position.set(0, 1.25, (Game.stZ || 0) - 2.4); s.quaternion.copy(View.cam.quaternion); }
    for (const m of this.wv) if (m.visible) { const u = m.userData; u.t += dt * 3.4; if (u.t >= 1) m.visible = false; else { m.scale.setScalar(.08 + u.w * (1 - (1 - u.t) ** 2)); m.material.opacity = (1 - u.t) * .8; } }
    for (const h of View.holo || []) h.emissive.setHSL((View.t * .25) % 1, .9, .32);
  }
};
/* glove finishes: extra material settings on top of the kit colour */
const FINISH = {
  gold: { color: '#ffb21a', roughness: .16, emissive: '#6a3600', emissiveIntensity: .8 }, chrome: { color: '#dfe8f2', roughness: .08, emissive: '#3a4a66', emissiveIntensity: .8 }, glow: { glow: 1, roughness: .3 }, lava: { color: '#260703', roughness: .5, emissive: '#ff3a00', emissiveIntensity: 1 }, holo: { color: '#26224a', roughness: .12, holo: 1, emissiveIntensity: 1 }
};
function finish(m, fin, colour) { const f = FINISH[fin]; if (!f) return; if (f.color) m.color.set(f.color); m.roughness = f.roughness; if (f.emissive) m.emissive.set(f.emissive); if (f.glow) m.emissive.set(colour); m.emissiveIntensity = f.emissiveIntensity || 1.1; if (f.holo) { m.emissive.set('#a0f'); View.holo = (View.holo || []).slice(-7); View.holo.push(m); } }
const TRAILS = { fire: { c: ['#ff5a00', '#ffc21a'] }, ice: { c: ['#8fe8ff', '#3a7bff'] }, toxic: { c: ['#b4ff1a', '#19ffb0'] }, rainbow: { c: ['#ff2e4d', '#ff9a1a', '#ffe81a', '#2eff6a', '#19c8ff', '#a43bff'] } };
