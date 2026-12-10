import * as THREE from 'three';
import { mergeGeometries as _merge } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// merge after normalising everything to non-indexed with position/normal/uv only
export function mergeGeometries(list) {
  return _merge(list.map((g) => { const n = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; }));
}

// ---------- cars ----------
// Side profiles (length along u, height along v), extruded across the car's width.
const PROFILES = {
  sedan: {
    len: 4.7, width: 1.82,
    body: [[-2.35, 0.32], [-2.35, 0.82], [-2.15, 0.98], [-1.25, 1.0], [1.15, 1.0], [2.25, 0.86], [2.35, 0.62], [2.3, 0.32]],
    cabin: [[-1.25, 0.98], [-0.72, 1.42], [0.45, 1.45], [1.15, 0.98]],
    wheels: [-1.45, 1.42], r: 0.33,
  },
  suv: {
    len: 4.85, width: 1.92,
    body: [[-2.42, 0.36], [-2.42, 1.05], [-2.3, 1.12], [1.35, 1.12], [2.32, 0.98], [2.42, 0.7], [2.38, 0.36]],
    cabin: [[-2.3, 1.1], [-2.18, 1.72], [0.75, 1.75], [1.35, 1.1]],
    wheels: [-1.5, 1.5], r: 0.38,
  },
  pickup: {
    len: 5.6, width: 1.98,
    body: [[-2.8, 0.42], [-2.8, 1.1], [1.55, 1.1], [2.65, 1.0], [2.8, 0.75], [2.75, 0.42]],
    cabin: [[-0.85, 1.08], [-0.75, 1.82], [0.85, 1.85], [1.55, 1.08]],
    wheels: [-1.9, 1.75], r: 0.4,
  },
};

function extrudeProfile(pts, width, bevel = 0.06) {
  const s = new THREE.Shape(); pts.forEach(([u, v], i) => (i ? s.lineTo(u, v) : s.moveTo(u, v))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(Math.PI / 2); // length now along z (front = -z)
  return g;
}

export function carGeometries(type) {
  const P = PROFILES[type];
  const body = extrudeProfile(P.body, P.width);
  // cabin glass sits slightly inside the body, roof panel on top in body colour
  const cabin = extrudeProfile(P.cabin, P.width - 0.16, 0.03);
  const top = P.cabin.reduce((m, [, v]) => Math.max(m, v), 0);
  const roofU = P.cabin.filter(([, v]) => v > top - 0.06).map(([u]) => u);
  const roof = new THREE.BoxGeometry(P.width - 0.2, 0.05, Math.max(0.3, Math.abs(roofU[1] - roofU[0]) - 0.05));
  roof.translate(0, top + 0.02, -(roofU[0] + roofU[1]) / 2);
  // wheels
  const wheel = new THREE.CylinderGeometry(P.r, P.r, 0.26, 16); wheel.rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(P.r * 0.55, P.r * 0.55, 0.28, 10); hub.rotateZ(Math.PI / 2);
  const wheels = [], hubs = [];
  for (const u of P.wheels) for (const sx of [-1, 1]) {
    wheels.push(wheel.clone().translate(sx * (P.width / 2 - 0.1), P.r, -u));
    hubs.push(hub.clone().translate(sx * (P.width / 2 - 0.09), P.r, -u));
  }
  // lights
  const fl = [], rl = [];
  const front = Math.max(...P.body.map(([u]) => u)), back = Math.min(...P.body.map(([u]) => u));
  const lightY = type === 'sedan' ? 0.78 : 0.9;
  for (const sx of [-1, 1]) {
    fl.push(new THREE.BoxGeometry(0.42, 0.12, 0.06).translate(sx * (P.width / 2 - 0.32), lightY, -front + 0.02));
    rl.push(new THREE.BoxGeometry(0.4, 0.14, 0.06).translate(sx * (P.width / 2 - 0.3), lightY + 0.02, -back - 0.02));
  }
  // grille / bumper strips
  const trim = [new THREE.BoxGeometry(P.width - 0.2, 0.16, 0.08).translate(0, 0.42, -front + 0.02), new THREE.BoxGeometry(P.width - 0.2, 0.16, 0.08).translate(0, 0.44, -back - 0.02)];
  if (type === 'pickup') { // open bed
    trim.push(new THREE.BoxGeometry(P.width - 0.25, 0.04, 2.0).translate(0, 1.11, 1.8));
  }
  return {
    body: mergeGeometries([body, roof]),
    cabin,
    wheels: mergeGeometries(wheels),
    hubs: mergeGeometries(hubs),
    front: mergeGeometries(fl),
    rear: mergeGeometries(rl),
    trim: mergeGeometries(trim),
    len: P.len, width: P.width,
  };
}

export const CAR_COLORS = [0xd9dcdf, 0x23272c, 0x8b1e24, 0x57636e, 0xf0f0ee, 0x1f3b63, 0xa7adb3, 0x40474f, 0x6e2a1c, 0x2d4a3e];

export function makeCarMaterials() {
  return {
    paint: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.55 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x1b2633, roughness: 0.08, metalness: 0.85 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.9 }),
    hub: new THREE.MeshStandardMaterial({ color: 0xb9bfc6, roughness: 0.3, metalness: 0.8 }),
    front: new THREE.MeshStandardMaterial({ color: 0xf6f3e6, emissive: 0x6b675a, roughness: 0.2 }),
    rear: new THREE.MeshStandardMaterial({ color: 0xa3121b, emissive: 0x3a0306, roughness: 0.3 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.6 }),
  };
}

// spots: [x, z, rotY]; returns nothing, adds instanced meshes to parent
export function addCarFleet(parent, spots, rnd, colliders) {
  const mats = makeCarMaterials();
  const types = ['sedan', 'suv', 'sedan', 'pickup', 'suv'];
  const byType = {};
  spots.forEach((s) => { const t = types[Math.floor(rnd() * types.length)]; (byType[t] ||= []).push(s); });
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  for (const [t, list] of Object.entries(byType)) {
    const G = carGeometries(t);
    const parts = [['body', mats.paint, true], ['cabin', mats.glass, false], ['wheels', mats.tire, false], ['hubs', mats.hub, false], ['front', mats.front, false], ['rear', mats.rear, false], ['trim', mats.trim, false]];
    for (const [k, mat, colored] of parts) {
      const inst = new THREE.InstancedMesh(G[k], mat, list.length);
      list.forEach(([x, z, r], i) => {
        q.setFromAxisAngle(up, r); mm.compose(new THREE.Vector3(x, 0.03, z), q, one); inst.setMatrixAt(i, mm);
        if (colored) inst.setColorAt(i, col.setHex(CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)]));
      });
      inst.castShadow = k === 'body'; inst.receiveShadow = k === 'body';
      parent.add(inst);
    }
    for (const [x, z, r] of list) {
      const horiz = Math.abs(Math.sin(r)) > 0.5, hl = G.len / 2 + 0.05, hw = G.width / 2 + 0.05;
      colliders.push(horiz ? { x1: x - hl, x2: x + hl, z1: z - hw, z2: z + hw, y1: 0, y2: 1.8 } : { x1: x - hw, x2: x + hw, z1: z - hl, z2: z + hl, y1: 0, y2: 1.8 });
    }
  }
}

// A single highlighted car (your car)
export function makeCar(type, color) {
  const G = carGeometries(type), M = makeCarMaterials();
  M.paint = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.5 });
  const g = new THREE.Group();
  for (const [k, m] of [['body', M.paint], ['cabin', M.glass], ['wheels', M.tire], ['hubs', M.hub], ['front', M.front], ['rear', M.rear], ['trim', M.trim]]) {
    const mesh = new THREE.Mesh(G[k], m); mesh.castShadow = k === 'body'; g.add(mesh);
  }
  g.userData.len = G.len; g.userData.width = G.width;
  return g;
}

// ---------- ornamental picket fence ----------
// runs: [{axis:'x'|'z', k, a1, a2, gaps:[[s,e]], inward:+1|-1}]
export function addPicketFence(parent, runs, colliders) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.45, metalness: 0.6 });
  const picket = new THREE.BoxGeometry(0.022, 1.86, 0.022); picket.translate(0, 0.98, 0);
  const tip = new THREE.ConeGeometry(0.03, 0.09, 4); tip.translate(0, 1.95, 0);
  const picketG = mergeGeometries([picket, tip]);
  const post = new THREE.BoxGeometry(0.075, 2.05, 0.075); post.translate(0, 1.025, 0);
  const cap = new THREE.SphereGeometry(0.06, 8, 6); cap.translate(0, 2.1, 0);
  const postG = mergeGeometries([post, cap]);
  const pk = [], ps = [], rails = [];
  const segs = [];
  for (const r of runs) {
    const lo = Math.min(r.a1, r.a2), hi = Math.max(r.a1, r.a2);
    let cur = lo;
    for (const [s, e] of [...r.gaps].sort((a, b) => a[0] - b[0])) { segs.push({ ...r, s: cur, e: s }); cur = e; }
    segs.push({ ...r, s: cur, e: hi });
    for (const [s, e] of r.gaps) addGate(r, s, e);
  }
  for (const sg of segs) {
    const L = sg.e - sg.s; if (L < 0.1) continue;
    for (let a = sg.s + 0.06; a < sg.e - 0.03; a += 0.115) pk.push(sg.axis === 'x' ? [a, sg.k] : [sg.k, a]);
    for (let a = sg.s; a <= sg.e + 0.01; a += 2.44) ps.push(sg.axis === 'x' ? [Math.min(a, sg.e), sg.k] : [sg.k, Math.min(a, sg.e)]);
    for (const y of [0.18, 1.62, 1.82]) rails.push({ sg, y });
    colliders.push(sg.axis === 'x' ? { x1: sg.s, x2: sg.e, z1: sg.k - 0.05, z2: sg.k + 0.05, y1: 0, y2: 2.1 } : { x1: sg.k - 0.05, x2: sg.k + 0.05, z1: sg.s, z2: sg.e, y1: 0, y2: 2.1 });
  }
  const mm = new THREE.Matrix4();
  const detail = new THREE.Group(); parent.add(detail);
  const pkm = new THREE.InstancedMesh(picketG, mat, pk.length);
  pk.forEach(([x, z], i) => { mm.makeTranslation(x, 0, z); pkm.setMatrixAt(i, mm); });
  const psm = new THREE.InstancedMesh(postG, mat, ps.length);
  ps.forEach(([x, z], i) => { mm.makeTranslation(x, 0, z); psm.setMatrixAt(i, mm); });
  pkm.castShadow = false; psm.castShadow = true; detail.add(pkm, psm);
  const railG = new THREE.BoxGeometry(1, 0.04, 0.04);
  const rm = new THREE.InstancedMesh(railG, mat, rails.length);
  rails.forEach(({ sg, y }, i) => {
    const L = sg.e - sg.s, c = (sg.s + sg.e) / 2;
    if (sg.axis === 'x') mm.compose(new THREE.Vector3(c, y, sg.k), new THREE.Quaternion(), new THREE.Vector3(L, 1, 1));
    else mm.compose(new THREE.Vector3(sg.k, y, c), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), new THREE.Vector3(L, 1, 1));
    rm.setMatrixAt(i, mm);
  });
  detail.add(rm);
  // distant version: one textured panel per run so thin pickets do not shimmer from far away
  const panel = new THREE.Group(); parent.add(panel);
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d');
  g.fillStyle = 'rgba(21,24,27,1)'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 4, 2, 60); g.fillRect(0, 2, 64, 3); g.fillRect(0, 10, 64, 2); g.fillRect(0, 60, 64, 3);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  for (const sg of segs) {
    const L = sg.e - sg.s; if (L < 0.1) continue;
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(L / (0.115 * 8), 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.05), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = 4; m.position.y = 1.03;
    if (sg.axis === 'x') m.position.set((sg.s + sg.e) / 2, 1.03, sg.k); else { m.position.set(sg.k, 1.03, (sg.s + sg.e) / 2); m.rotation.y = Math.PI / 2; }
    panel.add(m);
  }
  function addGate(r, s, e) {
    // two swing leaves, standing open toward campus
    const w = (e - s) / 2;
    for (const [hinge, dir] of [[s, 1], [e, -1]]) {
      const g = new THREE.Group();
      const n = Math.floor(w / 0.115);
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(picketG, mat); m.position.set(dir * (0.06 + i * 0.115), 0, 0); g.add(m); }
      for (const y of [0.18, 1.62, 1.82]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.04), mat); rl.position.set(dir * w / 2, y, 0); g.add(rl); }
      const p = new THREE.Mesh(postG, mat); g.add(p);
      // leaf points along the fence toward the gap centre, then swings ~77° toward campus
      const A = r.axis === 'x' ? [dir, 0] : [0, dir], N = r.axis === 'x' ? [0, r.inward] : [r.inward, 0];
      const sw = 1.35, dx = A[0] * Math.cos(sw) + N[0] * Math.sin(sw), dz = A[1] * Math.cos(sw) + N[1] * Math.sin(sw);
      // leaf geometry runs along local +x*dir; normalise so local +x maps to (dx,dz)*dir
      g.position.set(r.axis === 'x' ? hinge : r.k, 0, r.axis === 'x' ? r.k : hinge);
      g.rotation.y = Math.atan2(-dz * dir, dx * dir);
      parent.add(g);
    }
  }
  return { detail, panel };
}

// ---------- facade helpers ----------
let _tileTex;
export function tileTexture() {
  if (_tileTex) return _tileTex;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
  const cols = ['#eef0f2', '#e2e5e8', '#cfd4d9', '#4b5259', '#eef0f2', '#eef0f2', '#8d959d'];
  let seed = 3; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < 256; y += 32) for (let x = -64; x < 512; x += 0) {
    const w = 64 + Math.floor(rnd() * 3) * 32; g.fillStyle = cols[Math.floor(rnd() * cols.length)];
    g.fillRect(x, y, w - 3, 29); x += w;
  }
  _tileTex = new THREE.CanvasTexture(cv); _tileTex.wrapS = _tileTex.wrapT = THREE.RepeatWrapping; _tileTex.colorSpace = THREE.SRGBColorSpace;
  return _tileTex;
}

let _ceilTex;
export function ceilingTexture() {
  if (_ceilTex) return _ceilTex;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#d4d6d4'; g.fillRect(0, 0, 128, 3); g.fillRect(0, 0, 3, 128);
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(160,160,155,.35)'; g.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5); }
  _ceilTex = new THREE.CanvasTexture(cv); _ceilTex.wrapS = _ceilTex.wrapT = THREE.RepeatWrapping; _ceilTex.colorSpace = THREE.SRGBColorSpace;
  return _ceilTex;
}

export function instanced(parent, geo, mat, matrices, { cast = false } = {}) {
  const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((m, i) => inst.setMatrixAt(i, m));
  inst.castShadow = cast; inst.receiveShadow = true; parent.add(inst); return inst;
}
