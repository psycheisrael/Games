/* A sculpted, rigged boxer. Bones are flat (all children of the root) and solved by hand each frame:
   springs drive the body, two-bone IK drives the arms and legs. Faces +z; the boxer's left is +x. */
const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, UA = [5, 8], FA = [6, 9], HA = [7, 10], TH = [11, 14], SH = [12, 15], FT = [13, 16];
const REST = (() => {
  const r = []; r[0] = [0, .98, 0]; r[1] = [0, 1.12, 0]; r[2] = [0, 1.3, 0]; r[3] = [0, 1.53, 0]; r[4] = [0, 1.615, .012];
  [1, -1].forEach((s, i) => {
    r[UA[i]] = [s * .2, 1.455, 0]; r[FA[i]] = [s * .409, 1.255, 0]; r[HA[i]] = [s * .603, 1.069, 0];
    r[TH[i]] = [s * .1, .93, 0]; r[SH[i]] = [s * .13, .5, .01]; r[FT[i]] = [s * .14, .09, -.01];
  }); return r;
})();
const UPPER = Math.hypot(.209, .2), FORE = Math.hypot(.194, .186), THIGH = Math.hypot(.03, .43, .01), SHIN = Math.hypot(.01, .41, .02);

function bodyPrims(k) {
  const m = k.build, g = .9 + .26 * m, f = k.frame || 0, w = 1 - .08 * f, P = [], hp = 1 + .08 * f;
  const add = (p, b) => { p.b2 = b; P.push(p); };
  add(El(0, 1.32, -.005, .168 * g * w, .2, .112 * g), CHEST);
  add(El(0, 1.12, 0, .132 * g * hp, .18, .096 * g), SPINE);
  add(El(0, .98, 0, .138 * g * hp, .12, .098 * g), HIPS);
  if (k.belly) add(El(0, 1.12, .05, .15 * g + .03 * k.belly, .14, .07 + .1 * k.belly, { k: .06 }), SPINE);
  const def = (1 - k.belly * .8) * (1 - .35 * f);
  for (const row of [0, 1, 2]) for (const s of [-1, 1]) if (def > .3) add(El(s * .034, 1.225 - row * .062, .082 * g + .012, .033, .031, .012 + .006 * def, { k: .013 }), row ? SPINE : CHEST);
  [1, -1].forEach((s, i) => {
    add(El(s * .115 * g * w, 1.3, -.02, .068 * g, .16, .078 * g, { k: .04 }), CHEST);
    add(El(s * .078 * w, 1.398, .073 * g, .088 * g, .06 * g,   .04 + .008 * m, { k: .022, rz: s * -.25 }), CHEST);
    add(Cap([s * .04, 1.55, -.022], [s * .165, 1.475, -.012], .045 * g, .042 * g, { k: .04 }), CHEST);
    add(El(s * .118 * g, 1.19, .02, .035, .085, .06 * g, { k: .025 }), SPINE);
    const S = REST[UA[i]], E = REST[FA[i]], W = REST[HA[i]], mid = (a, b, t, o = [0, 0, 0]) => a.map((v, j) => v + (b[j] - v) * t + o[j]);
    add(El(s * .212 * w, 1.448, 0, .074 * g, .08 * g, .074 * g, { k: .022 }), UA[i]);
    add(Cap(S, E, .052 * g, .042 * g, { k: .02 }), UA[i]);
    add(El(...mid(S, E, .55, [0, .004, .02]), .045 * g, .075, .036 * g, { rz: s * .8, k: .016 }), UA[i]);
    add(El(...mid(S, E, .5, [0, -.004, -.022]), .042 * g, .085, .036 * g, { rz: s * .8, k: .018 }), UA[i]);
    add(Cap(E, W, .041 * g, .031 * g, { k: .02 }), FA[i]);
    add(El(...mid(E, W, .28), .044 * g, .08, .048 * g, { rz: s * .8, k: .02 }), FA[i]);
    const T = REST[TH[i]], K = REST[SH[i]], A = REST[FT[i]];
    add(Cap(T, K, .076 * g, .055 * g, { k: .025 }), TH[i]);
    add(El(...mid(T, K, .45, [s * .01, 0, .025]), .066 * g, .15, .05 * g, { k: .025 }), TH[i]);
    add(El(K[0], K[1], K[2] + .02, .044, .046, .04, { k: .02 }), SH[i]);
    add(Cap(K, A, .05 * g, .036 * g, { k: .02 }), SH[i]);
    add(El(...mid(K, A, .3, [0, 0, -.026]), .05 * g, .1, .048 * g, { k: .025 }), SH[i]);
  });
  add(Cap([0, 1.49, -.012], [0, 1.64, .008], .066 * g * (1 - .1 * f), .057 * g, { k: .035 }), NECK);
  P[P.length - 1].b2 = NECK;
  return P;
}
function trunkPrims(k, long) {
  const g = .9 + .26 * k.build, hp = 1 + .08 * (k.frame || 0), P = [], add = (p, b) => { p.b2 = b; P.push(p); };
  add(El(0, 1.0, .004 + .02 * k.belly, .165 * g * hp, .13, .125 * g + .05 * k.belly, { k: .03 }), HIPS);
  add(El(0, 1.05, .004 + .025 * k.belly, .168 * g * hp, .06, .128 * g + .055 * k.belly, { k: .02 }), HIPS); add(Bx(0, 1.14, 0, .4, .055, .4, .001, { sub: 1, k: .01 }), HIPS);
  [1, -1].forEach((s, i) => {
    add(Cap([s * .085, .93, .003], [s * .128, long ? .16 : .6, .006], .108 * g, long ? .06 : .118 * g, { k: .03 }), TH[i]);
    if (long) { add(Cap([s * .13, .5, .01], [s * .14, .14, -.01], .075, .062, { k: .03 }), SH[i]); }
  });
  if (!long) add(Bx(0, .46, 0, .5, .055, .5, .001, { sub: 1, k: .012 }), HIPS);
  return P;
}
function bootPrims() {
  const P = []; [1, -1].forEach((s, i) => {
    P.push(Cap([s * .136, .29, -.006], [s * .14, .09, -.01], .076, .052, { b2: SH[i], k: .02 }), Bx(s * .137, .4, 0, .1, .07, .1, .001, { sub: 1, k: .008 }), Cap([s * .14, .07, -.03], [s * .15, .045, .13], .045, .038, { b2: FT[i], k: .03 }), Bx(s * .145, .016, .045, .046, .016, .13, .015, { b2: FT[i], k: .012 }));
  }); return P;
}
function headPrims(k) {
  const v = (k.nose || 0), j = 1 + .16 * k.build, f = k.frame || 0;
  return [El(0, .105, -.012, .083, .1, .1), El(0, .06, .02, .072, .08, .078, { k: .04 }), El(0, .015, .035, .058 * j, .046, .052, { k: .035 }), El(0, -.022, .068, .027 * j, .02, .02, { k: .03 }),
  El(.047, .052, .064, .024, .017, .022), El(-.047, .052, .064, .024, .017, .022),
  Cap([-.044, .1, .077], [-.012, .094, .09], .013 - .004 * f, .012 - .004 * f, { k: .02 }), Cap([.044, .1, .077], [.012, .094, .09], .013 - .004 * f, .012 - .004 * f, { k: .02 }),
  El(.034, .076, .104, .02, .014, .017, { sub: 1, k: .02 }), El(-.034, .076, .104, .02, .014, .017, { sub: 1, k: .02 }),
  Cap([0, .088, .088], [.004 + v * .006, .05, .112], .009, .015, { k: .012 }), El(.013, .046, .1, .009, .008, .011, { k: .01 }), El(-.013, .046, .1, .009, .008, .011, { k: .01 }),
  El(0, .014, .083, .026, .013, .013, { k: .014 }),
  El(.085, .062, -.008, .012, .031, .021, { k: .012, rz: -.15 }), El(-.085, .062, -.008, .012, .031, .021, { k: .012, rz: .15 }), Cap([0, .02, -.01], [0, -.09, -.02], .058, .06, { k: .03 })];
}
function hairPrims(style) {
  const cut = (y = .1, z = .1) => El(0, y - .05, z + .045, .076, .088, .08, { sub: 1, k: .01 }), under = Bx(0, -.04, .0, .2, .06, .2, .01, { sub: 1, k: .01 });
  const cap = (g, o = {}) => El(0, .107, -.014, .083 + g, .1 + g, .1 + g, { k: .02, ...o }), ear = s => El(s * .09, .03, .012, .03, .05, .034, { sub: 1, k: .01 });
  const base = g => [cap(g), Cap([0, .06, -.06], [0, .035, -.075], .045 + g, .035 + g)], cuts = [cut(), ear(1), ear(-1), under];
  switch (style) {
    case 'buzz': return [...base(.004), ...cuts];
    case 'crop': return [...base(.012), El(0, .19, .02, .068, .03, .08), ...cuts];
    case 'flattop': return [...base(.007), Bx(0, .215, -.005, .08, .042, .088, .016, { k: .02 }), ...cuts];
    case 'afro': return [El(0, .15, -.02, .135, .125, .13), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => El(Math.sin(i * .8) * .09, .19 + (i % 3) * .025, Math.cos(i * .8) * .08 - .02, .05, .05, .05)), El(0, .03, .1, .078, .09, .1, { sub: 1, k: .012 }), Bx(0, -.06, 0, .2, .06, .2, .01, { sub: 1, k: .02 })];
    case 'mohawk': return [...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = 1.15 - i * .5; return El(0, .115 + Math.cos(a) * .115, Math.sin(a) * .112 - .012, .018, .045, .045, { rx: a, k: .02 }); })];
    case 'mullet': return [...base(.014), El(0, .19, .03, .072, .035, .07), Cap([0, .06, -.085], [0, -.075, -.1], .06, .05), Cap([.045, .04, -.075], [.05, -.07, -.075], .03, .026), Cap([-.045, .04, -.075], [-.05, -.07, -.075], .03, .026), cut(), ear(1), ear(-1), Bx(0, -.05, .06, .2, .07, .1, .01, { sub: 1, k: .01 })];
    case 'slick': return [...base(.009), Cap([0, .185, .06], [0, .16, -.09], .05, .045), ...cuts];
    case 'topknot': return [...base(.006), El(0, .235, -.045, .036, .034, .036, { k: .012 }), ...cuts];
    case 'braids': { const r = [...base(.004)]; for (let i = -3; i <= 3; i++) { r.push(Cap([i * .02, .17, .062 - Math.abs(i) * .006], [i * .022, .2, -.03], .0095, .0105, { k: .005 }), Cap([i * .022, .2, -.03], [i * .02, .1, -.118], .0105, .0095, { k: .005 }), Cap([i * .02, .1, -.118], [i * .017, -.04, -.115], .0105, .008, { k: .005 })); } r.push(cut(), ear(1), ear(-1)); return r; }
    case 'ponytail': return [...base(.008), El(0, .165, -.115, .026, .026, .03, { k: .012 }), Cap([0, .16, -.13], [0, .06, -.185], .026, .034), Cap([0, .06, -.185], [0, -.04, -.17], .034, .012), ...cuts];
  } return null;
}
const gearPrims = () => [El(0, .107, -.012, .108, .122, .124), Cap([.072, .05, .035], [.05, -.01, .055], .034, .024), Cap([-.072, .05, .035], [-.05, -.01, .055], .034, .024), Bx(0, .142, .085, .072, .022, .03, .02),
  El(0, .045, .125, .058, .078, .085, { sub: 1, k: .014 }), El(0, .25, -.01, .06, .05, .07, { sub: 1, k: .015 }), Bx(0, -.085, 0, .2, .06, .2, .01, { sub: 1, k: .02 }), El(0, -.02, -.02, .06, .06, .07, { sub: 1, k: .02 })];
/* Glove points along +z, back of the hand is +y, thumb toward inner side */
function glovePrims(s) {
  const t = -s; // thumb side in x: left hand's thumb points to -x
  return [El(0, .012, .075, .061, .054, .078, { k: .03 }), El(0, .004, .115, .057, .05, .05, { k: .03 }), El(0, -.024, .085, .052, .034, .056, { k: .03 }), Bx(0, 0, -.02, .046, .04, .035, .03, { k: .03 }),
  Cap([t * .044, -.012, .025], [t * .062, -.018, .1], .021, .024, { k: .008 })];
}
const cuffPrims = () => [Cap([0, 0, -.045], [0, 0, -.1], .044, .049, { k: .01 })];
function armPrims(b) { return [Cap([0, 0, -.05], [0, -.012, -.34], .034 * b, .05 * b, { k: .03 }), El(0, -.008, -.2, .047 * b, .046 * b, .1, { k: .03 }), Cap([0, -.012, -.33], [0, -.02, -.62], .048 * b, .062 * b, { k: .03 })]; }

/* ---- materials ---- */
const RIM = { uRimA: { value: null }, uRimB: { value: null } };
function rimify(m, power = 1) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uRimA = RIM.uRimA; sh.uniforms.uRimB = RIM.uRimB; sh.uniforms.uFlash = m.userData.flash = m.userData.flash || { value: 0 };
    sh.fragmentShader = 'uniform vec3 uRimA,uRimB;uniform float uFlash;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      float rf=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6)*${power.toFixed(2)};
      outgoingLight+=mix(uRimA,uRimB,smoothstep(-.35,.35,normal.x))*rf*(.35+.65*smoothstep(-.5,.6,normal.y));
      outgoingLight=outgoingLight*(1.+uFlash*1.6)+vec3(.05,.035,.02)*uFlash;
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'rim' + power; return m;
}
const mat = (color, rough, power, x = {}) => rimify(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, vertexColors: true, ...x }), power);
const shade = (hex, l) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); return '#' + c.setHSL(h.h, Math.min(1, h.s * (l < 0 ? 1.15 : .9)), Math.max(0, Math.min(1, h.l * (1 + l)))).getHexString(); };

function gloveMeshes(side, colour, trim, cell = .0075, fin = null) {
  const g = new THREE.Group(), a = sculpt(glovePrims(side), cell), b = sculpt(cuffPrims(), cell);
  const t = (x, y, z, ao) => { const e = .3 + .7 * ao; return [e, e, e]; };
  const m1 = new THREE.Mesh(toGeometry(a, t), mat(colour, .26, 1.1)), m2 = new THREE.Mesh(toGeometry(b, t), mat(trim, .5, .8)); if (fin) finish(m1.material, fin, colour);
  for (const m of [m1, m2]) { m.castShadow = true; m.frustumCulled = false; g.add(m); } g.userData = { main: m1, cuff: m2 }; return g;
}

/* ---- pixel face ---- */
function drawFace(cv, k, st) {
  const c = cv.getContext('2d'), S = cv.width, skin = SKINS[k.skin], dark = shade(skin, -.34), deep = shade(skin, -.6), lip = k.skin > 4 ? shade(skin, -.3) : shade('#b5604f', k.skin * -.09);
  const px = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  c.clearRect(0, 0, S, S); px(0, 0, S, S, skin);
  // 96 px spans x -.1..+.1, y -.08..+.24 mapped below
  const X = x => (x / .2 + .5) * S, Y = y => (1 - (y + .08) / .32) * S, hair = k.hair === 'bald' && k.beard !== 'none' && k.hairC < 6 ? HAIR_COLOURS[k.hairC] : HAIR_COLOURS[k.hairC], e = st.mood, hurt = st.dmg || 0;
  const mix = (hex, a) => { const q = new THREE.Color(hex); return `rgba(${q.r ** .4545 * 255 | 0},${q.g ** .4545 * 255 | 0},${q.b ** .4545 * 255 | 0},${a})`; };
  if (k.beard !== 'none') {
    const a = k.beard === 'stubble' ? .28 : .95, h = mix(k.hairC === 6 ? '#b9b6ae' : HAIR_COLOURS[k.hairC], a);
    if (k.beard === 'full' || k.beard === 'stubble') { c.fillStyle = h; c.beginPath(); c.moveTo(X(-.095), Y(.06)); c.lineTo(X(-.06), Y(.035)); c.lineTo(X(-.034), Y(.03)); c.lineTo(X(.034), Y(.03)); c.lineTo(X(.06), Y(.035)); c.lineTo(X(.095), Y(.06)); c.lineTo(X(.095), Y(-.08)); c.lineTo(X(-.095), Y(-.08)); c.fill(); }
    if (k.beard === 'goatee') { px(X(-.03), Y(.035), .06 / .2 * S, 5, h); px(X(-.03), Y(.03), 6, 20, h); px(X(.03) - 6, Y(.03), 6, 20, h); px(X(-.026), Y(-.004), .052 / .2 * S, 16, h); }
    if (k.beard === 'moustache') { px(X(-.034), Y(.036), .068 / .2 * S, 5, h); px(X(-.038), Y(.028), 5, 6, h); px(X(.038) - 5, Y(.028), 5, 6, h); }
  }
  // blush / bruises
  if (hurt > .25) { px(X(.022), Y(.066), 15, 5, mix('#a33a4a', .35 + hurt * .3)); px(X(-.06), Y(.05), 10, 6, mix('#b5453f', .3)); }
  if (hurt > .55) { px(X(-.062), Y(.09), 18, 9, mix('#5b2a55', .55)); px(X(.05), Y(.11), 7, 2, '#8e1d1d'); }
  if (hurt > .8) { px(X(.018), Y(.088), 18, 9, mix('#4d2350', .6)); px(X(-.004), Y(.03), 3, 5, '#8e1d1d'); }
  // eyes
  for (const s of [-1, 1]) {
    const cx = X(s * .034), cy = Y(.076), shut = e === 'ko' || (e === 'hurt') || (st.blink), swollen = hurt > .55 && s < 0 || hurt > .8;
    px(cx - 8, cy - 4, 16, 9, mix(dark, .55));
    if (e === 'ko') { for (let i = -4; i <= 4; i++) { px(cx + i, cy + i * .8, 2, 2, '#15100e'); px(cx + i, cy - i * .8, 2, 2, '#15100e'); } }
    else if (shut) { px(cx - 7, cy, 14, 2, deep); if (e === 'hurt') { px(cx - 7 * s - (s > 0 ? 0 : 2), cy - 3, 2, 3, deep); px(cx - 5, cy + 2, 10, 1, deep); } }
    else {
      const h = e === 'dazed' ? 5 : e === 'mad' ? 6 : swollen ? 3 : 8, lx = (st.look || 0) * 2 + (e === 'dazed' ? s * -2 : 0);
      px(cx - 7, cy - h / 2, 14, h, '#f6efe2'); px(cx - 3 + lx, cy - h / 2, 6, h, k.boss ? '#f5c62e' : k.skin < 2 && k.hairC > 2 ? '#3f7690' : k.skin > 4 ? '#6b3f22' : '#3a2114'); px(cx - 1 + lx, cy - h / 2 + 1, 3, h - 2, '#0c0806'); px(cx - 2 + lx, cy - h / 2, 2, 1, '#fff');
      px(cx - 8, cy - h / 2 - 2, 16, 2, deep); if (k.frame) px(cx + s * 7 - 1, cy - h / 2 - 3, 3, 2, '#15100e');
    }
    // brows
    const by = cy - 11 + (e === 'mad' ? 2 : e === 'hurt' || e === 'dazed' ? -2 : 0), bc = k.hairC === 6 ? '#8f8c84' : shade(HAIR_COLOURS[k.hairC], -.15), th = k.frame ? 2 : 4;
    for (let i = -8; i < 8; i++) { const u = i * s, tilt = e === 'mad' ? -u * .38 : e === 'hurt' || e === 'dazed' ? u * .34 : e === 'grin' && s > 0 ? -2 : -u * .1; px(cx + i, by - tilt * -1 * -1 + (e === 'mad' ? 0 : 0), 1, th, bc); }
  }
  // nose + mouth
  px(X(-.012), Y(.044), 3, 2, deep); px(X(.012) - 3, Y(.044), 3, 2, deep);
  const my = Y(.012), mx = X(0);
  if (e === 'mad') { px(mx - 11, my - 3, 22, 7, '#2a0d0c'); px(mx - 10, my - 2, 20, 5, st.guardC || '#f2ead6'); for (let i = -8; i < 10; i += 4) px(mx + i, my - 2, 1, 5, '#b9ac94'); }
  else if (e === 'hurt') { px(mx - 9, my - 5, 18, 11, '#2a0d0c'); px(mx - 8, my - 4, 16, 4, st.guardC || '#f2ead6'); px(mx - 5, my + 3, 10, 2, '#a23c3c'); }
  else if (e === 'dazed' || e === 'ko') { px(mx - 6, my - 4, 13, 9, '#2a0d0c'); px(mx - 4, my + 1, 9, 4, '#c0504c'); }
  else if (e === 'grin') { px(mx - 12, my - 3, 24, 2, deep); px(mx - 11, my - 2, 22, 5, '#fbf5e8'); px(mx - 9, my + 3, 18, 2, lip); px(mx + 10, my - 5, 3, 3, deep); }
  else { px(mx - 9, my - 1, 18, 2, deep); px(mx - 7, my - 3, 14, 2, lip); px(mx - 6, my + 1, 12, 3, lip); }
}
function trunkTexture(k, name) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = k.trunk; c.fillRect(0, 0, 256, 256);
  c.globalAlpha = .1; for (let i = 0; i < 40; i++) { c.fillStyle = i & 1 ? '#000' : '#fff'; c.fillRect(i * 6.6 + 2, 70, 2, 190); } c.globalAlpha = 1;
  c.fillStyle = k.trim; c.fillRect(0, 0, 62, 256); c.fillRect(194, 0, 62, 256); c.fillStyle = k.trunk; c.fillRect(48, 0, 6, 256); c.fillRect(202, 0, 6, 256);
  c.fillRect(0, 238, 256, 5); c.fillStyle = k.trim; c.fillRect(0, 243, 256, 13); c.fillRect(0, 0, 256, 52);
  c.fillStyle = k.trunk; c.font = '900 34px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = (name || '').split(' ').pop().toUpperCase().slice(0, 10);
  c.save(); c.translate(128, 27); c.scale(Math.min(1, 118 / (c.measureText(n).width || 1)), 1); c.fillText(n, 0, 0); c.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = {}; // scratch, filled on first use
function basisQuat(out, dir, pole) { // z = dir, y = pole made perpendicular
  const { m, x, y, z } = _a; z.copy(dir).normalize(); y.copy(pole).addScaledVector(z, -pole.dot(z)); if (y.lengthSq() < 1e-6) y.set(0, 0, 1).addScaledVector(z, -z.z); y.normalize(); x.crossVectors(y, z); m.makeBasis(x, y, z); return out.setFromRotationMatrix(m);
}
function solveIK(a, t, l1, l2, pole, mid) { // clamps t in place if out of reach
  const { d, p } = _a; d.subVectors(t, a); let L = d.length(); const M = (l1 + l2) * .995; if (L > M) { t.copy(a).addScaledVector(d, M / L); L = M; } L = Math.max(L, Math.abs(l1 - l2) + .02);
  d.normalize(); const c = (l1 * l1 + L * L - l2 * l2) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); p.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, -1, 0); p.normalize(); return mid.copy(a).addScaledVector(d, c).addScaledVector(p, h);
}

/* guards: [lead x,y,z, rear x,y,z] relative to chest, forward = +z, x is positive on the lead side */
const GUARDS = {
  long: { g: [.1, .17, .47, -.075, .22, .22], yaw: .5, crouch: .03, pitch: .06, flare: [.25, .3] },
  low: { g: [.2, .03, .34, -.17, .17, .2], yaw: .38, crouch: .05, pitch: .12, flare: [.5, .7] },
  peek: { g: [.072, .225, .235, -.072, .225, .225], yaw: .14, crouch: .12, pitch: .22, flare: [.35, .35] },
  shell: { g: [.13, -.1, .3, -.08, .25, .2], yaw: .6, crouch: .05, pitch: .02, flare: [.3, .3] },
  loose: { g: [.24, -.04, .32, -.2, .06, .24], yaw: .36, crouch: .05, pitch: .05, flare: [.6, .6] },
  mid: { g: [.1, .19, .37, -.08, .22, .21], yaw: .36, crouch: .05, pitch: .09, flare: [.25, .3] },
  square: { g: [.13, .13, .34, -.13, .13, .32], yaw: .08, crouch: .06, pitch: .08, flare: [.4, .4] },
  crab: { g: [-.07, .1, .25, .02, .24, .2], yaw: .3, crouch: .1, pitch: .18, flare: [.75, .5] },
  pend: { g: [.12, .1, .43, -.08, .2, .23], yaw: .46, crouch: .06, pitch: .05, flare: [.3, .3] },
  brawl: { g: [.2, .1, .27, -.21, .0, .2], yaw: .3, crouch: .09, pitch: .2, flare: [.75, .85] },
  high: { g: [.078, .25, .215, -.078, .25, .205], yaw: .16, crouch: .07, pitch: .14, flare: [.12, .12] },
  body: { g: [.1, -.02, .23, -.1, -.02, .22], yaw: .16, crouch: .1, pitch: .24, flare: [.1, .1] },
  open: { g: [.24, .02, .3, -.22, .06, .22], yaw: .3, crouch: .05, pitch: .06, flare: [.6, .6] },
  dazed: { g: [.2, -.3, .16, -.22, -.34, .1], yaw: .1, crouch: .13, pitch: .2, flare: [.7, .7] },
  win: { g: [.34, .72, .06, -.34, .72, .06], yaw: 0, crouch: 0, pitch: -.12, flare: [1, 1] },
  rest: { g: [.27, -.42, .1, -.27, -.42, .1], yaw: 0, crouch: 0, pitch: 0, flare: [.8, .8] }
};

class Boxer {
  constructor(spec, opt = {}) {
    if (!_a.m) Object.assign(_a, { m: new THREE.Matrix4(), x: V(), y: V(), z: V(), d: V(), p: V() });
    this.spec = spec; const k = this.look = spec.look; this.south = spec.stance === 's'; this.style = STYLES[spec.style] || STYLES.outboxer;
    this.group = new THREE.Group(); this.tilt = new THREE.Group(); this.group.add(this.tilt); this.scale = k.h || 1; this.tilt.scale.setScalar(this.scale);
    this.bones = REST.map(r => { const b = new THREE.Bone(); b.position.set(...r); this.tilt.add(b); return b; });
    this.skel = new THREE.Skeleton(this.bones, REST.map(r => new THREE.Matrix4().makeTranslation(-r[0], -r[1], -r[2])));
    this.mats = []; const ref = opt.ref, cell = opt.cell || .0125, I = new THREE.Matrix4();
    const skin = SKINS[k.skin], bp = bodyPrims(k), add = m => (this.mats.push(m), m);
    const skinned = (prims, material, tint, grow = 0, soft, c = cell) => {
      const s = sculpt(prims, c, grow), g = addWeights(toGeometry(s, tint), s, prims, soft), m = new THREE.SkinnedMesh(g, add(material));
      m.bind(this.skel, I); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; this.tilt.add(m); return m;
    };
    const lip = shade(skin, -.3);
    const tone = new THREE.Color(lip), sk = new THREE.Color(skin), nip = [tone.r / sk.r, tone.g / sk.g, tone.b / sk.b];
    this.skinMesh = skinned(ref ? bp.filter(p => FA.includes(p.b2) || p.b2 === NECK) : bp, mat(skin, .5, .9), (x, y, z, a, nz) => {
      let r = .4 + .6 * a, g = .28 + .72 * a, b = .26 + .74 * a;
      if (!k.frame && nz > .4 && Math.hypot(Math.abs(x) - .1, y - 1.372) < .013) { r *= nip[0]; g *= nip[1]; b *= nip[2]; }
      if (Math.hypot(x, y - 1.085) < .009 && nz > .3) { r *= .45; g *= .4; b *= .4; } return [r, g, b];
    });
    const soft = (x, y, z, a) => { const e = .35 + .65 * a; return [e, e, e]; };
    if (k.vest || k.frame || ref) {
      const torso = bp.filter(p => p.b2 <= CHEST || p.b2 === NECK || ref && (UA.includes(p.b2))).map(p => ({ ...p, k: Math.max(p.k, k.frame ? .02 : .05) }));
      if (!ref) { torso.push(...[1, -1].map(s => El(s * .235, 1.48, 0, .085, .12, .16, { sub: 1, k: .02 }))); if (!k.vest) torso.push(Bx(0, 1.14, 0, .4, .13, .3, .01, { sub: 1, k: .012 })); }
      torso.push(El(0, 1.55, .05, ref ? .05 : .085, ref ? .03 : .1, ref ? .06 : .1, { sub: 1, k: .02 }), Bx(0, 1.62, 0, .3, .09, .3, .01, { sub: 1, k: .02 }));
      skinned(torso, mat(ref ? '#f2ead6' : k.trunk, .8, .5), (x, y, z, a, nz) => { const e = .35 + .65 * a, c = ref && Math.abs(x) < .034 && y > 1.45 && nz > .2 && y < 1.485; return c ? [.05, .05, .05] : [e, e, e]; }, .009);
    }
    const tp = trunkPrims(k, ref), tm = mat(ref ? '#1b1614' : '#ffffff', ref ? .8 : .42, .7); if (!ref) tm.map = trunkTexture(k, spec.name);
    const tr = skinned(tp, tm, soft, 0, .05); { const p = tr.geometry.attributes.position, n = tr.geometry.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = .5 + p.getX(i) / .52 * (n.getZ(i) < 0 ? -1 : 1); uv[i * 2 + 1] = (p.getY(i) - .5) / .59; } tr.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    skinned(bootPrims(), mat(ref ? '#1b1614' : k.boots, .5, .7), soft);
    // head
    const H = this.headGroup = new THREE.Group(); H.scale.setScalar(1.24); this.bones[HEAD].add(H);
    const hs = sculpt(headPrims(k), .0062), hg = toGeometry(hs), uv = new Float32Array(hs.n * 2);
    for (let i = 0; i < hs.n; i++) { const x = hs.pos[i * 3], y = hs.pos[i * 3 + 1], z = hs.pos[i * 3 + 2]; uv[i * 2] = z < .012 ? (x < 0 ? .01 : .99) : .5 + x / .2; uv[i * 2 + 1] = z < .012 && !(k.beard === 'full' && y < .05) ? .99 : (y + .08) / .32; }
    hg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.face = document.createElement('canvas'); this.face.width = this.face.height = 128; this.faceTex = new THREE.CanvasTexture(this.face); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceTex.magFilter = THREE.NearestFilter; this.faceTex.generateMipmaps = false; this.faceTex.minFilter = THREE.LinearFilter;
    const hm = new THREE.Mesh(hg, add(mat('#ffffff', .5, .8, { map: this.faceTex }))); hm.castShadow = true; H.add(hm); this.mood = ''; this.setFace('calm', 0);
    const hp = hairPrims(k.hair); if (hp && !k.gear) { const m = new THREE.Mesh(toGeometry(sculpt(hp, .0068), soft), add(mat(HAIR_COLOURS[k.hairC], .75, .8))); m.castShadow = true; H.add(m); }
    if (k.beard === 'full') { const m = new THREE.Mesh(toGeometry(sculpt([El(0, -.018, .045, .057, .034, .048), El(0, .012, .08, .05, .05, .05, { sub: 1, k: .012 }), Bx(0, .06, 0, .2, .05, .2, .01, { sub: 1, k: .02 })], .006), soft), add(mat(HAIR_COLOURS[k.hairC], .85, .6))); H.add(m); }
    if (k.gear) { const m = new THREE.Mesh(toGeometry(sculpt(gearPrims(), .0075), soft), add(mat(k.glove, .45, .9))); m.castShadow = true; H.add(m); }
    // gloves
    this.gloves = [1, -1].map((s, i) => { let g; if (ref) { g = new THREE.Group(); const m = new THREE.Mesh(toGeometry(sculpt([El(0, 0, .05, .036, .024, .05), Cap([-s * .03, 0, .03], [-s * .045, 0, .07], .011, .01, { k: .01 }), Cap([0, 0, -.05], [0, 0, 0], .03, .028)], .008)), add(mat(skin, .5, .8))); m.castShadow = true; g.add(m); } else { g = gloveMeshes(s, k.glove, k.trim === k.glove ? shade(k.trim, -.35) : k.trim, .009, k.fin); g.scale.setScalar(1.22); this.mats.push(g.userData.main.material, g.userData.cuff.material); } this.tilt.add(g); return g; });
    // springs
    this.s = {}; for (const n of ['px', 'py', 'pz', 'pitch', 'yaw', 'roll', 'hp', 'hy', 'hr', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz']) this.s[n] = { x: 0, v: 0, t: 0, k: 130 };
    for (const n of ['hp', 'hy', 'hr']) this.s[n].k = 210;
    this.t = Math.random() * 9; this.guard = ref ? 'rest' : this.style.guard; this.fall = 0; this.fallDir = -1; this.act = null; this.bounce = 1;
    this.feet = [V(), V()].map((p, i) => ({ p, from: V(), to: V(), u: 1, i })); this.q = Array.from({ length: 17 }, () => new THREE.Quaternion()); this.v = Array.from({ length: 12 }, () => V()); this.headW = V(); this.chestW = V(); this.flash = 0;
    this._sw = new THREE.Quaternion(); this.restQ = [UA, UA, FA, FA].map((_, i) => { const s = i % 2 ? -1 : 1; return basisQuat(new THREE.Quaternion(), V(i < 2 ? s * .209 : s * .194, i < 2 ? -.2 : -.186, 0), V(0, 0, -1)).invert(); });
    this.legQ = [0, 1].map(i => { const s = i ? -1 : 1; return basisQuat(new THREE.Quaternion(), V(s * .03, -.43, .01), V(0, 0, 1)).invert(); });
    this.update(.001, true);
  }
  setFace(m, d) { d = Math.round((d || 0) * 5) / 5; if (m === this.mood && d === this.dmgL) return; this.mood = m; this.dmgL = d; drawFace(this.face, this.look, { mood: m, dmg: d }); this.faceTex.needsUpdate = true; }
  kick(n, v) { this.s[n].v += v; }
  /* pose for a punch; act: {hand 0|1, type S|H|U, body, phase tell|hit|rec, u} */
  target(o) {
    const G = GUARDS[this.guard] || GUARDS.high, sg = this.south ? -1 : 1, lead = this.south ? 1 : 0, S = this.s, T = (n, v) => { S[n].t = v; };
    const b = Math.sin(this.t * this.style.rhythm * 2) * this.bounce, b2 = Math.sin(this.t * this.style.rhythm) * this.bounce;
    const L = G.g.slice(0, 3), R = G.g.slice(3), g = lead ? [[-R[0] * 1, R[1], R[2]], [-L[0], L[1], L[2]]] : [L, R];
    let yaw = -G.yaw * sg, pitch = G.pitch, roll = 0, px = b2 * .02, py = G.crouch + b * .011, pz = 0, hy = 0, hp = 0, hr = 0;
    g.forEach((a, i) => { a[1] += b * .01; a[2] += b2 * .01 * (i ? 1 : -1); });
    if (o) {
      if (o.lean) { px += o.lean * .24; roll += -o.lean * .42; yaw += o.lean * -.2; py += .07; }
      if (o.duck) { py += .3 * o.duck; pitch += .38 * o.duck; hp -= .3 * o.duck; }
      if (o.sway) { pitch -= .3 * o.sway; pz -= .12 * o.sway; }
    }
    const a = this.act; this.ext = 0;
    if (a) {
      const s = a.hand ? -1 : 1, i = a.hand, w = a.phase === 'tell' ? Math.min(1, a.u * 1.7) : a.phase === 'hit' ? 1 - a.u : 0, e = a.phase === 'hit' ? a.u : a.phase === 'rec' ? 1 - a.u : 0, big = a.big || 1;
      if (a.type === 'S') { g[i][2] -= .1 * w * big; g[i][1] -= .02 * w; g[i][0] += s * .07 * w * big; yaw += s * (.34 * w * big - .75 * e); pitch += .16 * e; pz += -.05 * w + .13 * e; }
      if (a.type === 'H') { g[i][0] += s * .24 * w * big; g[i][2] -= .08 * w; g[i][1] += (a.body ? -.22 : -.02) * w; yaw += s * (.55 * w * big - .95 * e); roll += s * -.16 * w; px += s * .07 * w; pz += .1 * e; }
      if (a.type === 'U') { g[i][1] -= .42 * w * big; g[i][0] += s * .06 * w; g[i][2] -= .06 * w; py += .15 * w - .05 * e; yaw += s * (.36 * w - .6 * e); roll += s * -.24 * w; pitch += .15 * w - .16 * e; pz += .1 * e; }
      if (a.body) { py += .12 * (w * .5 + e); pitch += .2 * (w * .5 + e); }
      this.ext = e; if (a.swirl && a.phase === 'tell') { const q = a.u * 16; g[i][0] = s * .3 + Math.cos(q) * .16; g[i][1] = .1 + Math.sin(q) * .3; }
      const stiff = a.phase === 'tell' ? 170 : 420; for (const n of ['yaw', 'pitch', 'roll', 'px', 'pz', 'py']) S[n].k = stiff;
    } else for (const n of ['yaw', 'pitch', 'roll', 'px', 'pz', 'py']) S[n].k = o && (o.lean || o.duck) ? 380 : 120;
    if (this.guard === 'dazed') { const q = this.t * 3.4; roll += Math.sin(q) * .17; pitch += Math.cos(q * .8) * .12; px += Math.sin(q) * .06; hr += Math.sin(q + .7) * .25; }
    T('yaw', yaw); T('pitch', pitch); T('roll', roll); T('px', px); T('py', py); T('pz', pz); T('hy', hy); T('hp', hp + (this.guard === 'peek' || this.guard === 'high' ? .1 : .03)); T('hr', hr);
    T('lx', g[0][0]); T('ly', g[0][1]); T('lz', g[0][2]); T('rx', g[1][0]); T('ry', g[1][1]); T('rz', g[1][2]);
    const gk = a ? 330 : 190; for (const n of ['lx', 'ly', 'lz', 'rx', 'ry', 'rz']) S[n].k = gk; this.flare = lead ? [G.flare[1], G.flare[0]] : G.flare;
  }
  update(dt, snap, o) {
    this.t += dt; this.target(o); const S = this.s, n = Math.max(1, Math.ceil(dt / .012)), h = dt / n;
    for (const k in S) { const s = S[k]; if (snap) { s.x = s.t; s.v = 0; continue; } const c = 2 * Math.sqrt(s.k) * (k[0] === 'h' ? .42 : .72); for (let i = 0; i < n; i++) { s.v += ((s.t - s.x) * s.k - s.v * c) * h; s.x += s.v * h; } }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 7); for (const m of this.mats) if (m.userData.flash) m.userData.flash.value = this.flash;
    this.group.updateMatrixWorld(); this.solve(snap, dt);
  }
  solve(snap, dt) {
    const S = this.s, B = this.bones, Q = this.q, v = this.v, E = this._e || (this._e = new THREE.Euler(0, 0, 0, 'YXZ')), eul = (q, x, y, z) => q.setFromEuler(E.set(x, y, z));
    const cl = (x, m) => Math.max(-m, Math.min(m, x)), pitch = cl(S.pitch.x, 1), yaw = cl(S.yaw.x, 1.5), roll = cl(S.roll.x, .9);
    // fall: 0 up, 1 flat; the whole figure tips about the feet
    const f = this.fall, ff = f * f * (3 - 2 * f), buckle = Math.sin(Math.min(1, f * 1.6) * Math.PI) * .28; this.tilt.rotation.set(this.fallDir * ff * 1.5, 0, 0); this.tilt.position.set(0, ff * .13 * this.scale, 0);
    const hips = v[0].set(S.px.x * .55, .98 - S.py.x - buckle, S.pz.x * .5 - pitch * .08);
    eul(Q[HIPS], pitch * .2, yaw * .35, roll * .3); eul(Q[SPINE], pitch * .6, yaw * .65, roll * .65); eul(Q[CHEST], pitch, yaw, roll);
    const sp = v[1].set(0, .14, 0).applyQuaternion(Q[HIPS]).add(hips), ch = v[2].set(0, .18, 0).applyQuaternion(Q[SPINE]).add(sp), hx = cl(S.hp.x, .9), hY = cl(S.hy.x, 1.3), hr = cl(S.hr.x, .8);
    eul(Q[NECK], pitch * .5 + hx * .5, yaw * .4 + hY * .5, roll * .5 + hr * .5); eul(Q[HEAD], pitch * .12 + hx, hY, roll * .35 + hr);
    const nk = v[3].set(0, .23, 0).applyQuaternion(Q[CHEST]).add(ch), hd = v[4].set(0, .085, .012).applyQuaternion(Q[NECK]).add(nk);
    const put = (i, p) => { B[i].position.copy(p); B[i].quaternion.copy(Q[i]); }; put(HIPS, hips); put(SPINE, sp); put(CHEST, ch); put(NECK, nk); put(HEAD, hd);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, G = v[5].set(S[i ? 'rx' : 'lx'].x, S[i ? 'ry' : 'ly'].x, S[i ? 'rz' : 'lz'].x), a = this.act, mine = a && a.hand === i && this.ext > 0, fl = this.flare[i];
      G.y += pitch * -.1; G.x += roll * -.3; G.add(ch); G.z += pitch * .18;
      const back = v[6].set(s * .55, .15, 1), pole = v[7].set(s * (.25 + fl), -1, -.25);
      if (this.guard === 'win' && !a) { back.set(0, 0, 1); pole.set(s, 0, .2); }
      if (mine) {
        const e = this.ext, T = v[8].copy(a.aim); this.tilt.worldToLocal(T); const C = v[9];
        const from = G.clone(); if (a.type === 'S') { T.z -= .1; C.lerpVectors(from, T, .5); pole.set(s * .5, -1, 0); back.lerp(v[10].set(s * .15, 1, 0), e); }
        if (a.type === 'H') { T.x += s * .11; T.z -= .02; C.set(T.x + s * .38, T.y + (a.body ? -.05 : .03), (from.z + T.z) * .5); pole.set(s * 1, .1, -.3).lerp(v[10].set(s, .25, -.2), e); back.lerp(v[10].set(s * .4, .9, .2), e); }
        if (a.type === 'U') { T.y -= .12; T.z -= .07; C.set(T.x + s * .1, T.y - .5, (from.z + T.z) * .5 + .08); pole.set(s * .3, -1, -.1); back.set(0, .2, 1); }
        const q = 1 - e; G.set(0, 0, 0).addScaledVector(from, q * q).addScaledVector(C, 2 * q * e).addScaledVector(T, e * e);
      }
      const sh = v[8].set(s * .2, .155, 0).applyQuaternion(Q[CHEST]).add(ch); v[9].subVectors(G, sh); sh.addScaledVector(v[9], mine ? .1 * this.ext : .02);
      // wrist = glove centre pulled back along the forearm
      const el = v[9]; solveIK(sh, G, UPPER, FORE + .06, pole, el); const d1 = v[10].subVectors(el, sh); basisQuat(Q[UA[i]], d1, pole).multiply(this.restQ[i]); { const r = _a.p.set(s * .7225, -.6914, 0).applyQuaternion(Q[CHEST]); _a.d.copy(d1).normalize(); this._sw.setFromUnitVectors(r, _a.d).multiply(Q[CHEST]); Q[UA[i]].slerp(this._sw, .65); } const d2 = v[10].subVectors(G, el).normalize();
      const w = v[11].copy(el).addScaledVector(d2, FORE); basisQuat(Q[FA[i]], d2, pole).multiply(this.restQ[2 + i]); put(UA[i], sh); put(FA[i], el); B[HA[i]].position.copy(w); B[HA[i]].quaternion.copy(Q[FA[i]]);
      if (mine && a.type === 'H') d2.lerp(back.clone().set(-s * 1, 0, .35), this.ext * .5).normalize();
      this.gloves[i].position.copy(w).addScaledVector(d2, .045); basisQuat(this.gloves[i].quaternion, d2, back);
    }
    // legs: feet stay planted in the world and step when the body leaves them behind
    const lead = this.south ? 1 : 0, wide = this.guard === 'rest' || this.guard === 'win';
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, F = this.feet[i], home = v[5].set(s * (wide ? .13 : .17), .09, wide ? 0 : i === lead ? .2 : -.2), W = v[6].copy(home).multiplyScalar(this.scale).applyQuaternion(this.group.quaternion).add(this.group.position); W.y = this.group.position.y + .09 * this.scale;
      if (snap || F.p.distanceTo(W) > 1) { F.p.copy(W); F.u = 1; } else if (F.u >= 1 && F.p.distanceTo(W) > (wide ? .03 : .09) && this.feet[1 - i].u >= .7) { F.u = 0; F.from.copy(F.p); }
      if (F.u < 1) { F.u = Math.min(1, F.u + dt * 7); F.to.copy(W); F.p.lerpVectors(F.from, F.to, F.u); F.p.y = W.y + Math.sin(F.u * Math.PI) * .045; }
      const t = v[7]; if (f > .02) { t.copy(home); t.z *= 1 - ff; t.y += ff * (i ? .03 : .16); t.x += s * ff * .1; } else { t.copy(F.p); this.tilt.worldToLocal(t); } const ankle = v[8].copy(t);
      const hj = v[9].set(s * .1, -.05, 0).applyQuaternion(Q[HIPS]).add(hips), kp = v[10].set(s * .3, 0, 1), kn = v[11]; solveIK(hj, ankle, THIGH, SHIN, kp, kn);
      const d = v[7].subVectors(kn, hj); basisQuat(Q[TH[i]], d, kp).multiply(this.legQ[i]); d.subVectors(ankle, kn); basisQuat(Q[SH[i]], d, kp).multiply(this.legQ[i]); eul(Q[FT[i]], (1 - F.u) * .3, wide ? s * .25 : i === lead ? s * .1 : s * .6, 0);
      put(TH[i], hj); put(SH[i], kn); put(FT[i], ankle);
    }
    this.tilt.updateMatrixWorld(true);
    this.headW.set(0, .07, .03).applyMatrix4(B[HEAD].matrixWorld); this.chestW.set(0, -.1, .1).applyMatrix4(B[CHEST].matrixWorld);
  }
  gloveWorld(i, out) { return out.setFromMatrixPosition(this.gloves[i].matrixWorld); }
  dispose() { this.group.removeFromParent(); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); this.skel.dispose(); }
}
