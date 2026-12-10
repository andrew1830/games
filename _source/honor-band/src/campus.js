import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { mergeGeometries, addCarFleet, makeCar, addPicketFence, tileTexture, ceilingTexture, instanced } from './details.js';

// Campus model of the Sanger Educational Complex (JFK Middle School + Sanger West HS).
// Coordinates in metres: +x east, +z south, origin at 36.70895, -119.6806.
// Footprints traced from current satellite imagery and calibrated against two
// Street View positions (Fowler, Jensen) and the tennis-court dimensions.
// A-Building interior follows the director's room map; the two-storey atrium with
// balconies and open stairs follows Darden Architects' published interior photos.
// Exact stair and door positions are approximate.

export const F2 = 4.3; // second floor height
export const EYE = 1.62;

const C = {
  ground: 0xb7b08a, lawn: 0x8fa463, asphalt: 0x3d434a, concrete: 0xd3d1cc, walk: 0xc8c4bc,
  white: 0xeef1f3, grey: 0x5b636c, silver: 0xa9b1b9, blue: 0x2350d8, glass: 0x2b3f55,
  floor: 0x8e8478, wall: 0xf3f2ee, ceiling: 0xf7f7f5, rail: 0xb9c0c7, solar: 0x1d2c4a,
  court: 0x2e5aa0, courtSur: 0x4b7a52, amber: 0xf4a42b, car: [0xc9ccd0, 0x2b2f35, 0x8b1e24, 0x50606e, 0xe8e8e6, 0x1f3b63],
};

export function buildCampus(scene) {
  const M = {};
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
  M.ground = std(C.ground); M.lawn = std(C.lawn); M.asphalt = std(C.asphalt, { roughness: 0.95 });
  M.concrete = std(C.concrete); M.walk = std(C.walk); M.white = std(C.white, { roughness: 0.6, emissive: 0x3c4046, emissiveIntensity: 0.6 });
  M.grey = std(C.grey, { roughness: 0.6 }); M.silver = std(C.silver, { roughness: 0.5, metalness: 0.2 });
  M.blue = std(C.blue, { roughness: 0.45 });
  M.glass = std(0x5d7a95, { roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.5, depthWrite: false });
  M.glassIn = std(0x9fb8cc, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.28 });
  M.floor = std(0xa39a8d, { roughness: 0.35, metalness: 0.05, emissive: 0x3a352e, emissiveIntensity: 0.5 });
  M.wall = std(C.wall, { roughness: 0.9, emissive: 0x8a8a86, emissiveIntensity: 0.55 });
  M.ceiling = std(C.ceiling, { emissive: 0x9a9a98, emissiveIntensity: 0.6 }); M.rail = std(C.rail, { metalness: 0.6, roughness: 0.35 });
  M.solar = std(C.solar, { roughness: 0.3, metalness: 0.5 }); M.post = std(0x7d858d, { metalness: 0.4 });
  M.court = std(C.court); M.courtSur = std(C.courtSur); M.line = std(0xf1f1ee, { roughness: 0.7 });
  M.light = new THREE.MeshBasicMaterial({ color: 0xfffbf0 });
  M.water = std(0x3fa7d6, { roughness: 0.1, metalness: 0.3 });
  M.dark = std(0x2a2f36); M.wood = std(0x9c7b56, { roughness: 0.7 }); M.board = std(0xfafafa, { roughness: 0.5, emissive: 0xbbbbbb, emissiveIntensity: 0.6 });
  M.fence = std(0x1d2126, { metalness: 0.5, roughness: 0.5, transparent: true, opacity: 0.32, depthWrite: false });
  M.door = std(0x3d6fe0, { roughness: 0.5 });
  M.leaf = std(0xb88d5c, { roughness: 0.55, emissive: 0x3a2a18, emissiveIntensity: 0.5 });
  M.frame = std(0x8f979f, { metalness: 0.6, roughness: 0.35 });
  M.alu = std(0x2c3238, { metalness: 0.7, roughness: 0.35 });
  M.mullion = std(0x39414a, { metalness: 0.6, roughness: 0.4 });
  M.desk = std(0xd8c7a6, { roughness: 0.6, emissive: 0x2a2418, emissiveIntensity: 0.5 });
  M.chair = std(0x2f5fd0, { roughness: 0.5 });
  M.hvac = std(0xb3b9bf, { metalness: 0.4, roughness: 0.5 });
  const ct = ceilingTexture().clone(); ct.needsUpdate = true; ct.repeat.set(48 / 1.2, 143 / 1.2);
  M.ceilTile = std(0xffffff, { map: ct, emissive: 0x8e8e8c, emissiveIntensity: 0.6 });
  const tt = tileTexture().clone(); tt.needsUpdate = true; tt.repeat.set(8, 1.6);
  M.tile = std(0xffffff, { map: tt, roughness: 0.6, emissive: 0x2a2d30, emissiveIntensity: 0.5 });

  const root = new THREE.Group(); scene.add(root);
  const groups = {
    roof: new THREE.Group(), labels: new THREE.Group(), hs: new THREE.Group(),
    aShell: new THREE.Group(), aUpper: new THREE.Group(), signs: new THREE.Group(),
  };
  Object.values(groups).forEach((g) => root.add(g));

  const colliders = []; // {x1,x2,z1,z2,y1,y2}
  const footprints = []; // for minimap {x1,x2,z1,z2,kind,label}
  const slabs2 = []; // floor-2 walkable rects {x1,x2,z1,z2}
  const doors = []; // openable doors
  const wallKeys = new Set();

  const box = (x1, y1, z1, x2, y2, z2, mat, o = {}) => {
    const g = new THREE.BoxGeometry(Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1));
    const m = new THREE.Mesh(g, mat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
    (o.parent || root).add(m);
    if (o.collide) colliders.push({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2), y1: Math.min(y1, y2), y2: Math.max(y1, y2) });
    return m;
  };
  const flat = (x1, z1, x2, z2, y, mat, parent) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), mat);
    m.rotation.x = -Math.PI / 2; m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    m.receiveShadow = true; (parent || root).add(m); return m;
  };

  // Wall along X (constant z) or along Z (constant x) with door openings.
  // doors: [{c, w, h}] where c is the centre along the wall axis.
  const wall = (axis, k, a1, a2, y0, h, t, mat, doors = [], o = {}) => {
    const lo = Math.min(a1, a2), hi = Math.max(a1, a2);
    if (o.dedupe) { const key = `${axis}|${k}|${lo}|${hi}|${y0}|${h}`; if (wallKeys.has(key)) return; wallKeys.add(key); }
    const cuts = doors.map((d) => ({ s: d.c - d.w / 2, e: d.c + d.w / 2, h: d.h ?? 2.4 })).sort((p, q) => p.s - q.s);
    let cur = lo;
    const seg = (s, e, yb, yt) => {
      if (e - s < 0.01 || yt - yb < 0.01) return;
      if (axis === 'x') box(s, yb, k - t / 2, e, yt, k + t / 2, mat, { collide: o.collide !== false, parent: o.parent });
      else box(k - t / 2, yb, s, k + t / 2, yt, e, mat, { collide: o.collide !== false, parent: o.parent });
    };
    for (const c of cuts) {
      seg(cur, c.s, y0, y0 + h);
      seg(c.s, c.e, y0 + c.h, y0 + h); // header above door (no collider issue: above head)
      cur = c.e;
    }
    seg(cur, hi, y0, y0 + h);
  };

  // ---------- signs (canvas textures) ----------
  const texCache = new Map();
  const signTex = (title, sub, style) => {
    const key = title + '|' + sub + '|' + style;
    if (texCache.has(key)) return texCache.get(key);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const g = cv.getContext('2d');
    const hot = style === 'hot';
    g.fillStyle = hot ? '#F4A42B' : style === 'blue' ? '#2350D8' : '#1F2A36';
    roundRect(g, 6, 6, 500, 244, 34); g.fill();
    g.fillStyle = hot ? '#1F2A36' : '#FFFFFF';
    g.font = '700 118px "Bricolage Grotesque", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(title, 256, sub ? 140 : 168);
    if (sub) { g.font = '600 46px "Atkinson Hyperlegible", system-ui, sans-serif'; g.fillText(sub, 256, 210); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    texCache.set(key, t); return t;
  };
  const sign = (title, sub, style, w, x, y, z, rotY, twoSided = true) => {
    const mat = new THREE.MeshBasicMaterial({ map: signTex(title, sub, style), transparent: true });
    const geo = new THREE.PlaneGeometry(w, w / 2);
    const front = new THREE.Mesh(geo, mat); front.position.set(x, y, z); front.rotation.y = rotY;
    groups.signs.add(front);
    if (twoSided) { const back = front.clone(); back.rotation.y = rotY + Math.PI; groups.signs.add(back); }
    return front;
  };

  const label = (html, x, y, z, cls = '') => {
    const el = document.createElement('div'); el.className = 'map-label ' + cls; el.innerHTML = html;
    const o = new CSS2DObject(el); o.position.set(x, y, z); groups.labels.add(o); return o;
  };

  // ---------- ground, roads, lots ----------
  flat(-700, -700, 700, 700, 0, M.ground);
  // campus base (concrete) and lawns
  flat(-83, -160, 175, 78, 0.01, M.concrete);
  flat(-12.6, -44, 28, -6.3, 0.03, M.lawn);
  flat(-60, -160, 30, -105, 0.02, M.lawn);
  flat(-82, -150, -74, 70, 0.025, M.lawn);
  flat(-78.5, -80, -72.5, -20, 0.035, M.walk);
  flat(-83, -77.5, -76, -72.5, 0.035, M.walk);
  flat(82, -20, 92, 70, 0.02, M.lawn);
  flat(-110, 139, 170, 151, 0.015, M.lawn);
  // Fowler Ave (with median)
  flat(-138, -700, -119, 700, 0.02, M.asphalt);
  flat(-129.2, -700, -127.8, 700, 0.035, M.lawn);
  // Jensen Ave
  flat(-700, 152, 700, 168, 0.02, M.asphalt);
  for (let x = -680; x < 680; x += 12) flat(x, 159.85, x + 6, 160.15, 0.04, M.line);
  for (let z = -680; z < 680; z += 12) { flat(-133.85, z, -133.55, z + 6, 0.04, M.line); flat(-123.45, z, -123.15, z + 6, 0.04, M.line); }
  // east service road
  flat(170, -460, 182, 152, 0.02, M.asphalt);
  // Jensen lot
  flat(-110, 78.5, 163, 139, 0.03, M.asphalt);
  // Fowler lot
  flat(-114, -154, -83, -9.4, 0.03, M.asphalt);
  ribbon([[-119, 0, 50], [-100, 0, 51], [-86, 0, 58], [-76, 0, 70], [-72, 0, 80]], 8, 0.032, M.asphalt, root);

  // parking stalls + solar canopies, Jensen lot
  const rows = [[88, 101.7], [108, 123.7]];
  const blocks = [[-102, -6.3], [9.4, 72], [86, 147.6]];
  const stallLines = [];
  for (const [z1, z2] of rows) for (const [x1, x2] of blocks) {
    for (let x = x1; x <= x2; x += 2.75) stallLines.push([x, z1, z2]);
    flat(x1, (z1 + z2) / 2 - 0.08, x2, (z1 + z2) / 2 + 0.08, 0.045, M.line);
    // canopy
    const cz = (z1 + z2) / 2;
    const under = std(0xb9c1c9, { metalness: 0.3, roughness: 0.6, emissive: 0x3a4048, emissiveIntensity: 0.6 });
    const pan = box(x1, 0, cz - 0.01, x2, 0.25, cz + 0.01, [under, under, M.solar, under, under, under], { cast: true });
    pan.scale.z = (z2 - z1 + 1) / 0.02; pan.position.y = 4.6; pan.rotation.x = -0.09;
    for (let x = x1 + 3; x < x2; x += 9.5) box(x - 0.18, 0, cz - 0.18, x + 0.18, 4.5, cz + 0.18, M.post, { collide: true });
  }
  {
    const g = new THREE.BoxGeometry(0.12, 0.01, 1);
    const inst = new THREE.InstancedMesh(g, M.line, stallLines.length);
    const mm = new THREE.Matrix4();
    stallLines.forEach(([x, z1, z2], i) => { mm.compose(new THREE.Vector3(x, 0.045, (z1 + z2) / 2), new THREE.Quaternion(), new THREE.Vector3(1, 1, z2 - z1)); inst.setMatrixAt(i, mm); });
    root.add(inst);
  }
  // Fowler lot stalls
  for (let z = -152; z < -12; z += 2.75) { flat(-114, z - 0.06, -108.5, z + 0.06, 0.045, M.line); flat(-88.5, z - 0.06, -83, z + 0.06, 0.045, M.line); }

  // parked cars (a lot that is filling up at 7:15)
  const carSpots = [];
  const rand = mulberry(7);
  for (const [z1, z2] of rows) for (const [x1, x2] of blocks) {
    for (let x = x1 + 1.375; x < x2; x += 2.75) {
      for (const side of [0, 1]) {
        const cz = side ? z2 - 2.6 : z1 + 2.6;
        if (Math.abs(x + 45) < 2 && cz > 105) continue; // keep "our" stall free
        if (Math.abs(x + 45) < 2) continue; // walking lane
        if (Math.abs(x - 55) < 2) continue;
        if (rand() < (x < 0 ? 0.55 : 0.35)) carSpots.push([x, cz, side ? Math.PI : 0]);
      }
    }
  }
  for (let z = -150.6; z < -12; z += 2.75) for (const cx of [-111.3, -85.8]) if (rand() < 0.6 && !(cx < -100 && Math.abs(z + 48) < 2) && !(cx > -100 && Math.abs(z + 75) < 4)) carSpots.push([cx, z, cx < -100 ? -Math.PI / 2 : Math.PI / 2]);
  addCarFleet(root, carSpots, rand, colliders);
  // your car
  const yourCars = {
    jensen: car(-45, 121.1, 0, 0xf4a42b, true),
    fowler: car(-110.8, -48, Math.PI / 2, 0xf4a42b, true),
    gym: car(55, 121.1, 0, 0xf4a42b, true),
  };

  // campus fence (black metal) with gates
  addPicketFence(root, [
    { axis: 'x', k: 78, a1: -83, a2: 163, gaps: [[-7, 1]], inward: -1 },
    { axis: 'z', k: -83, a1: -154, a2: 78, gaps: [[-78.5, -71.5]], inward: 1 },
  ], colliders);

  // ---------- A-Building (two-storey academic building) ----------
  const A = { x1: -70, x2: -22, z1: -88, z2: 55 };
  footprints.push({ ...A, kind: 'target', label: 'A-Building' });
  const H = 9.4, T = 0.4;
  // floor 1 slab
  flat(A.x1, A.z1, A.x2, A.z2, 0.06, M.floor, groups.aShell);
  // exterior walls, banded: solid / glass / solid / glass / parapet
  const bands = [[0, 1.0, M.white], [1.0, 3.1, M.glass], [3.1, 5.4, M.white], [5.4, 7.6, M.glass], [7.6, 8.7, M.white], [8.7, H, M.blue]];
  const doorsE = [{ c: 30, w: 4, h: 3.1 }];
  const doorsW = [{ c: -26, w: 3, h: 3.1 }];
  for (const [y0, y1, mat] of bands) {
    const d1 = y0 < 3 ? doorsE : [], d2 = y0 < 3 ? doorsW : [];
    wall('z', A.x2, A.z1, A.z2, y0, y1 - y0, T, mat, d1.map((d) => ({ ...d, h: 99 })), { parent: groups.aShell, collide: y0 < 3.1 });
    wall('z', A.x1, A.z1, A.z2, y0, y1 - y0, T, mat, d2.map((d) => ({ ...d, h: 99 })), { parent: groups.aShell, collide: y0 < 3.1 });
    wall('x', A.z1, A.x1, A.x2, y0, y1 - y0, T, mat === M.glass ? M.glass : mat, [], { parent: groups.aShell, collide: y0 < 3.1 });
    wall('x', A.z2, A.x1, A.x2, y0, y1 - y0, T, mat, [], { parent: groups.aShell, collide: y0 < 3.1 });
  }
  // dark grey vertical blocks + blue frames for character (from photos)
  for (const z of [-60, -20, 18]) box(A.x1 - 0.5, 1, z, A.x1 - 0.2, 8.7, z + 9, M.grey, { parent: groups.aShell });
  box(A.x1 - 1.2, 3.0, -88.6, A.x1 + 12, 8.7, -87.9, M.blue, { parent: groups.aShell }); // north glazed corner frame
  box(A.x1 - 1.0, 3.2, -87.95, A.x1 + 11, 8.5, -87.6, M.glassIn, { parent: groups.aShell });
  // west louvers with SANGER lettering
  for (let y = 5.5; y < 7.6; y += 0.32) box(A.x1 - 0.9, y, -40, A.x1 - 0.6, y + 0.08, 30, M.white, { parent: groups.aShell, cast: false });
  {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const g = cv.getContext('2d');
    g.fillStyle = '#7f8a96'; g.font = '700 140px "Bricolage Grotesque", sans-serif'; g.textAlign = 'center'; g.fillText('SANGER', 512, 135);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 6.2), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    m.position.set(A.x1 - 1.0, 6.5, -5); m.rotation.y = -Math.PI / 2; groups.aShell.add(m);
    const cv2 = document.createElement('canvas'); cv2.width = 512; cv2.height = 160; const g2 = cv2.getContext('2d');
    g2.fillStyle = '#ffffff'; g2.font = '700 140px "Bricolage Grotesque", sans-serif'; g2.textAlign = 'center'; g2.fillText('1850', 256, 135);
    const t2 = new THREE.CanvasTexture(cv2); t2.colorSpace = THREE.SRGBColorSpace;
    const n = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.9), new THREE.MeshBasicMaterial({ map: t2, transparent: true }));
    n.position.set(A.x1 + 5, 8.9, -88.7); n.rotation.y = Math.PI; groups.aShell.add(n);
  }
  // entrance canopies (blue fascia, white columns) at both doors
  canopy(A.x2, A.x2 + 6, 26, 34, 3.6, 'x2');
  canopy(A.x1 - 5, A.x1, -30, -22, 3.6, 'x1');
  sign('A', 'Building', 'blue', 3, A.x2 + 6.05, 4.9, 30, Math.PI / 2, true);
  entranceDoors('z', A.x2, 30, 4, -1, groups.aShell);
  entranceDoors('z', A.x1, -26, 3, 1, groups.aShell);
  facadeDetails();

  // ---- floor 2 slabs (with atrium void) ----
  const slabMats = [M.wall, M.wall, M.floor, M.ceiling, M.wall, M.wall];
  const S2 = (x1, z1, x2, z2) => { box(x1, F2 - 0.3, z1, x2, F2, z2, slabMats, { parent: groups.aUpper }); slabs2.push({ x1, x2, z1, z2 }); };
  const WR = [-70, -59], WB = [-59, -55], EB = [-37, -33], ER = [-33, -22];
  S2(WR[0], -70, WR[1], 24.5);        // west classrooms A203–A215
  S2(WB[0], -74, WB[1], 24.5);        // west balcony
  S2(EB[0], -74, EB[1], 24.5);        // east balcony
  S2(ER[0], -70, ER[1], 14);          // east classrooms A201–A209 (+office)
  S2(-55, -74, -37, -70);             // north bridge
  S2(-55, -28, -37, -14);             // centre bridge with restroom core
  S2(-59, 21, -37, 35);               // south bridge + A216–A218
  S2(-70, 24.5, -59, 35);             // SW corner
  S2(-40.5, 7, -37, 9);               // landing at top of south stair
  // ceilings / roof
  box(A.x1, H - 0.7, A.z1, A.x2, H - 0.4, A.z2, [M.ceiling, M.ceiling, M.silver, M.ceilTile, M.ceiling, M.ceiling], { parent: groups.roof, cast: true });
  box(A.x1, H - 0.4, A.z1, A.x2, H - 0.3, A.z2, M.silver, { parent: groups.roof });
  // skylight strip over atrium
  box(-54, H - 0.72, -68, -38, H - 0.7, 20, M.light, { parent: groups.roof, cast: false });

  // atrium railings (visual) on floor 2
  const railX = (z, x1, x2) => { box(x1, F2, z - 0.03, x2, F2 + 1.07, z + 0.03, M.glassIn, { parent: groups.aUpper, cast: false }); box(x1, F2 + 1.02, z - 0.05, x2, F2 + 1.1, z + 0.05, M.rail, { parent: groups.aUpper }); };
  const railZ = (x, z1, z2) => { box(x - 0.03, F2, z1, x + 0.03, F2 + 1.07, z2, M.glassIn, { parent: groups.aUpper, cast: false }); box(x - 0.05, F2 + 1.02, z1, x + 0.05, F2 + 1.1, z2, M.rail, { parent: groups.aUpper }); };
  railZ(-55, -70, -28); railZ(-55, -14, 21);
  railZ(-37, -70, -28); railZ(-37, -14, 7); railZ(-37, 9, 21);
  railX(-70, -55, -37); railX(-28, -55, -37); railX(-14, -55, -37); railX(21, -55, -40.5); railX(21, -37.5, -37);
  railX(7, -40.5, -37); railZ(-40.5, 7, 9);

  // ---- south open stair (floor 1 → 2), rises northward ----
  const STAIR = { x1: -40.5, x2: -37.5, zBottom: 21, zTop: 9 };
  {
    const n = 24, run = (STAIR.zBottom - STAIR.zTop) / n, rise = F2 / n;
    for (let i = 0; i < n; i++) {
      const z = STAIR.zBottom - (i + 1) * run;
      box(STAIR.x1, i * rise, z, STAIR.x2, (i + 1) * rise, z + run, M.concrete, { parent: groups.aShell });
    }
    // stringers + handrails
    for (const x of [STAIR.x1, STAIR.x2]) {
      const len = Math.hypot(STAIR.zBottom - STAIR.zTop, F2);
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, len), M.rail);
      s.position.set(x, F2 / 2 + 0.9, (STAIR.zBottom + STAIR.zTop) / 2); s.rotation.x = Math.atan2(F2, STAIR.zBottom - STAIR.zTop);
      groups.aShell.add(s);
      // keep people from walking under / off the side of the stair
      colliders.push({ x1: x - 0.06, x2: x + 0.06, z1: STAIR.zTop, z2: STAIR.zBottom, y1: 0, y2: F2 + 1 });
    }
    colliders.push({ x1: STAIR.x1, x2: STAIR.x2, z1: STAIR.zTop - 0.1, z2: STAIR.zTop + 0.1, y1: 0, y2: 2.2 });
  }
  // ---- north stair in the two-storey lobby (decorative + usable), rises southward ----
  const STAIR_N = { x1: -52, x2: -49, zBottom: -86, zTop: -74 };
  {
    const n = 24, run = (STAIR_N.zTop - STAIR_N.zBottom) / n, rise = F2 / n;
    for (let i = 0; i < n; i++) {
      const z = STAIR_N.zBottom + i * run;
      box(STAIR_N.x1, i * rise, z, STAIR_N.x2, (i + 1) * rise, z + run, M.concrete, { parent: groups.aShell });
    }
    for (const x of [STAIR_N.x1, STAIR_N.x2]) colliders.push({ x1: x - 0.06, x2: x + 0.06, z1: STAIR_N.zBottom, z2: STAIR_N.zTop, y1: 0, y2: F2 + 1 });
  }

  // ---- rooms ----
  const room = (x1, z1, x2, z2, y0, doorSide, doorC, name, sub, style) => {
    const h = 3.9;
    // walls (shared walls drawn twice is fine visually; colliders duplicated harmlessly)
    const parent = y0 > 1 ? groups.aUpper : groups.aShell;
    const dz = (doorSide === 'W' || doorSide === 'E');
    const door = [{ c: doorC, w: 1.4, h: 2.4 }];
    if (x1 !== -70) wall('z', x1, z1, z2, y0, h, 0.2, M.wall, doorSide === 'W' ? door : [], { parent, dedupe: doorSide !== 'W' });
    if (x2 !== -22) wall('z', x2, z1, z2, y0, h, 0.2, M.wall, doorSide === 'E' ? door : [], { parent, dedupe: doorSide !== 'E' });
    wall('x', z1, x1, x2, y0, h, 0.2, M.wall, doorSide === 'N' ? door : [], { parent, dedupe: doorSide !== 'N' });
    wall('x', z2, x1, x2, y0, h, 0.2, M.wall, doorSide === 'S' ? door : [], { parent, dedupe: doorSide !== 'S' });
    // real swinging door in the opening
    if (doorSide === 'W') roomDoor('z', x1, doorC, y0, 1, parent, name);
    if (doorSide === 'E') roomDoor('z', x2, doorC, y0, -1, parent, name);
    if (doorSide === 'N') roomDoor('x', z1, doorC, y0, 1, parent, name);
    if (doorSide === 'S') roomDoor('x', z2, doorC, y0, -1, parent, name);
    if (!['Office', 'Storage', 'A206', 'A207'].includes(name)) deskRows.push({ x1, x2, z1, z2, y0, doorSide });
    // ceiling light
    box(x1 + 2, y0 + h - 0.06, (z1 + z2) / 2 - 0.3, x2 - 2, y0 + h - 0.02, (z1 + z2) / 2 + 0.3, M.light, { parent, cast: false });
    // whiteboard on far wall
    const far = doorSide === 'W' ? x2 - 0.3 : doorSide === 'E' ? x1 + 0.3 : null;
    if (far !== null) box(far - 0.03, y0 + 1, (z1 + z2) / 2 - 2.5, far + 0.03, y0 + 2.2, (z1 + z2) / 2 + 2.5, M.board, { parent, cast: false });
    // blue door alcove + signs
    if (dz) {
      const xs = doorSide === 'W' ? x1 : x2, out = doorSide === 'W' ? -1 : 1;
      box(xs + out * 0.11, y0 + 2.45, doorC - 1.2, xs + out * 0.16, y0 + 3.0, doorC + 1.2, M.blue, { parent, cast: false });
      box(xs + out * 0.11, y0, doorC - 1.2, xs + out * 0.16, y0 + 3.0, doorC - 0.75, M.blue, { parent, cast: false });
      box(xs + out * 0.11, y0, doorC + 0.75, xs + out * 0.16, y0 + 3.0, doorC + 1.2, M.blue, { parent, cast: false });
      // flag sign projecting into the corridor, readable from both directions
      sign(name, sub, style, 1.5, xs + out * 0.9, y0 + 2.75, doorC, 0, true);
      // flat sign beside the door
      sign(name, sub, style, 0.8, xs + out * 0.2, y0 + 1.55, doorC + 1.5, out < 0 ? -Math.PI / 2 : Math.PI / 2, false);
    } else {
      const zs = doorSide === 'N' ? z1 : z2, out = doorSide === 'N' ? -1 : 1;
      sign(name, sub, style, 1.5, doorC, y0 + 2.75, zs + out * 0.9, Math.PI / 2, true);
    }
    footprints.push({ x1, x2, z1, z2, kind: y0 > 1 ? 'room2' : 'room1', label: name, hot: style === 'hot' });
  };
  const RL = 10.5;
  const deskRows = [];
  // Floor 2 west row: A203…A215 (north → south), doors face the west balcony (east side)
  const west2 = [['A203'], ['A204', 'MS Clar audition'], ['A205', 'MS Clar warm-up'], ['A210', 'HS Clar warm-up'], ['A211', 'HS Clar audition'], ['A212'], ['A213', 'Camera lab'], ['A214', 'Firefighter'], ['A215', 'Computer lab']];
  west2.forEach(([n, s], i) => { const z1 = -70 + i * RL; room(WR[0], z1, WR[1], z1 + RL, F2, 'E', z1 + RL / 2, n, s || '', 'dark'); });
  // Floor 2 east row: A201, A202, A206, A207, A208, A209 starting one room south
  const east2 = [['A201', 'Dbl reeds audition'], ['A202', 'Dbl reeds warm-up'], ['A206', 'MS Flute warm-up'], ['A207', 'MS Flute audition'], ['A208', 'HS Flute audition'], ['A209', 'HS Flute warm-up']];
  const roomCentres = {};
  east2.forEach(([n, s], i) => {
    const z1 = -59.5 + i * RL; const hot = n === 'A206' || n === 'A207';
    room(ER[0], z1, ER[1], z1 + RL, F2, 'W', z1 + RL / 2, n, s, hot ? 'hot' : 'dark');
    roomCentres[n] = { x: (ER[0] + ER[1]) / 2, z: z1 + RL / 2, door: { x: ER[0], z: z1 + RL / 2 } };
  });
  room(ER[0], -70, ER[1], -59.5, F2, 'W', -64.75, 'Office', '', 'dark');
  room(ER[0], 3.5, ER[1], 14, F2, 'W', 8.75, 'Storage', '', 'dark');
  // south row A216–A218
  ['A216', 'A217', 'A218'].forEach((n, i) => { const x1 = -59 + i * 7.33; room(x1, 24.5, x1 + 7.33, 35, F2, 'N', x1 + 3.66, n, 'Lab', 'dark'); });
  // restroom core (both floors)
  for (const y0 of [0, F2]) {
    const parent = y0 > 1 ? groups.aUpper : groups.aShell;
    wall('x', -26, -50, -42, y0, 3.9, 0.2, M.wall, [], { parent }); wall('x', -16, -50, -42, y0, 3.9, 0.2, M.wall, [], { parent });
    wall('z', -50, -26, -16, y0, 3.9, 0.2, M.wall, [{ c: -21, w: 1.2 }], { parent }); wall('z', -42, -26, -16, y0, 3.9, 0.2, M.wall, [{ c: -21, w: 1.2 }], { parent });
    sign('Restrooms', y0 > 1 ? '2nd floor' : '1st floor', 'blue', 1.6, -41.2, y0 + 2.8, -21, 0, true);
  }
  // Floor 1 rooms (labels from the 1st-floor map; positions schematic)
  const west1 = ['A103', 'A105', 'A109 Gear Up', 'A110', 'A111', 'A112', 'A113', 'A114', 'A115 Art', 'A116 Art', 'A117'];
  west1.forEach((lab, i) => {
    const [n, ...rest] = lab.split(' ');
    const z1 = -70 + i * 9.5; const z2 = z1 + 9.5;
    if (z1 < -27.5 && z2 > -24.5) { // west entrance corridor cuts through here
      room(WR[0], z1, WR[1], -27.5, 0, 'E', (z1 - 27.5) / 2, n, rest.join(' '), 'dark');
      room(WR[0], -24.5, WR[1], z2, 0, 'E', (-24.5 + z2) / 2, 'Office', '', 'dark');
      return;
    }
    room(WR[0], z1, WR[1], z2, 0, 'E', z1 + 4.75, n, rest.join(' '), 'dark');
  });
  // corridor walls for the west entrance
  wall('x', -27.5, WR[0], WR[1], 0, 3.9, 0.2, M.wall, [], { parent: groups.aShell });
  wall('x', -24.5, WR[0], WR[1], 0, 3.9, 0.2, M.wall, [], { parent: groups.aShell });
  ['A101 Art', 'A104 ASB', 'A106 Comp lab', 'A108 Engineering'].forEach((lab, i) => {
    const [n, ...rest] = lab.split(' '); const z1 = -59.5 + i * 18.4;
    room(ER[0], z1, ER[1], z1 + 18.4, 0, 'W', z1 + 9.2, n, rest.join(' '), 'dark');
  });
  // furniture: music stands in A206, judges' table in A207
  const stand = (x, y, z) => { box(x - 0.02, y, z - 0.02, x + 0.02, y + 1.1, z + 0.02, M.dark, { parent: groups.aUpper }); const p = box(x - 0.25, y + 1.05, z - 0.02, x + 0.25, y + 1.38, z + 0.02, M.dark, { parent: groups.aUpper }); p.rotation.y = Math.PI / 2; };
  const c206 = roomCentres.A206, c207 = roomCentres.A207;
  for (let i = 0; i < 6; i++) stand(c206.x - 1.5 + (i % 3) * 2, F2, c206.z - 2.5 + Math.floor(i / 3) * 3.5);
  box(c207.x + 1.5, F2, c207.z - 2, c207.x + 2.3, F2 + 0.75, c207.z + 2, M.wood, { parent: groups.aUpper });
  stand(c207.x - 1.5, F2, c207.z);
  // atrium lounge seating (from photos)
  for (const [x, z] of [[-48, -50], [-44, -40], [-49, 0], [-45, 12], [-52, 30]]) box(x - 1.6, 0.05, z - 0.5, x + 1.6, 0.5, z + 0.5, std(0x2a9bb3), { parent: groups.aShell });
  // ceiling light strips on floor 1 under balconies
  for (const x of [-57, -35]) box(x - 0.15, F2 - 0.33, -68, x + 0.15, F2 - 0.31, 20, M.light, { parent: groups.aUpper, cast: false });

  // ---------- other JFK buildings ----------
  const simpleBuilding = (x1, z1, x2, z2, h, body, band, opts = {}) => {
    const g = new THREE.Group(); root.add(g);
    box(x1, 0, z1, x2, h, z2, body, { parent: g, collide: true });
    box(x1 - 0.1, h - 0.9, z1 - 0.1, x2 + 0.1, h, z2 + 0.1, band, { parent: g });
    if (opts.glass) box(x1 - 0.12, 1, z1 - 0.12, x2 + 0.12, 3, z2 + 0.12, M.glass, { parent: g, cast: false });
    footprints.push({ x1, x2, z1, z2, kind: opts.kind || 'bldg', label: opts.label || '' });
    return g;
  };
  // MPR / band / drama (with the blue canopy facing the quad)
  simpleBuilding(-18.8, -100.5, 59.7, -53.4, 10.5, M.tile, M.blue, { label: 'MPR + band room', glass: true });
  box(10, 10.5, -96, 50, 13, -60, M.grey, {}); // MPR fly volume
  canopy(-10, 48, -53.4, -47.5, 4.2);
  // gym with an entrance on the west side
  {
    const gx1 = 39, gx2 = 79.8, gz1 = -17.6, gz2 = 67.8, gh = 11.5;
    footprints.push({ x1: gx1, x2: gx2, z1: gz1, z2: gz2, kind: 'gym', label: 'JFK Gym' });
    flat(gx1, gz1, gx2, gz2, 0.06, std(0xc59a62, { roughness: 0.4 }));
    for (const [y0, y1, mat] of [[0, 2.6, M.white], [2.6, 4.2, M.glass], [4.2, 10.6, M.white], [10.6, gh, M.blue]]) {
      wall('z', gx1, gz1, gz2, y0, y1 - y0, 0.4, mat, y0 < 2.6 ? [{ c: 30, w: 4, h: 99 }] : [], { collide: y0 < 2.6 });
      wall('z', gx2, gz1, gz2, y0, y1 - y0, 0.4, mat, [], { collide: y0 < 2.6 });
      wall('x', gz1, gx1, gx2, y0, y1 - y0, 0.4, mat, [], { collide: y0 < 2.6 });
      wall('x', gz2, gx1, gx2, y0, y1 - y0, 0.4, mat, [], { collide: y0 < 2.6 });
    }
    box(gx1, gh - 0.4, gz1, gx2, gh, gz2, M.silver, { parent: groups.roof });
    box(gx1 + 4, gh - 0.5, gz1 + 6, gx2 - 4, gh - 0.42, gz2 - 6, M.light, { parent: groups.roof, cast: false });
    // court lines + bleachers
    flat(gx1 + 6, 10, gx2 - 6, 10.15, 0.07, M.line); flat(gx1 + 6, 46, gx2 - 6, 46.15, 0.07, M.line);
    box(gx2 - 6, 0, -10, gx2 - 0.5, 2.4, 60, std(0x6c7a89), { collide: true });
    canopy(gx1 - 6, gx1, 26, 34, 3.6, 'x1');
    sign('Gym', 'JFK', 'blue', 3, gx1 - 6.05, 4.9, 30, -Math.PI / 2, true);
    entranceDoors('z', gx1, 30, 4, 1, root);
    // vertical metal panel ribs
    const rib = new THREE.BoxGeometry(0.08, 6.4, 0.12), mats = [];
    for (let z = gz1 + 1; z < gz2; z += 1.6) { if (Math.abs(z - 30) < 3) continue; mats.push(new THREE.Matrix4().makeTranslation(gx1 - 0.26, 7.4, z), new THREE.Matrix4().makeTranslation(gx2 + 0.26, 7.4, z)); }
    for (let x = gx1 + 1; x < gx2; x += 1.6) mats.push(new THREE.Matrix4().makeTranslation(x, 7.4, gz2 + 0.26), new THREE.Matrix4().makeTranslation(x, 7.4, gz1 - 0.26).multiply(new THREE.Matrix4()));
    instanced(root, rib, M.silver, mats);
  }
  simpleBuilding(108, -127, 128.7, -99, 6, M.silver, M.grey, { label: 'Central plant' });
  // hard courts + tennis
  flat(88, -94, 160, -31, 0.03, M.asphalt);
  flat(97, -12.6, 157, 59.7, 0.03, M.courtSur);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) flat(99.5 + i * 19.5, -9 + j * 35, 115.5 + i * 19.5, 23 + j * 35, 0.04, M.court);
  footprints.push({ x1: 97, x2: 157, z1: -12.6, z2: 59.7, kind: 'court', label: 'Tennis' });
  footprints.push({ x1: -110, x2: 163, z1: 78.5, z2: 139, kind: 'lot', label: 'Jensen lot' });
  footprints.push({ x1: -114, x2: -83, z1: -154, z2: -9.4, kind: 'lot', label: 'Fowler lot' });
  // plaza planters and trees
  const trees = [];
  for (const [x, z] of [[18, 70], [30, 70], [34, 58], [8, 40], [-14, 64], [16, 36]]) trees.push([x, z, 0.8]);
  for (let x = -105; x <= 160; x += 11) trees.push([x, 145, 1]);
  for (let z = -150; z <= 70; z += 12) trees.push([-80, z, 0.9]);
  for (let x = -55; x <= 25; x += 9) trees.push([x, -110, 1.1]);
  addTrees(trees);

  // ---------- Sanger West High School (north campus, simplified) ----------
  const hs = (x1, z1, x2, z2, h, label) => {
    const g = simpleBuilding(x1, z1, x2, z2, h, M.white, M.blue, { kind: 'hs', label, glass: true });
    groups.hs.add(g);
  };
  hs(-78, -381, -22, -293, 13, 'H-Building');
  hs(-28, -275, 47, -212, 10, 'Sanger West HS');
  hs(66, -193, 110, -155, 8, '');
  flat(69, -256, 98, -193, 0.05, M.water);
  flat(-83, -460, 175, -160, 0.012, M.concrete);
  flat(-60, -200, 50, -165, 0.02, M.lawn);

  // ---------- labels (overview) ----------
  const labels = {
    a: label('<b>A-Building</b><span>Woodwind rooms</span>', -46, 15, -84, 'hot'),
    rooms: label('<b>A206 → A207</b><span>2nd floor, east side</span>', -27.5, 13, -28, 'room'),
    jensenLot: label('<b>Jensen Ave lot</b><span>Recommended</span>', -40, 7, 112, 'park'),
    fowlerLot: label('<b>Fowler Ave lot</b><span>Alternate</span>', -98, 6, -110, 'park alt'),
    southGate: label('<b>South entrance</b>', -3, 4, 78, 'gate'),
    fowlerGate: label('<b>Fowler entrance</b>', -83, 4, -75, 'gate'),
    gym: label('<b>JFK Gym</b><span>Rehearsals</span>', 60, 15, 25, ''),
    mpr: label('<b>MPR</b><span>Band room, drama</span>', 20, 14, -77, 'muted'),
    hs: label('<b>Sanger West High School</b><span>North end, brass rooms. Not your stop</span>', -10, 16, -300, 'muted'),
    fowler: label('S Fowler Ave', -128.5, 2, 20, 'road'),
    jensen: label('E Jensen Ave', 40, 2, 160, 'road'),
  };


  // classroom desks + chairs
  {
    const deskG = new THREE.BoxGeometry(0.62, 0.04, 0.5); deskG.translate(0, 0.74, 0);
    const legG = new THREE.BoxGeometry(0.04, 0.72, 0.04);
    const legs = [[-0.27, -0.21], [0.27, -0.21], [-0.27, 0.21], [0.27, 0.21]].map(([a, b]) => legG.clone().translate(a, 0.36, b));
    const seat = new THREE.BoxGeometry(0.42, 0.05, 0.4); seat.translate(0, 0.45, 0.48);
    const back = new THREE.BoxGeometry(0.42, 0.36, 0.04); back.translate(0, 0.68, 0.68);
    const chairLegs = [[-0.18, 0.32], [0.18, 0.32], [-0.18, 0.64], [0.18, 0.64]].map(([a, b]) => legG.clone().scale(1, 0.62, 1).translate(a, 0.22, b));
    const deskGeo = mergeGeometries([deskG, ...legs]);
    const chairGeo = mergeGeometries([seat, back, ...chairLegs]);
    const dm = [], cm = [];
    for (const r of deskRows) {
      const facesX = r.doorSide === 'W' || r.doorSide === 'E';
      const w = r.x2 - r.x1, d = r.z2 - r.z1;
      // students face the far wall (whiteboard)
      const rot = r.doorSide === 'W' ? -Math.PI / 2 : r.doorSide === 'E' ? Math.PI / 2 : Math.PI;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      const nx = facesX ? 3 : 2, nz = facesX ? 4 : 3;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = r.x1 + w * (0.28 + 0.5 * i / Math.max(1, nx - 1)) * (facesX ? 1 : 1);
        const z = r.z1 + d * (0.2 + 0.6 * j / Math.max(1, nz - 1));
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, r.y0 + 0.01, z), q, new THREE.Vector3(1, 1, 1));
        dm.push(m); cm.push(m.clone());
      }
    }
    instanced(groups.aUpper, deskGeo, M.desk, dm);
    instanced(groups.aUpper, chairGeo, M.chair, cm);
  }

  function roomDoor(axis, k, c, y0, into, parent, name) {
    // frame
    const fw = 0.07, gap = 1.4, h = 2.4;
    if (axis === 'z') { box(k - 0.12, y0, c - gap / 2, k + 0.12, y0 + h, c - gap / 2 + fw, M.frame, { parent, cast: false }); box(k - 0.12, y0, c + gap / 2 - fw, k + 0.12, y0 + h, c + gap / 2, M.frame, { parent, cast: false }); box(k - 0.12, y0 + h - fw, c - gap / 2, k + 0.12, y0 + h, c + gap / 2, M.frame, { parent, cast: false }); }
    else { box(c - gap / 2, y0, k - 0.12, c - gap / 2 + fw, y0 + h, k + 0.12, M.frame, { parent, cast: false }); box(c + gap / 2 - fw, y0, k - 0.12, c + gap / 2, y0 + h, k + 0.12, M.frame, { parent, cast: false }); box(c - gap / 2, y0 + h - fw, k - 0.12, c + gap / 2, y0 + h, k + 0.12, M.frame, { parent, cast: false }); }
    makeDoor({ axis, k, hinge: c - gap / 2 + fw, dir: 1, lw: gap - 2 * fw - 0.01, h: h - fw - 0.01, y0, into, parent, kind: 'room', name, span: [c - gap / 2, c + gap / 2] });
  }

  function entranceDoors(axis, k, c, w, into, parent) {
    const h = 2.7;
    // transom glass + frame above the doors
    if (axis === 'z') { box(k - 0.1, h, c - w / 2, k + 0.1, 3.1, c + w / 2, M.glass, { parent, cast: false }); box(k - 0.12, h - 0.06, c - w / 2, k + 0.12, h, c + w / 2, M.alu, { parent }); }
    const lw = w / 2 - 0.02;
    makeDoor({ axis, k, hinge: c - w / 2, dir: 1, lw, h: h - 0.06, y0: 0, into, parent, kind: 'glass', span: [c - w / 2, c] });
    makeDoor({ axis, k, hinge: c + w / 2, dir: -1, lw, h: h - 0.06, y0: 0, into, parent, kind: 'glass', span: [c, c + w / 2] });
  }

  function makeDoor({ axis, k, hinge, dir, lw, h, y0, into, parent, kind, name, span }) {
    const pivot = new THREE.Group();
    pivot.position.set(axis === 'z' ? k : hinge, y0, axis === 'z' ? hinge : k);
    const leaf = new THREE.Group();
    const along = (len, thick, hh, off, yy, mat) => {
      const g = axis === 'z' ? new THREE.BoxGeometry(thick, hh, len) : new THREE.BoxGeometry(len, hh, thick);
      const m = new THREE.Mesh(g, mat); m.castShadow = kind !== 'glass';
      if (axis === 'z') m.position.set(0, yy, dir * off); else m.position.set(dir * off, yy, 0);
      leaf.add(m); return m;
    };
    if (kind === 'glass') {
      along(lw, 0.05, h, lw / 2, h / 2, M.glass).renderOrder = 2;
      along(lw, 0.07, 0.12, lw / 2, 0.06, M.alu); along(lw, 0.07, 0.1, lw / 2, h - 0.05, M.alu);
      along(0.08, 0.07, h, 0.04, h / 2, M.alu); along(0.08, 0.07, h, lw - 0.04, h / 2, M.alu);
      along(lw * 0.7, 0.16, 0.05, lw / 2, 1.05, M.frame); // push bar
    } else {
      along(lw, 0.05, h, lw / 2, h / 2, M.leaf);
      along(0.14, 0.06, 0.8, lw - 0.35, 1.45, M.glass); // vision light
      along(0.14, 0.13, 0.03, lw - 0.12, 1.0, M.frame); // lever
    }
    pivot.add(leaf); parent.add(pivot);
    // local leaf direction is (dir) along the wall axis; swing it to point "into" the room
    const target = axis === 'z' ? new THREE.Vector2(into, 0) : new THREE.Vector2(0, into);
    const base = axis === 'z' ? Math.atan2(-dir, 0) : Math.atan2(0, dir); // rotation that maps local +x to current leaf dir
    const want = Math.atan2(-target.y, target.x);
    let openAngle = want - base; openAngle = Math.atan2(Math.sin(openAngle), Math.cos(openAngle)) * 0.94;
    const col = axis === 'z' ? { x1: k - 0.08, x2: k + 0.08, z1: span[0], z2: span[1], y1: y0, y2: y0 + h } : { x1: span[0], x2: span[1], z1: k - 0.08, z2: k + 0.08, y1: y0, y2: y0 + h };
    const centre = axis === 'z' ? new THREE.Vector3(k, y0, (span[0] + span[1]) / 2) : new THREE.Vector3((span[0] + span[1]) / 2, y0, k);
    const d = { pivot, openAngle, t: 0, target: 0, collider: col, centre, kind, name, axis, into };
    col.door = d; colliders.push(col); doors.push(d);
    return d;
  }

  function facadeDetails() {
    const P = groups.aShell;
    // window mullions on both glass bands, all four sides
    const mull = new THREE.BoxGeometry(0.07, 1, 0.07), mats = [];
    const addM = (x, z, y0, y1) => mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (y0 + y1) / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, y1 - y0, 1)));
    for (const [y0, y1] of [[1.0, 3.1], [5.4, 7.6]]) {
      for (let z = A.z1 + 0.8; z < A.z2; z += 1.55) {
        if (!(y0 < 3 && Math.abs(z - 30) < 2.2)) addM(A.x2 + 0.23, z, y0, y1);
        if (!(y0 < 3 && Math.abs(z + 26) < 1.7)) addM(A.x1 - 0.23, z, y0, y1);
      }
      for (let x = A.x1 + 0.8; x < A.x2; x += 1.55) { addM(x, A.z1 - 0.23, y0, y1); addM(x, A.z2 + 0.23, y0, y1); }
    }
    instanced(P, mull, M.mullion, mats);
    // horizontal transoms
    for (const y of [2.05, 6.5]) {
      box(A.x2 + 0.19, y, A.z1, A.x2 + 0.27, y + 0.06, A.z2, M.mullion, { parent: P, cast: false });
      box(A.x1 - 0.27, y, A.z1, A.x1 - 0.19, y + 0.06, A.z2, M.mullion, { parent: P, cast: false });
    }
    // panel reveal lines on the white bands
    for (const y of [3.75, 4.6, 8.15]) {
      box(A.x2 + 0.2, y, A.z1, A.x2 + 0.23, y + 0.03, A.z2, M.grey, { parent: P, cast: false });
      box(A.x1 - 0.23, y, A.z1, A.x1 - 0.2, y + 0.03, A.z2, M.grey, { parent: P, cast: false });
    }
    // sunshade fins above the 2nd-floor windows (east side), white with blue edge
    for (const [y, d] of [[7.7, 1.1], [7.25, 0.8]]) {
      box(A.x2 + 0.2, y, A.z1 + 2, A.x2 + 0.2 + d, y + 0.08, A.z2 - 2, M.white, { parent: P });
      box(A.x2 + 0.2 + d - 0.05, y - 0.04, A.z1 + 2, A.x2 + 0.25 + d, y + 0.12, A.z2 - 2, M.blue, { parent: P, cast: false });
    }
    // blue projecting window boxes on the east facade
    for (const z of [-70, -35, 5]) {
      box(A.x2 + 0.2, 5.0, z, A.x2 + 1.0, 5.15, z + 7, M.blue, { parent: P });
      box(A.x2 + 0.2, 7.85, z, A.x2 + 1.0, 8.0, z + 7, M.blue, { parent: P });
      box(A.x2 + 0.85, 5.0, z, A.x2 + 1.0, 8.0, z + 0.15, M.blue, { parent: P }); box(A.x2 + 0.85, 5.0, z + 6.85, A.x2 + 1.0, 8.0, z + 7, M.blue, { parent: P });
    }
    // rooftop mechanical units
    for (const [x, z] of [[-60, -70], [-60, -30], [-60, 10], [-32, -55], [-32, -10], [-32, 30], [-46, 40]]) {
      box(x - 1.6, H - 0.3, z - 2.4, x + 1.6, H + 1.5, z + 2.4, M.hvac, { parent: groups.roof });
      for (const dz of [-1.2, 1.2]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 16), M.dark); f.position.set(x, H + 1.56, z + dz); groups.roof.add(f); }
    }
    // parapet coping
    box(A.x1 - 0.25, H, A.z1 - 0.25, A.x2 + 0.25, H + 0.12, A.z1 + 0.25, M.silver, { parent: groups.roof });
    box(A.x1 - 0.25, H, A.z2 - 0.25, A.x2 + 0.25, H + 0.12, A.z2 + 0.25, M.silver, { parent: groups.roof });
    // flagpoles at the north-west corner (from photos)
    for (const z of [-93, -97]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 12, 10), M.frame); pole.position.set(-76, 6, z); pole.castShadow = true; root.add(pole);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std(0xd8b04a, { metalness: 0.8, roughness: 0.3 })); ball.position.set(-76, 12.1, z); root.add(ball);
    }
    // parking + plaza light poles
    const poleG = new THREE.CylinderGeometry(0.09, 0.14, 9, 8); poleG.translate(0, 4.5, 0);
    const armG = new THREE.BoxGeometry(1.4, 0.12, 0.12); armG.translate(0.6, 8.9, 0);
    const headG = new THREE.BoxGeometry(0.7, 0.18, 0.45); headG.translate(1.2, 8.8, 0);
    const pm = [];
    for (let x = -95; x < 160; x += 32) for (const z of [84.5, 104.8, 128]) pm.push(new THREE.Matrix4().makeTranslation(x, 0, z));
    for (let z = -140; z < -15; z += 30) pm.push(new THREE.Matrix4().makeTranslation(-98.5, 0, z));
    instanced(root, poleG, M.frame, pm, { cast: true }); instanced(root, armG, M.frame, pm); instanced(root, headG, M.light, pm);
    for (const m of pm) { const e = new THREE.Vector3().setFromMatrixPosition(m); colliders.push({ x1: e.x - 0.2, x2: e.x + 0.2, z1: e.z - 0.2, z2: e.z + 0.2, y1: 0, y2: 9 }); }
    // plaza planters + seat walls
    for (const [x1, z1, x2, z2] of [[2, 44, 12, 47], [20, 52, 32, 55], [-12, 70, -6, 74], [10, 62, 16, 68]]) box(x1, 0, z1, x2, 0.55, z2, M.concrete, { collide: true });
    for (const [x1, z1, x2, z2] of [[2.3, 44.3, 11.7, 46.7], [20.3, 52.3, 31.7, 54.7], [10.3, 62.3, 15.7, 67.7]]) box(x1, 0.55, z1, x2, 0.62, z2, M.lawn, { cast: false });
    // bike racks / trash cans near entrances
    for (const [x, z] of [[-15, 24], [-15, 36], [36, 24], [-78, -20]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.95, 12), std(0x2a5c8a)); c.position.set(x, 0.48, z); c.castShadow = true; root.add(c); colliders.push({ x1: x - 0.3, x2: x + 0.3, z1: z - 0.3, z2: z + 0.3, y1: 0, y2: 1 }); }
  }

  // ---------- helpers that need closure ----------
  function canopy(x1, x2, z1, z2, h, outer) {
    box(x1, h, z1, x2, h + 0.5, z2, M.white, {});
    const fx = [[x1, x2, z1, z1 + 0.25], [x1, x2, z2 - 0.25, z2]];
    for (const [a, b, c, d] of fx) box(a, h + 0.1, c, b, h + 0.75, d, M.blue, {});
    const along = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    if (along) for (let x = x1 + 1; x < x2; x += 6) box(x - 0.2, 0, z2 - 0.8, x + 0.2, h, z2 - 0.4, M.white, { collide: true });
    else for (let z = z1 + 1; z < z2; z += 6) { const ox = outer === 'x1' ? x1 + 0.6 : x2 - 0.6; box(ox - 0.2, 0, z - 0.2, ox + 0.2, h, z + 0.2, M.white, { collide: true }); }
  }
  function car(x, z, rot, color, highlight) {
    const g = makeCar('suv', color);
    g.position.set(x, 0.03, z); g.rotation.y = rot; root.add(g);
    const horiz = Math.abs(Math.sin(rot)) > 0.5;
    colliders.push(horiz ? { x1: x - 2.3, x2: x + 2.3, z1: z - 1.1, z2: z + 1.1, y1: 0, y2: 1.6 } : { x1: x - 1.1, x2: x + 1.1, z1: z - 2.3, z2: z + 2.3, y1: 0, y2: 1.6 });
    if (highlight) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.6, 48), new THREE.MeshBasicMaterial({ color: C.amber, transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring); g.userData.ring = ring;
      g.visible = false;
    }
    return g;
  }
  function addTrees(list) {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 2.6, 6), std(0x6b5440), list.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 0), std(0x5f7d45, { flatShading: true }), list.length);
    const mm = new THREE.Matrix4();
    list.forEach(([x, z, s], i) => {
      mm.compose(new THREE.Vector3(x, 1.3 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, mm);
      mm.compose(new THREE.Vector3(x, 3.4 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i, 0)), new THREE.Vector3(s, s * 1.1, s)); crown.setMatrixAt(i, mm);
      colliders.push({ x1: x - 0.3, x2: x + 0.3, z1: z - 0.3, z2: z + 0.3, y1: 0, y2: 3 });
    });
    trunk.castShadow = crown.castShadow = true; root.add(trunk); root.add(crown);
  }

  root.traverse((o) => { if (o.isMesh && (o.material === M.glass || o.material === M.glassIn)) o.renderOrder = o.material === M.glass ? 1 : 2; });
  return {
    root, groups, colliders, footprints, slabs2, yourCars, roomCentres, labels, doors,
    stairs: [
      { ...STAIR, dir: -1 }, // zTop < zBottom
      { ...STAIR_N, dir: 1 },
    ],
    bounds: { x1: -200, x2: 200, z1: -470, z2: 200 },
  };
}

function ribbon(pts, width, y, mat, parent) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const N = 40, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const p = curve.getPoint(i / N), t = curve.getTangent(i / N);
    const n = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(width / 2);
    pos.push(p.x + n.x, y, p.z + n.z, p.x - n.x, y, p.z - n.z);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; parent.add(m);
  // ensure normals face up
  const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
