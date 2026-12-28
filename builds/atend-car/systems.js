/* Atend-Car · 3D: one car, five systems. Each system is modelled procedurally
   pinned by the scrollcraft engine, and opened part by part as the visitor
   scrolls: the casing comes off first, then every part slides out in turn and
   takes its own colour, while the card beside it names the part. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = matchMedia('(max-width: 860px)');
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return 1 - Math.pow(1 - x, 3); };
const easeIO = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
// ?lowgl: no shadows, 1x pixels. For automated tests on software WebGL (SwiftShader).
const LOW = new URLSearchParams(location.search).has('lowgl');
const GREEN = new THREE.Color('#2ecc71');

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}

/* ------------------------------------------------------------ materials */
const M = {
  steel: () => new THREE.MeshStandardMaterial({ color: 0xc9d2dc, metalness: 0.92, roughness: 0.26 }),
  dark: () => new THREE.MeshStandardMaterial({ color: 0x5d6673, metalness: 0.85, roughness: 0.38 }),
  alu: () => new THREE.MeshStandardMaterial({ color: 0xaeb9c6, metalness: 0.72, roughness: 0.4 }),
  friction: () => new THREE.MeshStandardMaterial({ color: 0x7c4a26, metalness: 0.05, roughness: 0.86 }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 }),
  black: () => new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: 0.3, roughness: 0.5 }),
  painted: () => new THREE.MeshStandardMaterial({ color: 0x30353b, metalness: 0.55, roughness: 0.45 }),
  plastic: () => new THREE.MeshStandardMaterial({ color: 0x2b3341, metalness: 0.08, roughness: 0.55 }),
  shell: (o = 0.32) => new THREE.MeshStandardMaterial({ color: 0x9aa8ba, metalness: 0.55, roughness: 0.35, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }),
};

/* ------------------------------------------------------------ geometry */
function toothPts(n, rRoot, rTip, phase = 0) {
  const pts = [], step = TAU / n;
  for (let i = 0; i < n; i++) {
    const a = i * step + phase;
    [[rRoot, a], [rTip, a + step * 0.2], [rTip, a + step * 0.48], [rRoot, a + step * 0.68]]
      .forEach(([r, t]) => pts.push([Math.cos(t) * r, Math.sin(t) * r]));
  }
  return pts;
}
function gearShape(n, rRoot, rTip, hole) {
  const s = new THREE.Shape(), p = toothPts(n, rRoot, rTip);
  s.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) s.lineTo(p[i][0], p[i][1]); s.closePath();
  if (hole) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h); }
  return s;
}
function ringShape(rOut, rIn) {
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, TAU, false);
  const h = new THREE.Path(); h.absarc(0, 0, rIn, 0, TAU, true); s.holes.push(h); return s;
}
function internalRing(n, rOut, rRoot, rTip) {
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, TAU, false);
  const p = toothPts(n, rRoot, rTip).reverse(), h = new THREE.Path();
  h.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) h.lineTo(p[i][0], p[i][1]); h.closePath();
  s.holes.push(h); return s;
}
function extrudeX(shape, depth) {
  const b = Math.min(0.014, depth * 0.22);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 32 });
  g.translate(0, 0, -depth / 2); g.rotateY(Math.PI / 2); return g;
}
const cylX = (r, len, seg = 56, r2) => { const g = new THREE.CylinderGeometry(r2 ?? r, r, len, seg); g.rotateZ(-Math.PI / 2); return g; };
const cylY = (r, len, seg = 48) => new THREE.CylinderGeometry(r, r, len, seg);
const cylZ = (r, len, seg = 48) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); return g; };
const latheX = (pts, seg = 56) => { const g = new THREE.LatheGeometry(pts.map(([r, a]) => new THREE.Vector2(r, a)), seg); g.rotateZ(-Math.PI / 2); return g; };
const latheZ = (pts, seg = 56) => { const g = new THREE.LatheGeometry(pts.map(([r, a]) => new THREE.Vector2(r, a)), seg); g.rotateX(Math.PI / 2); return g; };
function rbox(w, h, d, r) {
  const m = Math.min(w, h, d);
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(r ?? 0.035, m * 0.45));
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m;
}

function shadowPlane(w, d, o = 0.55) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, `rgba(0,0,0,${o})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m;
}

/* ------------------------------------------------------------ a part */
function part(sys, group, off, opts = {}) {
  const mats = new Set();
  group.traverse((o) => { if (o.material) mats.add(o.material); });
  mats.forEach((m) => {
    m.userData.base = m.color.clone();
    m.userData.baseOpacity = m.opacity;
    if (!m.emissive) m.emissive = new THREE.Color(0);
  });
  const p = {
    group, mats: [...mats], off, base: group.position.clone(),
    spin: opts.spin || null, anchor: opts.anchor || new THREE.Vector3(), hl: 0,
    fade: opts.fade ?? null, extra: opts.extra || null, k: -1, noFit: !!opts.noFit,
  };
  sys.parts.push(p);
  return p;
}

/* ================================================== câmbio automático === */
function buildCambio(sys) {
  const root = sys.root;
  // input shaft: stays put, it's the axis the reader keeps their bearings on
  mesh(cylX(0.08, 4.6), M.steel(), -0.6, 0, 0, root);

  // 1 carcaça
  const housing = new THREE.Group(); root.add(housing);
  const hMat = M.shell(0.42);
  mesh(latheX([[1.64, -2.9], [1.7, -2.62], [1.64, -1.95], [1.42, -1.6], [1.32, -1.42], [1.32, 0.62], [1.24, 0.98], [0.74, 1.28], [0.44, 1.5]]), hMat, 0, 0, 0, housing);
  const flange = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.05, 12, 80), M.alu()); flange.rotation.y = Math.PI / 2; flange.position.x = -1.5; housing.add(flange);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; mesh(cylX(0.05, 0.12, 12), M.dark(), -1.5, Math.cos(a) * 1.4, Math.sin(a) * 1.4, housing); }
  part(sys, housing, new THREE.Vector3(0, 0.9, 0), { anchor: new THREE.Vector3(-0.6, 1.4, 0), fade: [0.42, 0], noFit: true });

  // 2 conversor de torque
  const conv = new THREE.Group(); conv.position.x = -2.2; root.add(conv);
  mesh(latheX([[0.2, -0.44], [0.72, -0.48], [1.08, -0.42], [1.27, -0.24], [1.32, 0], [1.27, 0.24], [1.08, 0.42], [0.72, 0.48], [0.2, 0.44]]), M.steel(), 0, 0, 0, conv);
  mesh(cylX(0.24, 1.0), M.dark(), 0.1, 0, 0, conv);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh(cylX(0.08, 0.18, 16), M.dark(), -0.5, Math.cos(a) * 0.95, Math.sin(a) * 0.95, conv); }
  part(sys, conv, new THREE.Vector3(-3.0, 0, 0), { spin: 'x', anchor: new THREE.Vector3(0, 1.35, 0) });

  // 3 bomba de óleo
  const pump = new THREE.Group(); pump.position.x = -1.5; root.add(pump);
  mesh(cylX(1.14, 0.22), M.alu(), 0, 0, 0, pump);
  mesh(extrudeX(gearShape(14, 0.4, 0.5, 0.2), 0.08), M.steel(), -0.14, 0, 0, pump);
  mesh(extrudeX(internalRing(18, 0.7, 0.62, 0.54), 0.08), M.dark(), -0.14, 0, 0, pump);
  part(sys, pump, new THREE.Vector3(-2.2, 0, 0), { spin: 'x', anchor: new THREE.Vector3(0, 1.2, 0) });

  // 4 embreagens
  const ca = new THREE.Group(); ca.position.x = -0.85; root.add(ca);
  const fr = M.friction(), st = M.steel();
  for (let i = 0; i < 7; i++) {
    const x = -0.24 + i * 0.08;
    if (i % 2) mesh(extrudeX(gearShape(56, 0.98, 1.04, 0.46), 0.04), st, x, 0, 0, ca);
    else mesh(extrudeX(ringShape(0.95, 0.42), 0.045), fr, x, 0, 0, ca);
  }
  part(sys, ca, new THREE.Vector3(-1.4, 0, 0), { spin: 'x', anchor: new THREE.Vector3(0, 1.15, 0) });

  // 5 conjunto planetário
  const pl = new THREE.Group(); pl.position.x = 0.05; root.add(pl);
  mesh(extrudeX(internalRing(54, 1.16, 1.0, 0.92), 0.52), M.steel(), 0, 0, 0, pl);
  const sun = mesh(extrudeX(gearShape(15, 0.27, 0.35, 0.09), 0.54), M.alu(), 0, 0, 0, pl);
  sun.rotation.x = 0.1;
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + 0.3;
    const g = mesh(extrudeX(gearShape(14, 0.24, 0.31, 0.06), 0.5), M.dark(), 0, Math.cos(a) * 0.63, Math.sin(a) * 0.63, pl);
    g.rotation.x = a * 2.1;
    mesh(cylX(0.055, 0.7, 12), M.steel(), 0.05, Math.cos(a) * 0.63, Math.sin(a) * 0.63, pl);
  }
  mesh(extrudeX(ringShape(0.86, 0.12), 0.06), M.alu(), 0.36, 0, 0, pl);
  part(sys, pl, new THREE.Vector3(0, 0.2, 2.1), { spin: 'x', anchor: new THREE.Vector3(0, 1.25, 0) });

  // 6 embreagens traseiras
  const cb = new THREE.Group(); cb.position.x = 0.72; root.add(cb);
  const fr2 = M.friction(), st2 = M.steel();
  for (let i = 0; i < 5; i++) {
    const x = -0.16 + i * 0.08;
    if (i % 2) mesh(extrudeX(gearShape(48, 0.84, 0.89, 0.36), 0.04), st2, x, 0, 0, cb);
    else mesh(extrudeX(ringShape(0.82, 0.36), 0.045), fr2, x, 0, 0, cb);
  }
  part(sys, cb, new THREE.Vector3(1.5, 0, 0), { spin: 'x', anchor: new THREE.Vector3(0, 1.0, 0) });

  // 7 eixo de saída
  const out = new THREE.Group(); out.position.x = 1.15; root.add(out);
  mesh(cylX(0.15, 1.7), M.steel(), 0.85, 0, 0, out);
  mesh(cylX(0.56, 0.1), M.dark(), 0, 0, 0, out);
  mesh(extrudeX(gearShape(24, 0.36, 0.43, 0.15), 0.14), M.steel(), 0.32, 0, 0, out);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; const s = mesh(rbox(0.42, 0.03, 0.03), M.steel(), 1.45, Math.cos(a) * 0.16, Math.sin(a) * 0.16, out); s.rotation.x = a; }
  part(sys, out, new THREE.Vector3(2.5, 0, 0), { spin: 'x', anchor: new THREE.Vector3(0.6, 0.6, 0) });

  // 8 corpo de válvulas
  const vb = new THREE.Group(); vb.position.set(-0.3, -1.55, 0); root.add(vb);
  mesh(rbox(2.7, 0.3, 1.15), M.alu(), 0, 0, 0, vb);
  const ch = M.dark();
  [[-1.0, -0.3, 0.7, 0], [-0.55, 0.1, 0.06, 0.8], [0.0, -0.2, 0.9, 0], [0.45, 0.2, 0.06, 0.6], [0.8, 0.0, 0.6, 0]].forEach(([x, z, w, d]) => {
    mesh(rbox(w || 0.06, 0.04, d || 0.06), ch, x, 0.17, z, vb);
  });
  for (let i = 0; i < 4; i++) mesh(cylZ(0.1, 0.42, 20), M.black(), -0.9 + i * 0.6, 0, 0.72, vb);
  part(sys, vb, new THREE.Vector3(0, -1.0, 0.9), { anchor: new THREE.Vector3(0, 0.3, 0) });

  // 9 cárter e filtro: an open steel pan holding the red fluid, the filter sitting in it
  const pan = new THREE.Group(); pan.position.set(-0.3, -1.86, 0); root.add(pan);
  const pm = M.painted(), PW = 2.9, PD = 1.3, PH = 0.24, T = 0.04;
  mesh(rbox(PW, T, PD, 0.015), pm, 0, -PH / 2, 0, pan);
  mesh(rbox(PW, PH, T, 0.015), pm, 0, 0, PD / 2, pan); mesh(rbox(PW, PH, T, 0.015), pm, 0, 0, -PD / 2, pan);
  mesh(rbox(T, PH, PD, 0.015), pm, PW / 2, 0, 0, pan); mesh(rbox(T, PH, PD, 0.015), pm, -PW / 2, 0, 0, pan);
  for (let i = 0; i < 6; i++) { const x = -1.25 + i * 0.5; mesh(cylY(0.035, 0.05, 12), M.steel(), x, PH / 2 + 0.02, PD / 2, pan); mesh(cylY(0.035, 0.05, 12), M.steel(), x, PH / 2 + 0.02, -PD / 2, pan); }
  const atf = new THREE.MeshStandardMaterial({ color: 0xb3122a, metalness: 0.1, roughness: 0.12, transparent: true, opacity: 0.78 });
  mesh(new THREE.BoxGeometry(PW - 0.1, 0.12, PD - 0.1), atf, 0, -PH / 2 + 0.08, 0, pan);
  const filt = new THREE.Group(); filt.position.y = 0.02; pan.add(filt);
  mesh(rbox(1.5, 0.09, 0.78, 0.03), M.black(), 0, 0, 0, filt);
  mesh(rbox(1.36, 0.02, 0.64, 0.008), M.plastic(), 0, 0.055, 0, filt);
  mesh(cylY(0.09, 0.2, 20), M.black(), -0.45, 0.14, 0, filt);
  part(sys, pan, new THREE.Vector3(0, -1.8, 0.5), { anchor: new THREE.Vector3(0, 0.2, 0), extra: (k) => { filt.position.y = 0.02 + 0.7 * k; } });

  const sh = shadowPlane(9, 4.2, 0.5); sh.position.y = -2.1; sh.userData.noFit = true; root.add(sh);
  sys.view = { wA: 5.6, hA: 3.4, wE: 11.6, hE: 6.4, yaw0: -0.62, yaw1: -0.18, pitch: 0.2, target: new THREE.Vector3(-0.4, 0, 0) };
}

/* ================================================================ CVT === */
function buildCVT(sys) {
  const root = sys.root, C1 = -1.75, C2 = 1.75;
  const SLOPE = 0.174, W = 0.34, GMAX = 0.24, HUB = 0.16;
  const rFor = (g) => HUB + (W - g) / (2 * SLOPE);
  const half = (sign) => latheZ(sign > 0
    ? [[HUB, 0], [1.25, 0.19], [1.25, 0.42], [HUB, 0.42]]
    : [[HUB, -0.42], [1.25, -0.42], [1.25, -0.19], [HUB, 0]]);

  // 1 carcaça
  const housing = new THREE.Group(); root.add(housing);
  const hb = new THREE.Mesh(rbox(6.4, 3.3, 1.9, 1, 1, 1), M.shell(0.26)); housing.add(hb);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(hb.geometry), new THREE.LineBasicMaterial({ color: 0x8b98aa, transparent: true, opacity: 0.5 }));
  housing.add(edges);
  part(sys, housing, new THREE.Vector3(0, 0.8, 0), { anchor: new THREE.Vector3(0, 1.7, 0), fade: [0.26, 0], noFit: true });

  function pulley(cx) {
    const g = new THREE.Group(); g.position.x = cx; root.add(g);
    const mat = M.steel();
    const a = mesh(half(1), mat, 0, 0, 0, g), b = mesh(half(-1), mat, 0, 0, 0, g);
    mesh(cylZ(0.15, 2.4), M.dark(), 0, 0, 0, g);
    return { g, a, b };
  }
  const p1 = pulley(C1), p2 = pulley(C2);

  // 4 correia de aço: a row of push-belt elements
  const N = 170, belt = new THREE.Group(); root.add(belt);
  const elem = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.14, W), M.steel(), N);
  belt.add(elem);
  const dummy = new THREE.Object3D();
  let travel = 0;

  sys.state = { t: 0 };
  function beltPath(r1, r2) {
    const d = C2 - C1, ph = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)));
    const segs = [
      { type: 'arc', c: C2, r: r2, a0: ph, a1: -ph },                 // right, clockwise through 0
      { type: 'line', p0: [C2 + r2 * Math.cos(-ph), r2 * Math.sin(-ph)], p1: [C1 + r1 * Math.cos(-ph), r1 * Math.sin(-ph)] },
      { type: 'arc', c: C1, r: r1, a0: -ph, a1: -TAU + ph },          // left, through PI
      { type: 'line', p0: [C1 + r1 * Math.cos(ph), r1 * Math.sin(ph)], p1: [C2 + r2 * Math.cos(ph), r2 * Math.sin(ph)] },
    ];
    segs.forEach((s) => { s.len = s.type === 'arc' ? Math.abs(s.a1 - s.a0) * s.r : Math.hypot(s.p1[0] - s.p0[0], s.p1[1] - s.p0[1]); });
    return segs;
  }
  function place(r1, r2, dt) {
    const segs = beltPath(r1, r2), L = segs.reduce((a, s) => a + s.len, 0);
    if (!reduce) travel = (travel + dt * 0.9) % L;
    for (let i = 0; i < N; i++) {
      let s = (i / N * L + travel) % L, j = 0;
      while (s > segs[j].len) { s -= segs[j].len; j++; }
      const g = segs[j]; let x, y, ang;
      if (g.type === 'arc') {
        const a = lerp(g.a0, g.a1, s / g.len);
        x = g.c + Math.cos(a) * g.r; y = Math.sin(a) * g.r; ang = a;
      } else {
        const t = s / g.len; x = lerp(g.p0[0], g.p1[0], t); y = lerp(g.p0[1], g.p1[1], t);
        ang = Math.atan2(g.p1[1] - g.p0[1], g.p1[0] - g.p0[0]) + Math.PI / 2;
      }
      dummy.position.set(x, y, 0); dummy.rotation.set(0, 0, ang); dummy.updateMatrix(); elem.setMatrixAt(i, dummy.matrix);
    }
    elem.instanceMatrix.needsUpdate = true;
  }

  part(sys, p1.g, new THREE.Vector3(-1.8, 0, 0.6), { anchor: new THREE.Vector3(0, 1.35, 0), extra: (k) => { p1.a.position.z += 0.55 * k; p1.b.position.z -= 0.55 * k; } });
  part(sys, p2.g, new THREE.Vector3(1.8, 0, 0.6), { anchor: new THREE.Vector3(0, 1.35, 0), extra: (k) => { p2.a.position.z += 0.55 * k; p2.b.position.z -= 0.55 * k; } });
  part(sys, belt, new THREE.Vector3(0, -0.2, 2.2), { anchor: new THREE.Vector3(0, 1.2, 0) });

  sys.intro = 0.4; // first 40% of the act: the ratio sweeps, nothing opens yet
  sys.onFrame = (e, dt) => {
    const t = easeIO(e / sys.intro);
    const g1 = GMAX * (1 - t), g2 = GMAX * t;
    p1.a.position.z = g1 / 2; p1.b.position.z = -g1 / 2;
    p2.a.position.z = g2 / 2; p2.b.position.z = -g2 / 2;
    place(rFor(g1), rFor(g2), dt);
    sys.ratio = t;
    const lab = sys.section.querySelector('[data-ratio]');
    if (lab) lab.textContent = t < 0.34 ? 'curta (arrancada)' : t > 0.66 ? 'longa (estrada)' : 'intermediária';
  };

  const sh = shadowPlane(9, 3.6, 0.5); sh.position.y = -1.75; sh.userData.noFit = true; root.add(sh);
  sys.view = { wA: 6.8, hA: 3.6, wE: 10.8, hE: 7.0, yaw0: 0.55, yaw1: 0.22, pitch: 0.28, target: new THREE.Vector3(0, 0.1, 0) };
}

/* ===================================================== ar-condicionado === */
function buildAr(sys) {
  const root = sys.root;
  const plate = new THREE.GridHelper(8, 16, 0x2a3a35, 0x1d2430); plate.position.y = -0.05; plate.userData.noFit = true; root.add(plate);

  // circuit: one closed curve the gas follows, compressor first
  const pts = [[-2.3, 0.55, 0.0], [-2.45, 0.7, -1.2], [-1.5, 0.95, -1.9], [0, 0.95, -1.9], [1.5, 0.95, -1.9], [2.4, 0.65, -1.3], [2.4, 0.6, -0.7], [2.35, 0.55, 0.35], [2.3, 0.5, 1.1], [1.6, 0.55, 1.95], [0.2, 0.6, 1.95], [-1.2, 0.55, 1.75], [-2.2, 0.55, 1.0]]
    .map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  mesh(new THREE.TubeGeometry(curve, 360, 0.055, 12, true), M.alu(), 0, 0, 0, root);

  // where the expansion valve sits on the loop: hot before it, cold after
  let uValve = 0.62, best = 1e9;
  for (let i = 0; i <= 400; i++) { const u = i / 400, d = curve.getPointAt(u).distanceTo(pts[8]); if (d < best) { best = d; uValve = u; } }

  const P = 140, gas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), P);
  root.add(gas);
  const hot = new THREE.Color('#ff8a3d'), cold = new THREE.Color('#38bdf8'), col = new THREE.Color(), dummy = new THREE.Object3D();
  let flow = 0;

  const lift = (g, y = 1.2, z = 0.35) => new THREE.Vector3(0, y, z);

  // 1 compressor
  const comp = new THREE.Group(); comp.position.set(-2.3, 0.55, 0.15); root.add(comp);
  const compShell = mesh(cylX(0.5, 1.15), M.alu(), 0.1, 0, 0, comp);
  mesh(cylX(0.6, 0.24), M.dark(), -0.62, 0, 0, comp);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.02, 8, 48), M.steel()); t.rotation.y = Math.PI / 2; t.position.x = -0.72 + i * 0.07; comp.add(t); }
  mesh(cylX(0.28, 0.06), M.steel(), -0.76, 0, 0, comp);
  const swash = mesh(cylX(0.36, 0.05), M.steel(), 0.1, 0, 0, comp); swash.rotation.z = 0.35;
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; mesh(cylX(0.08, 0.36, 16), M.steel(), 0.42, Math.cos(a) * 0.28, Math.sin(a) * 0.28, comp); }
  part(sys, comp, lift(), { anchor: new THREE.Vector3(0, 0.7, 0), extra: (k) => { compShell.material.opacity = 1 - 0.78 * k; compShell.material.transparent = true; compShell.material.depthWrite = k < 0.5; } });

  // 2 condensador
  const cond = new THREE.Group(); cond.position.set(0, 0.95, -1.95); root.add(cond);
  const fmat = M.painted();
  [[0, 0.78, 3.3, 0.08], [0, -0.78, 3.3, 0.08], [-1.65, 0, 0.08, 1.64], [1.65, 0, 0.08, 1.64]].forEach(([x, y, w, h]) => mesh(rbox(w, h, 0.16), fmat, x, y, 0, cond));
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 1.5, 0.12), M.painted(), 70);
  for (let i = 0; i < 70; i++) { dummy.position.set(-1.58 + i * 0.0458, 0, 0.02); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); fins.setMatrixAt(i, dummy.matrix); }
  cond.add(fins);
  const serp = new THREE.CatmullRomCurve3([...Array(8)].flatMap((_, i) => { const y = -0.6 + i * 0.17, a = i % 2 ? 1.5 : -1.5; return [new THREE.Vector3(-a, y, -0.05), new THREE.Vector3(a, y, -0.05)]; }));
  mesh(new THREE.TubeGeometry(serp, 300, 0.03, 8, false), M.alu(), 0, 0, 0, cond);
  part(sys, cond, lift(1.35, 0.6), { anchor: new THREE.Vector3(0, 0.95, 0), extra: (k) => { fins.position.z = 0.5 * k; } });

  // 3 filtro secador
  const dry = new THREE.Group(); dry.position.set(2.4, 0.62, -0.7); root.add(dry);
  const dShell = mesh(cylY(0.24, 1.15), M.alu(), 0, 0, 0, dry);
  mesh(cylY(0.27, 0.1), M.dark(), 0, 0.6, 0, dry);
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 8, 6), M.plastic(), 60);
  for (let i = 0; i < 60; i++) { const a = i * 2.39996, r = 0.16 * Math.sqrt((i % 12) / 12); dummy.position.set(Math.cos(a) * r, -0.45 + (i / 60) * 0.9, Math.sin(a) * r); dummy.updateMatrix(); beads.setMatrixAt(i, dummy.matrix); }
  dry.add(beads);
  part(sys, dry, lift(1.3, 0.3), { anchor: new THREE.Vector3(0, 0.8, 0), extra: (k) => { dShell.material.transparent = true; dShell.material.opacity = 1 - 0.8 * k; dShell.material.depthWrite = k < 0.5; } });

  // 4 válvula de expansão
  const val = new THREE.Group(); val.position.set(2.3, 0.5, 1.1); root.add(val);
  const vBody = mesh(rbox(0.5, 0.42, 0.42), M.brass(), 0, 0, 0, val);
  const dome = mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, TAU, 0, Math.PI / 2), M.brass(), 0, 0.21, 0, val);
  const helix = new THREE.Curve(); helix.getPoint = (t) => new THREE.Vector3(Math.cos(t * TAU * 6) * 0.1, -0.15 + t * 0.32, Math.sin(t * TAU * 6) * 0.1);
  mesh(new THREE.TubeGeometry(helix, 200, 0.016, 6, false), M.steel(), 0, 0, 0, val);
  mesh(cylY(0.025, 0.36, 8), M.steel(), 0, 0.02, 0, val);
  part(sys, val, lift(1.25, 0.3), { anchor: new THREE.Vector3(0, 0.6, 0), extra: (k) => { dome.position.y = 0.21 + 0.5 * k; vBody.material.transparent = true; vBody.material.opacity = 1 - 0.75 * k; vBody.material.depthWrite = k < 0.5; } });

  // 5 evaporador
  const eva = new THREE.Group(); eva.position.set(0.2, 0.62, 1.95); root.add(eva);
  const eShell = mesh(rbox(1.9, 1.15, 0.42), M.plastic(), 0, 0, 0, eva);
  const eFins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.95, 0.3), M.steel(), 48);
  for (let i = 0; i < 48; i++) { dummy.position.set(-0.82 + i * 0.035, 0, 0); dummy.updateMatrix(); eFins.setMatrixAt(i, dummy.matrix); }
  eva.add(eFins);
  part(sys, eva, lift(1.3, 0.5), { anchor: new THREE.Vector3(0, 0.75, 0), extra: (k) => { eShell.material.transparent = true; eShell.material.opacity = 1 - 0.8 * k; eShell.material.depthWrite = k < 0.5; } });

  sys.onFrame = (e, dt) => {
    if (!reduce) flow = (flow + dt * 0.06) % 1;
    for (let i = 0; i < P; i++) {
      const u = (((i / P + flow) % 1) + 1) % 1;
      dummy.position.copy(curve.getPointAt(u)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); gas.setMatrixAt(i, dummy.matrix);
      const hotness = u < uValve ? 1 - u / uValve * 0.35 : 0;
      col.copy(cold).lerp(hot, hotness); gas.setColorAt(i, col);
    }
    gas.instanceMatrix.needsUpdate = true; if (gas.instanceColor) gas.instanceColor.needsUpdate = true;
  };

  sys.view = { wA: 6.6, hA: 4.2, wE: 7.6, hE: 5.4, yaw0: 0.5, yaw1: -0.35, pitch: 0.62, target: new THREE.Vector3(0, 0.6, 0) };
}

/* ============================================================ freios === */
function buildFreios(sys) {
  const root = sys.root;
  const iron = () => new THREE.MeshStandardMaterial({ color: 0x8b9097, metalness: 0.75, roughness: 0.45 });

  // 1 pinça (caliper, painted)
  const cal = new THREE.Group(); cal.position.set(0, 0.56, 0); root.add(cal);
  const red = new THREE.MeshStandardMaterial({ color: 0x9b2c25, metalness: 0.45, roughness: 0.38 });
  mesh(rbox(0.62, 0.32, 0.14), red, 0, 0, 0.22, cal);
  mesh(rbox(0.62, 0.32, 0.14), red, 0, 0, -0.22, cal);
  mesh(rbox(0.62, 0.12, 0.58), red, 0, 0.2, 0, cal);
  for (const x of [-0.15, 0.15]) mesh(cylZ(0.09, 0.08, 24), M.steel(), x, -0.02, 0.13, cal);
  part(sys, cal, new THREE.Vector3(0, 0.75, 0.55), { anchor: new THREE.Vector3(0, 0.3, 0) });

  // 2 pastilhas
  const pads = new THREE.Group(); pads.position.set(0, 0.5, 0); root.add(pads);
  const fr = new THREE.MeshStandardMaterial({ color: 0x3b2f27, metalness: 0.05, roughness: 0.9 }), bp = M.steel();
  const padA = new THREE.Group(), padB = new THREE.Group(); pads.add(padA, padB);
  mesh(rbox(0.5, 0.22, 0.05), fr, 0, 0, 0.1, padA); mesh(rbox(0.54, 0.25, 0.03), bp, 0, 0, 0.14, padA);
  mesh(rbox(0.5, 0.22, 0.05), fr, 0, 0, -0.1, padB); mesh(rbox(0.54, 0.25, 0.03), bp, 0, 0, -0.14, padB);
  part(sys, pads, new THREE.Vector3(0, 0.35, 1.0), { anchor: new THREE.Vector3(0, 0.2, 0), extra: (k) => { padA.position.z = 0.35 * k; padB.position.z = -0.35 * k; } });

  // 3 disco (ventilated)
  const disc = new THREE.Group(); root.add(disc);
  const ring = iron();
  mesh(extrudeX(ringShape(0.66, 0.3), 0.045), ring, 0, 0, 0, disc).rotation.y = Math.PI / 2;
  const back = mesh(extrudeX(ringShape(0.66, 0.3), 0.045), ring, 0, 0, 0, disc); back.rotation.y = Math.PI / 2; back.position.z = -0.1;
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; const v = mesh(rbox(0.3, 0.025, 0.06), ring, Math.cos(a) * 0.48, Math.sin(a) * 0.48, -0.05, disc); v.rotation.z = a; }
  mesh(cylZ(0.3, 0.16, 48), M.dark(), 0, 0, 0.09, disc);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; mesh(cylZ(0.035, 0.18, 12), M.black(), Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.1, disc); }
  part(sys, disc, new THREE.Vector3(0, 0, 0.25), { anchor: new THREE.Vector3(0.5, 0.5, 0) });

  // 4 cubo de roda
  const hub = new THREE.Group(); hub.position.z = -0.3; root.add(hub);
  mesh(cylZ(0.22, 0.3, 40), M.steel(), 0, 0, 0, hub);
  mesh(cylZ(0.32, 0.06, 48), M.dark(), 0, 0, 0.12, hub);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; mesh(cylZ(0.025, 0.3, 10), M.steel(), Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.25, hub); }
  part(sys, hub, new THREE.Vector3(0, 0, -0.9), { anchor: new THREE.Vector3(0, 0.3, 0) });
}

/* =========================================================== revisão === */
function pleatPanel(w, d, n, pleatColor, frameColor) {
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.05, roughness: 0.7 });
  mesh(rbox(w, 0.06, 0.05), frame, 0, 0, d / 2, g); mesh(rbox(w, 0.06, 0.05), frame, 0, 0, -d / 2, g);
  mesh(rbox(0.05, 0.06, d), frame, w / 2, 0, 0, g); mesh(rbox(0.05, 0.06, d), frame, -w / 2, 0, 0, g);
  const pleat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.01, 0.075, d - 0.06), new THREE.MeshStandardMaterial({ color: pleatColor, roughness: 0.9 }), n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { o.position.set(-w / 2 + 0.04 + i * ((w - 0.08) / (n - 1)), 0.01, 0); o.rotation.set(0, 0, i % 2 ? 0.5 : -0.5); o.updateMatrix(); pleat.setMatrixAt(i, o.matrix); }
  g.add(pleat);
  return g;
}

function buildRevisao(sys) {
  const root = sys.root;

  // 1 óleo do motor
  const oil = new THREE.Group(); oil.position.set(-1.7, 0.38, 0); root.add(oil);
  const jug = new THREE.MeshStandardMaterial({ color: 0x1d2229, metalness: 0.1, roughness: 0.45 });
  mesh(rbox(0.52, 0.7, 0.24), jug, 0, 0, 0, oil);
  mesh(rbox(0.1, 0.52, 0.2), new THREE.MeshStandardMaterial({ color: 0xd9a531, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9 }), -0.2, -0.04, 0.03, oil);
  mesh(cylY(0.07, 0.12, 24), M.black(), 0.12, 0.41, 0, oil);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 10, 24, Math.PI), jug); handle.position.set(-0.1, 0.35, 0); oil.add(handle);
  part(sys, oil, new THREE.Vector3(-0.3, 0.55, 0.4), { anchor: new THREE.Vector3(0, 0.45, 0) });

  // 2 filtro de óleo
  const of = new THREE.Group(); of.position.set(-0.95, 0.2, 0); root.add(of);
  mesh(cylY(0.2, 0.34, 48), new THREE.MeshStandardMaterial({ color: 0x1f56b3, metalness: 0.45, roughness: 0.35 }), 0, 0, 0, of);
  mesh(cylY(0.21, 0.04, 48), M.steel(), 0, -0.19, 0, of);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; mesh(rbox(0.02, 0.07, 0.02), M.steel(), Math.cos(a) * 0.2, 0.15, Math.sin(a) * 0.2, of); }
  part(sys, of, new THREE.Vector3(-0.15, 0.7, 0.5), { anchor: new THREE.Vector3(0, 0.25, 0) });

  // 3 filtro de ar do motor
  const af = pleatPanel(0.9, 0.6, 44, 0xe9e1cb, 0xd2652a); af.position.set(-0.05, 0.08, 0); root.add(af);
  part(sys, af, new THREE.Vector3(0, 0.75, 0.35), { anchor: new THREE.Vector3(0, 0.1, 0) });

  // 4 filtro de combustível
  const ff = new THREE.Group(); ff.position.set(0.85, 0.16, 0); root.add(ff);
  mesh(cylX(0.11, 0.42, 40), new THREE.MeshStandardMaterial({ color: 0xb9c0c8, metalness: 0.85, roughness: 0.3 }), 0, 0, 0, ff);
  mesh(cylX(0.12, 0.05, 40), M.black(), 0.19, 0, 0, ff); mesh(cylX(0.12, 0.05, 40), M.black(), -0.19, 0, 0, ff);
  mesh(cylX(0.035, 0.14, 16), M.steel(), 0.29, 0, 0, ff); mesh(cylX(0.035, 0.14, 16), M.steel(), -0.29, 0, 0, ff);
  part(sys, ff, new THREE.Vector3(0.15, 0.7, 0.5), { anchor: new THREE.Vector3(0, 0.15, 0) });

  // 5 filtro de ar-condicionado (cabine)
  const cf = pleatPanel(0.62, 0.5, 30, 0xf2f2f0, 0x22262c); cf.position.set(1.65, 0.06, 0); cf.scale.y = 0.8; root.add(cf);
  part(sys, cf, new THREE.Vector3(0.3, 0.6, 0.35), { anchor: new THREE.Vector3(0, 0.1, 0) });
}

/* =============================================================== car === */
function buildCar() {
  const car = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xc7cdd5, metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0b0f15, metalness: 0.2, roughness: 0.06, transparent: true, opacity: 0.88 });

  const s = new THREE.Shape();
  s.moveTo(-2.08, 0.24);
  s.quadraticCurveTo(-2.22, 0.26, -2.23, 0.42);
  s.quadraticCurveTo(-2.25, 0.7, -2.12, 0.86);
  s.lineTo(-1.55, 0.93);
  s.quadraticCurveTo(-1.15, 1.2, -0.85, 1.35);
  s.quadraticCurveTo(-0.3, 1.44, 0.25, 1.4);
  s.quadraticCurveTo(0.6, 1.2, 0.95, 0.99);
  s.quadraticCurveTo(1.6, 0.93, 1.98, 0.84);
  s.quadraticCurveTo(2.24, 0.78, 2.24, 0.6);
  s.lineTo(2.22, 0.38);
  s.quadraticCurveTo(2.2, 0.24, 2.02, 0.24);
  s.absarc(1.35, 0.33, 0.42, -0.216, Math.PI + 0.216, false);
  s.absarc(-1.35, 0.33, 0.42, -0.216, Math.PI + 0.216, false);
  s.lineTo(-2.08, 0.24);
  const bg = new THREE.ExtrudeGeometry(s, { depth: 1.62, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 5, curveSegments: 36 });
  bg.translate(0, 0, -0.81);
  const body = mesh(bg, paint, 0, 0, 0, car);

  const w = new THREE.Shape();
  w.moveTo(-1.46, 0.96);
  w.quadraticCurveTo(-1.12, 1.18, -0.84, 1.31);
  w.quadraticCurveTo(-0.3, 1.385, 0.22, 1.36);
  w.quadraticCurveTo(0.56, 1.17, 0.86, 1.0);
  w.lineTo(-1.46, 0.96);
  const wg = new THREE.ExtrudeGeometry(w, { depth: 1.86, bevelEnabled: false, curveSegments: 24 }); wg.translate(0, 0, -0.93);
  mesh(wg, glass, 0, 0, 0, car);
  mesh(rbox(0.08, 0.42, 1.87), paint, -0.32, 1.16, 0, car);
  // lights
  const head = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfefff, emissiveIntensity: 0.8 });
  const tail = new THREE.MeshStandardMaterial({ color: 0x6b0d0d, emissive: 0xff2a2a, emissiveIntensity: 0.7 });
  for (const z of [-0.62, 0.62]) { mesh(rbox(0.06, 0.1, 0.36), head, 2.22, 0.68, z, car); mesh(rbox(0.06, 0.1, 0.34), tail, -2.24, 0.74, z, car); }
  // wheels
  const rubber = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.85, metalness: 0 });
  const rim = M.steel();
  for (const x of [-1.35, 1.35]) for (const z of [-0.8, 0.8]) {
    const g = new THREE.Group(); g.position.set(x, 0.33, z); car.add(g);
    mesh(new THREE.TorusGeometry(0.255, 0.085, 18, 56), rubber, 0, 0, 0, g);
    mesh(cylZ(0.19, 0.16, 40), M.dark(), 0, 0, 0, g);
    for (let i = 0; i < 5; i++) { const sp = mesh(rbox(0.06, 0.34, 0.03), rim, 0, 0, Math.sign(z) * 0.085, g); sp.rotation.z = i / 5 * TAU; }
    mesh(cylZ(0.05, 0.2, 16), rim, 0, 0, 0, g);
  }
  // engine block, seen when the body goes see-through
  mesh(rbox(0.62, 0.42, 0.9), new THREE.MeshStandardMaterial({ color: 0x2c3138, metalness: 0.6, roughness: 0.45 }), 1.55, 0.6, 0, car);
  const sh = shadowPlane(6.2, 3.4, 0.7); sh.position.y = 0.005; car.add(sh);
  return { car, body, paint, glass };
}

/* ============================================================= stage === */
// Click to open. Scrolling never opens anything: the section is one screen
// tall and the page simply carries on past it.
const DEFS = [
  { key: 'cambio', build: buildCambio, yaw: 0.45, pitch: 0.22, home: { p: [0.95, 0.52, 0], s: 0.13, ry: Math.PI / 2 }, disp: { p: [0.2, 2.0, 1.8], s: 0.36, ry: 0.1 } },
  { key: 'cvt', build: buildCVT, yaw: 0.42, pitch: 0.26, hidden: true, home: { p: [0.95, 0.52, 0], s: 0.12, ry: Math.PI / 2 }, disp: { p: [0.2, 2.0, 1.8], s: 0.42, ry: -0.2 } },
  { key: 'ar', build: buildAr, yaw: 0.55, pitch: 0.55, home: { p: [1.55, 0.62, 0], s: 0.2, ry: 0 }, disp: { p: [0.3, 1.8, 1.7], s: 0.5, ry: 0 } },
  { key: 'freios', build: buildFreios, yaw: 0.85, pitch: 0.2, home: { p: [1.35, 0.33, 0.7], s: 0.3, ry: 0 }, disp: { p: [1.3, 1.25, 2.5], s: 0.95, ry: 0.35 } },
  { key: 'revisao', build: buildRevisao, yaw: 0.5, pitch: 0.34, home: { p: [1.5, 0.84, -0.1], s: 0.18, ry: 0 }, disp: { p: [0.3, 1.85, 1.8], s: 0.6, ry: 0.12 } },
];

class Stage {
  constructor(section) {
    this.section = section;
    this.canvas = section.querySelector('.stage__canvas');
    this.info = section.querySelector('.info');
    this.swap = section.querySelector('.info__swap');
    this.foot = section.querySelector('.info__foot');
    this.add = section.querySelector('.info__add');
    this.count = section.querySelector('.info__count');
    this.prevB = section.querySelector('[data-prev]');
    this.nextB = section.querySelector('[data-next]');
    this.closeB = section.querySelector('.info__close');
    this.lead = section.querySelector('.stage__lead');
    this.hint = section.querySelector('.stage__touch');
    this.ptabs = section.querySelector('.ptabs');
    this.nav = section.querySelector('.sel');
    this.items = [...section.querySelectorAll('.sel > ol > li')];
    this.sys = -1; this.part = -1; this.shown = null; this.time = 0;
    this.user = { yaw: 0, pitch: 0, vy: 0 };
    this.cam = null; this.tmp = new THREE.Box3();
    this.introHTML = this.swap.innerHTML;

    // sharp first: near-native density plus MSAA. adapt() steps the density down
    // on devices that cannot keep up.
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !LOW, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(LOW ? 0.5 : Math.min(devicePixelRatio, narrow.matches ? 2.5 : 2));
    this.perf = { t: 0, n: -30 }; // the first frames compile shaders: not counted
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = !LOW; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.shadowMap.autoUpdate = false; // re-rendered only while something moves, see frame()
    this.scene = new THREE.Scene();
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

    const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(4, 9, 6);
    key.castShadow = true; key.shadow.mapSize.setScalar(narrow.matches ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 6;
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x2ecc71, 0.8); rim.position.set(-6, 3, -5); this.scene.add(rim);
    const fill = new THREE.DirectionalLight(0x9fc4ff, 0.45); fill.position.set(-3, 2, 7); this.scene.add(fill);
    this.scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x0e121a, 0.35));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.38 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);

    const c = buildCar(); this.car = c; this.scene.add(c.car);

    this.subs = DEFS.map((def, i) => {
      const li = this.items[i];
      const sub = { def, root: new THREE.Group(), parts: [], section, intro: 0, sv: 0, s: 0 };
      def.build(sub);
      sub.root.children.forEach((o) => { if (o.userData.noFit) o.visible = false; });
      sub.data = {
        label: li.querySelector('.sel-info .info__label').textContent.trim(),
        intro: li.querySelector('.sel-info').innerHTML,
        parts: [...li.querySelectorAll('.parts > li')].map((p) => ({
          name: p.querySelector('button').textContent.trim(),
          title: p.querySelector('.pt').textContent.trim(),
          sinal: p.querySelector('.ps').textContent.trim(),
          desc: p.querySelector('.pd').textContent.trim(),
        })),
      };
      sub.parts.forEach((p) => { p.hl = 0; });
      const holder = new THREE.Group(); holder.add(sub.root); this.scene.add(holder); sub.holder = holder;
      sub.home = { p: new THREE.Vector3(...def.home.p), s: def.home.s, ry: def.home.ry };
      sub.disp = { p: new THREE.Vector3(...def.disp.p), s: def.disp.s, ry: def.disp.ry };
      li.querySelector(':scope > button').addEventListener('click', () => this.open(i));
      return sub;
    });
    this.scene.traverse((o) => { if (o.isMesh && !(o.material && o.material.isShadowMaterial)) { o.castShadow = true; o.receiveShadow = true; } });
    this.car.body.receiveShadow = false;

    this.add.addEventListener('click', () => { const sub = this.subs[this.sys]; if (sub && window.AtendCar) { window.AtendCar.toggle(sub.def.key); this.syncAdd(); } });
    document.addEventListener('atendcar:services', () => this.syncAdd());
    this.prevB.addEventListener('click', () => this.step(-1));
    this.nextB.addEventListener('click', () => this.step(1));
    this.closeB.addEventListener('click', () => this.open(-1));
    section.addEventListener('keydown', (e) => {
      if (this.sys < 0) return;
      if (e.key === 'Escape') this.open(-1);
      else if (e.key === 'ArrowRight' && !e.target.matches('input')) this.step(1);
      else if (e.key === 'ArrowLeft' && !e.target.matches('input')) this.step(-1);
    });

    new IntersectionObserver((en) => { this.visible = en[0].isIntersecting; }, { rootMargin: '120px' }).observe(section);
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    new ResizeObserver(() => this.resize()).observe(this.info);
    this.drag();
    section.classList.add('is-3d');
    this.render();
    this.resize();
  }

  /* --------------------------------------------------------- state --- */
  open(i) {
    if (i === this.sys) { if (i >= 0) this.go(-1); return; }
    this.sys = i; this.part = -1;
    this.items.forEach((li, j) => li.querySelector(':scope > button').setAttribute('aria-pressed', j === i ? 'true' : 'false'));
    // on phones the tab row scrolls sideways: bring the chosen tab to the middle (row only, never the page)
    const tab = this.items[i]?.querySelector(':scope > button'), row = tab?.closest('ol');
    if (tab && row.scrollWidth > row.clientWidth) {
      const d = tab.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - tab.offsetWidth) / 2;
      row.scrollBy({ left: d, behavior: reduce ? 'auto' : 'smooth' });
    }
    this.section.dataset.open = i >= 0 ? 'true' : 'false';
    this.ptabs.innerHTML = '';
    if (i >= 0) {
      this.subs[i].data.parts.forEach((p, j) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name;
        b.addEventListener('click', () => this.go(j));
        this.ptabs.appendChild(b);
      });
    }
    this.render();
  }
  go(j) { this.part = j; this.render(); }
  step(d) {
    const n = this.subs[this.sys].data.parts.length;
    this.go(Math.max(-1, Math.min(n - 1, this.part + d)));
  }

  render() {
    const key = this.sys + ':' + this.part;
    if (key === this.shown) return;
    const prevPart = this.shown ? +this.shown.split(':')[1] : -2, prevSys = this.shown ? +this.shown.split(':')[0] : -2;
    this.shown = key;
    this.section.dataset.part = this.part;
    const sub = this.subs[this.sys];
    let html;
    if (!sub) html = this.introHTML;
    else if (this.part < 0) html = `<div class="info__slide">${sub.data.intro}</div>`;
    else {
      const p = sub.data.parts[this.part];
      html = `<div class="info__slide"><p class="info__label">${sub.data.label} · ${p.name}</p><h3 class="info__title">${p.title}</h3><div class="info__sinal"><b>Sinal</b><p>${p.sinal}</p></div><p class="info__desc">${p.desc}</p></div>`;
    }
    const dir = this.sys !== prevSys ? 'down' : this.part > prevPart ? 'down' : 'up';
    this.swap.querySelectorAll('.is-leave').forEach((n) => n.remove());
    const old = this.swap.lastElementChild;
    const tmp = document.createElement('div'); tmp.innerHTML = html.trim();
    const next = tmp.firstElementChild;
    if (old && this.started) {
      next.classList.add('is-enter'); next.dataset.dir = dir;
      old.classList.add('is-leave'); old.dataset.dir = dir; setTimeout(() => old.remove(), 450);
      this.swap.appendChild(next);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('is-enter')));
    } else { this.swap.innerHTML = ''; this.swap.appendChild(next); }

    this.foot.hidden = !sub; this.closeB.hidden = !sub;
    if (sub) {
      const n = sub.data.parts.length;
      this.count.textContent = this.part < 0 ? '' : `${this.part + 1} / ${n}`;
      this.prevB.disabled = this.part < 0;
      this.nextB.disabled = this.part >= n - 1;
      this.nextB.querySelector('span').textContent = this.part < 0 ? 'Ver peças' : '';
      [...this.ptabs.children].forEach((b, j) => b.setAttribute('aria-pressed', j === this.part ? 'true' : 'false'));
      const on = this.ptabs.children[this.part];
      if (on) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }
    this.syncAdd();
  }

  syncAdd() {
    const sub = this.subs[this.sys];
    if (!sub) return;
    const on = !!(window.AtendCar && window.AtendCar.has(sub.def.key));
    this.add.setAttribute('aria-pressed', on ? 'true' : 'false');
    this.add.querySelector('span').textContent = on ? 'Incluído no agendamento' : 'Incluir no agendamento';
  }

  /* -------------------------------------------------------- layout --- */
  // the rectangle of the canvas no UI covers: the model is framed inside it
  safe() {
    const cb = this.canvas.getBoundingClientRect(), ib = this.info.getBoundingClientRect(), nb = this.nav.getBoundingClientRect();
    if (narrow.matches) {
      const top = Math.max(0, nb.bottom - cb.top + 8), bottom = Math.min(cb.height, ib.top - cb.top - 8);
      return { x: 0, y: top, w: cb.width, h: Math.max(120, bottom - top) };
    }
    const left = ib.right - cb.left + 24, top = nb.bottom - cb.top + 8;
    return { x: left, y: top, w: Math.max(200, cb.width - left - 24), h: Math.max(200, cb.height - top - 16) };
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.w = w; this.h = h;
    this.section.style.setProperty('--info-h', this.info.offsetHeight + 'px');
    this.area = this.safe();
    const cx = this.area.x + this.area.w / 2, cy = this.area.y + this.area.h / 2;
    this.camera.aspect = w / h;
    this.camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
    this.camera.updateProjectionMatrix();
  }

  drag() {
    let id = null, x0 = 0, y0 = 0, last = 0;
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; last = performance.now(); c.classList.add('is-drag'); if (this.hint) this.hint.dataset.gone = 'true'; });
    addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0; x0 = e.clientX; y0 = e.clientY;
      this.user.yaw -= dx * 0.008; this.user.pitch = Math.max(-0.3, Math.min(0.6, this.user.pitch + dy * 0.004));
      const now = performance.now(); this.user.vy = -dx * 0.008 / Math.max(16, now - last) * 16; last = now;
    });
    const up = (e) => { if (e.pointerId === id) { id = null; c.classList.remove('is-drag'); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    this.dragging = () => id !== null;
  }

  // average over 45 drawn frames; slower than ~34 fps lowers the density one step
  adapt(ms) {
    const p = this.perf, r = this.renderer.getPixelRatio();
    if (LOW || r <= 1.3) return;
    if (ms > 250) return; // tab was in the background
    if (++p.n <= 0) return;
    p.t += ms;
    if (p.n < 45) return;
    if (p.t / p.n > 29) { this.renderer.setPixelRatio(Math.max(1.3, r * 0.8)); p.n = -10; } else p.n = 0;
    p.t = 0;
  }

  // Distance and centre that make the visible meshes fill the free area. Works on
  // the corners of every mesh, not of one big box, which left a lot of empty room.
  fit(obj, dir) {
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    const tanV = Math.tan(this.camera.fov * Math.PI / 360);
    const tv = tanV * (this.area.h / this.h), th = tanV * (this.area.w / this.h);
    const pts = this.pts || (this.pts = []); let n = 0;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const q = new THREE.Vector3();
    this.boxOf(obj, (b) => {
      for (let i = 0; i < 8; i++) {
        q.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
        const x = q.dot(right), y = q.dot(up), z = q.dot(dir);
        pts[n++] = x; pts[n++] = y; pts[n++] = z;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      }
    });
    if (!n) return null;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    let D = 0;
    for (let i = 0; i < n; i += 3) D = Math.max(D, pts[i + 2] - cz + Math.abs(pts[i] - cx) / th, pts[i + 2] - cz + Math.abs(pts[i + 1] - cy) / tv);
    return { D, c: new THREE.Vector3().addScaledVector(right, cx).addScaledVector(up, cy).addScaledVector(dir, cz) };
  }
  boxOf(obj, each) {
    const box = new THREE.Box3();
    obj.updateMatrixWorld(true);
    obj.traverse((c) => {
      if (!c.isMesh || c.isInstancedMesh) return;
      for (let o = c; o && o !== obj.parent; o = o.parent) if (!o.visible || o.userData.noFit) return;
      if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
      this.tmp.copy(c.geometry.boundingBox).applyMatrix4(c.matrixWorld); box.union(this.tmp);
      if (each) each(this.tmp);
    });
    return box;
  }

  /* --------------------------------------------------------- frame --- */
  frame(dt) {
    this.time += dt;
    const rate = reduce ? 100 : dt / 1.15;
    let ghost = 0;
    this.subs.forEach((sub, i) => {
      const want = i === this.sys ? 1 : 0;
      sub.sv = sub.sv < want ? Math.min(want, sub.sv + rate) : Math.max(want, sub.sv - rate * 1.4);
      const s = sub.s = easeIO(sub.sv);
      ghost = Math.max(ghost, s);
      const rise = easeIO(s / 0.5), e = clamp01((s - 0.3) / 0.7);
      sub.holder.position.lerpVectors(sub.home.p, sub.disp.p, rise);
      sub.holder.scale.setScalar(lerp(sub.home.s, sub.disp.s, rise));
      sub.holder.rotation.y = lerp(sub.home.ry, sub.disp.ry, rise);
      sub.holder.visible = !(sub.def.hidden && s < 0.01);
      if (sub.onFrame) sub.onFrame(sub.intro ? (0.5 + 0.5 * Math.sin(this.time * 0.7)) * sub.intro * s : e, dt);
      const n = sub.parts.length, w = Math.min(0.55, 2.4 / n);
      sub.parts.forEach((pt, j) => {
        const st = (j / n) * (1 - w);
        const k = ease(clamp01((e - st) / w));
        pt.hl = lerp(pt.hl, i === this.sys && j === this.part ? 1 : 0, 1 - Math.exp(-dt * 6));
        pt.k = k;
        pt.group.position.copy(pt.base).addScaledVector(pt.off, k * (1 + 0.35 * pt.hl));
        if (pt.spin) pt.group.rotation.x = k * 1.2;
        if (pt.fade) { const f = k * (1 - pt.hl * 0.75); pt.mats.forEach((m) => { m.opacity = lerp(pt.fade[0], pt.fade[1], f); }); pt.group.visible = f < 0.98; }
        pt.mats.forEach((m) => { m.emissive.copy(GREEN).multiplyScalar(0.12 * pt.hl); });
        if (pt.extra) pt.extra(k);
      });
    });

    // the shadow map only changes when objects move, not when the camera orbits
    const moving = this.subs.some((q) => q.sv > 0 && q.sv < 1) || this.sys >= 0 || !this.shadowed;
    if (moving) { this.renderer.shadowMap.needsUpdate = true; this.shadowed = true; }
    const g = clamp01(ghost * 1.5);
    this.car.paint.opacity = 1 - 0.86 * g; this.car.paint.depthWrite = g < 0.3; this.car.body.castShadow = g < 0.5;
    this.car.glass.opacity = 0.88 * (1 - 0.85 * g);

    // camera
    const sub = this.subs[this.sys];
    if (!this.dragging() && !reduce) { this.user.yaw += this.user.vy; this.user.vy *= 0.9; }
    const idle = sub ? 0 : (reduce ? 0 : this.time * 0.07);
    const wantYaw = sub ? sub.def.yaw : 0.9, wantPitch = sub ? sub.def.pitch : 0.24;
    if (!this.cam) this.cam = { yaw: wantYaw, pitch: wantPitch, D: 0, c: new THREE.Vector3(), idle: 0 };
    const k = reduce ? 1 : 1 - Math.exp(-dt * 2.6);
    this.cam.idle = sub ? lerp(this.cam.idle, Math.round(this.cam.idle / TAU) * TAU, k) : idle;
    this.cam.yaw = lerp(this.cam.yaw, wantYaw, k); this.cam.pitch = lerp(this.cam.pitch, wantPitch, k);
    const yaw = this.cam.yaw + this.cam.idle + this.user.yaw, pitch = Math.max(-0.15, Math.min(1.1, this.cam.pitch + this.user.pitch));
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).normalize();
    const f = this.area && this.fit(sub && sub.s > 0.2 ? sub.holder : this.car.body, dir);
    if (f) {
      let c = f.c, near = 1;
      const fp = sub && this.part >= 0 ? sub.parts[this.part] : null;
      if (fp) { const pc = this.boxOf(fp.group).getCenter(new THREE.Vector3()); 
        // phones have little room: walk up to the part instead of showing everything
        c = c.clone().lerp(pc, narrow.matches ? 0.7 : 0.3); if (narrow.matches) near = 0.68; }
      const D = f.D * near * 1.06 + (narrow.matches ? 0.1 : 0.3);
      if (!this.cam.D) { this.cam.D = D; this.cam.c.copy(c); } else { this.cam.D = lerp(this.cam.D, D, k); this.cam.c.lerp(c, k); }
    }
    this.camera.position.copy(this.cam.c).addScaledVector(dir, this.cam.D);
    this.camera.lookAt(this.cam.c);

    if (!this.visible) return;
    this.started = true;
    this.renderer.render(this.scene, this.camera);

    // leader line from the card to the part being explained
    const s = sub ? sub.s : 0;
    if (!narrow.matches && sub && s > 0.6) {
      const v = new THREE.Vector3();
      const fp = this.part >= 0 ? sub.parts[this.part] : null;
      if (fp) { v.copy(fp.anchor); fp.group.localToWorld(v); } else this.boxOf(sub.holder).getCenter(v);
      v.project(this.camera);
      const cb = this.canvas.getBoundingClientRect(), sb = this.section.getBoundingClientRect(), ib = this.info.getBoundingClientRect();
      const x2 = cb.left - sb.left + (v.x + 1) / 2 * this.w, y2 = cb.top - sb.top + (1 - v.y) / 2 * this.h;
      const x1 = ib.right - sb.left, y1 = ib.top - sb.top + 64;
      const [ln, c1, c2] = this.lead.children;
      const mx = x1 + 36;
      ln.setAttribute('points', `${x1},${y1} ${mx},${y1} ${x2},${y2}`);
      c1.setAttribute('cx', x2); c1.setAttribute('cy', y2); c2.setAttribute('cx', x2); c2.setAttribute('cy', y2);
      this.lead.style.opacity = clamp01((s - 0.6) / 0.3).toFixed(3);
    } else this.lead.style.opacity = '0';
  }
}

/* ================================================================ boot === */
function boot() {
  const section = document.querySelector('.stage');
  if (!section) return;
  if (!hasWebGL()) { document.documentElement.classList.add('no-webgl'); return; }
  let stage;
  try { stage = new Stage(section); } catch (err) { console.error(err); document.documentElement.classList.add('no-webgl'); return; }
  window.__stage = stage;
  let t0 = performance.now(), tPrev = t0;
  const loop = (now) => {
    const dt = Math.max(0, Math.min(0.05, (now - t0) / 1000)); t0 = now;
    if (stage.visible) stage.adapt(now - tPrev);
    tPrev = now;
    stage.frame(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
boot();
