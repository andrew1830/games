import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { mergeGeometries, addCarFleet, makeCar, addPicketFence, tileTexture, ceilingTexture, instanced } from './details.js';
import { honeycombTexture } from './streetscape.js';
import { buildGround, LOT, FOWLER_LOT, SOUTH_GATE, FENCE_Z, FOWLER_FENCE_X, FOWLER_GATE, FENCE_RUNS, PLAZA_PALMS } from './ground.js';

// Campus model of the Sanger Educational Complex (JFK Middle School + Sanger West HS).
// Local metres: +x east, +z south, origin 36.70895, -119.6806. Footprints traced from current
// satellite imagery (calibrated with Street View and court dimensions). A-Building's interior follows
// the director's room map; its two-storey atrium with balconies and open stairs follows Darden
// Architects' photos. Stair and door positions are approximate.

export const F2 = 4.3;
export const EYE = 1.62;

// A-Building plan: narrow north block, middle block, wide south block (stepped/slanted west side)
export const AB = {
  north: -85, nb: -38.5, sb: 24.5, south: 51, east: -30.6, sEast: -17,
  xN: -63.5, xM: -66, xS: -69.5,
  WB: [-56, -52.5], VOID: [-52.5, -44.2], EB: [-44.2, -40.6], ER: [-40.6, -30.6],
  doorE: { x: -30.6, z: 18 }, doorW: { x: -66, z: -26 },
  stairS: { x1: -48, x2: -45, zBottom: 21, zTop: 9 },
  stairN: { x1: -51, x2: -48, zBottom: -84, zTop: -74 },
};
const H = 9.4;

export function buildCampus(scene, renderer) {
  const ground = buildGround(scene, renderer);
  const furniture = { chairs: [], patio: [], fallback: [] };
  const M = {};
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
  M.white = std(0xeef1f3, { roughness: 0.6, emissive: 0x3c4046, emissiveIntensity: 0.6 });
  M.grey = std(0x5b636c, { roughness: 0.6 }); M.charcoal = std(0x3b4148, { roughness: 0.55 });
  M.silver = std(0xa9b1b9, { roughness: 0.5, metalness: 0.2 }); M.roof = std(0xbfc4c8, { roughness: 0.9 });
  M.blue = std(0x2350d8, { roughness: 0.45 });
  M.glass = std(0x5d7a95, { roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.5, depthWrite: false });
  M.glassDark = std(0x34495e, { roughness: 0.12, metalness: 0.7 });
  M.glassIn = std(0x9fb8cc, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false });
  M.floor = std(0xa39a8d, { roughness: 0.35, metalness: 0.05, emissive: 0x3a352e, emissiveIntensity: 0.5 });
  M.wall = std(0xf3f2ee, { roughness: 0.9, emissive: 0x8a8a86, emissiveIntensity: 0.55 });
  M.ceiling = std(0xf7f7f5, { emissive: 0x9a9a98, emissiveIntensity: 0.6 });
  M.rail = std(0xb9c0c7, { metalness: 0.6, roughness: 0.35 });
  M.concrete = std(0xd3d1cc); M.post = std(0x8a929a, { metalness: 0.5, roughness: 0.4 });
  M.light = new THREE.MeshBasicMaterial({ color: 0xfffbf0 });
  M.dark = std(0x2a2f36); M.wood = std(0x9c7b56, { roughness: 0.7 });
  M.board = std(0xfafafa, { roughness: 0.5, emissive: 0xbbbbbb, emissiveIntensity: 0.6 });
  M.leaf = std(0xb88d5c, { roughness: 0.55, emissive: 0x3a2a18, emissiveIntensity: 0.5 });
  M.frame = std(0x8f979f, { metalness: 0.6, roughness: 0.35 });
  M.alu = std(0x2c3238, { metalness: 0.7, roughness: 0.35 });
  M.mullion = std(0x39414a, { metalness: 0.6, roughness: 0.4 });
  M.desk = std(0xd8c7a6, { roughness: 0.6, emissive: 0x2a2418, emissiveIntensity: 0.5 });
  M.chair = std(0x2f5fd0, { roughness: 0.5 });
  M.hvac = std(0xb3b9bf, { metalness: 0.4, roughness: 0.5 });
  M.teal = std(0x2a9bb3); M.gymFloor = std(0xc59a62, { roughness: 0.4 });
  M.bark = std(0x6b5440); M.foliage = std(0x5c7d42, { flatShading: true }); M.palm = std(0x8a7a5e); M.frond = std(0x5e8a3a, { side: THREE.DoubleSide, flatShading: true });
  M.umbrella = std(0x2a64c8, { side: THREE.DoubleSide });
  const ct = ceilingTexture().clone(); ct.needsUpdate = true; ct.repeat.set(40 / 1.2, 110 / 1.2);
  M.ceilTile = std(0xffffff, { map: ct, emissive: 0x8e8e8c, emissiveIntensity: 0.6 });
  const tt = tileTexture().clone(); tt.needsUpdate = true; tt.repeat.set(8, 1.4);
  M.tile = std(0xffffff, { map: tt, roughness: 0.6, emissive: 0x2a2d30, emissiveIntensity: 0.5 });
  const pvBase = pvTexture();

  const root = new THREE.Group(); scene.add(root);
  const groups = { roof: new THREE.Group(), labels: new THREE.Group(), hs: new THREE.Group(), aShell: new THREE.Group(), aUpper: new THREE.Group(), signs: new THREE.Group() };
  Object.values(groups).forEach((g) => root.add(g));
  const colliders = [], footprints = [], slabs2 = [], doors = [];
  const wallKeys = new Set();

  const box = (x1, y1, z1, x2, y2, z2, mat, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1)), mat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
    (o.parent || root).add(m);
    if (o.collide) colliders.push({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2), y1: Math.min(y1, y2), y2: Math.max(y1, y2) });
    return m;
  };
  const wall = (axis, k, a1, a2, y0, h, t, mat, cuts = [], o = {}) => {
    const lo = Math.min(a1, a2), hi = Math.max(a1, a2);
    if (o.dedupe) { const key = `${axis}|${k}|${lo}|${hi}|${y0}|${h}`; if (wallKeys.has(key)) return; wallKeys.add(key); }
    const cs = cuts.map((d) => ({ s: d.c - d.w / 2, e: d.c + d.w / 2, h: d.h ?? 2.4 })).sort((p, q) => p.s - q.s);
    let cur = lo;
    const seg = (s, e, yb, yt) => {
      if (e - s < 0.01 || yt - yb < 0.01) return;
      if (axis === 'x') box(s, yb, k - t / 2, e, yt, k + t / 2, mat, { collide: o.collide !== false, parent: o.parent, cast: o.cast });
      else box(k - t / 2, yb, s, k + t / 2, yt, e, mat, { collide: o.collide !== false, parent: o.parent, cast: o.cast });
    };
    for (const c of cs) { seg(cur, c.s, y0, y0 + h); seg(c.s, c.e, y0 + c.h, y0 + h); cur = c.e; }
    seg(cur, hi, y0, y0 + h);
  };
  const capMat = (side, top) => [side, side, top, side, side, side];

  // ---------- signs & labels ----------
  const texCache = new Map();
  const signTex = (title, sub, style) => {
    const key = title + '|' + sub + '|' + style; if (texCache.has(key)) return texCache.get(key);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
    const hot = style === 'hot';
    g.fillStyle = hot ? '#F4A42B' : style === 'blue' ? '#2350D8' : '#1F2A36'; roundRect(g, 6, 6, 500, 244, 34); g.fill();
    g.fillStyle = hot ? '#1F2A36' : '#FFFFFF'; g.textAlign = 'center';
    g.font = `700 ${title.length > 6 ? 84 : 118}px "Bricolage Grotesque", system-ui, sans-serif`; g.fillText(title, 256, sub ? 140 : 160);
    if (sub) { g.font = '600 46px "Atkinson Hyperlegible", system-ui, sans-serif'; g.fillText(sub, 256, 210); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
  };
  const sign = (title, sub, style, w, x, y, z, rotY, twoSided = true, parent = groups.signs) => {
    const mat = new THREE.MeshBasicMaterial({ map: signTex(title, sub, style), transparent: true });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), mat); front.position.set(x, y, z); front.rotation.y = rotY; parent.add(front);
    if (twoSided) { const back = front.clone(); back.rotation.y = rotY + Math.PI; parent.add(back); }
    return front;
  };
  const textPlane = (text, color, w, h, x, y, z, rotY, parent = root) => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.max(32, Math.round(1024 * h / w)); const g = cv.getContext('2d');
    g.fillStyle = color; g.font = `700 ${Math.round(cv.height * 0.8)}px "Bricolage Grotesque", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, cv.height / 2);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, y, z); m.rotation.y = rotY; parent.add(m); return m;
  };
  const label = (html, x, y, z, cls = '') => {
    const el = document.createElement('div'); el.className = 'map-label ' + cls; el.innerHTML = html;
    const o = new CSS2DObject(el); o.position.set(x, y, z); groups.labels.add(o); return o;
  };

  // ======================= JENSEN AVE LOT =======================
  for (const [z1, z2] of [LOT.row1, LOT.row2]) for (const [x1, x2] of LOT.blocks) solarCanopy(x1, x2, z1 - 2.5, z2 + 2.5, false);
  solarCanopy(147, 159.5, 102.6, 134, true);
  for (const [x1, x2] of [[-3.5, 7.5], [74.5, 80]]) curbRect(x1, LOT.row1[0], x2, LOT.row2[1]);
  curbRect(LOT.x1, LOT.aisleS[1], 162, 147.5);
  const rand = mulberry(7);
  const spots = [];
  const m1 = (LOT.row1[0] + LOT.row1[1]) / 2, m2 = (LOT.row2[0] + LOT.row2[1]) / 2;
  const stallRows = [[LOT.row1[0], m1, Math.PI], [m1, LOT.row1[1], 0], [LOT.row2[0], m2, Math.PI], [m2, LOT.row2[1], 0]];
  for (const [za, zb, rot] of stallRows) for (const [x1, x2] of LOT.blocks) {
    for (let x = x1 + 1.375; x < x2; x += 2.75) {
      if (Math.abs(x + 45) < 2.2 || Math.abs(x - 55) < 2.2) continue; // walking lanes used by the routes
      if (rand() < (x < 20 ? 0.62 : 0.4)) spots.push([x, (za + zb) / 2, rot + (rand() - 0.5) * 0.05]);
    }
  }
  const FL = FOWLER_LOT;
  for (let z = -158; z < FL.z2 - 1; z += 2.75) {
    if (rand() < 0.55 && Math.abs(z + 48) > 2) spots.push([(FL.stallW[0] + FL.stallW[1]) / 2, z, Math.PI / 2]);
    if (rand() < 0.5 && Math.abs(z + 74.5) > 4) spots.push([(FL.stallE[0] + FL.stallE[1]) / 2, z, -Math.PI / 2]);
  }
  addCarFleet(root, spots, rand, colliders);
  const yourCars = {
    jensen: car(-45, 115.1, 0, 0xf4a42b),
    fowler: car(-103.75, -48, Math.PI / 2, 0xf4a42b),
    gym: car(55, 115.1, 0, 0xf4a42b),
  };
  const poles = [];
  for (let x = -96; x < 160; x += 30) poles.push([x, 76.1], [x + 15, 136]);
  for (let z = -150; z < -25; z += 30) poles.push([-86.2, z]);
  lightPoles(poles);
  // bus stop on Fowler
  box(-117.1, 0, 90, -116.9, 2.5, 95, M.glassIn, { cast: false }); box(-117.3, 2.5, 89.8, -115.4, 2.65, 95.2, M.alu, {}); box(-116.4, 0, 91, -115.9, 0.45, 94, M.alu, { cast: false });

  // ======================= FENCE (routes around the curved driveway) =======================
  const fence = addPicketFence(root, FENCE_RUNS, colliders);
  fence.detail.visible = false;

  // ======================= A-BUILDING =======================
  const A = AB;
  footprints.push({ x1: A.xN, x2: A.east, z1: A.north, z2: A.nb, kind: 'target', label: 'A-Building' });
  footprints.push({ x1: A.xM, x2: A.east, z1: A.nb, z2: A.sb, kind: 'target', label: '' });
  footprints.push({ x1: A.xS, x2: A.sEast, z1: A.sb, z2: A.south, kind: 'target', label: '' });
  box(A.xN, 0, A.north, A.east, 0.06, A.nb, M.floor, { parent: groups.aShell, cast: false });
  box(A.xM, 0, A.nb, A.east, 0.06, A.sb, M.floor, { parent: groups.aShell, cast: false });
  box(A.xS, 0, A.sb, A.sEast, 0.06, A.south, M.floor, { parent: groups.aShell, cast: false });
  const bands = [[0, 1.0, M.white], [1.0, 3.1, M.glass], [3.1, 5.4, M.white], [5.4, 7.6, M.glass], [7.6, 8.7, M.white], [8.7, H, M.blue]];
  const ext = (axis, k, a1, a2, door, out, solid) => {
    for (const [y0, y1, mat] of bands) {
      const m = solid && mat === M.glass ? M.white : mat;
      wall(axis, k, a1, a2, y0, y1 - y0, 0.4, m, door && y0 < 3 ? [{ ...door, h: 99 }] : [], { parent: groups.aShell, collide: y0 < 3.1 });
    }
    facadeMullions(axis, k, a1, a2, door, out, solid);
  };
  ext('x', A.north, A.xN, A.east, null, -1);
  ext('z', A.xN, A.north, A.nb, null, -1);
  ext('x', A.nb, A.xM, A.xN, null, -1, true);
  ext('z', A.xM, A.nb, A.sb, { c: A.doorW.z, w: 3 }, -1);
  ext('x', A.sb, A.xS, A.xM, null, -1, true);
  ext('z', A.xS, A.sb, A.south, null, -1);
  ext('x', A.south, A.xS, A.sEast, null, 1);
  ext('z', A.sEast, A.sb, A.south, null, 1);
  ext('x', A.sb, A.east, A.sEast, null, -1);
  ext('z', A.east, A.north, A.sb, { c: A.doorE.z, w: 4 }, 1);
  for (const [x1, z1, x2, z2] of [[A.xN, A.north, A.east, A.nb], [A.xM, A.nb, A.east, A.sb], [A.xS, A.sb, A.sEast, A.south]]) {
    box(x1, H - 0.7, z1, x2, H - 0.4, z2, [M.ceiling, M.ceiling, M.roof, M.ceilTile, M.ceiling, M.ceiling], { parent: groups.roof });
  }
  box(-51.8, H - 0.73, -70, -44.9, H - 0.71, 20, M.light, { parent: groups.roof, cast: false });
  for (const [x, z] of [[-58, -72], [-58, -40], [-58, -5], [-36, -60], [-36, -20], [-36, 6], [-50, 40], [-28, 40]]) rooftopUnit(x, H - 0.4, z, groups.roof);
  // blue-framed glazed corner with "1850", SANGER louvers facing Fowler, charcoal blocks
  box(A.xN - 0.6, 3.0, A.north - 0.7, A.xN + 12, 8.7, A.north - 0.35, M.blue, { parent: groups.aShell });
  box(A.xN - 0.7, 3.0, A.north - 0.7, A.xN - 0.3, 8.7, A.north + 8, M.blue, { parent: groups.aShell });
  textPlane('1850', '#ffffff', 6, 1.6, A.xN + 5, 9.05, A.north - 0.45, Math.PI, groups.aShell);
  for (let y = 5.5; y < 7.6; y += 0.32) box(A.xM - 0.95, y, -36, A.xM - 0.65, y + 0.08, 20, M.white, { parent: groups.aShell, cast: false });
  textPlane('SANGER', '#7f8a96', 36, 5.6, A.xM - 1.05, 6.5, -8, -Math.PI / 2, groups.aShell);
  for (const z of [-36, 8]) box(A.xM - 0.5, 1, z, A.xM - 0.2, 8.7, z + 7, M.charcoal, { parent: groups.aShell });
  box(A.xS - 0.5, 1, 34, A.xS - 0.2, 8.7, 41, M.charcoal, { parent: groups.aShell });
  box(A.xN - 0.5, 1, -60, A.xN - 0.2, 8.7, -53, M.charcoal, { parent: groups.aShell });
  for (const [y, d] of [[7.7, 1.1], [7.25, 0.8]]) {
    box(A.east + 0.2, y, A.north + 3, A.east + 0.2 + d, y + 0.08, A.sb - 10, M.white, { parent: groups.aShell });
    box(A.east + 0.15 + d, y - 0.04, A.north + 3, A.east + 0.25 + d, y + 0.12, A.sb - 10, M.blue, { parent: groups.aShell, cast: false });
  }
  for (const z of [-75, -50, -15]) windowBox(A.east, z, 1);
  windowBox(A.sEast, 32, 1);
  canopy(A.east, A.east + 6, A.doorE.z - 4, A.doorE.z + 4, 3.6, 'x2');
  canopy(A.xM - 5, A.xM, A.doorW.z - 4, A.doorW.z + 4, 3.6, 'x1');
  sign('A', 'Building', 'blue', 3, A.east + 6.05, 4.9, A.doorE.z, Math.PI / 2, true);
  sign('A', 'Building', 'blue', 3, A.xM - 5.05, 4.9, A.doorW.z, -Math.PI / 2, true);
  entranceDoors('z', A.east, A.doorE.z, 4, -1, groups.aShell);
  entranceDoors('z', A.xM, A.doorW.z, 3, 1, groups.aShell);
  for (const z of [-90, -94]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 12, 10), M.frame); p.position.set(-72, 6, z); p.castShadow = true; root.add(p); }
  for (const [x, z] of [[-27, -50], [-22, -46], [-27, -40], [-22, -35], [-27, -30], [-21, -24], [-26, -16], [-21, -8]]) patioTable(x, z);

  // ---- floor 2 slabs (atrium void between the balconies); no two slabs overlap ----
  const slabMats = [M.wall, M.wall, M.floor, M.ceiling, M.wall, M.wall];
  const S2 = (x1, z1, x2, z2) => { box(x1, F2 - 0.3, z1, x2, F2, z2, slabMats, { parent: groups.aUpper }); slabs2.push({ x1, x2, z1, z2 }); };
  S2(A.xN, -70, A.WB[0], A.nb); S2(A.xM, A.nb, A.WB[0], A.sb);
  S2(A.WB[0], -74, A.WB[1], 21);
  S2(A.EB[0], -74, A.EB[1], 21);
  S2(A.ER[0], -70, A.ER[1], 14);
  S2(A.VOID[0], -74, A.VOID[1], -70);
  S2(A.VOID[0], -28, A.VOID[1], -14);
  S2(A.WB[0], 21, A.east, A.sb);              // south bridge
  S2(A.xS, A.sb, A.sEast, A.south);           // south block upper floor
  S2(A.stairS.x1, 7, A.EB[0], 9);             // landing at the top of the south stair
  const railX = (z, x1, x2) => { box(x1, F2, z - 0.03, x2, F2 + 1.07, z + 0.03, M.glassIn, { parent: groups.aUpper, cast: false }); box(x1, F2 + 1.02, z - 0.05, x2, F2 + 1.1, z + 0.05, M.rail, { parent: groups.aUpper }); };
  const railZ = (x, z1, z2) => { box(x - 0.03, F2, z1, x + 0.03, F2 + 1.07, z2, M.glassIn, { parent: groups.aUpper, cast: false }); box(x - 0.05, F2 + 1.02, z1, x + 0.05, F2 + 1.1, z2, M.rail, { parent: groups.aUpper }); };
  railZ(A.VOID[0], -70, -28); railZ(A.VOID[0], -14, 21);
  railZ(A.VOID[1], -70, -28); railZ(A.VOID[1], -14, 7); railZ(A.VOID[1], 9, 21);
  railX(-70, A.VOID[0], A.VOID[1]); railX(-28, A.VOID[0], A.VOID[1]); railX(-14, A.VOID[0], A.VOID[1]);
  railX(21, A.VOID[0], A.stairS.x1); railX(21, A.stairS.x2, A.VOID[1]);
  railX(7, A.stairS.x1, A.VOID[1]); railZ(A.stairS.x1, 7, 9);
  stair(A.stairS, true);
  stair(A.stairN, false);

  // ---- rooms ----
  const deskRows = [], roomCentres = {}, RL = 10.5;
  const west2 = [['A203'], ['A204', 'MS Clar audition'], ['A205', 'MS Clar warm-up'], ['A210', 'HS Clar warm-up'], ['A211', 'HS Clar audition'], ['A212'], ['A213', 'Camera lab'], ['A214', 'Firefighter'], ['A215', 'Computer lab']];
  west2.forEach(([n, s], i) => { const z1 = -70 + i * RL, z2 = z1 + RL; room(z2 <= A.nb ? A.xN : A.xM, z1, A.WB[0], z2, F2, 'E', z1 + RL / 2, n, s || '', 'dark'); });
  const east2 = [['A201', 'Dbl reeds audition'], ['A202', 'Dbl reeds warm-up'], ['A206', 'MS Flute warm-up'], ['A207', 'MS Flute audition'], ['A208', 'HS Flute audition'], ['A209', 'HS Flute warm-up']];
  east2.forEach(([n, s], i) => {
    const z1 = -59.5 + i * RL; const hot = n === 'A206' || n === 'A207';
    room(A.ER[0], z1, A.ER[1], z1 + RL, F2, 'W', z1 + RL / 2, n, s, hot ? 'hot' : 'dark');
    roomCentres[n] = { x: (A.ER[0] + A.ER[1]) / 2, z: z1 + RL / 2 };
  });
  room(A.ER[0], -70, A.ER[1], -59.5, F2, 'W', -64.75, 'Office', '', 'dark');
  room(A.ER[0], 3.5, A.ER[1], 14, F2, 'W', 8.75, 'Storage', '', 'dark');
  const srw = (A.EB[1] - A.WB[0]) / 3;
  ['A216', 'A217', 'A218'].forEach((n, i) => { const x1 = A.WB[0] + i * srw; room(x1, A.sb, x1 + srw, 37, F2, 'N', x1 + srw / 2, n, 'Lab', 'dark'); });
  room(A.EB[1], A.sb, A.sEast, 37, F2, 'N', -35, 'A219', 'Lab', 'dark');
  for (const y0 of [0, F2]) {
    const parent = y0 > 1 ? groups.aUpper : groups.aShell;
    wall('x', -26, -51.5, -45.2, y0, 3.9, 0.2, M.wall, [], { parent }); wall('x', -16, -51.5, -45.2, y0, 3.9, 0.2, M.wall, [], { parent });
    wall('z', -51.5, -26, -16, y0, 3.9, 0.2, M.wall, [{ c: -21, w: 1.2 }], { parent }); wall('z', -45.2, -26, -16, y0, 3.9, 0.2, M.wall, [{ c: -21, w: 1.2 }], { parent });
    sign('Restrooms', y0 > 1 ? '2nd floor' : '1st floor', 'blue', 1.5, -44.5, y0 + 2.8, -21, 0, true);
  }
  ['A103', 'A105', 'A109 Gear Up', 'A110', 'A111', 'A112', 'A113', 'A114', 'A115 Art', 'A116 Art', 'A117'].forEach((lab, i) => {
    const [n, ...rest] = lab.split(' '); const z1 = -70 + i * 9.5, z2 = z1 + 9.5;
    const x1 = z1 >= A.sb ? A.xS : z1 < A.nb ? A.xN : A.xM;
    if (z1 < A.doorW.z - 1.5 && z2 > A.doorW.z + 1.5) {
      room(x1, z1, A.WB[0], A.doorW.z - 1.5, 0, 'E', (z1 + A.doorW.z - 1.5) / 2, n, rest.join(' '), 'dark');
      room(x1, A.doorW.z + 1.5, A.WB[0], z2, 0, 'E', (A.doorW.z + 1.5 + z2) / 2, 'Office', '', 'dark');
      return;
    }
    room(x1, z1, A.WB[0], z2, 0, 'E', z1 + 4.75, n, rest.join(' '), 'dark');
  });
  ['A101 Art', 'A104 ASB', 'A106 Comp lab', 'A108 Engineering'].forEach((lab, i) => {
    const [n, ...rest] = lab.split(' '); const z1 = -59.5 + i * 18.4;
    room(A.ER[0], z1, A.ER[1], z1 + 18.4, 0, 'W', z1 + 9.2, n, rest.join(' '), 'dark');
  });
  const c206 = roomCentres.A206, c207 = roomCentres.A207;
  for (let i = 0; i < 6; i++) {
    const sx = c206.x - 2.5 + (i % 3) * 2, sz = c206.z - 2.5 + Math.floor(i / 3) * 3.5;
    musicStand(sx, F2, sz);
    furniture.chairs.push({ x: sx + 0.85, y: F2, z: sz, face: -1 }); // seated players face the stand (west)
  }
  box(c207.x + 2, F2, c207.z - 2, c207.x + 2.8, F2 + 0.75, c207.z + 2, M.wood, { parent: groups.aUpper });
  for (const dz of [-1.2, 0, 1.2]) {
    furniture.fallback.push(box(c207.x + 3.2, F2, c207.z + dz - 0.22, c207.x + 3.6, F2 + 0.9, c207.z + dz + 0.22, M.chair, { parent: groups.aUpper }));
    furniture.chairs.push({ x: c207.x + 3.4, y: F2, z: c207.z + dz, face: -1 }); // judges face the student (west)
  }
  musicStand(c207.x - 1.5, F2, c207.z);
  for (const [x, z] of [[-50, -50], [-47, -40], [-50, 0], [-49, 12], [-60, 32], [-40, 40]]) box(x - 1.4, 0.06, z - 0.45, x + 1.4, 0.48, z + 0.45, M.teal, { parent: groups.aShell });
  for (const x of [A.WB[0] - 1, A.EB[1] + 1]) box(x - 0.15, F2 - 0.33, -68, x + 0.15, F2 - 0.31, 20, M.light, { parent: groups.aUpper, cast: false });
  deskInstances();

  // ======================= MPR / BAND / DRAMA =======================
  {
    const x1 = -16.4, x2 = 60.5, z1 = -97.7, z2 = -53.7;
    box(x1, 0, z1, x2, 9, z2, capMat(M.tile, M.roof), { collide: true });
    box(x1 - 0.12, 8.4, z1 - 0.12, x2 + 0.12, 9.25, z2 + 0.12, capMat(M.blue, M.roof), {});
    box(30, 9, -94, 52, 14.5, -62, capMat(M.charcoal, M.roof), {});
    box(x1 + 2, 0.9, z2 - 0.05, 28, 3.2, z2 + 0.12, M.glassDark, { cast: false });
    canopy(-10, 52, z2, z2 + 6, 4.2);
    textPlane('MULTIPURPOSE', '#ffffff', 12, 1, 10, 4.6, z2 + 6.4, 0);
    for (const [x, z] of [[0, -80], [15, -70], [55, -85], [-8, -90]]) rooftopUnit(x, 9.25, z, root);
    box(-55.7, 0, -115, -36.9, 4.5, -96, capMat(M.white, M.roof), { collide: true });
    box(-55.8, 3.9, -115.1, -36.8, 4.6, -95.9, capMat(M.blue, M.roof), {});
    footprints.push({ x1, x2, z1, z2, kind: 'bldg', label: 'MPR' });
  }

  // ======================= GYM =======================
  {
    const gx1 = 38.5, gx2 = 77.5, gz1 = -11.4, gz2 = 45, gh = 12;
    footprints.push({ x1: gx1, x2: gx2, z1: gz1, z2: 63.3, kind: 'gym', label: 'JFK Gym' });
    box(gx1, 0, gz1, gx2, 0.06, gz2, M.gymFloor, { cast: false });
    for (const [y0, y1, mat] of [[0, 2.8, M.white], [2.8, 4.4, M.glass], [4.4, 11.2, M.white], [11.2, gh, M.blue]]) {
      wall('z', gx1, gz1, gz2, y0, y1 - y0, 0.4, mat, y0 < 2.8 ? [{ c: 30, w: 4, h: 99 }] : [], { collide: y0 < 2.8 });
      wall('z', gx2, gz1, gz2, y0, y1 - y0, 0.4, mat, [], { collide: y0 < 2.8 });
      wall('x', gz1, gx1, gx2, y0, y1 - y0, 0.4, mat, [], { collide: y0 < 2.8 });
      wall('x', gz2, gx1, gx2, y0, y1 - y0, 0.4, mat, [], { collide: y0 < 2.8 });
    }
    box(gx1 - 0.2, gh - 0.6, gz1 - 0.2, gx2 + 0.2, gh - 0.25, gz2 + 0.2, [M.ceiling, M.ceiling, M.roof, M.ceiling, M.ceiling, M.ceiling], { parent: groups.roof });
    box(gx1 + 4, gh - 0.62, gz1 + 6, gx2 - 4, gh - 0.6, gz2 - 6, M.light, { parent: groups.roof, cast: false });
    box(gx1, 0, gz2 + 0.2, gx2, 6.5, 63.3, capMat(M.white, M.roof), { collide: true });
    box(gx1 - 0.1, 5.8, gz2 + 0.2, gx2 + 0.1, 6.7, 63.4, capMat(M.blue, M.roof), {});
    box(gx1 - 0.1, 0.9, 50, gx1, 3, 60, M.glassDark, { cast: false });
    box(gx2 - 6, 0, -8, gx2 - 0.5, 2.4, 40, std(0x6c7a89), { collide: true });
    for (const z of [3, 31]) box(gx1 + 18, 0, z - 0.1, gx1 + 21, 3.6, z + 0.1, M.frame, {});
    canopy(gx1 - 6, gx1, 26, 34, 3.6, 'x1');
    sign('Gym', 'JFK', 'blue', 3, gx1 - 6.05, 4.9, 30, -Math.PI / 2, true);
    entranceDoors('z', gx1, 30, 4, 1, root);
    const rib = new THREE.BoxGeometry(0.1, 6.6, 0.14), mats = [];
    for (let z = gz1 + 1; z < gz2; z += 1.6) { if (Math.abs(z - 30) < 4) continue; mats.push(new THREE.Matrix4().makeTranslation(gx1 - 0.27, 7.8, z), new THREE.Matrix4().makeTranslation(gx2 + 0.27, 7.8, z)); }
    for (let x = gx1 + 1; x < gx2; x += 1.6) mats.push(new THREE.Matrix4().makeTranslation(x, 7.8, gz1 - 0.27).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
    instanced(root, rib, M.silver, mats);
    rooftopUnit(50, gh - 0.25, 20, root); rooftopUnit(66, gh - 0.25, 5, root);
  }

  // ======================= CENTRAL PLANT, COURTS =======================
  box(106, 0, -124.5, 127, 7, -97.8, capMat(M.silver, M.roof), { collide: true });
  box(105.9, 6.2, -124.6, 127.1, 7.1, -97.7, capMat(M.grey, M.roof), {});
  for (let i = 0; i < 4; i++) { box(131 + i * 6, 0, -122, 135.5 + i * 6, 2.4, -104, M.hvac, { collide: true }); for (const dz of [-118, -113, -108]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.15, 16), M.dark); f.position.set(133.25 + i * 6, 2.48, dz); root.add(f); } }
  footprints.push({ x1: 106, x2: 127, z1: -124.5, z2: -97.8, kind: 'bldg', label: '' });
  courtFence(95.7, -9.8, 153.8, 61.7);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (const dz of [1.2, 26.8]) { const x = 89 + i * 17 + 7.5, z = -88 + j * 29.5 + dz; box(x - 0.06, 0, z - 0.06, x + 0.06, 3.05, z + 0.06, M.frame, {}); box(x - 0.9, 2.9, z - 0.05, x + 0.9, 3.95, z + 0.05, M.white, {}); }
  footprints.push({ x1: 95.7, x2: 153.8, z1: -9.8, z2: 61.7, kind: 'court', label: 'Tennis' });
  footprints.push({ x1: LOT.x1, x2: LOT.x2, z1: LOT.aisleN[0], z2: LOT.aisleS[1], kind: 'lot', label: 'Jensen lot' });
  footprints.push({ x1: FL.x1, x2: FL.x2, z1: -160, z2: FL.z2, kind: 'lot', label: 'Fowler lot' });

  // ======================= PLAZA, TREES =======================
  palms(PLAZA_PALMS);
  for (const [x1, z1, x2, z2] of [[-6, 28, 4, 36], [20, 24, 32, 32], [18, 44, 30, 52]]) curbRect(x1, z1, x2, z2, 0.45);
  const trees = [];
  for (let x = -105; x <= 158; x += 9) trees.push([x, 140.5, 1]);
  for (let z = -470; z <= 140; z += 13) trees.push([-116.5, z, 0.95]);
  for (let z = -150; z <= 30; z += 11) if (Math.abs(z + 74.5) > 5) trees.push([-81.5, z, 0.85]);
  for (const z of [92, 112]) { trees.push([2, z, 1]); trees.push([77.3, z, 0.9]); }
  for (const [x, z] of [[-10, -46], [26, -46], [-10, -9], [26, -9], [-20, -60], [-5, -60], [60, -45], [-40, -108], [-25, -110], [0, -110], [20, -110], [-80, 50], [-70, 62]]) trees.push([x, z, 1.05]);
  addTrees(trees);

  // ======================= SANGER WEST HIGH SCHOOL (north, simplified) =======================
  hsBuilding(-51.7, -323.3, 47, 113, 0.153, 14, 'H-Building', 'SANGER WEST');   // honeycomb panel faces Fowler (Street View)
  hsBuilding(17.4, -238.5, 82, 53, 0.2, 9.5, 'Sanger West HS');
  hsBuilding(-55, -228, 37, 58, 0.153, 8, '');
  hsBuilding(86.3, -166.5, 37.4, 25, 0, 7, '');
  hsBuilding(45.5, -450, 57, 66, 0, 12, 'HS gym');
  hsBuilding(-15, -395, 40, 40, 0.153, 10, '');

  // ======================= LABELS =======================
  const labels = {
    a: label('<b>A-Building</b><span>Woodwind rooms</span>', -48, 16, -84, 'hot'),
    rooms: label('<b>A206 → A207</b><span>2nd floor, east side</span>', -35.6, 13.5, -28, 'room'),
    jensenLot: label('<b>Jensen Ave lot</b><span>Recommended</span>', -45, 8, 108, 'park'),
    fowlerLot: label('<b>Fowler Ave lot</b><span>Alternate</span>', -97, 6, -110, 'park alt'),
    southGate: label('<b>South entrance</b>', (SOUTH_GATE[0] + SOUTH_GATE[1]) / 2, 4, FENCE_Z, 'gate'),
    fowlerGate: label('<b>Fowler entrance</b>', FOWLER_FENCE_X, 4, (FOWLER_GATE[0] + FOWLER_GATE[1]) / 2, 'gate'),
    drive1: label('<b>Lot entrance</b><span>Curved drive off Fowler</span>', -100, 4, 47, 'drive'),
    drive2: label('<b>Lot entrance</b><span>Off Jensen, east end</span>', 169, 4, 150, 'drive'),
    drive3: label('<b>Lot entrance</b><span>Off Fowler</span>', -106, 4, -4, 'drive alt'),
    gym: label('<b>JFK Gym</b><span>Rehearsals</span>', 58, 16, 20, ''),
    mpr: label('<b>MPR</b><span>Band room, drama</span>', 20, 16, -77, 'muted'),
    hs: label('<b>Sanger West High School</b><span>North end, brass rooms. Not your stop</span>', -10, 18, -300, 'muted'),
    fowler: label('S Fowler Ave', -128.5, 2, 20, 'road'),
    jensen: label('E Jensen Ave', 40, 2, 167, 'road'),
  };

  // ======================= helpers =======================
  function solarCanopy(x1, x2, z1, z2, alongZ) {
    const g = new THREE.Group(); root.add(g);
    const h = 4.6, tilt = 0.08, sx = x2 - x1, sz = z2 - z1;
    const map = pvBase.clone(); map.needsUpdate = true; map.repeat.set(sx / 2, sz / 1.1);
    const pv = std(0xffffff, { map, roughness: 0.25, metalness: 0.5 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.12, sz), [M.post, M.post, pv, M.silver, M.post, M.post]);
    panel.castShadow = true; panel.receiveShadow = true; panel.position.set((x1 + x2) / 2, h, (z1 + z2) / 2);
    if (alongZ) panel.rotation.z = tilt; else panel.rotation.x = -tilt;
    g.add(panel);
    const mid = alongZ ? (x1 + x2) / 2 : (z1 + z2) / 2, D = alongZ ? sx : sz;
    for (let a = (alongZ ? z1 : x1) + 3; a < (alongZ ? z2 : x2) - 1; a += 9.5) {
      const cx = alongZ ? mid : a, cz = alongZ ? a : mid;
      box(cx - 0.17, 0, cz - 0.17, cx + 0.17, h - 0.1, cz + 0.17, M.post, { collide: true, parent: g });
      if (alongZ) box(cx - D / 2 + 0.5, h - 0.35, cz - 0.1, cx + D / 2 - 0.5, h - 0.12, cz + 0.1, M.post, { parent: g });
      else box(cx - 0.1, h - 0.35, cz - D / 2 + 0.5, cx + 0.1, h - 0.12, cz + D / 2 - 0.5, M.post, { parent: g });
      box(cx - 0.35, 0, cz - 0.35, cx + 0.35, 0.5, cz + 0.35, M.concrete, { parent: g, cast: false });
    }
    if (alongZ) box(mid - 0.12, h - 0.5, z1 + 1, mid + 0.12, h - 0.3, z2 - 1, M.post, { parent: g });
    else box(x1 + 1, h - 0.5, mid - 0.12, x2 - 1, h - 0.3, mid + 0.12, M.post, { parent: g });
  }
  function curbRect(x1, z1, x2, z2, h = 0.15) {
    const t = 0.15;
    box(x1, 0, z1, x2, h, z1 + t, M.concrete, { cast: false }); box(x1, 0, z2 - t, x2, h, z2, M.concrete, { cast: false });
    box(x1, 0, z1 + t, x1 + t, h, z2 - t, M.concrete, { cast: false }); box(x2 - t, 0, z1 + t, x2, h, z2 - t, M.concrete, { cast: false });
  }
  function car(x, z, rot, color) {
    const g = makeCar('suv', color); g.position.set(x, 0.03, z); g.rotation.y = rot; root.add(g);
    const horiz = Math.abs(Math.sin(rot)) > 0.5, hl = 2.5, hw = 1.0;
    colliders.push(horiz ? { x1: x - hl, x2: x + hl, z1: z - hw, z2: z + hw, y1: 0, y2: 1.8 } : { x1: x - hw, x2: x + hw, z1: z - hl, z2: z + hl, y1: 0, y2: 1.8 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.7, 48), new THREE.MeshBasicMaterial({ color: 0xf4a42b }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring); g.userData.ring = ring; g.visible = false;
    return g;
  }
  function lightPoles(list) {
    const poleG = new THREE.CylinderGeometry(0.09, 0.14, 9, 8); poleG.translate(0, 4.5, 0);
    const armG = new THREE.BoxGeometry(2.6, 0.12, 0.12); armG.translate(0, 8.9, 0);
    const headG = mergeGeometries([new THREE.BoxGeometry(0.7, 0.18, 0.45).translate(1.3, 8.8, 0), new THREE.BoxGeometry(0.7, 0.18, 0.45).translate(-1.3, 8.8, 0)]);
    const baseG = new THREE.CylinderGeometry(0.35, 0.4, 0.7, 10); baseG.translate(0, 0.35, 0);
    const pm = list.map(([x, z]) => new THREE.Matrix4().makeTranslation(x, 0, z));
    instanced(root, poleG, M.frame, pm, { cast: true }); instanced(root, armG, M.frame, pm); instanced(root, headG, M.light, pm); instanced(root, baseG, M.concrete, pm);
    for (const [x, z] of list) colliders.push({ x1: x - 0.4, x2: x + 0.4, z1: z - 0.4, z2: z + 0.4, y1: 0, y2: 9 });
  }
  function facadeMullions(axis, k, a1, a2, door, out, solid) {
    if (solid) return;
    const mull = new THREE.BoxGeometry(0.07, 1, 0.07), mats = [];
    const lo = Math.min(a1, a2), hi = Math.max(a1, a2), off = out * 0.23;
    for (const [y0, y1] of [[1.0, 3.1], [5.4, 7.6]]) for (let a = lo + 0.8; a < hi; a += 1.55) {
      if (door && y0 < 3 && Math.abs(a - door.c) < door.w / 2 + 0.2) continue;
      const p = axis === 'x' ? new THREE.Vector3(a, (y0 + y1) / 2, k + off) : new THREE.Vector3(k + off, (y0 + y1) / 2, a);
      mats.push(new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(1, y1 - y0, 1)));
    }
    instanced(groups.aShell, mull, M.mullion, mats);
    const strip = (y, t, mat) => axis === 'x' ? box(lo, y, k + off - t, hi, y + t * 1.5, k + off + t, mat, { parent: groups.aShell, cast: false }) : box(k + off - t, y, lo, k + off + t, y + t * 1.5, hi, mat, { parent: groups.aShell, cast: false });
    for (const y of [2.05, 6.5]) strip(y, 0.04, M.mullion);
    for (const y of [3.75, 4.6, 8.15]) strip(y, 0.02, M.grey);
  }
  function windowBox(xw, z, out) {
    const P = groups.aShell, o = out * 0.2;
    box(xw + o, 5.0, z, xw + o + out * 0.8, 5.15, z + 7, M.blue, { parent: P });
    box(xw + o, 7.85, z, xw + o + out * 0.8, 8.0, z + 7, M.blue, { parent: P });
    box(xw + o + out * 0.65, 5.15, z, xw + o + out * 0.8, 7.85, z + 0.15, M.blue, { parent: P });
    box(xw + o + out * 0.65, 5.15, z + 6.85, xw + o + out * 0.8, 7.85, z + 7, M.blue, { parent: P });
  }
  function rooftopUnit(x, y, z, parent) {
    box(x - 1.6, y, z - 2.4, x + 1.6, y + 1.7, z + 2.4, M.hvac, { parent });
    for (const dz of [-1.2, 1.2]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 16), M.dark); f.position.set(x, y + 1.76, z + dz); parent.add(f); }
  }
  function canopy(x1, x2, z1, z2, h, outer) {
    box(x1, h, z1, x2, h + 0.5, z2, M.white, {});
    for (const [a, b, c, d] of [[x1, x2, z1 - 0.01, z1 + 0.25], [x1, x2, z2 - 0.25, z2 + 0.01]]) box(a - 0.01, h + 0.1, c, b + 0.01, h + 0.75, d, M.blue, {});
    if (Math.abs(x2 - x1) > Math.abs(z2 - z1)) { for (let x = x1 + 1; x < x2; x += 6) box(x - 0.2, 0, z2 - 0.8, x + 0.2, h, z2 - 0.4, M.white, { collide: true }); }
    else for (let z = z1 + 1; z < z2; z += 6) { const ox = outer === 'x1' ? x1 + 0.6 : x2 - 0.6; box(ox - 0.2, 0, z - 0.2, ox + 0.2, h, z + 0.2, M.white, { collide: true }); }
  }
  function patioTable(x, z) {
    box(x - 0.05, 0, z - 0.05, x + 0.05, 2.3, z + 0.05, M.frame, {});
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 16), M.alu); top.position.set(x, 0.75, z); root.add(top);
    furniture.fallback.push(top); furniture.patio.push({ x, z });
    const um = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.45, 8, 1, true), M.umbrella); um.position.set(x, 2.35, z); um.castShadow = true; root.add(um);
    colliders.push({ x1: x - 0.6, x2: x + 0.6, z1: z - 0.6, z2: z + 0.6, y1: 0, y2: 1 });
  }
  function stair(st, withEndCollider) {
    const n = 24, len = Math.abs(st.zTop - st.zBottom), run = len / n, rise = F2 / n, sgn = Math.sign(st.zTop - st.zBottom);
    for (let i = 0; i < n; i++) {
      const za = st.zBottom + sgn * i * run, zb = za + sgn * run;
      box(st.x1, i * rise, Math.min(za, zb), st.x2, (i + 1) * rise, Math.max(za, zb), M.concrete, { parent: groups.aShell, cast: false });
    }
    const hyp = Math.hypot(len, F2), ang = Math.atan2(F2, len) * sgn;
    // dark anti-slip strip on every step edge
    const nose = [];
    for (let i = 0; i < n; i++) {
      const zf = st.zBottom + sgn * i * run;            // front edge of step i
      nose.push(new THREE.BoxGeometry(st.x2 - st.x1 - 0.06, 0.012, 0.05).translate((st.x1 + st.x2) / 2, (i + 1) * rise + 0.004, zf + sgn * 0.035));
    }
    groups.aShell.add(new THREE.Mesh(mergeGeometries(nose), M.dark));
    // round steel handrails 0.9 m above the step edges, with posts and level extensions top and bottom
    const zA = st.zBottom, yA = rise, zB = st.zBottom + sgn * (n - 1) * run, yB = F2, H = 0.9;
    const tube = (x, z1, y1, z2, y2, r = 0.022) => {
      const a = new THREE.Vector3(x, y1, z1), b = new THREE.Vector3(x, y2, z2), L = a.distanceTo(b);
      const g = new THREE.CylinderGeometry(r, r, L, 12); g.rotateX(Math.PI / 2);
      const m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0)).setPosition(a.clone().add(b).multiplyScalar(0.5));
      // lookAt points -z at the target; the cylinder now lies along z, so it lines up either way
      return g.applyMatrix4(m);
    };
    for (const x of [st.x1 + 0.05, st.x2 - 0.05]) {
      const parts = [
        tube(x, zA - sgn * 0.3, yA + H, zA, yA + H),                       // bottom extension
        tube(x, zA, yA + H, zB, yB + H),                                   // sloped rail
        tube(x, zB, yB + H, zB + sgn * 0.3, yB + H),                       // top extension
      ];
      const posts = Math.max(3, Math.round(Math.abs(zB - zA) / 1.2));
      for (let k = 0; k <= posts; k++) {
        const t = k / posts, z = zA + (zB - zA) * t, y = yA + (yB - yA) * t;
        parts.push(tube(x, z, y - 0.02, z, y + H, 0.018));
      }
      parts.push(tube(x, zA - sgn * 0.3, yA - rise + 0.02, zA - sgn * 0.3, yA + H, 0.018)); // end posts
      parts.push(tube(x, zB + sgn * 0.3, yB, zB + sgn * 0.3, yB + H, 0.018));
      const rail = new THREE.Mesh(mergeGeometries(parts), M.rail); rail.castShadow = true; groups.aShell.add(rail);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.78, hyp - 0.4), M.glassIn); gl.position.set(x, F2 / 2 + 0.47, (st.zBottom + st.zTop) / 2); gl.rotation.x = ang; groups.aShell.add(gl);
      colliders.push({ x1: x - 0.06, x2: x + 0.06, z1: Math.min(st.zTop, st.zBottom), z2: Math.max(st.zTop, st.zBottom), y1: 0, y2: F2 + 1 });
    }
    if (withEndCollider) colliders.push({ x1: st.x1, x2: st.x2, z1: st.zTop - 0.1, z2: st.zTop + 0.1, y1: 0, y2: 2.2 });
  }
  function room(x1, z1, x2, z2, y0, doorSide, doorC, name, sub, style) {
    const h = 3.9, parent = y0 > 1 ? groups.aUpper : groups.aShell;
    const door = [{ c: doorC, w: 1.4, h: 2.4 }];
    const isExt = (axis, k) => (axis === 'z' && [A.xN, A.xM, A.xS, A.east, A.sEast].includes(k)) || (axis === 'x' && [A.north, A.south].includes(k));
    if (!isExt('z', x1)) wall('z', x1, z1, z2, y0, h, 0.2, M.wall, doorSide === 'W' ? door : [], { parent, dedupe: doorSide !== 'W', cast: false });
    if (!isExt('z', x2)) wall('z', x2, z1, z2, y0, h, 0.2, M.wall, doorSide === 'E' ? door : [], { parent, dedupe: doorSide !== 'E', cast: false });
    if (!isExt('x', z1)) wall('x', z1, x1, x2, y0, h, 0.2, M.wall, doorSide === 'N' ? door : [], { parent, dedupe: doorSide !== 'N', cast: false });
    if (!isExt('x', z2)) wall('x', z2, x1, x2, y0, h, 0.2, M.wall, doorSide === 'S' ? door : [], { parent, dedupe: doorSide !== 'S', cast: false });
    if (doorSide === 'W') roomDoor('z', x1, doorC, y0, 1, parent, name);
    if (doorSide === 'E') roomDoor('z', x2, doorC, y0, -1, parent, name);
    if (doorSide === 'N') roomDoor('x', z1, doorC, y0, 1, parent, name);
    box(x1 + 1.5, y0 + h - 0.06, (z1 + z2) / 2 - 0.3, x2 - 1.5, y0 + h - 0.02, (z1 + z2) / 2 + 0.3, M.light, { parent, cast: false });
    const far = doorSide === 'W' ? x2 - 0.35 : doorSide === 'E' ? x1 + 0.35 : null;
    if (far !== null) box(far - 0.03, y0 + 1, (z1 + z2) / 2 - 2.5, far + 0.03, y0 + 2.2, (z1 + z2) / 2 + 2.5, M.board, { parent, cast: false });
    if (doorSide === 'W' || doorSide === 'E') {
      const xs = doorSide === 'W' ? x1 : x2, out = doorSide === 'W' ? -1 : 1;
      box(xs + out * 0.11, y0 + 2.45, doorC - 1.2, xs + out * 0.16, y0 + 3.0, doorC + 1.2, M.blue, { parent, cast: false });
      box(xs + out * 0.11, y0, doorC - 1.2, xs + out * 0.16, y0 + 2.45, doorC - 0.75, M.blue, { parent, cast: false });
      box(xs + out * 0.11, y0, doorC + 0.75, xs + out * 0.16, y0 + 2.45, doorC + 1.2, M.blue, { parent, cast: false });
      if (name) { sign(name, sub, style, 1.5, xs + out * 0.9, y0 + 2.75, doorC, 0, true); sign(name, sub, style, 0.8, xs + out * 0.2, y0 + 1.55, doorC + 1.5, out < 0 ? -Math.PI / 2 : Math.PI / 2, false); }
    } else if (name) {
      const zs = doorSide === 'N' ? z1 : z2, out = doorSide === 'N' ? -1 : 1;
      sign(name, sub, style, 1.5, doorC, y0 + 2.75, zs + out * 0.9, Math.PI / 2, true);
    }
    if (!['Office', 'Storage', 'A206', 'A207'].includes(name)) deskRows.push({ x1, x2, z1, z2, y0, doorSide });
    footprints.push({ x1, x2, z1, z2, kind: y0 > 1 ? 'room2' : 'room1', label: name, hot: style === 'hot' });
  }
  function musicStand(x, y, z) {
    box(x - 0.02, y, z - 0.02, x + 0.02, y + 1.1, z + 0.02, M.dark, { parent: groups.aUpper, cast: false });
    box(x - 0.02, y + 1.02, z - 0.26, x + 0.02, y + 1.36, z + 0.26, M.dark, { parent: groups.aUpper, cast: false });
    box(x - 0.18, y, z - 0.18, x + 0.18, y + 0.03, z + 0.18, M.dark, { parent: groups.aUpper, cast: false });
  }
  function deskInstances() {
    const deskG = new THREE.BoxGeometry(0.62, 0.04, 0.5).translate(0, 0.74, 0);
    const legG = new THREE.BoxGeometry(0.04, 0.72, 0.04);
    const legs = [[-0.27, -0.21], [0.27, -0.21], [-0.27, 0.21], [0.27, 0.21]].map(([a, b]) => legG.clone().translate(a, 0.36, b));
    const seat = new THREE.BoxGeometry(0.42, 0.05, 0.4).translate(0, 0.45, 0.48), back = new THREE.BoxGeometry(0.42, 0.36, 0.04).translate(0, 0.68, 0.68);
    const cl = [[-0.18, 0.32], [0.18, 0.32], [-0.18, 0.64], [0.18, 0.64]].map(([a, b]) => legG.clone().scale(1, 0.62, 1).translate(a, 0.22, b));
    const deskGeo = mergeGeometries([deskG, ...legs]), chairGeo = mergeGeometries([seat, back, ...cl]);
    const up = { d: [], c: [] }, lo = { d: [], c: [] };
    for (const r of deskRows) {
      const facesX = r.doorSide === 'W' || r.doorSide === 'E';
      const rot = r.doorSide === 'W' ? -Math.PI / 2 : r.doorSide === 'E' ? Math.PI / 2 : Math.PI;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      const nx = facesX ? 3 : 2, nz = facesX ? 4 : 3, w = r.x2 - r.x1, d = r.z2 - r.z1, bin = r.y0 > 1 ? up : lo;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const m = new THREE.Matrix4().compose(new THREE.Vector3(r.x1 + w * (0.28 + 0.44 * i / Math.max(1, nx - 1)), r.y0 + 0.06, r.z1 + d * (0.2 + 0.6 * j / Math.max(1, nz - 1))), q, new THREE.Vector3(1, 1, 1));
        bin.d.push(m); bin.c.push(m.clone());
      }
    }
    instanced(groups.aUpper, deskGeo, M.desk, up.d); instanced(groups.aUpper, chairGeo, M.chair, up.c);
    instanced(groups.aShell, deskGeo, M.desk, lo.d); instanced(groups.aShell, chairGeo, M.chair, lo.c);
  }
  function roomDoor(axis, k, c, y0, into, parent, name) {
    const fw = 0.07, gap = 1.4, h = 2.4;
    if (axis === 'z') { box(k - 0.12, y0, c - gap / 2, k + 0.12, y0 + h, c - gap / 2 + fw, M.frame, { parent, cast: false }); box(k - 0.12, y0, c + gap / 2 - fw, k + 0.12, y0 + h, c + gap / 2, M.frame, { parent, cast: false }); box(k - 0.12, y0 + h - fw, c - gap / 2 + fw, k + 0.12, y0 + h, c + gap / 2 - fw, M.frame, { parent, cast: false }); }
    else { box(c - gap / 2, y0, k - 0.12, c - gap / 2 + fw, y0 + h, k + 0.12, M.frame, { parent, cast: false }); box(c + gap / 2 - fw, y0, k - 0.12, c + gap / 2, y0 + h, k + 0.12, M.frame, { parent, cast: false }); box(c - gap / 2 + fw, y0 + h - fw, k - 0.12, c + gap / 2 - fw, y0 + h, k + 0.12, M.frame, { parent, cast: false }); }
    makeDoor({ axis, k, hinge: c - gap / 2 + fw, dir: 1, lw: gap - 2 * fw - 0.01, h: h - fw - 0.01, y0, into, parent, kind: 'room', name, span: [c - gap / 2, c + gap / 2] });
  }
  function entranceDoors(axis, k, c, w, into, parent) {
    const h = 2.7;
    box(k - 0.1, h, c - w / 2, k + 0.1, 3.1, c + w / 2, M.glass, { parent, cast: false }); box(k - 0.12, h - 0.06, c - w / 2, k + 0.12, h, c + w / 2, M.alu, { parent });
    const lw = w / 2 - 0.02;
    makeDoor({ axis, k, hinge: c - w / 2, dir: 1, lw, h: h - 0.07, y0: 0, into, parent, kind: 'glass', span: [c - w / 2, c] });
    makeDoor({ axis, k, hinge: c + w / 2, dir: -1, lw, h: h - 0.07, y0: 0, into, parent, kind: 'glass', span: [c, c + w / 2] });
  }
  function makeDoor({ axis, k, hinge, dir, lw, h, y0, into, parent, kind, name, span }) {
    const pivot = new THREE.Group(); pivot.position.set(axis === 'z' ? k : hinge, y0, axis === 'z' ? hinge : k);
    const leaf = new THREE.Group();
    const along = (len, thick, hh, off, yy, mat) => {
      const m = new THREE.Mesh(axis === 'z' ? new THREE.BoxGeometry(thick, hh, len) : new THREE.BoxGeometry(len, hh, thick), mat); m.castShadow = kind !== 'glass';
      if (axis === 'z') m.position.set(0, yy, dir * off); else m.position.set(dir * off, yy, 0);
      leaf.add(m); return m;
    };
    if (kind === 'glass') {
      along(lw - 0.16, 0.03, h - 0.24, lw / 2, h / 2, M.glass).renderOrder = 1;
      along(lw, 0.07, 0.12, lw / 2, 0.06, M.alu); along(lw, 0.07, 0.12, lw / 2, h - 0.06, M.alu);
      along(0.08, 0.07, h - 0.24, 0.04, h / 2, M.alu); along(0.08, 0.07, h - 0.24, lw - 0.04, h / 2, M.alu);
      along(lw * 0.7, 0.16, 0.05, lw / 2, 1.05, M.frame);
    } else {
      along(lw, 0.05, h, lw / 2, h / 2, M.leaf); along(0.14, 0.07, 0.8, lw - 0.35, 1.45, M.glassDark); along(0.14, 0.13, 0.03, lw - 0.12, 1.0, M.frame);
    }
    pivot.add(leaf); parent.add(pivot);
    const tx = axis === 'z' ? into : 0, tz = axis === 'z' ? 0 : into;
    const base = axis === 'z' ? Math.atan2(-dir, 0) : Math.atan2(0, dir);
    let openAngle = Math.atan2(-tz, tx) - base; openAngle = Math.atan2(Math.sin(openAngle), Math.cos(openAngle)) * 0.94;
    const col = axis === 'z' ? { x1: k - 0.08, x2: k + 0.08, z1: span[0], z2: span[1], y1: y0, y2: y0 + h } : { x1: span[0], x2: span[1], z1: k - 0.08, z2: k + 0.08, y1: y0, y2: y0 + h };
    const centre = axis === 'z' ? new THREE.Vector3(k, y0, (span[0] + span[1]) / 2) : new THREE.Vector3((span[0] + span[1]) / 2, y0, k);
    const d = { pivot, openAngle, t: 0, target: 0, collider: col, centre, kind, name, axis, into };
    col.door = d; colliders.push(col); doors.push(d);
  }
  function amphitheatre(cx, cz) {
    for (let i = 0; i < 4; i++) {
      const r0 = 6 + i * 2.2, r1 = r0 + 2.2, h = 0.42 * (i + 1);
      const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI, false); s.lineTo(-r0, 0); s.absarc(0, 0, r0, Math.PI, 0, true); s.lineTo(r1, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, M.concrete); m.position.set(cx, 0, cz); m.castShadow = true; m.receiveShadow = true; root.add(m);
    }
    colliders.push({ x1: cx - 14.8, x2: cx + 14.8, z1: cz - 14.8, z2: cz - 5.5, y1: 0, y2: 1.7 });
  }
  function palms(list) {
    const trunk = new THREE.CylinderGeometry(0.16, 0.24, 7, 7); trunk.translate(0, 3.5, 0);
    const fronds = [];
    for (let i = 0; i < 9; i++) { const f = new THREE.ConeGeometry(0.35, 3.2, 4, 1); f.translate(0, 1.6, 0); f.rotateX(1.15 + (i % 2) * 0.25); f.rotateY((i / 9) * Math.PI * 2); f.translate(0, 7, 0); fronds.push(f); }
    const crown = mergeGeometries(fronds);
    const mats = list.map(([x, z], i) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i), new THREE.Vector3(1, 0.9 + (i % 3) * 0.08, 1)));
    instanced(root, trunk, M.palm, mats, { cast: true }); instanced(root, crown, M.frond, mats, { cast: true });
    for (const [x, z] of list) colliders.push({ x1: x - 0.3, x2: x + 0.3, z1: z - 0.3, z2: z + 0.3, y1: 0, y2: 5 });
  }
  function addTrees(list) {
    const trunkG = new THREE.CylinderGeometry(0.14, 0.2, 2.6, 6); trunkG.translate(0, 1.3, 0);
    const crownG = mergeGeometries([new THREE.IcosahedronGeometry(1.8, 1).translate(0, 3.7, 0), new THREE.IcosahedronGeometry(1.3, 1).translate(0.9, 4.4, 0.4), new THREE.IcosahedronGeometry(1.2, 1).translate(-0.8, 4.2, -0.5)]);
    const mats = list.map(([x, z, s], i) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7), new THREE.Vector3(s, s * (0.9 + (i % 4) * 0.07), s)));
    instanced(root, trunkG, M.bark, mats, { cast: true }); instanced(root, crownG, M.foliage, mats, { cast: true });
    for (const [x, z] of list) colliders.push({ x1: x - 0.3, x2: x + 0.3, z1: z - 0.3, z2: z + 0.3, y1: 0, y2: 3 });
  }
  function courtFence(x1, z1, x2, z2) {
    const mat = std(0x3b5f45, { transparent: true, opacity: 0.35, depthWrite: false });
    for (const [a, b, c, d] of [[x1, z1, x2, z1], [x1, z2, x2, z2], [x1, z1, x1, z2], [x2, z1, x2, z2]]) {
      const m = box(Math.min(a, c) - 0.02, 0, Math.min(b, d) - 0.02, Math.max(a, c) + 0.02, 3.5, Math.max(b, d) + 0.02, mat, { cast: false }); m.renderOrder = 3;
    }
    for (let x = x1; x <= x2; x += 3) { box(x - 0.04, 0, z1 - 0.06, x + 0.04, 3.6, z1 - 0.03, M.frame, { cast: false }); box(x - 0.04, 0, z2 + 0.03, x + 0.04, 3.6, z2 + 0.06, M.frame, { cast: false }); }
    colliders.push({ x1, x2, z1: z1 - 0.1, z2: z1 + 0.1, y1: 0, y2: 3.5 }, { x1, x2, z1: z2 - 0.1, z2: z2 + 0.1, y1: 0, y2: 3.5 }, { x1: x1 - 0.1, x2: x1 + 0.1, z1, z2, y1: 0, y2: 3.5 }, { x1: x2 - 0.1, x2: x2 + 0.1, z1, z2, y1: 0, y2: 3.5 });
  }
  function hsBuilding(cx, cz, w, l, th, h, name, facade = '') {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = th; groups.hs.add(g);
    const floors = Math.max(1, Math.round(h / 4.3));
    const add = (geo, mat, y, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); };
    add(new THREE.BoxGeometry(w, h - 0.8, l), capMat(M.white, M.roof), (h - 0.8) / 2);
    for (let f = 0; f < floors; f++) add(new THREE.BoxGeometry(w + 0.1, 1.6, l + 0.1), M.glassDark, f * 4.3 + 2);
    add(new THREE.BoxGeometry(w + 0.25, 1.0, l + 0.25), capMat(M.blue, M.roof), h - 0.5);
    add(new THREE.BoxGeometry(w + 3, 0.35, Math.min(8, l * 0.2)), M.white, Math.min(h - 1.5, 4.4), l / 2 - 4);
    for (let i = 0; i < Math.max(2, Math.round(w * l / 900)); i++) { const u = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 4.5), M.hvac); u.position.set((i % 2 ? 1 : -1) * w * 0.2, h + 0.8, (i / 3 - 0.5) * l * 0.5); g.add(u); }
    if (facade) {
      const pw = l * 0.5, ph = pw * 640 / 2048 * 1.0;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, Math.min(h - 1.6, pw * 0.3125)), new THREE.MeshStandardMaterial({ map: honeycombTexture(facade), roughness: 0.6 }));
      m.position.set(-w / 2 - 0.2, Math.min(h - 1.6, pw * 0.3125) / 2 + 0.4, l * 0.2); m.rotation.y = -Math.PI / 2; g.add(m);
    }
    const c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th)), hx = (w * c + l * s) / 2, hz = (w * s + l * c) / 2;
    colliders.push({ x1: cx - hx, x2: cx + hx, z1: cz - hz, z2: cz + hz, y1: 0, y2: h });
    footprints.push({ x1: cx - hx, x2: cx + hx, z1: cz - hz, z2: cz + hz, kind: 'hs', label: name });
  }

  root.traverse((o) => { if (o.isMesh && (o.material === M.glass || o.material === M.glassIn)) o.renderOrder = o.material === M.glass ? 1 : 2; });
  return {
    root, groups, colliders, footprints, slabs2, yourCars, roomCentres, labels, doors, fence, ground, furniture, materials: M,
    stairs: [AB.stairS, AB.stairN],
    bounds: { x1: -200, x2: 200, z1: -500, z2: 200 },
  };
}

function pvTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g = cv.getContext('2d');
  g.fillStyle = '#1c2b47'; g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#3a4d6e'; g.lineWidth = 2;
  for (let x = 0; x <= 128; x += 21.3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); }
  for (let y = 0; y <= 64; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, 128, 20);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
