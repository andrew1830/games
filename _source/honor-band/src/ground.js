import * as THREE from 'three';

// The whole ground (roads, driveways, parking striping, lawns, courts, fields) is painted
// into two canvas textures instead of stacked 3D layers. One surface means no z-fighting.
// Coordinates are local metres (+x east, +z south). Traced from current satellite imagery.

export const LOT = {
  aisleN: [76.5, 86.3], row1: [86.3, 97.3], aisleM: [97.3, 106.6], row2: [106.6, 117.9], aisleS: [117.9, 134],
  blocks: [[-101.6, -5.9], [9.8, 73], [81.6, 144.4]],
  x1: -111, x2: 176,
};
export const FOWLER_LOT = { x1: -106.5, x2: -88, stallW: [-106.5, -101], aisle: [-101, -93.5], stallE: [-93.5, -88], z1: -480, z2: -18 };
export const SOUTH_GATE = [5, 15];
export const FENCE_Z = 75;
export const FOWLER_FENCE_X = -84.5;
export const FOWLER_GATE = [-78, -71];
export const FENCE_RUNS = [
  { axis: 'x', k: 75, a1: -58, a2: 160, gaps: [[5, 15]], inward: -1 },
  { axis: 'z', k: -58, a1: 51, a2: 75, gaps: [], inward: 1 },
  { axis: 'z', k: -84.5, a1: -160, a2: 40, gaps: [[-78, -71]], inward: 1 },
  { axis: 'x', k: 40, a1: -84.5, a2: -69.5, gaps: [], inward: -1 },
];

const COL = {
  dirt: '#b8ab84', dirt2: '#a99c76', lawn: '#7f9a55', lawn2: '#8aa45c', turf: '#6f9a4a', asphalt: '#3f454c', asphalt2: '#4a5058',
  concrete: '#cfccc5', concrete2: '#bfbab1', paint: '#f2f2ee', yellow: '#e8c34a', red: '#b8433a', court: '#2f5c9e', courtSur: '#4d7c55',
  roof: '#9aa0a6', infield: '#b5764a', shrub: '#5c7a43', orchard: '#3f5e34', water: '#43a9d8', blacktop: '#4b5157',
};

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

function painter(ctx) {
  const P = {
    fill(c) { ctx.fillStyle = c; return P; },
    rect(x1, z1, x2, z2, c) { if (c) ctx.fillStyle = c; ctx.fillRect(Math.min(x1, x2), Math.min(z1, z2), Math.abs(x2 - x1), Math.abs(z2 - z1)); return P; },
    poly(pts, c) { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.closePath(); ctx.fill(); return P; },
    line(pts, w, c, dash, cap = 'butt') { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = cap; ctx.lineJoin = 'round'; ctx.setLineDash(dash || []); ctx.beginPath(); pts.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.stroke(); ctx.setLineDash([]); return P; },
    curve(pts, w, c, dash) { // smooth through points (quadratic midpoints)
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(...pts[0]);
      for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, mz = (pts[i][1] + pts[i + 1][1]) / 2; ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, mz); }
      ctx.lineTo(...pts[pts.length - 1]); ctx.stroke(); ctx.setLineDash([]); return P;
    },
    circle(x, z, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2); ctx.fill(); return P; },
    ring(x, z, r, w, c, a0 = 0, a1 = Math.PI * 2) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, z, r, a0, a1); ctx.stroke(); return P; },
    noise(x1, z1, x2, z2, c, n, s, seed = 1) { const r = rng(seed); ctx.fillStyle = c; for (let i = 0; i < n; i++) ctx.fillRect(x1 + r() * (x2 - x1), z1 + r() * (z2 - z1), s, s); return P; },
    text(t, x, z, size, c, rot = 0) { ctx.save(); ctx.translate(x, z); ctx.rotate(rot); ctx.fillStyle = c; ctx.font = `700 ${size}px Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, 0, 0); ctx.restore(); return P; },
  };
  return P;
}

function paintAll(ctx, detail) {
  const P = painter(ctx);
  // ---- base land ----
  P.rect(-700, -800, 700, 500, COL.dirt).noise(-700, -800, 700, 500, COL.dirt2, detail ? 9000 : 4000, 2.2, 3);
  // orchard + vineyard south of Jensen
  for (let z = 186; z < 480; z += 5.5) for (let x = -145; x < 40; x += 5.5) P.circle(x, z, 2.1, COL.orchard);
  for (let z = 186; z < 480; z += 3) P.line([[45, z], [400, z]], 0.9, '#8d8a5c');
  // homes west of Fowler (north)
  const r = rng(11);
  for (let z = -620; z < -150; z += 24) {
    P.rect(-300, z, -146, z + 9, COL.asphalt2);
    for (let x = -296; x < -150; x += 14) { P.rect(x, z + 10, x + 11, z + 22, r() > 0.5 ? '#8b8f93' : '#a39484'); P.rect(x + 1, z + 22, x + 10, z + 23.5, COL.lawn2); }
  }
  P.rect(-145, -620, -140, -150, '#c9c4b9'); // sound wall
  // ---- streets ----
  // Fowler Ave
  P.rect(-140, -800, -117.5, 500, COL.concrete);
  P.rect(-138, -800, -117.5, 500, COL.asphalt);
  P.rect(-129.5, -800, -127.5, 500, COL.lawn).rect(-129.5, -800, -127.5, 500, COL.lawn);
  for (const [z1, z2] of [[38, 54], [-11, 4], [145, 185]]) P.rect(-129.6, z1, -127.4, z2, COL.asphalt); // median openings / turn pockets
  P.line([[-133.8, -800], [-133.8, 500]], 0.15, COL.paint, [3, 9]);
  P.line([[-122.6, -800], [-122.6, 500]], 0.15, COL.paint, [3, 9]);
  P.line([[-119.3, -800], [-119.3, 500]], 0.15, COL.paint);
  P.line([[-129.7, -800], [-129.7, 500]], 0.15, COL.yellow).line([[-127.3, -800], [-127.3, 500]], 0.15, COL.yellow);
  P.rect(-117.5, -800, -115.5, 500, COL.concrete); // east sidewalk
  // Jensen Ave
  P.rect(-700, 150.5, 700, 153, COL.concrete);
  P.rect(-700, 153, 700, 181, COL.asphalt);
  P.rect(-700, 166, 700, 168, COL.lawn);
  for (const [x1, x2] of [[-150, -105], [158, 180]]) P.rect(x1, 165.9, x2, 168.1, COL.asphalt);
  P.line([[-700, 160.3], [700, 160.3]], 0.15, COL.paint, [3, 9]).line([[-700, 155.2], [700, 155.2]], 0.15, COL.paint);
  P.line([[-700, 174.4], [700, 174.4]], 0.15, COL.paint, [3, 9]).line([[-700, 179], [700, 179]], 0.15, COL.paint);
  P.line([[-700, 165.8], [700, 165.8]], 0.15, COL.yellow).line([[-700, 168.2], [700, 168.2]], 0.15, COL.yellow);
  P.rect(-700, 181, 700, 183.5, COL.concrete);
  // intersection
  P.rect(-138, 150.5, -117.5, 183.5, COL.asphalt);
  for (let i = 0; i < 9; i++) { P.rect(-137 + i * 2.2, 147, -136 + i * 2.2, 150.3, COL.paint); P.rect(-137 + i * 2.2, 183.8, -136 + i * 2.2, 187, COL.paint); }
  for (let i = 0; i < 13; i++) { P.rect(-142, 154 + i * 2.2, -138.5, 155 + i * 2.2, COL.paint); P.rect(-117, 154 + i * 2.2, -113.5, 155 + i * 2.2, COL.paint); }
  P.rect(-115.5, 150.5, -113, 153, COL.concrete);

  // ---- campus grounds (default lawn inside the fence, concrete hardscape on top) ----
  P.rect(FOWLER_FENCE_X, -480, 182, FENCE_Z, COL.lawn).noise(FOWLER_FENCE_X, -480, 182, FENCE_Z, COL.lawn2, detail ? 6000 : 2500, 1.4, 7);
  // big open dirt / future-phase area north of the JFK campus
  P.rect(-20, -280, 160, -150, COL.dirt).noise(-20, -280, 160, -150, COL.dirt2, 1200, 2, 9);
  // landscape strip along Fowler lot
  P.rect(FOWLER_LOT.x2, FOWLER_LOT.z1, FOWLER_FENCE_X, FOWLER_LOT.z2 + 10, COL.lawn2);
  // perimeter walk around A-Building
  P.poly([[-67.5, -88.5], [-27, -88.5], [-27, 27.5], [-14, 27.5], [-14, 54.5], [-73, 54.5], [-73, 22], [-70, 22], [-70, -36], [-67.5, -36]], COL.concrete);
  // walk along Fowler side, west entrance apron + Fowler gate path
  P.rect(-79, -82, -73, 20, COL.concrete).rect(-84.5, -77, -72, -71.5, COL.concrete).rect(-73, -29, -66, -23, COL.concrete);
  // patio east of A-Building (tables)
  P.rect(-30.6, -56, -16, 24.5, COL.concrete2);
  // south plaza with palms and semicircle seating
  P.poly([[-27, 10], [38, 10], [38, FENCE_Z], [-14, FENCE_Z], [-14, 54.5], [-27, 54.5]], COL.concrete);
  for (let i = 0; i < 4; i++) P.ring(10, 73, 6 + i * 2.2, 0.35, COL.concrete2, Math.PI, Math.PI * 2); // decorative paving bands
  for (const [x, z] of PLAZA_PALMS) P.circle(x, z, 1.4, COL.shrub);
  P.rect(-6, 28, 4, 36, COL.lawn2).rect(20, 24, 32, 32, COL.lawn2).rect(18, 44, 30, 52, COL.lawn2);
  // quad + diagonals
  P.rect(-27, -50, 38, -6, COL.concrete);
  P.rect(-12.8, -42.8, 28, -13, COL.lawn).noise(-12.8, -42.8, 28, -13, COL.lawn2, 300, 1.2, 4);
  for (const pts of [[[-12.8, -42.8], [-30, -55]], [[28, -42.8], [40, -53]], [[-12.8, -13], [-27, 0]], [[28, -13], [38.5, -4]], [[7.6, -42.8], [7.6, -53]]]) P.line(pts, 3.2, COL.concrete);
  P.rect(-27, -6, 38, 10, COL.concrete);
  // MPR apron / canopy walk, walks around gym
  P.rect(-18, -53.7, 62, -44, COL.concrete);
  P.rect(30, -12, 38.5, 66, COL.concrete).rect(38.5, 63.3, 80, 66, COL.concrete).rect(77.5, -12, 82, 66, COL.concrete);
  // basketball hard courts
  P.rect(87, -90, 156.7, -30, COL.blacktop);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const x1 = 89 + i * 17, z1 = -88 + j * 29.5;
    P.line([[x1, z1], [x1 + 15, z1], [x1 + 15, z1 + 28], [x1, z1 + 28], [x1, z1]], 0.12, COL.paint).line([[x1, z1 + 14], [x1 + 15, z1 + 14]], 0.12, COL.paint).ring(x1 + 7.5, z1 + 14, 1.8, 0.12, COL.paint).ring(x1 + 7.5, z1 + 1.6, 6.5, 0.12, COL.paint, 0, Math.PI).ring(x1 + 7.5, z1 + 26.4, 6.5, 0.12, COL.paint, Math.PI, Math.PI * 2);
  }
  // tennis courts
  P.rect(95.7, -9.8, 153.8, 61.7, COL.courtSur);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x1 = 99 + i * 18.5, z1 = -6.5 + j * 35.5;
    P.rect(x1, z1, x1 + 11, z1 + 24, COL.court).line([[x1, z1], [x1 + 11, z1], [x1 + 11, z1 + 24], [x1, z1 + 24], [x1, z1]], 0.1, COL.paint).line([[x1, z1 + 12], [x1 + 11, z1 + 12]], 0.15, COL.paint).line([[x1 + 5.5, z1 + 5.5], [x1 + 5.5, z1 + 18.5]], 0.1, COL.paint).line([[x1 + 1.4, z1], [x1 + 1.4, z1 + 24]], 0.1, COL.paint).line([[x1 + 9.6, z1], [x1 + 9.6, z1 + 24]], 0.1, COL.paint);
  }
  // central plant + chiller yard
  P.rect(100, -130, 160, -95, COL.concrete);
  // north service road and its parking
  P.rect(40, -140, 182, -131, COL.asphalt).rect(40, -170, 52, -131, COL.asphalt);
  P.rect(98, -158, 158, -141, COL.asphalt);
  for (let x = 99; x < 158; x += 2.75) P.line([[x, -158], [x, -152.5]], 0.12, COL.paint).line([[x, -146.5], [x, -141]], 0.12, COL.paint);
  // east service road (main lot entrance from Jensen)
  P.rect(162, -140, 176, 153, COL.asphalt);
  P.line([[169, -138], [169, 150]], 0.15, COL.yellow, [4, 6]);
  P.rect(176, -140, 178.5, 150.5, COL.concrete);
  P.rect(160.5, 150.5, 177.5, 153, COL.asphalt); // driveway apron across the sidewalk
  P.text('ENTER', 165.5, 146, 1.6, COL.paint, Math.PI);

  // ---- Jensen Ave lot ----
  P.rect(LOT.x1, LOT.aisleN[0], LOT.x2, LOT.aisleS[1], COL.asphalt).noise(LOT.x1, LOT.aisleN[0], LOT.x2, LOT.aisleS[1], COL.asphalt2, detail ? 5000 : 2000, 0.8, 5);
  P.rect(LOT.x1, LOT.aisleS[1], 176, 150.5, COL.lawn2).noise(LOT.x1, LOT.aisleS[1], 175, 146.6, COL.lawn, detail ? 2600 : 1200, 0.7, 12); // real shrubs are 3D now
  P.rect(LOT.x1, 147.5, 176, 150.5, COL.concrete); // sidewalk
  for (const [z1, z2] of [LOT.row1, LOT.row2]) {
    const mid = (z1 + z2) / 2;
    for (const [x1, x2] of LOT.blocks) {
      for (let x = x1; x <= x2 + 0.01; x += 2.75) P.line([[x, z1 + 0.3], [x, z2 - 0.3]], 0.12, COL.paint);
      P.line([[x1, mid], [x2, mid]], 0.12, COL.paint);
      // accessible stalls at the west end of each block
      if (x1 < 0) { P.rect(x1, z1 + 0.3, x1 + 8.25, mid, '#2b5fb8'); for (let i = 0; i < 3; i++) P.circle(x1 + 1.375 + i * 2.75, (z1 + mid) / 2, 0.6, COL.paint); }
    }
  }
  // landscape islands between blocks
  P.rect(-3.5, LOT.row1[0], 7.5, LOT.row2[1], COL.lawn2).rect(74.5, LOT.row1[0], 80, LOT.row2[1], COL.lawn2);
  // small N-S canopy lot at the east end
  P.rect(146, 102.6, 160, 134, COL.asphalt);
  for (let z = 103; z < 134; z += 2.75) P.line([[146.3, z], [151.5, z]], 0.12, COL.paint);
  // aisle arrows
  for (const z of [81.5, 102, 126]) for (let x = -90; x < 160; x += 36) arrow(P, x, z, z === 81.5 ? 1 : -1);
  P.text('BUSES', -60, 79, 1.5, COL.yellow); P.rect(-95, 76.7, -30, 77, COL.yellow);
  // crosswalk from lot to the south gate
  for (let i = 0; i < 5; i++) P.rect(SOUTH_GATE[0] + 0.4 + i * 2, LOT.aisleN[0], SOUTH_GATE[0] + 1.4 + i * 2, LOT.aisleN[1], COL.paint);
  P.rect(LOT.x1, FENCE_Z, 160, LOT.aisleN[0], COL.concrete); // walk along fence
  // curved driveway from Fowler into the lot's north lane
  const F2 = [[-118, 46], [-105, 46], [-93, 49.5], [-81, 57], [-71, 69], [-62, 79], [-48, 81.5]];
  P.curve(F2, 8.4, COL.concrete); P.curve(F2, 7.6, COL.asphalt); P.curve(F2, 0.15, COL.yellow, [3, 4]);
  P.text('ENTER', -110, 44.3, 1.5, COL.paint, -Math.PI / 2);
  // ---- Fowler lot ----
  const FL = FOWLER_LOT;
  P.rect(FL.x1, FL.z1, FL.x2, FL.z2, COL.asphalt).noise(FL.x1, FL.z1, FL.x2, FL.z2, COL.asphalt2, 1500, 0.8, 6);
  for (let z = FL.z1; z < FL.z2 - 2; z += 2.75) { P.line([[FL.stallW[0], z], [FL.stallW[1], z]], 0.12, COL.paint); P.line([[FL.stallE[0], z], [FL.stallE[1], z]], 0.12, COL.paint); }
  for (let z = FL.z1 + 30; z < FL.z2 - 10; z += 44) { P.rect(FL.stallW[0], z, FL.stallW[1], z + 4, COL.lawn2); P.rect(FL.stallE[0], z, FL.stallE[1], z + 4, COL.lawn2); }
  for (let z = -440; z < -30; z += 40) arrow(P, (FL.aisle[0] + FL.aisle[1]) / 2, z, 1, true);
  // driveway from Fowler into the south end of the Fowler lot
  const F1 = [[-118, -3], [-108, -3.5], [-100, -8], [-97.2, -15], [-97.2, -22]];
  P.curve(F1, 7.8, COL.concrete); P.curve(F1, 7, COL.asphalt);
  P.text('ENTER', -111, -5.2, 1.5, COL.paint, -Math.PI / 2);
  // sidewalk gate path from Fowler lot to the campus gate
  for (let i = 0; i < 4; i++) P.rect(FL.x2, FOWLER_GATE[0] + 0.6 + i * 1.8, FOWLER_FENCE_X, FOWLER_GATE[0] + 1.4 + i * 1.8, COL.paint);

  // ---- Sanger West HS (north) hardscape ----
  P.rect(-80, -480, 90, -200, COL.lawn2);
  P.poly(rotRect(-51.7, -323.3, 55, 121, 0.153), COL.concrete);
  P.poly(rotRect(10, -238, 98, 66, 0.2), COL.concrete);
  P.circle(-1.6, -304, 9, COL.concrete).circle(-1.6, -304, 4, COL.shrub);
  P.rect(62, -260, 106, -184, COL.concrete).rect(70.8, -248, 99, -188, COL.water);
  for (let x = 72.5; x < 99; x += 2.5) P.line([[x, -247], [x, -189]], 0.12, '#e6f4fb');
  P.rect(96, -483, 156, -361, COL.courtSur);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) P.rect(99 + i * 19.5, -480 + j * 30, 110 + i * 19.5, -456 + j * 30, COL.court);
  // athletic fields east of the service road
  P.rect(180, -520, 420, 150, COL.turf).noise(180, -520, 420, 150, '#7aa755', 2500, 1.6, 8);
  for (const [x, z] of [[205, -430], [205, -335], [205, -150], [205, -55], [215, 55]]) {
    ctx.save(); ctx.translate(x, z); ctx.rotate(Math.PI * 0.75);
    P.fill(COL.infield); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 30, -Math.PI / 4, Math.PI / 4); ctx.closePath(); ctx.fill();
    P.fill(COL.turf); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 20, -Math.PI / 4.6, Math.PI / 4.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function arrow(P, x, z, dir, vertical) {
  const s = 1.2;
  if (vertical) P.poly([[x, z - 2 * dir * s], [x + 0.9 * s, z], [x + 0.3 * s, z], [x + 0.3 * s, z + 2 * dir * s], [x - 0.3 * s, z + 2 * dir * s], [x - 0.3 * s, z], [x - 0.9 * s, z]], '#e9e9e4');
  else P.poly([[x + 2 * dir * s, z], [x, z - 0.9 * s], [x, z - 0.3 * s], [x - 2 * dir * s, z - 0.3 * s], [x - 2 * dir * s, z + 0.3 * s], [x, z + 0.3 * s], [x, z + 0.9 * s]], '#e9e9e4');
}

export function rotRect(cx, cz, w, l, th) {
  const c = Math.cos(th), s = Math.sin(th);
  return [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]].map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]);
}

export const PLAZA_PALMS = [
  [-8, 18], [0, 18], [8, 18], [16, 18], [24, 18], [32, 18],
  [-20, 32], [-12, 30], [14, 38], [24, 40], [32, 40],
  [-20, 46], [-12, 48], [22, 58], [30, 58], [-4, 58], [-12, 64],
];

function makeTexture(region, size, detail, anisotropy) {
  const cv = document.createElement('canvas'); cv.width = size[0]; cv.height = size[1];
  const ctx = cv.getContext('2d');
  const sx = size[0] / (region.x2 - region.x1), sz = size[1] / (region.z2 - region.z1);
  ctx.setTransform(sx, 0, 0, sz, -region.x1 * sx, -region.z1 * sz);
  paintAll(ctx, detail);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

export function buildGround(scene, renderer) {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const outer = { x1: -700, x2: 700, z1: -800, z2: 500 };
  const core = { x1: -150, x2: 200, z1: -175, z2: 190 };
  const small = matchMedia('(pointer: coarse)').matches;
  const tOuter = makeTexture(outer, [2048, 1902], false, aniso);
  const max = Math.min(4096, renderer.capabilities.maxTextureSize);
  const tCore = makeTexture(core, small ? [2048, 2048] : [max, max], true, aniso);
  const mk = (r, tex, y, offset) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r.x2 - r.x1, r.z2 - r.z1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, polygonOffset: !!offset, polygonOffsetFactor: offset || 0, polygonOffsetUnits: offset || 0 }));
    m.rotation.x = -Math.PI / 2; m.position.set((r.x1 + r.x2) / 2, y, (r.z1 + r.z2) / 2); m.receiveShadow = true; scene.add(m); return m;
  };
  const mOuter = mk(outer, tOuter, -0.05, 0);
  const mCore = mk(core, tCore, 0, -2);
  return { outer: mOuter, core: mCore, coreRect: core, outerRect: outer };
}
