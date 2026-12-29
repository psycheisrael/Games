/* Signed-distance sculpting: blend simple shapes into a field, then pull a mesh out of it (surface nets). */
const El = (cx, cy, cz, rx, ry, rz, o = {}) => ({ t: 0, c: [cx, cy, cz], r: [rx, ry, rz], k: .03, ...o });
const Cap = (a, b, r1, r2, o = {}) => ({ t: 1, a, b, r1, r2, k: .03, ...o });
const Bx = (cx, cy, cz, hx, hy, hz, rd, o = {}) => ({ t: 2, c: [cx, cy, cz], h: [hx, hy, hz], rd, k: .02, ...o });

function primDist(p, x, y, z) {
  if (p.t === 1) {
    const ax = p.a[0], ay = p.a[1], az = p.a[2], bx = p.b[0] - ax, by = p.b[1] - ay, bz = p.b[2] - az;
    x -= ax; y -= ay; z -= az;
    let h = (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz); h = h < 0 ? 0 : h > 1 ? 1 : h;
    return Math.hypot(x - bx * h, y - by * h, z - bz * h) - (p.r1 + (p.r2 - p.r1) * h);
  }
  x -= p.c[0]; y -= p.c[1]; z -= p.c[2];
  if (p.rz) { const c = Math.cos(p.rz), s = Math.sin(p.rz), X = x * c + y * s; y = y * c - x * s; x = X; }
  if (p.rx) { const c = Math.cos(p.rx), s = Math.sin(p.rx), Y = y * c + z * s; z = z * c - y * s; y = Y; }
  if (p.t === 0) {
    const [rx, ry, rz] = p.r, a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz);
    return b < 1e-9 ? -Math.min(rx, ry, rz) : a * (a - 1) / b;
  }
  const qx = Math.abs(x) - p.h[0] + p.rd, qy = Math.abs(y) - p.h[1] + p.rd, qz = Math.abs(z) - p.h[2] + p.rd;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - p.rd;
}
function primBox(p, m) {
  if (p.t === 1) { const r = Math.max(p.r1, p.r2) + m; return [0, 1, 2].map(i => [Math.min(p.a[i], p.b[i]) - r, Math.max(p.a[i], p.b[i]) + r]); }
  const e = p.t ? p.h : p.r, rot = p.rx || p.rz, M = Math.max(...e);
  return [0, 1, 2].map(i => [p.c[i] - (rot ? M : e[i]) - m, p.c[i] + (rot ? M : e[i]) + m]);
}

/* The same shape is only ever carved once: results are kept, oldest dropped first. */
const carved = new Map();
function sculpt(prims, cell, grow = 0) { const key = cell + '|' + grow + '|' + JSON.stringify(prims); let s = carved.get(key); if (s) { carved.delete(key); carved.set(key, s); return s; } s = carve(prims, cell, grow); carved.set(key, s); if (carved.size > 90) carved.delete(carved.keys().next().value); return s; }
function carve(prims, cell, grow) {
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of prims) if (!p.sub) primBox(p, .01 + grow + 4 * cell).forEach((r, i) => { lo[i] = Math.min(lo[i], r[0]); hi[i] = Math.max(hi[i], r[1]); });
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), [nx, ny, nz] = n, sx = 1, sy = nx, sz = nx * ny;
  const F = new Float32Array(nx * ny * nz).fill(.5);
  for (const p of prims) {
    const bb = primBox(p, p.k + 4 * cell + grow), a = bb.map((r, i) => Math.max(0, Math.floor((r[0] - lo[i]) / cell))), b = bb.map((r, i) => Math.min(n[i] - 1, Math.ceil((r[1] - lo[i]) / cell)));
    const k = p.k;
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0], i = a[0] + y * sy + z * sz; x <= b[0]; x++, i++) {
      const d = primDist(p, lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell) - (p.sub ? 0 : grow), f = F[i];
      if (p.sub) { const e = -d, h = Math.max(k - Math.abs(f - e), 0) / k; F[i] = Math.max(f, e) + h * h * k * .25; }
      else { const h = Math.max(k - Math.abs(f - d), 0) / k; F[i] = Math.min(f, d) - h * h * k * .25; }
    }
  }
  const vid = new Int32Array(F.length).fill(-1), P = [], I = [];
  const at = (x, y, z) => { // trilinear, grid space
    x = Math.max(0, Math.min(nx - 1.001, x)); y = Math.max(0, Math.min(ny - 1.001, y)); z = Math.max(0, Math.min(nz - 1.001, z));
    const X = x | 0, Y = y | 0, Z = z | 0, i = X + Y * sy + Z * sz; x -= X; y -= Y; z -= Z;
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(F[i], F[i + 1], x), l(F[i + sy], F[i + sy + 1], x), y), l(l(F[i + sz], F[i + sz + 1], x), l(F[i + sz + sy], F[i + sz + sy + 1], x), y), z);
  };
  const ed = [0, 1, 0, 2, 0, 4, 1, 3, 1, 5, 2, 3, 2, 6, 3, 7, 4, 5, 4, 6, 5, 7, 6, 7];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = x + y * sy + z * sz; let m = 0;
    const v = [F[i], F[i + 1], F[i + sy], F[i + sy + 1], F[i + sz], F[i + sz + 1], F[i + sz + sy], F[i + sz + sy + 1]];
    for (let j = 0; j < 8; j++) if (v[j] < 0) m |= 1 << j;
    if (!m || m === 255) continue;
    let X = 0, Y = 0, Z = 0, c = 0;
    for (let e = 0; e < 24; e += 2) {
      const a = ed[e], b = ed[e + 1]; if ((m >> a & 1) === (m >> b & 1)) continue;
      const t = v[a] / (v[a] - v[b]), l = s => (a >> s & 1) + ((b >> s & 1) - (a >> s & 1)) * t; X += l(0); Y += l(1); Z += l(2); c++;
    }
    vid[i] = P.length / 3; P.push(x + X / c, y + Y / c, z + Z / c);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = x + y * sy + z * sz, s = F[i] < 0;
    if (s !== F[i + sx] < 0) quad(vid[i], vid[i - sy], vid[i - sy - sz], vid[i - sz], !s);
    if (s !== F[i + sy] < 0) quad(vid[i], vid[i - sz], vid[i - sx - sz], vid[i - sx], !s);
    if (s !== F[i + sz] < 0) quad(vid[i], vid[i - sx], vid[i - sx - sy], vid[i - sy], !s);
  }
  const N = new Float32Array(P.length), A = new Float32Array(P.length / 3), O = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]], e = .7;
    let a = at(x + e, y, z) - at(x - e, y, z), b = at(x, y + e, z) - at(x, y - e, z), c = at(x, y, z + e) - at(x, y, z - e); const l = Math.hypot(a, b, c) || 1;
    N[i] = a /= l; N[i + 1] = b /= l; N[i + 2] = c /= l;
    let o = 0; for (const r of [.012, .03]) { const g = r / cell; o += Math.max(0, r - at(x + a * g, y + b * g, z + c * g)) / r; }
    A[i / 3] = 1 - Math.min(1, o * .8);
    O[i] = lo[0] + x * cell; O[i + 1] = lo[1] + y * cell; O[i + 2] = lo[2] + z * cell;
  }
  return { pos: O, nor: N, ao: A, idx: I, n: A.length };
}

function toGeometry(s, tint) { // tint(x,y,z,ao,nz) -> [r,g,b] multiplier; default is a warm occlusion
  const g = new THREE.BufferGeometry(), C = new Float32Array(s.n * 3);
  for (let i = 0; i < s.n; i++) { const a = s.ao[i], c = tint ? tint(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2], a, s.nor[i * 3 + 2]) : [.42 + .58 * a, .3 + .7 * a, .28 + .72 * a]; C.set(c, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(s.idx); return g;
}
/* Bone weights: whichever bones' shapes a vertex sits closest to share it. */
function addWeights(g, s, prims, soft = .022) {
  if (s.w && s.w[2] === soft) { g.setAttribute('skinIndex', new THREE.BufferAttribute(s.w[0], 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(s.w[1], 4)); return g; }
  const SI = new Uint16Array(s.n * 4), SW = new Float32Array(s.n * 4), D = new Map();
  for (let i = 0; i < s.n; i++) {
    D.clear(); const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2]; let m = 9;
    for (const p of prims) if (!p.sub) { const d = primDist(p, x, y, z); if (d < m) m = d; if (!(D.get(p.b2) <= d)) D.set(p.b2, d); }
    const w = [...D].map(([b, d]) => [b, Math.exp(-(d - m) / soft)]).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((a, b) => a + b[1], 0);
    w.forEach((e, j) => { SI[i * 4 + j] = e[0]; SW[i * 4 + j] = e[1] / t; });
  }
  s.w = [SI, SW, soft]; g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); return g;
}
