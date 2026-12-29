/* Renderer, first-person rig, particles, camera work: turns Fight events into something you feel. */
const View = {
  init(canvas) {
    const T = THREE, r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = true;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(64, 1, .04, 60); this.scene.add(this.cam); this.arena = new Arena(this.scene); this.fill = new T.DirectionalLight('#fff0dc', .55); this.scene.add(this.fill); this.look = 'retro';
    const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.NearestFilter }; this.rt = new T.WebGLRenderTarget(4, 4, { ...o, samples: 4 }); this.b1 = new T.WebGLRenderTarget(4, 4, { ...o, magFilter: T.LinearFilter, depthBuffer: false }); this.b2 = this.b1.clone();
    const qv = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', q = this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(q); this.qc = new T.Camera();
    this.mB = new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, d: { value: new T.Vector2() }, k: { value: 0 } }, vertexShader: qv, fragmentShader: `uniform sampler2D t;uniform vec2 d;uniform float k;varying vec2 u;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)*.09);vec3 s=texture2D(t,u+d*float(i)).rgb;if(k>.5)s=max(vec3(0.),min(s,vec3(8.))-.82);c+=s*g;w+=g;}gl_FragColor=vec4(c/w,1.);}` });
    this.mF = new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, b: { value: null }, res: { value: new T.Vector2() }, out_: { value: new T.Vector2() }, hurt: { value: 0 }, ab: { value: 0 }, gray: { value: 0 }, dark: { value: 0 }, blur: { value: 0 }, white: { value: 0 }, mode: { value: 1 }, th: { value: 0 }, bt: { value: 0 }, time: { value: 0 }, focus: { value: 0 } }, vertexShader: qv, fragmentShader: `
      uniform sampler2D t,b;uniform vec2 res,out_;uniform float hurt,ab,gray,dark,blur,white,mode,time,focus,th,bt;varying vec2 u;
      vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
      float bay(vec2 p){p=mod(floor(p),4.);float a=mod(p.x+2.*p.y,4.);float x=p.x,y=p.y;return fract(fract(x*.5+y*.25)*.5+fract(x*.25+y*.75)*.75);}
      void main(){vec2 v=u;if(mode>1.5){vec2 q=v-.5;v+=q*dot(q,q)*.09;if(v.x<0.||v.x>1.||v.y<0.||v.y>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}}
      vec2 q=v-.5;float l=length(q);vec2 s=q*(ab*.03+blur*.02*l+(mode>1.5?.0016:0.));vec3 c=vec3(texture2D(t,v+s).r,texture2D(t,v).g,texture2D(t,v-s).b);
      if(blur>.01){vec3 z=vec3(0.);for(int i=1;i<=6;i++)z+=texture2D(t,.5+q*(1.-blur*.035*float(i))).rgb;c=mix(c,z/6.,min(1.,blur*l*2.4));}
      vec3 raw=c;c+=texture2D(b,v).rgb*(th>.5?vec3(.95,.85,1.)*(1.+bt*.3):vec3(.62,.55,.5));
      c*=1.-smoothstep(.35,.95,l*(1.+hurt*.35+focus*.3))*(.55+hurt*.3);
      c=aces(c*.9);c=pow(c,vec3(1./2.2));float g=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g)*vec3(1.05,.98,.9),gray);
      if(th>.5&&th<1.5){c=mix(c,c*c*(3.-2.*c),.3);c+=vec3(.035,.0,.07)*(1.-g);}else if(th>1.5){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/(mx+.001);float red=smoothstep(.45,.75,sat)*smoothstep(.0,.25,c.r-max(c.g,c.b)-.12);float lit=smoothstep(1.05,1.5,max(raw.r,max(raw.g,raw.b)))*smoothstep(.25,.5,sat);vec3 n=vec3(smoothstep(.03,1.2,g));c=mix(n,c,clamp(red+lit,0.,1.));}
      c=mix(c,vec3(.72,.05,.03),hurt*smoothstep(.22,.78,l)*.85);
      if(mode>.5){float n=(bay(v*res)-.5);c=floor(c*22.+.5+n*.85)/22.;c=mix(c,smoothstep(0.,1.,c),.18);}
      if(mode>1.5){float y=v.y*res.y;c*=.80+.27*pow(sin(y*3.14159),2.);float m=mod(floor(gl_FragCoord.x),3.);c*=vec3(m<1.?1.1:.95,m>.5&&m<1.5?1.1:.95,m>1.5?1.1:.95);c*=1.+.012*sin(time*60.+v.y*8.);}
      c=mix(c,vec3(1.,.95,.86),white);gl_FragColor=vec4(c*(1.-dark),1.);}` });
    this.fx = { hurt: 0, ab: 0, gray: 0, dark: 1, darkT: 0, blur: 0, white: 0, focus: 0 }; this.shake = 0; this.kick = { p: 0, y: 0, r: 0, z: 0, vp: 0, vy: 0, vr: 0, vz: 0 }; this.t = 0; this.initFx(); Lights.init(this); this.tmp = [0, 1, 2, 3, 4, 5].map(() => V()); this.camPos = V(0, 1.6, 2); this.actors = []; this.cine = null; this.resize(); addEventListener('resize', () => this.resize());
  },
  resize() {
    const C = this.clip, w = C ? C[0] : innerWidth, h = C ? C[1] : innerHeight, d = C ? 1 : Math.min(devicePixelRatio || 1, 2); if (!w || !h) return; this.r.setSize(Math.round(w * d), Math.round(h * d), false); this.cam.aspect = w / h; this.cam.fov = this.fov(); this.cam.updateProjectionMatrix();
    const target = C ? (this.look === 'crisp' ? 960 : 640) : this.look === 'crisp' ? Math.min(900, h * d) : this.look === 'crt' ? 300 : 380, sc = target / Math.min(h, C || this.look === 'crisp' ? 1e9 : Math.max(h, w * .62)) , W = Math.round(w * sc * (!C && this.low || 1)), H = Math.round(h * sc * (!C && this.low || 1)); this.rt.texture.magFilter = this.look === 'crisp' ? THREE.LinearFilter : THREE.NearestFilter; this.rt.texture.needsUpdate = true;
    this.rt.setSize(W, H); this.b1.setSize(W >> 1, H >> 1); this.b2.setSize(W >> 1, H >> 1); this.mF.uniforms.res.value.set(W, H); this.mF.uniforms.mode.value = { crisp: 0, retro: 1, crt: 2 }[this.look];
  },
  fov() { const a = this.clip ? this.clip[0] / this.clip[1] : innerWidth / innerHeight; return a < .8 ? 72 : a < 1.2 ? 62 : 53; },

  /* ---- particles ---- */
  initFx() {
    const T = THREE, n = this.pn = 260, g = this.pg = new T.BufferGeometry(); this.pp = new Float32Array(n * 3).fill(-50); this.pv = new Float32Array(n * 3); this.pl = new Float32Array(n); this.pc = new Float32Array(n * 3); this.ps = new Float32Array(n); g.setAttribute('position', new T.BufferAttribute(this.pp, 3)); g.setAttribute('color', new T.BufferAttribute(this.pc, 3)); g.setAttribute('s', new T.BufferAttribute(this.ps, 1)); this.pi = 0;
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 400 } }, vertexShader: 'attribute float s;attribute vec3 color;uniform float h;varying vec3 c;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.,s*h/-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 c;void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(c,.9);}' })); m.frustumCulled = false; this.scene.add(m); this.pm = m;
    // comic impact bursts
    const burst = k => paint(128, 128, c => { const n = k ? 14 : 10; for (const [r, f] of [[62, '#1b0d0a'], [56, k ? '#ff5a2a' : '#ffd23c'], [36, '#fff6dc']]) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = r * (i % 2 ? .5 : i % 4 ? .82 : 1); c.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } c.fill(); } }, { near: 1 });
    this.bt = [burst(0), burst(1)]; this.bursts = [0, 1, 2, 3, 4, 5].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: this.bt[0], depthTest: false, transparent: true })); s.visible = false; s.renderOrder = 9; this.scene.add(s); s.userData.t = 1; return s; }); this.bi = 0;
    const ring = new T.Mesh(new T.RingGeometry(.09, .125, 28), new T.MeshBasicMaterial({ transparent: true, depthTest: false, side: 2 })); ring.visible = false; ring.renderOrder = 8; this.scene.add(ring); this.glint = ring; this.glyphs = [ring.geometry, new T.RingGeometry(.1, .14, 4, 1, Math.PI / 4), new T.RingGeometry(.1, .145, 3, 1, Math.PI / 2)]; // a different outline for each punch, so colour is never the only clue
    const pr = this.pring = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ transparent: true, depthTest: false, side: 2, blending: T.AdditiveBlending, fog: false })); pr.visible = false; pr.renderOrder = 10; pr.position.z = -.5; this.cam.add(pr);
    this.guardPiece = new T.Mesh(new T.TorusGeometry(.03, .012, 6, 12, 3.4), new T.MeshStandardMaterial({ color: '#f2ead6', roughness: .3 })); this.guardPiece.visible = false; this.scene.add(this.guardPiece);
  },
  ring(c) { const r = this.pring; r.material.color.set(c); r.userData.t = 0; r.visible = true; },
  spray(p, dir, n, sp, col, size = .02) { for (let i = 0; i < n; i++) { const k = this.pi = (this.pi + 1) % this.pn, j = k * 3; this.pp.set([p.x, p.y, p.z], j); for (let q = 0; q < 3; q++) this.pv[j + q] = (dir.getComponent(q) + (Math.random() - .5) * 1.1) * sp * (.4 + Math.random()); this.pv[j + 1] += .8; this.pl[k] = .5 + Math.random() * .5; const c = new THREE.Color(col); const l = .7 + Math.random() * .5; this.pc.set([c.r * l, c.g * l, c.b * l], j); this.ps[k] = size * (.5 + Math.random()); } },
  burst(p, size, hot) { const s = this.bursts[this.bi = (this.bi + 1) % 6]; s.material.map = this.bt[hot ? 1 : 0]; s.position.copy(p); s.userData = { t: 0, size }; s.visible = true; s.material.rotation = Math.random() * 6; },
  stepFx(dt) {
    for (let k = 0; k < this.pn; k++) if (this.pl[k] > 0) { const j = k * 3; this.pl[k] -= dt; this.pv[j + 1] -= 7 * dt; for (let q = 0; q < 3; q++) this.pp[j + q] += this.pv[j + q] * dt; if (this.pp[j + 1] < .01) { this.pp[j + 1] = .01; this.pv[j] *= .5; this.pv[j + 2] *= .5; } if (this.pl[k] <= 0) this.pp[j + 1] = -50; }
    this.pg.attributes.position.needsUpdate = this.pg.attributes.color.needsUpdate = this.pg.attributes.s.needsUpdate = true; this.pm.material.uniforms.h.value = this.rt.height;
    for (const s of this.bursts) if (s.visible) { const u = s.userData; u.t += dt * 6.5; const e = u.t < .35 ? u.t / .35 : 1 - (u.t - .35) / .65 * .25; s.scale.setScalar(u.size * e); s.material.opacity = u.t > .6 ? 1 - (u.t - .6) / .4 : 1; if (u.t >= 1) s.visible = false; }
    const pr = this.pring; if (pr.visible) { const u = pr.userData.t += dt * 2.8; pr.scale.setScalar(.12 + u * .34); pr.material.opacity = Math.max(0, .75 * (1 - u)); if (u >= 1) pr.visible = false; }
    const g = this.guardPiece; if (g.visible) { const u = g.userData; u.v.y -= 6 * dt; g.position.addScaledVector(u.v, dt); g.rotation.x += dt * 9; g.rotation.z += dt * 7; if (g.position.y < .03) { g.position.y = .03; u.v.multiplyScalar(.4); u.v.y = Math.abs(u.v.y) * .6; } }
  },

  /* ---- first-person gloves ---- */
  makeArms(spec) {
    if (this.arms) { for (const a of this.arms) { a.removeFromParent(); a.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } } const k = spec.look; this.south = spec.stance === 's'; Lights.tc = Lights.trailCols(spec);
    this.arms = [1, -1].map((s, i) => { const g = gloveMeshes(-s * -1, k.glove, k.trim === k.glove ? shade(k.trim, -.35) : k.trim, .0055, k.fin), m = new THREE.Mesh(toGeometry(sculpt(armPrims(.95 + .25 * k.build), .011)), mat(SKINS[k.skin], .5, .9)); m.castShadow = false; g.add(m); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.scale.setScalar(1.12); this.cam.add(g); g.visible = false; g.userData.pos = V(i ? .3 : -.3, -.6, -.4); g.userData.vel = V(); g.userData.el = V(i ? .4 : -.4, -.8, 0); return g; });
  },
  stepArms(dt, me, foe) {
    const [t0, t1, t2, t3] = this.tmp; this.at = (this.at || 0) + dt; const b = Math.sin(this.at * me.style.rhythm * 2), b2 = Math.sin(this.at * me.style.rhythm + .6), guard = me.style.guard, por = this.cam.aspect < .8 ? .72 : 1;
    this.arms.forEach((g, i) => {
      const s = i ? 1 : -1, lead = i === (this.south ? 1 : 0), u = g.userData; let k = 190, damp = .78; const rest = t0.set(s * (lead ? .235 : .25) * por, (lead ? -.2 : -.235) + b * .008, lead ? -.6 : -.47), el = t1.set(s * .42, -.62, -.12), back = t2.set(s * .5, .35, -.8);
      if (guard === 'long' && lead) rest.z = -.72; if (guard === 'low' || guard === 'loose') { rest.y -= .06; rest.x += s * .05; } if (guard === 'shell' && lead) { rest.y -= .14; rest.x *= .75; } if (guard === 'crab') { if (lead) { rest.x = s * -.03; rest.y -= .04; rest.z = -.5; el.x = s * .5; el.y = -.42; } else { rest.x *= .75; rest.y += .06; } } if (guard === 'brawl') { rest.x += s * .05; rest.y -= .05; } if (guard === 'square') { rest.y = -.22; rest.z = -.54; } if (guard === 'pend') { if (lead) rest.z = -.7; rest.y += b * .014; } if (guard === 'peek') { rest.x *= .72; rest.y += .055; rest.z += .06; }
      rest.x += b2 * .008; if (me.st < me.stFull * .25) { rest.y -= .07; rest.y += Math.sin(this.at * 5) * .012; }
      if (me.block) { rest.set(s * .135 * por, -.075 + b * .004, -.4); el.set(s * .26, -.6, -.22); back.set(s * .35, .1, -1); k = 520; }
      if (me.stun > 0 || me.down) { rest.set(s * .4, -.42 + Math.sin(this.at * 4 + i) * .03, -.45); k = 60; }
      const d = me.dodge; if (d) { if (d.dir === 'D') rest.y += .05; else rest.x += (d.dir === 'L' ? 1 : -1) * .05; k = 260; }
      const a = me.act, punching = a && a.hand === i; let e = 0;
      if (a && a.hand !== i && a.t > 0) { rest.x *= .8; rest.y += .02; rest.z += .05; }
      if (punching && foe) {
        const tgt = t3.copy(a.body ? foe.chestW : foe.headW); if (a.type === 'H') tgt.y += .0; this.cam.worldToLocal(tgt); const reach = a.type === 'S' ? 1.36 : 1.14; const L = tgt.length(); if (L > reach) tgt.multiplyScalar(reach / L);
        if (a.t < 0) { const w = Math.min(1, 1 + a.t / a.tell); if (a.swirl) { rest.set(.5 + Math.cos(w * 17) * .2, -.1 + Math.sin(w * 17) * .3, -.5); k = 600; } else { rest.z += .24 * w; rest.x += s * .12 * w; } }
        else { e = a.t < a.at ? (a.t / a.at) : Math.max(0, 1 - (a.t - a.at) / (a.rec * .85)); const q = a.t < a.at ? e * e * (3 - 2 * e) : e * e;
          const C = this.tmp[4]; if (a.type === 'S') { tgt.multiplyScalar(1 - .1 / Math.max(.4, tgt.length())); C.lerpVectors(rest, tgt, .5); el.lerp(this.tmp[5].set(s * .2, -.34, -.1), q); back.lerp(this.tmp[5].set(s * .1, 1, .1), q); }
          if (a.type === 'H') { tgt.x += s * .1; tgt.z += .05; C.set(s * .62, tgt.y + .02, tgt.z * .55); el.lerp(this.tmp[5].set(s * .72, tgt.y - .06, tgt.z * .42), Math.min(1, q * 1.4)); back.lerp(this.tmp[5].set(s * .2, 1, -.1), q); }
          if (a.type === 'U') { tgt.y -= .06; tgt.z += .06; C.set(s * .14, -.66, tgt.z * .75); el.lerp(this.tmp[5].set(tgt.x + s * .1, -.72, tgt.z * .6), Math.min(1, q * 1.3)); back.lerp(this.tmp[5].set(0, .1, -1), q); }
          const w = 1 - q; rest.multiplyScalar(w * w).addScaledVector(C, 2 * w * q).addScaledVector(tgt, q * q); k = 2600; damp = 1; }
      }
      const c = 2 * Math.sqrt(k) * damp, n = Math.max(1, Math.ceil(dt / .006)), h = dt / n; for (let j = 0; j < n; j++) { u.vel.x += ((rest.x - u.pos.x) * k - u.vel.x * c) * h; u.vel.y += ((rest.y - u.pos.y) * k - u.vel.y * c) * h; u.vel.z += ((rest.z - u.pos.z) * k - u.vel.z * c) * h; u.pos.addScaledVector(u.vel, h); }
      u.el.lerp(el, 1 - Math.exp(-dt * (punching ? 40 : 14))); g.position.copy(u.pos); const dir = this.tmp[4].subVectors(u.pos, u.el); basisQuat(g.quaternion, dir, back); g.visible = !this.cine; if (g.visible) Lights.stepTrail(i, u, punching && a.t > 0, dt); else Lights.tr[i].visible = false;
    });
  },

  /* ---- actors ---- */
  clear() { for (const a of this.actors) a.dispose(); this.actors = []; this.opp = this.hero = this.ref = null; },
  actor(spec, o) { const b = new Boxer(spec, o); this.scene.add(b.group); this.actors.push(b); return b; },
  drop(b) { if (!b) return; b.dispose(); this.actors = this.actors.filter(x => x !== b); },
  makeRef() { return this.actor({ name: 'Ref', style: 'counter', stance: 'o', look: { ...L(2, 'slick', 0, 'moustache', .3, .2, 1, '#fff', '#000', '#000') } }, { ref: 1 }); },

  /* drive the opponent's body from its fighter state */
  poseFoe(b, c, dt) {
    const g = b.group, f = c.foe, want = Math.atan2(f.x - c.x, f.z - c.z); g.position.set(c.x, 0, c.z); let d = want - (this.oppYaw ?? want); d = Math.atan2(Math.sin(d), Math.cos(d)); this.oppYaw = (this.oppYaw ?? want) + d * Math.min(1, dt * 12); g.rotation.y = this.oppYaw;
    const a = c.act; if (a) { const tell = a.t < 0, u = tell ? 1 + a.t / a.tell : a.t < a.at ? a.t / a.at : Math.min(1, (a.t - a.at) / a.rec); const aim = this.tmp[4].copy(this.camPos); if (a.body) aim.y -= .5; else aim.y -= .06; const back = this.tmp[5].set(c.x - f.x, 0, c.z - f.z).normalize(), e = tell ? 0 : a.t < a.at ? a.t / a.at : 1 - u; aim.addScaledVector(back, .1); g.position.addScaledVector(back, -(.12 + clamp(Math.hypot(c.x - f.x, c.z - f.z) - 1.25, 0, .34) * 1.05) * e); // they step into it, so the glove arrives when the hit does
      const last = b.act; b.act = { hand: a.hand, type: a.type, body: a.body, phase: tell ? 'tell' : a.t < a.at ? 'hit' : 'rec', u: tell ? u : a.t < a.at ? u * u * (3 - 2 * u) : u, aim: last ? last.aim.copy(aim) : aim.clone(), big: a.sp ? 1.5 : 1.15, swirl: a.swirl }; } else b.act = null;
    let o = null; if (c.dodge) { const q = Math.sin(Math.min(1, c.dodge.t / c.dodge.dur) * Math.PI) ** .6; o = c.dodge.dir === 'D' ? { duck: q } : { lean: (c.dodge.dir === 'L' ? 1 : -1) * q }; }
    b.guard = c.down ? 'dazed' : c.stun > 0 ? 'dazed' : c.block || !a && c.guard === 'body' ? (c.guard === 'body' ? 'body' : 'high') : a ? b.style.guard : c.guard === 'high' ? (b.style.guard === 'peek' || b.style.guard === 'crab' ? b.style.guard : 'high') : 'open'; if (this.oppPose) b.guard = this.oppPose;
    b.setFace(c.down ? 'ko' : c.stun > 0 ? 'dazed' : c.flinch > .1 ? 'hurt' : a && !a.feint ? 'mad' : this.oppMood || (c.foe.stun > 0 ? 'grin' : 'calm'), 1 - c.hp / c.maxHp);
    b.update(dt, false, o);
    // tell glint on the glove that is about to come
    const G = this.glint; if (a && a.t < 0 && !a.feint && this.showTells !== false) { const u = 1 + a.t / a.tell; b.gloveWorld(a.hand, G.position); G.quaternion.copy(this.cam.quaternion); G.visible = true; G.scale.setScalar(a.sp ? 2.6 - u * 1.3 : 2.3 - u * 1.35); const Y = a.type === 'S' ? 0 : a.type === 'H' ? 1 : 2; G.geometry = this.glyphs[Y]; G.material.color.set((this.safe ? ['#ffffff', '#ffb000', '#3f8cff', '#d5307c'] : ['#fff3c8', '#ffb02e', '#5fe0ea', '#ff3a20'])[a.sp ? 3 : Y]).multiplyScalar(1.6); G.material.opacity = .35 + .65 * u; } else G.visible = false;
  },
  fall(b, dir) { b.fallV = 0; b.fallT = 1; b.fallDir = dir; },
  stepFall(b, dt) { if (b.fallT == null) return; if (b.fallT > b.fall) { b.fallV += dt * 5.2; b.fall = Math.min(1, b.fall + b.fallV * dt); if (b.fall >= 1 && b.fallV > .5) { if (!b.landed) { b.landed = 1; this.shake += .5; Snd.hit(1, 1); this.spray(b.headW, V(0, .6, 0), 14, 1.6, '#e9dfc7', .02); } b.fallV *= -.18; b.fall = .999; } } else if (b.fallT < b.fall) { b.fall = Math.max(b.fallT, b.fall - dt * .8); b.landed = 0; } },

  /* ---- camera ---- */
  impulse(p, y, r, z) { this.kick.vp += p; this.kick.vy += y; this.kick.vr += r; this.kick.vz += z || 0; },
  stepCam(dt, F, me) {
    const k = this.kick; for (const n of ['p', 'y', 'r', 'z']) { const K = 150, c = 15; k['v' + n] += (-k[n] * K - k['v' + n] * c) * dt; k[n] += k['v' + n] * dt; } this.shake = Math.max(0, this.shake - dt * 2.2 - this.shake * dt * 5);
    if (this.cine) { this.cine(dt); return; }
    const f = me.foe, dx = f.x - me.x, dz = f.z - me.z, want = Math.atan2(-dx, -dz); let d = want - (this.yaw ?? want); d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw = (this.yaw ?? want) + d * Math.min(1, dt * 14); const h = (me.spec.look.h || 1) * 1.62;
    const t = this.t, mv = Math.hypot(me.mx, me.mz) * (this.reduce ? 0 : 1); this.bob = (this.bob || 0) + dt * (2.5 + mv * 7); let x = Math.sin(this.bob * .5) * .012, y = h + Math.sin(this.bob) * (.008 + mv * .011), z = 0, roll = 0, pitch = 0; let lean = 0, duck = 0;
    if (me.dodge) { const q = Math.sin(Math.min(1, me.dodge.t / me.dodge.dur) * Math.PI) ** .55; if (me.dodge.dir === 'D') duck = q; else lean = (me.dodge.dir === 'L' ? -1 : 1) * q; } const E = 1 - Math.exp(-dt * 42); this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * E; this.duck = (this.duck || 0) + (duck - (this.duck || 0)) * E;
    x += this.lean * .4; roll -= this.lean * .2; y -= Math.abs(this.lean) * .09 + this.duck * .46; pitch += this.duck * .2;
    const a = me.act; if (a && a.t > 0) { const e = a.t < a.at ? a.t / a.at : Math.max(0, 1 - (a.t - a.at) / a.rec), s = a.hand ? 1 : -1; z -= e * .13; roll += s * e * (a.type === 'H' ? .05 : .025); if (a.body) { y -= e * .2; pitch -= e * .05; } }
    if (me.stun > 0) { roll += Math.sin(t * 3.1) * .09; pitch += Math.sin(t * 2.3) * .05; x += Math.sin(t * 2) * .06; }
    // knocked down: the canvas comes up
    if (me.down) this.floor = Math.min(1, (this.floor || 0) + dt * 1.9); else this.floor = Math.max(0, (this.floor || 0) - dt * .8); const fl = this.floor * this.floor * (3 - 2 * this.floor); y = lerp(y, .2, fl); roll = lerp(roll, 1.05, fl); pitch = lerp(pitch, .3, fl); z += fl * .3;
    const sh = this.shake * (this.reduce ? .25 : 1) * .05, r = () => (Math.random() - .5) * sh; const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    this.cam.position.set(me.x + c * x + s * (z + k.z) + r(), y + r(), me.z - s * x + c * (z + k.z) + r()); this.camPos.set(me.x + c * x * .9, y, me.z - s * x * .9);
    const L = Math.hypot(dx, dz), ty = this.opp ? this.opp.headW.y * .55 + 1.35 * .45 : 1.45, look = Math.atan2(ty - .06 - y, L + .25) * (1 - fl) * (1 - this.duck * .4);
    this.cam.rotation.set(look + pitch + k.p, this.yaw + k.y + this.lean * .12, roll + k.r, 'YXZ');
  },

  /* ---- frame ---- */
  render(dt) {
    const f = this.fx, u = this.mF.uniforms, r = this.r; this.t += dt; f.ab = Math.max(0, f.ab - dt * 3.2); f.white = Math.max(0, f.white - dt * 5); f.blur = Math.max(0, f.blur - dt * 2.4); f.dark += (f.darkT - f.dark) * Math.min(1, dt * 6);
    this.arena.update(dt); Lights.step(dt); this.stepFx(dt); this.cam.updateMatrixWorld(); this.fill.position.copy(this.cam.position); this.fill.position.y += .4;
    if (this.arms && this.cine) for (const a of this.arms) a.visible = false; this.tune(dt); r.setRenderTarget(this.rt); r.render(this.scene, this.cam); const Q = this.quad, B = this.mB.uniforms; Q.material = this.mB;
    B.t.value = this.rt.texture; B.k.value = 1; B.d.value.set(1.6 / this.b1.width, 0); r.setRenderTarget(this.b1); r.render(this.qs, this.qc); B.t.value = this.b1.texture; B.k.value = 0; B.d.value.set(0, 1.6 / this.b1.height); r.setRenderTarget(this.b2); r.render(this.qs, this.qc);
    Q.material = this.mF; u.t.value = this.rt.texture; u.b.value = this.b2.texture; for (const k of ['hurt', 'ab', 'gray', 'dark', 'blur', 'white', 'focus']) u[k].value = f[k]; if (this.reduce) { u.ab.value *= .3; u.white.value *= .2; u.blur.value *= .3; } u.time.value = this.t; u.th.value = Lights.cfg.grade; u.bt.value = Lights.beat; r.setRenderTarget(null); r.render(this.qs, this.qc); Clip.frame(dt);
  },
  /* graphics: 0 full picture, 1 no shadows, 2 low. Auto only ever trades shadows: the fighters stay as sharp and as smooth as at full. Low is the player's own choice */
  quality(m) { if (this.gfx === m) return; this.gfx = m; this.q = m === 'low' ? 2 : 0; this.ft = 16; this.fc = 0; this.tried = 0; this.applyQ(); },
  applyQ() { const q = this.q, S = q > 1 ? 0 : 4; if (this.rt.samples !== S) { this.rt.dispose(); this.rt.samples = S; } const sh = q < 1; if (this.r.shadowMap.enabled !== sh) { this.r.shadowMap.enabled = sh; this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); } if (this.arena.key) this.arena.key.castShadow = sh; const low = q > 1 ? .72 : 1; if (low !== (this.low || 1)) { this.low = low; this.resize(); } },
  tune(dt) {
    if (dt <= 0 || !Game.live()) { this.fl = 0; return; } const n = performance.now(); if (this.fl) { const f = Math.min(100, n - this.fl); this.ft = (this.ft || 16) * .97 + f * .03; this.stat = this.stat || []; this.stat.push(f); if (this.stat.length > 600) this.stat.shift(); } this.fl = n; if (this.gfx !== 'auto' || this.tried > 1 || (this.fc = (this.fc || 0) + 1) < 150) return;
    if (!this.tried && this.ft > 24) { this.tried = 1; this.was = this.ft; this.q = 1; this.fc = 0; this.applyQ(); } else if (this.tried === 1) { this.tried = 2; if (this.ft > this.was * .88) { this.q = 0; this.applyQ(); } } // it bought nothing (a screen held at 30, say): put the shadows back and leave it
  },
  /* fighter head shots for cards */
  shots: {}, shotQ: [],
  shot(spec, cb) {
    const key = spec.id + JSON.stringify(spec.look); if (this.shots[key]) return cb(this.shots[key]); const L = this.cast = this.cast || [...ROSTER, ...PRESETS], i = L.findIndex(r => r.id === spec.id && r.look === spec.look);
    if (i < 0 || this.atlas === 0) { this.shotQ.push([key, spec, cb]); return; } // the regular cast ships as one picture; only people you make are drawn here
    if (!this.atlas) { this.atlas = new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = 'img/cast.webp'; }); }
    this.atlas.then(m => { if (!this.shots[key]) { const c = document.createElement('canvas'); c.width = 176; c.height = 208; c.getContext('2d').drawImage(m, i % 6 * 176, (i / 6 | 0) * 208, 176, 208, 0, 0, 176, 208); this.shots[key] = c.toDataURL('image/webp', .9); } cb(this.shots[key]); }).catch(() => { this.atlas = 0; this.shotQ.push([key, spec, cb]); });
  },
  doShot() {
    const q = this.shotQ.shift(); if (!q) return; const [key, spec, cb] = q; if (this.shots[key]) return cb(this.shots[key]);
    if (!this.sr) { this.sr = new THREE.WebGLRenderTarget(176, 208, { samples: 4 }); this.sc = new THREE.PerspectiveCamera(24, 176 / 208, .1, 20); this.ss = new THREE.Scene(); const k = new THREE.DirectionalLight('#fff2dc', 3.4); k.position.set(1.4, 2.6, 2.4); this.ss.add(k, new THREE.HemisphereLight('#c9a58c', '#40201a', 1.5)); }
    const b = new Boxer(spec, { cell: .017 }); b.guard = 'rest'; b.t = 0; b.setFace(spec.stats && spec.tier > 1 ? 'mad' : 'calm', 0); for (let i = 0; i < 2; i++) b.update(.016, true); if (spec.line === '\u2026') b.setFace('calm', 0); this.ss.add(b.group); const s = b.scale; this.sc.position.set(.5 * s, 1.65 * s, 2.02 * s); this.sc.lookAt(0, 1.565 * s, 0); const r = this.r, W = 176, H = 208; r.setRenderTarget(this.sr); r.setClearColor(0, 0); r.clear(); r.render(this.ss, this.sc); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(this.sr, 0, 0, W, H, px); r.setRenderTarget(null); b.dispose();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), im = c.createImageData(W, H), G = this._g || (this._g = Array.from({ length: 256 }, (_, i) => Math.min(255, 255 * (i / 255) ** .4545))); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4; for (let j = 0; j < 3; j++) im.data[o + j] = G[px[a + j]]; im.data[o + 3] = px[a + 3]; } c.putImageData(im, 0, 0); const url = this.shots[key] = cv.toDataURL(); cb(url);
  }
};
