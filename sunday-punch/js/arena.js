/* The room: ring, ropes, crowd, lights. One builder, six venues. */
const RING = 2.9;
function paint(w, h, fn, o = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } if (o.near) { t.magFilter = THREE.NearestFilter; } return t;
}
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

function matTexture(v) {
  return paint(1024, 1024, (c, S) => {
    c.fillStyle = v.mat; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) { c.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.04)'; c.fillRect(rnd() * S, rnd() * S, rnd() * 40, 1 + rnd() * 2); }
    c.strokeStyle = v.mat2; c.lineWidth = 26; c.strokeRect(70, 70, S - 140, S - 140); c.lineWidth = 6; c.strokeRect(102, 102, S - 204, S - 204);
    c.save(); c.translate(S / 2, S / 2); c.fillStyle = v.mat2; c.beginPath(); c.arc(0, 0, 232, 0, 7); c.fill(); c.strokeStyle = v.mat; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 210, 0, 7); c.stroke();
    c.fillStyle = v.mat; c.font = '900 104px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (v.brand) { c.save(); c.scale(6.6, 6.6); c.translate(-24, -24); c.strokeStyle = v.mat; c.lineWidth = 2.6; c.lineJoin = c.lineCap = 'round'; c.stroke(new Path2D(v.brand.v)); c.restore(); } else { c.fillText('SUNDAY', 0, -48, 380); c.fillText('PUNCH', 0, 58, 340); } c.restore();
    c.fillStyle = v.mat2; c.font = '900 58px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center';
    for (let i = 0; i < 4; i++) { c.save(); c.translate(S / 2, S / 2); c.rotate(i * Math.PI / 2); c.fillText(['OKAY COLA', 'BRASS BELL RADIO', 'OKAY COLA', 'HALF-PAST GYM CO.'][i], 0, 336, 560); c.restore(); }
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(90,40,25,${.03 + rnd() * .06})`; c.beginPath(); c.ellipse(rnd() * S, rnd() * S, 6 + rnd() * 26, 4 + rnd() * 18, rnd() * 3, 0, 7); c.fill(); }
  });
}
function crowdTexture() { // 8 people x 2 poses, 24x32 pixel art; red = shirt mask, green = skin mask, blue = detail
  return paint(8 * 24, 64, (c) => {
    const p = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
    for (let i = 0; i < 8; i++) for (let q = 0; q < 2; q++) {
      const X = i * 24, Y = q * 32, sh = ['#f00', '#d00', '#b00'][i % 3], sk = ['#0f0', '#0c0', '#080', '#050'][(i * 3 + (i >> 2)) % 4], up = q * 2;
      p(X + 5, Y + 17 - up, 14, 16 + up, sh); p(X + 7, Y + 16 - up, 10, 2, sh); p(X + 10, Y + 14 - up, 4, 3, sk); p(X + 8, Y + 6 - up, 8, 9, sk);
      const hair = ['#111', '#222', '#333', '#111'][i % 4]; if (i !== 3) p(X + 8, Y + 4 - up, 8, 3, hair); if (i === 1 || i === 6) { p(X + 7, Y + 5 - up, 2, 9, hair); p(X + 15, Y + 5 - up, 2, 9, hair); } if (i === 4) { p(X + 6, Y + 5 - up, 12, 2, '#a00'); p(X + 8, Y + 2 - up, 8, 3, '#a00'); }
      p(X + 10, Y + 9 - up, 1, 2, '#000'); p(X + 13, Y + 9 - up, 1, 2, '#000'); if (q) p(X + 10, Y + 12 - up, 4, 2, '#000');
      if (q) { const h = i % 2 ? 3 : 0; p(X + 3, Y + 4 + h, 3, 14, sh); p(X + 18, Y + 6 - h + 1, 3, 12, sh); p(X + 3, Y + 1 + h, 3, 4, sk); p(X + 18, Y + 3 - h + 1, 3, 4, sk); } else { p(X + 3, Y + 18, 3, 10, sh); p(X + 18, Y + 18, 3, 10, sh); }
    }
  }, { near: 1 });
}

class Arena {
  constructor(scene) { this.scene = scene; this.g = new THREE.Group(); scene.add(this.g); this.t = 0; this.excite = .2; this.crowdTex = crowdTexture(); this.crowdTex.minFilter = THREE.NearestFilter; this.crowdTex.generateMipmaps = false; this.crowdTex.colorSpace = THREE.NoColorSpace; }
  build(i) {
    const bk = this.brand ? this.brand.n : ''; if (this.i === i && this.lk === Lights.id && this.bk === bk) return; this.bk = bk; this.i = i; this.lk = Lights.id; const v = this.v = Object.assign({}, Lights.venue(VENUES[i], i), this.brand && Lights.id !== 'blackout' ? { mat2: this.brand.c[0], brand: this.brand } : { brand: this.brand }), g = this.g;
    while (g.children.length) { const c = g.children[0]; c.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } if (o.shadow) o.shadow.dispose?.(); }); g.remove(c); }
    const S = (c, r = .8, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x }), add = (geo, m, x = 0, y = 0, z = 0, o = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); o.add(q); return q; };
    const col = h => new THREE.Color(h); this.scene.background = col(v.haze); this.scene.fog = new THREE.FogExp2(v.haze, v.wall === 'brick' ? .035 : .042);
    RIM.uRimA.value = col(v.rimA).multiplyScalar(.75); RIM.uRimB.value = col(v.rimB).multiplyScalar(.75);
    // ring
    const R = RING + .55, floor = add(new THREE.BoxGeometry(R * 2, .12, R * 2), [S(v.apron), S(v.apron), S('#fff', .9, { map: matTexture(v) }), S(v.apron), S(v.apron), S(v.apron)], 0, -.06, 0); floor.receiveShadow = true;
    const banner = paint(1024, 160, (c, W, H) => { c.fillStyle = v.apron; c.fillRect(0, 0, W, H); c.fillStyle = v.mat2 === v.apron ? v.mat : v.mat2; c.fillRect(0, 0, W, 10); c.fillStyle = '#f3ead2'; c.font = '900 84px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((v.brand ? v.brand.n : v.name).toUpperCase(), W / 2, H / 2 + 6, W - 80); });
    for (let k = 0; k < 4; k++) { const m = add(new THREE.PlaneGeometry(R * 2, 1), S('#fff', .7, { map: banner, emissive: '#fff', emissiveMap: banner, emissiveIntensity: .25 })); m.rotation.y = k * Math.PI / 2; m.position.set(Math.sin(k * Math.PI / 2) * R, -.62, Math.cos(k * Math.PI / 2) * R); }
    const post = new THREE.CylinderGeometry(.055, .055, 1.65, 10), P = RING + .22; this.ropes = [];
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 0], [1, -1, 1]].forEach(([x, z, n]) => {
      add(post, S('#39322e', .35, { metalness: .6 }), x * P, .72, z * P).castShadow = true;
      for (let r = 0; r < 4; r++) { const t = add(new THREE.BoxGeometry(.13, .17, .3), S(n ? '#f3ead2' : k2(v, x), .45), x * (P - .1), .38 + r * .33, z * (P - .1)); t.rotation.y = Math.atan2(x, z); }
    });
    function k2(v, x) { return x > 0 ? '#d92f20' : '#2456b8'; }
    for (let k = 0; k < 4; k++) for (let r = 0; r < 4; r++) {
      const m = add(new THREE.CylinderGeometry(.021, .021, P * 2 - .2, 7, 14), S(v.ropes[r % 3], .5, v.glow ? { emissive: v.ropes[r % 3], emissiveIntensity: v.glow } : {})); const a = k * Math.PI / 2; m.rotation.set(0, a, Math.PI / 2, 'YXZ'); m.position.set(Math.sin(a) * (P - .1), .38 + r * .33, Math.cos(a) * (P - .1)); m.castShadow = r === 3; this.ropes.push(m);
      m.userData = { a, y: m.position.y, base: m.geometry.attributes.position.array.slice(), amp: 0, at: 0, v: 0 };
    }
    // stool + bucket in each corner outside
    for (const s of [1, -1]) { add(new THREE.CylinderGeometry(.18, .18, .06, 12), S(s > 0 ? '#d92f20' : '#2456b8'), s * (P + .28), .1, s * (P + .1)); add(new THREE.CylinderGeometry(.13, .1, .24, 10), S('#aeb6ba', .3, { metalness: .7 }), s * (P + .02), .12, s * (P + .32)); }
    add(new THREE.CircleGeometry(40, 32), S(v.wall === 'brick' ? '#5a4030' : v.wall === 'sky' ? '#2a2a33' : '#1c1412', .85), 0, -1.12, 0).rotation.x = -Math.PI / 2;
    this.walls(v, add, S); this.crowd(v); this.rig(v, add, S); Lights.dress(this, v);
    // lights
    const key = new THREE.SpotLight(v.key, 60 * v.keyI, 0, .62, .55, 1.6); key.position.set(1.1, 6.6, 2.2); key.target.position.set(0, .4, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 2; key.shadow.camera.far = 12; key.shadow.bias = -.0006; key.shadow.normalBias = .02; g.add(key, key.target); this.key = key; this.keyBase = key.intensity;
    const b = new THREE.DirectionalLight(v.rimA, .9); b.position.set(-4, 3, -3); const d = new THREE.DirectionalLight(v.rimB, .7); d.position.set(4, 2.5, -4); g.add(b, d, new THREE.HemisphereLight(v.amb, v.ground || '#5a4038', 1.45));
  }
  walls(v, add, S) {
    const B = o => new THREE.MeshBasicMaterial(o);
    if (v.wall === 'brick' || v.wall === 'hall') {
      const brick = v.wall === 'brick', t = paint(512, 256, (c, W, H) => {
        c.fillStyle = brick ? '#4a2018' : '#4c3422'; c.fillRect(0, 0, W, H);
        if (brick) for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const q = rnd(); c.fillStyle = q < .33 ? '#8a3f2c' : q < .66 ? '#7a3425' : '#964a33'; c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); }
        else for (let x = 0; x < 16; x++) { c.fillStyle = x % 2 ? '#7d5533' : '#734d2d'; c.fillRect(x * 32 + 1, 0, 30, H); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x * 32 + 10, 0, 2, H); }
      });
      for (let k = 0; k < 4; k++) { const m = t.clone(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(4, 1.6); const D = brick ? 7.4 : 11.5, w = add(new THREE.PlaneGeometry(D * 2, 7), S(v.tint || '#fff', .95, { map: m, emissive: v.tint || '#fff', emissiveMap: m, emissiveIntensity: brick ? .32 : .25 })); w.rotation.y = k * Math.PI / 2 + Math.PI; w.position.set(Math.sin(k * Math.PI / 2) * D, 2.3, Math.cos(k * Math.PI / 2) * D);
        const at = (geo, mt, u, y, z = .06) => { const q = new THREE.Mesh(geo, mt); q.position.set(u, y - 2.3, z); w.add(q); return q; };
        if (brick) { for (const u of [-4.4, 0, 4.4]) { at(new THREE.PlaneGeometry(1.9, 1.3), B({ color: v.glow ? '#3a2a66' : '#ffe6b0' }), u, 4.3); for (const o of [-.32, .32]) at(new THREE.PlaneGeometry(.06, 1.3), B({ color: '#3a2519' }), u + o, 4.3, .08); at(new THREE.PlaneGeometry(1.9, .06), B({ color: '#3a2519' }), u, 4.3, .08); }
          const posters = [['BOXING', 'FRI 8PM', '#e9c66a', '#7c2318'], ['WORK', 'THE JAB', '#d92f20', '#f2ead6'], ['MARLOW', 'ST. GYM', '#f2ead6', '#1f8f96'], ['HANDS', 'UP!', '#1f8f96', '#f2ead6']];
          [-2.2, 2.2].forEach((u, j) => { const p = posters[(k + j * 2) % 4]; at(new THREE.PlaneGeometry(1.1, 1.6), S('#fff', .9, { map: paint(176, 256, c => { c.fillStyle = p[2]; c.fillRect(0, 0, 176, 256); c.fillStyle = p[3]; c.textAlign = 'center'; c.font = '900 40px "Bowlby One",Impact'; c.fillText(p[0], 88, 60, 156); c.fillText(p[1], 88, 230, 156); c.beginPath(); c.arc(88, 138, 48, 0, 7); c.fill(); c.fillRect(66, 170, 44, 28); }), emissive: '#442', emissiveIntensity: .4 }), u, 2.4); });
          for (const u of [-5.4, 5.6]) { const bag = at(new THREE.CapsuleGeometry(.24, .8, 6, 14), S(k % 2 ? '#7c2318' : '#3a2a22', .5), u, 1.1, 1.1); bag.castShadow = false; at(new THREE.CylinderGeometry(.012, .012, 3, 4), S('#999'), u, 3, 1.1); }
        } else { // bunting
          const cols = ['#c7382a', '#e8dfc8', '#1d6f73']; for (let j = 0; j < 26; j++) { const u = -11 + j * .88, tr = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-.36, 0, 0, .36, 0, 0, 0, -.7, 0], 3)); const m = at(tr, B({ color: cols[j % 3], side: 2 }), u, 4.7 - Math.sin(j / 25 * Math.PI * 3) ** 2 * .5, .2); m.material.color.multiplyScalar(.6); }
        } }
    } else if (v.wall === 'curtain') {
      const t = paint(512, 64, (c, W, H) => { for (let x = 0; x < W; x++) { const q = .5 + .5 * Math.sin(x / W * Math.PI * 32); c.fillStyle = `rgb(${50 + q * 100 | 0},${6 + q * 10 | 0},${10 + q * 12 | 0})`; c.fillRect(x, 0, 1, H); } }, { rep: [6, 1] });
      const m = add(new THREE.CylinderGeometry(15, 15, 11, 48, 1, true), B({ map: t, side: 1, fog: false }), 0, 3.5, 0); m.material.color.set(v.tint || '#998'); this.bulbs(14.4, 5.6, 90, '#ffd66e'); this.bulbs(14.4, 6.3, 90, '#ffb43c');
      for (let k = 0; k < 4; k++) { const s = add(new THREE.PlaneGeometry(6.4, 2), B({ map: paint(512, 160, c => { c.fillStyle = '#2a0508'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#ffd66e'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 144); c.fillStyle = '#ffd66e'; c.font = '900 84px "Bowlby One",Impact'; c.textAlign = 'center'; c.fillText('STARLITE', 256, 112, 460); }), fog: false })); const a = k * Math.PI / 2 + .4; s.position.set(Math.sin(a) * 13.6, 5, Math.cos(a) * 13.6); s.lookAt(0, 3, 0); }
    } else if (v.wall === 'sky') {
      const t = paint(1024, 512, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1226'); g.addColorStop(.45, '#3b2350'); g.addColorStop(.7, '#c4503f'); g.addColorStop(.82, '#ffb35c'); c.fillStyle = g; c.fillRect(0, 0, W, H); for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(255,240,220,${rnd()})`; c.fillRect(rnd() * W, rnd() * H * .45, 2, 2); }
        for (const [c1, h, wl] of [['#5a2b48', 190, '#ffb35c'], ['#2a1a33', 140, '#ffd98a']]) { let x = 0; while (x < W) { const w = 18 + rnd() * 46, q = h * (.45 + rnd() * .8); c.fillStyle = c1; c.fillRect(x, H - q, w, q); if (rnd() < .3) c.fillRect(x + w / 2, H - q - 22, 2, 22); for (let y = H - q + 6; y < H; y += 8) for (let u = x + 4; u < x + w - 4; u += 6) if (rnd() < .32) { c.fillStyle = wl; c.fillRect(u, y, 3, 4); } x += w + rnd() * 6; } } }, { near: 1 });
      add(new THREE.CylinderGeometry(24, 24, 20, 48, 1, true), B({ map: t, side: 1, fog: false }), 0, 5.4, 0); t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2; this.bulbs(9.5, 3.4, 60, '#ffd98a', .5);
      add(new THREE.CylinderGeometry(1.1, 1.1, 2, 14), S('#5a3a28'), -11, 2.6, -11); add(new THREE.ConeGeometry(1.3, .9, 14), S('#3a2519'), -11, 4, -11);
    } else {
      add(new THREE.CylinderGeometry(24, 24, 18, 48, 1, true), B({ color: v.haze, side: 1, fog: false }), 0, 5, 0).material.color.multiplyScalar(.55);
      const t = paint(1024, 48, c => { c.fillStyle = '#1a0806'; c.fillRect(0, 0, 1024, 48); c.fillStyle = v.rimA; c.font = '900 32px "Bowlby One",Impact'; c.textBaseline = 'middle'; c.fillText('LIVE TONIGHT  *  TWELVE-OUNCE LEATHER  *  OKAY COLA  *  NO REFUNDS  *', 8, 27, 1010); }, { rep: [3, 1], near: 1 }); this.ticker = t;
      add(new THREE.CylinderGeometry(15.8, 15.8, .9, 64, 1, true), B({ map: t, side: 1, fog: false }), 0, 4.55, 0); t.repeat.x = -3;
    }
    if (v.wall !== 'dark') this.ticker = null;
  }
  bulbs(r, y, n, c, sag = 0) { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), fog: false }), n), q = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; m.setMatrixAt(i, q.makeTranslation(Math.sin(a) * r, y - Math.abs(Math.sin(i / n * Math.PI * 8)) * sag * 1.6, Math.cos(a) * r)); } this.g.add(m); }
  crowd(v) {
    const n = v.crowd, geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(.78, 1.04); geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
    const P = new Float32Array(n * 3), A = new Float32Array(n * 4), C = new Float32Array(n * 3), cl = ['#d9402b', '#f0c33c', '#e9dfc7', '#24767b', '#334a78', '#4a2b22', '#8c8a80', '#b8552e', '#2e2a2a', '#d9c39a'].map(c => new THREE.Color(c)); let i = 0, row = 0;
    const gym = v.wall === 'brick', D0 = gym ? 5 : 5.2, max = gym ? 6.4 : v.wall === 'hall' ? 10.8 : v.wall === 'curtain' ? 13 : v.wall === 'sky' ? 9 : 19;
    while (i < n) { const d = D0 + row * .82; if (d > max) break; const per = Math.floor(d * 2 / .62), y = -1.12 + (gym ? .5 : .52) + row * (v.wall === 'dark' ? .36 : .24); for (let k = 0; k < 4; k++) for (let j = 0; j < per && i < n; j++) { if (gym && rnd() < .55) continue; const u = (j + .5) / per * 2 - 1 + (rnd() - .5) * .03, a = k * Math.PI / 2, r = d + rnd() * .15; P.set([Math.cos(a) * u * d + Math.sin(a) * r, y, -Math.sin(a) * u * d + Math.cos(a) * r], i * 3); A.set([rnd() * 8 | 0, rnd(), rnd(), rnd()], i * 4); const c = cl[rnd() * cl.length | 0]; C.set([c.r, c.g, c.b], i * 3); i++; } row++; }
    geo.setAttribute('ip', new THREE.InstancedBufferAttribute(P, 3)); geo.setAttribute('ia', new THREE.InstancedBufferAttribute(A, 4)); geo.setAttribute('ic', new THREE.InstancedBufferAttribute(C, 3)); geo.instanceCount = i;
    const hz = new THREE.Color(v.haze), lt = new THREE.Color(v.key).lerp(new THREE.Color(v.rimA), .35);
    this.cu = { t: { value: 0 }, ex: { value: .2 }, map: { value: this.crowdTex }, hz: { value: hz }, lt: { value: lt }, br: { value: gym ? .75 : v.wall === 'dark' ? .4 : .5 }, fl: { value: gym ? 0 : 1 }, gl: { value: v.glow ? 1 : 0 }, g1: { value: new THREE.Color(v.rimA) }, g2: { value: new THREE.Color(v.rimB) } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: 2, uniforms: this.cu, vertexShader: `attribute vec3 ip,ic;attribute vec4 ia;uniform float t,ex;varying vec2 vU;varying vec3 vC;varying float vD,vF,vS;
      void main(){float hype=step(ia.w,ex*1.15-.05);float b=abs(sin(t*(3.+ia.y*3.)+ia.z*6.3))*(.02+hype*.13*ex);float pose=hype*step(.35,sin(t*(2.+ia.z*2.)+ia.y*6.3)*.5+.5);
      vec3 p=ip;p.y+=b;vec3 f=normalize(vec3(ip.x,0.,ip.z));vec3 r=vec3(f.z,0.,-f.x);p+=r*position.x+vec3(0.,position.y,0.);vU=vec2((ia.x+uv.x)/8.,(uv.y+1.-pose)*.5);vC=ic;vS=.7+ia.z*.6;
      vF=step(.9965-.006*ex,fract(sin(floor(t*9.)*12.9+ia.y*78.2+ia.z*37.7)*43758.5));vec4 e=modelViewMatrix*vec4(p,1.);vD=length(ip.xz);gl_Position=projectionMatrix*e;}`,
      fragmentShader: `uniform sampler2D map;uniform vec3 hz,lt;uniform float br,fl,gl;uniform vec3 g1,g2;varying vec2 vU;varying vec3 vC;varying float vD,vF,vS;void main(){vec4 c=texture2D(map,vU);if(c.a<.5)discard;vec2 lq=vU*vec2(8.,2.)-floor(vU*vec2(8.,2.));vec3 k=c.r>.55&&c.g<.3?vC*c.r:c.g>.25&&c.r<.2?vec3(.95,.62,.42)*pow(c.g,1.2):vec3(.06,.04,.035)+c.b*.12;
      k*=lt*br*vS*clamp(1.25-(vD-5.)*.075,.16,1.);k=mix(k,hz,clamp((vD-5.)*.05,0.,.6));float d=length((vU*vec2(8.,2.)-floor(vU*vec2(8.,2.))-vec2(.5,.55))*vec2(1.,1.3));k+=fl*vF*(1.-smoothstep(.0,.24,d))*vec3(6.,6.,5.6);float gs=gl*step(.62,fract(vS*91.7))*step(.12,lq.x)*step(lq.x,.24)*step(.58,lq.y);k+=gs*mix(g1,g2,step(.5,fract(vS*37.3)))*2.2;gl_FragColor=vec4(k,1.);}` }));
    m.frustumCulled = false; this.g.add(m); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);
  }
  rig(v, add, S) {
    this.cones = []; if (!v.rig) { for (const x of [-1.6, 1.6]) { add(new THREE.ConeGeometry(.42, .3, 16, 1, true), S('#2c4a3a', .5, { side: 2 }), x, 4.4, 0); const b = add(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff3cf' }), x, 4.3, 0); b.material.color.multiplyScalar(2.6); add(new THREE.CylinderGeometry(.012, .012, 2, 4), S('#222'), x, 5.5, 0); this.cone(x, 4.25, 0, x * .5, 0, .35, v.key, .1); } return; }
    const H = 5.4, w = 2.9, bar = S('#2a2422', .5, { metalness: .5 });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; for (const o of [0, .32]) { const b = add(new THREE.BoxGeometry(w * 2 + .4, .06, .06), bar, Math.sin(a) * w, H + o, Math.cos(a) * w); b.rotation.y = a; } for (let j = -3; j <= 3; j++) { const u = j * .9, x = Math.cos(a) * u + Math.sin(a) * w, z = -Math.sin(a) * u + Math.cos(a) * w, l = add(new THREE.CylinderGeometry(.13, .17, .22, 10), bar, x, H - .1, z), e = add(new THREE.CircleGeometry(.14, 12), new THREE.MeshBasicMaterial({ color: j % 2 ? v.rimA : v.key, fog: false }), x, H - .22, z); e.material.color.multiplyScalar(2.4); e.rotation.x = Math.PI / 2; if (j % 3 === 0) this.cone(x, H - .2, z, x * .3, z * .3, .9, j ? v.rimA : v.key, .06); } }
    if (v.rig > 1) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + .3, m = this.cone(Math.sin(a) * 13, 9.5, Math.cos(a) * 13, Math.sin(a) * 6, Math.cos(a) * 6, 1.3, k % 2 ? v.rimA : v.rimB, .12); m.userData.sweep = k; }
  }
  cone(x, y, z, tx, tz, r, c, a) {
    const L = Math.hypot(x - tx, y, z - tz), g = new THREE.CylinderGeometry(.1, r, L, 18, 1, true); g.translate(0, -L / 2, 0);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: { c: { value: new THREE.Color(c) }, a: { value: a }, L: { value: L } }, vertexShader: 'varying float h;varying vec3 n,e;uniform float L;void main(){h=-position.y/L;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float a;varying float h;varying vec3 n,e;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.2);gl_FragColor=vec4(c*a*f*(1.-h)*(1.-h*.4),1.);}' }));
    m.position.set(x, y, z); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(tx - x, -y, tz - z).normalize()); m.userData.q = m.quaternion.clone(); this.g.add(m); this.cones.push(m); return m;
  }
  bumpRope(x, z, f) { for (const r of this.ropes) { const s = Math.sin(r.userData.a), c = Math.cos(r.userData.a), d = RING - (x * s + z * c); if (d < .7) { r.userData.v += f; r.userData.at = x * c - z * s; } } }
  update(dt) {
    this.t += dt; if (!this.cu) return; this.cu.t.value = this.t; this.cu.ex.value += (this.excite - this.cu.ex.value) * Math.min(1, dt * 3); this.excite += (.22 - this.excite) * Math.min(1, dt * .35);
    if (this.ticker) this.ticker.offset.x -= dt * .02;
    for (const c of this.cones) if (c.userData.sweep != null) { const e = this._e || (this._e = new THREE.Euler()), q = this._q || (this._q = new THREE.Quaternion()), k = c.userData.sweep; q.setFromEuler(e.set(Math.sin(this.t * .5 + k) * .3, 0, Math.cos(this.t * .37 + k * 2) * .3)); c.quaternion.copy(c.userData.q).multiply(q); }
    for (const r of this.ropes) { const u = r.userData; if (Math.abs(u.amp) < .0005 && Math.abs(u.v) < .005) continue; u.v += (-u.amp * 320 - u.v * 5) * dt; u.amp += u.v * dt; const p = r.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = u.base[i * 3 + 1], w = Math.max(0, 1 - Math.abs(y + u.at) / 3) * (1 - Math.abs(y) / RING * .9); p.array[i * 3 + 2] = u.base[i * 3 + 2] + u.amp * w; } p.needsUpdate = true; }
  }
}
