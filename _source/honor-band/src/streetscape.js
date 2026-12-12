import * as THREE from 'three';
import { mergeGeometries } from './details.js';

// ---------------------------------------------------------------------------
// Street furniture and signs. Placements marked (SV) were seen in Google
// Street View (Oct 2025); the rest is standard signage for a California school
// site (stop signs at lot exits, accessible-parking signs, visitor-registration
// signs at entrances, exit signs over doors).
// ---------------------------------------------------------------------------

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const FONT = '"Atkinson Hyperlegible", Arial, sans-serif';
function textLines(g, lines, x, y, size, color, weight = 700, lh = 1.12) {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { g.font = `${weight} ${size}px ${FONT}`; g.fillText(l, x, y + (i - (lines.length - 1) / 2) * size * lh); });
}

// ----- sign faces -----
const FACES = {
  stop: () => canvasTex(256, 256, (g, w) => {
    const oct = (r, fill) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(w / 2 + r * Math.cos(a), w / 2 + r * Math.sin(a)); } g.closePath(); g.fillStyle = fill; g.fill(); };
    oct(127, '#ffffff'); oct(119, '#c8102e'); textLines(g, ['STOP'], w / 2, w / 2 + 4, 84, '#ffffff', 700);
  }),
  accessible: () => canvasTex(192, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5aa6'; g.fillRect(8, 8, w - 16, 150);
    // International Symbol of Access, simplified
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.arc(90, 36, 11, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(86, 54); g.lineTo(82, 100); g.lineTo(122, 100); g.lineTo(134, 128); g.stroke();
    g.beginPath(); g.moveTo(84, 74); g.lineTo(112, 74); g.stroke();
    g.beginPath(); g.arc(80, 108, 30, Math.PI * 0.15, Math.PI * 1.55); g.stroke();
    textLines(g, ['RESERVED', 'PARKING'], w / 2, 196, 26, '#1f2a36');
    textLines(g, ['MINIMUM FINE $250'], w / 2, 240, 15, '#1f2a36');
  }),
  noMotor: () => canvasTex(192, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    textLines(g, ['NO', 'MOTOR', 'VEHICLES'], w / 2, h / 2, 38, '#111');
  }),
  visitors: () => canvasTex(384, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#2350d8'; g.fillRect(0, 0, w, 64);
    textLines(g, ['VISITORS'], w / 2, 34, 40, '#fff');
    textLines(g, ['All visitors must', 'register at the office', 'upon arrival'], w / 2, 150, 30, '#16202a', 700);
    textLines(g, ['Sanger Unified School District'], w / 2, 232, 18, '#55606b', 400);
  }),
  exit: () => canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); textLines(g, ['EXIT'], w / 2, h / 2 + 3, 70, '#2e9b4a', 700);
  }),
};

function flagTex(kind) {
  return canvasTex(384, 216, (g, w, h) => {
    if (kind === 'us') {
      for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b22234'; g.fillRect(0, (i * h) / 13, w, h / 13 + 1); }
      const cw = w * 0.4, ch = (h * 7) / 13; g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, cw, ch); g.fillStyle = '#fff';
      for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { g.beginPath(); g.arc((c + (r % 2 ? 1 : 0.5)) * (cw / 6), (r + 0.6) * (ch / 9.4), 3.2, 0, 7); g.fill(); }
    } else if (kind === 'ca') {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#b5121b'; g.fillRect(0, h * 0.84, w, h * 0.16);
      // star
      g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 9 : 22; g.lineTo(46 + r * Math.cos(a), 34 + r * Math.sin(a)); } g.fill();
      // bear, simplified silhouette
      g.fillStyle = '#5b3a1e'; g.beginPath(); g.ellipse(w / 2, h * 0.47, 82, 30, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(w / 2 - 82, h * 0.42, 20, 15, -0.3, 0, 7); g.fill();
      for (const dx of [-55, -25, 30, 62]) g.fillRect(w / 2 + dx, h * 0.5, 14, 34);
      g.fillStyle = '#5a8a3a'; g.fillRect(w / 2 - 110, h * 0.68, 220, 6);
      textLines(g, ['CALIFORNIA REPUBLIC'], w / 2, h * 0.77, 22, '#111');
    } else {
      g.fillStyle = '#2350d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4c430'; g.fillRect(0, h * 0.82, w, h * 0.18);
      textLines(g, ['SANGER WEST'], w / 2, h * 0.42, 52, '#fff', 800);
    }
  });
}

// honeycomb wall panel with lettering, as on the high school's Fowler-side building (SV)
export function honeycombTexture(text) {
  return canvasTex(2048, 640, (g, w, h) => {
    g.fillStyle = '#e9eef3'; g.fillRect(0, 0, w, h);
    const R = 46, dx = R * Math.sqrt(3), dy = R * 1.5;
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let row = -1; row * dy < h + R; row++) for (let col = -1; col * dx < w + dx; col++) {
      const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy, r = rnd();
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(cx + (R - 3) * Math.cos(a), cy + (R - 3) * Math.sin(a)); }
      g.closePath(); g.fillStyle = r < 0.35 ? '#2350d8' : r < 0.55 ? '#7fa1e8' : r < 0.62 ? '#14307e' : '#f7f9fb'; g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.88)'; g.fillRect(0, h * 0.7, w, h * 0.22);
    textLines(g, [text], w / 2, h * 0.81, 110, '#14307e', 800);
  });
}

export function buildStreetscape(campus) {
  const { root, colliders, materials: M } = campus;
  const group = new THREE.Group(); group.name = 'streetscape'; root.add(group);
  let seed = 4242; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  const metal = std(0x9aa3ab, { metalness: 0.6, roughness: 0.4 });
  const dark = std(0x3b4148, { metalness: 0.4, roughness: 0.5 });
  const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const block = (x, z, r = 0.25, h = 2.5) => colliders.push({ x1: x - r, x2: x + r, z1: z - r, z2: z + r, y1: 0, y2: h });

  // ----- signs on posts -----
  const postGeo = [];
  const signMats = {};
  const signMat = (k) => (signMats[k] ||= new THREE.MeshStandardMaterial({ map: FACES[k](), roughness: 0.55 }));
  const back = std(0xa9b0b6, { metalness: 0.5, roughness: 0.5 });
  function postSign(kind, x, z, rotY, { w = 0.6, h = 0.8, y = 2.1, post = true, octagon = false } = {}) {
    const mats = [back, back, back, back, signMat(kind), back];
    const geo = octagon ? new THREE.CylinderGeometry(w / 2 / Math.cos(Math.PI / 8), w / 2 / Math.cos(Math.PI / 8), 0.02, 8) : new THREE.BoxGeometry(w, h, 0.02);
    let m;
    if (octagon) {
      // octagon: a thin 8-sided disc for the edge plus the painted face in front
      const disc = new THREE.Mesh(geo, back); disc.rotation.set(Math.PI / 2, 0, Math.PI / 8);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshStandardMaterial({ map: signMat(kind).map, roughness: 0.55 }));
      face.position.z = 0.012; m = new THREE.Group(); m.add(disc, face);
      // cut the square texture down to the octagon
      face.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec2 q = abs(vMapUv - 0.5); if (max(q.x, q.y) > 0.495 || q.x + q.y > 0.71) discard;'); };
    } else m = new THREE.Mesh(geo, mats);
    m.position.set(x, y + h / 2, z); m.rotation.y = rotY; m.castShadow = true; group.add(m);
    if (post) { postGeo.push(new THREE.CylinderGeometry(0.035, 0.035, y + h - 0.05, 8).translate(x, (y + h - 0.05) / 2, z - 0.03 * Math.cos(rotY))); block(x, z, 0.12, 3); }
    return m;
  }
  // stop signs at the lot exits (standard)
  postSign('stop', -116.0, 41.0, -Math.PI / 2, { w: 0.76, h: 0.76, octagon: true });   // curved drive onto Fowler
  postSign('stop', -107.6, -8.4, -Math.PI / 2, { w: 0.76, h: 0.76, octagon: true });   // Fowler lot drive
  postSign('stop', 160.4, 146.6, 0, { w: 0.76, h: 0.76, octagon: true });             // east service road onto Jensen
  // NO MOTOR VEHICLES at the walkway beside the east service road (SV)
  postSign('noMotor', 158.6, 148.2, 0, { w: 0.46, h: 0.62, y: 1.5 });
  // accessible-parking signs at the head of each blue stall (standard)
  for (const zc of [91.6, 112.0]) for (let i = 0; i < 3; i++) postSign('accessible', -100.2 + i * 2.75, zc, Math.PI, { w: 0.46, h: 0.62, y: 1.6 });
  // visitor registration signs at the campus entrances (required at California school entrances)
  postSign('visitors', 3.2, 75.12, 0, { w: 0.9, h: 0.6, y: 0.75, post: false });
  postSign('visitors', 16.8, 75.12, 0, { w: 0.9, h: 0.6, y: 0.75, post: false });
  postSign('visitors', -84.38, -79.2, -Math.PI / 2, { w: 0.9, h: 0.6, y: 0.75, post: false });
  if (postGeo.length) add(mergeGeometries(postGeo), metal);

  // EXIT signs over the A-Building entrances, inside (standard)
  const exitMat = new THREE.MeshBasicMaterial({ map: FACES.exit() });
  const exitSign = (x, y, z, rotY) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.05), [back, back, back, back, exitMat, back]); m.position.set(x, y, z); m.rotation.y = rotY; campus.groups.aShell.add(m); };
  exitSign(-31.0, 2.75, 18, -Math.PI / 2);     // over the east doors, facing in
  exitSign(-65.6, 2.75, -26, Math.PI / 2);     // over the west doors, facing in

  // ----- street lights along Jensen and Fowler (SV: tall single-arm LED heads) -----
  const lights = [];
  for (let x = -100; x <= 150; x += 42) lights.push([x, 146.3, -Math.PI / 2]);          // arm reaches south over Jensen
  for (let z = -440; z <= 130; z += 42) if (Math.abs(z - 46) > 9 && Math.abs(z + 3) > 8 && Math.abs(z - 92) > 6) lights.push([-116.9, z, Math.PI]);                // arm reaches west over Fowler
  const pole = new THREE.CylinderGeometry(0.09, 0.15, 10, 10).translate(0, 5, 0);
  const arm = new THREE.CylinderGeometry(0.06, 0.07, 2.6, 8).rotateZ(Math.PI / 2 - 0.12).translate(1.25, 10.1, 0);
  const head = new THREE.BoxGeometry(0.75, 0.14, 0.34).translate(2.55, 10.25, 0);
  const lens = new THREE.BoxGeometry(0.62, 0.02, 0.26).translate(2.55, 10.17, 0);
  const base = new THREE.CylinderGeometry(0.3, 0.34, 0.5, 10).translate(0, 0.25, 0);
  const lm = lights.map(([x, z, r]) => new THREE.Matrix4().makeRotationY(r).setPosition(x, 0, z));
  const inst = (geo, mat, cast = true) => { const im = new THREE.InstancedMesh(geo, mat, lm.length); lm.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = cast; im.receiveShadow = true; group.add(im); return im; };
  inst(pole, metal); inst(arm, metal); inst(head, dark); inst(lens, new THREE.MeshBasicMaterial({ color: 0xeef3ff }), false); inst(base, M.concrete || metal);
  for (const [x, z] of lights) block(x, z, 0.3, 10);

  // ----- landscaped frontage strips: shrubs and young trees (SV) -----
  const shrubPts = [], treePts = [];
  for (let x = -108; x < 158; x += 2.2 + rnd() * 2.4) {                       // Jensen strip, z 136.5 to 146
    if (rnd() < 0.72) shrubPts.push([x, 137.5 + rnd() * 8, 0.5 + rnd() * 0.8]);
  }
  for (let x = -96; x < 150; x += 12 + rnd() * 6) treePts.push([x, 140 + rnd() * 3]);
  for (let z = -470; z < 140; z += 2.4 + rnd() * 2.8) {                       // Fowler strip, x -116 to -108
    if ((z > 38 && z < 54) || (z > -10 && z < 4) || (z > 86 && z < 98)) continue;
    if (rnd() < 0.6) shrubPts.push([-115 + rnd() * 6.5, z, 0.45 + rnd() * 0.7]);
  }
  for (let z = -460; z < 135; z += 14 + rnd() * 6) { if ((z > 36 && z < 56) || (z > -12 && z < 6) || (z > 84 && z < 100)) continue; treePts.push([-111.5 + rnd() * 2, z]); }
  const shrubGeo = new THREE.IcosahedronGeometry(1, 1); shrubGeo.scale(1, 0.62, 1); shrubGeo.translate(0, 0.45, 0);
  const shrubs = new THREE.InstancedMesh(shrubGeo, std(0xffffff, { roughness: 0.9, flatShading: true }), shrubPts.length);
  const greens = [0x5f7d3a, 0x6f8a45, 0x4d6b34, 0x8a8f52, 0x7a6f4a];
  shrubPts.forEach(([x, z, s], i) => {
    shrubs.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), new THREE.Vector3(s * (0.9 + rnd() * 0.5), s, s * (0.9 + rnd() * 0.5))));
    shrubs.setColorAt(i, new THREE.Color(greens[i % greens.length]));
  });
  shrubs.receiveShadow = true; group.add(shrubs);
  // young street trees: slim trunk, two canopy blobs
  const trunk = new THREE.CylinderGeometry(0.07, 0.1, 2.6, 6).translate(0, 1.3, 0);
  const crown = mergeGeometries([new THREE.IcosahedronGeometry(1.25, 1).scale(1, 1.15, 1).translate(0, 3.4, 0), new THREE.IcosahedronGeometry(0.9, 1).translate(0.45, 4.3, 0.2)]);
  const tm = treePts.map(([x, z]) => { const s = 0.85 + rnd() * 0.4; return new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), new THREE.Vector3(s, s, s)); });
  const tTr = new THREE.InstancedMesh(trunk, std(0x6b5640), tm.length), tCr = new THREE.InstancedMesh(crown, std(0xffffff, { roughness: 0.85, flatShading: true }), tm.length);
  tm.forEach((m, i) => { tTr.setMatrixAt(i, m); tCr.setMatrixAt(i, m); tCr.setColorAt(i, new THREE.Color([0x6d8f3e, 0x7f9a48, 0x5d7f36][i % 3])); });
  tCr.castShadow = true; group.add(tTr, tCr);
  for (const [x, z] of treePts) block(x, z, 0.2, 3);

  // ----- fire hydrants (SV near the east canopy; others along Fowler) -----
  const red = std(0xc8202a, { roughness: 0.45 });
  const hyd = mergeGeometries([
    new THREE.CylinderGeometry(0.13, 0.15, 0.7, 12).translate(0, 0.35, 0), new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.7, 0),
    new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8).rotateZ(Math.PI / 2).translate(0, 0.5, 0), new THREE.CylinderGeometry(0.075, 0.075, 0.12, 8).rotateX(Math.PI / 2).translate(0, 0.48, 0.13),
    new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12).translate(0, 0.03, 0),
  ]);
  for (const [x, z] of [[157.2, 139.5], [-115.2, 30], [-115.2, -140], [-115.2, -330]]) { const m = add(hyd.clone(), red); m.position.set(x, 0, z); block(x, z, 0.25, 1); }

  // ----- east entrance utilities (SV): switchgear cabinets, block building, chain-link -----
  const cab = std(0xe8eaea, { roughness: 0.5, metalness: 0.2 });
  for (let i = 0; i < 3; i++) { const m = add(new THREE.BoxGeometry(1.4, 1.9, 0.9), cab); m.position.set(149.5 + i * 1.6, 0.95, 137.4); block(149.5 + i * 1.6, 137.4, 0.8, 2); }
  const bandTex = canvasTex(256, 256, (g, w, h) => {
    const rows = 17; for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) {
      const y = (r * h) / rows, x = ((c + (r % 2) * 0.5) * w) / 4, lower = r >= rows - 4;
      g.fillStyle = lower ? `hsl(25,${22 + (r * c) % 5}%,${30 + ((r * 7 + c * 3) % 6)}%)` : `hsl(33,${20 + (r + c) % 4}%,${63 + ((r * 5 + c) % 6)}%)`;
      g.fillRect(x - w / 4, y, w / 4 - 3, h / rows - 3); g.fillRect(x, y, w / 4 - 3, h / rows - 3);
    }
  });
  // 8-inch block courses: one texture tile = 4 blocks (1.6 m) wide by the full 17-course wall
  const blockMat = (len) => { const t = bandTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 1.6, 1); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); };
  const roofM = std(0x8a8580);
  const ub = add(new THREE.BoxGeometry(9, 3.4, 18), [blockMat(18), blockMat(18), roofM, roofM, blockMat(9), blockMat(9)]);
  ub.position.set(183.5, 1.7, 130); colliders.push({ x1: 179, x2: 188, z1: 121, z2: 139, y1: 0, y2: 3.4 });
  // chain-link along the east side of the service road
  const chain = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#b9c0c5'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.closePath(); g.stroke(); });
  chain.wrapS = chain.wrapT = THREE.RepeatWrapping; chain.repeat.set(95 / 0.12, 1.8 / 0.12); chain.colorSpace = THREE.SRGBColorSpace;
  const mesh = add(new THREE.PlaneGeometry(95, 1.8), new THREE.MeshStandardMaterial({ map: chain, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.5 }), false);
  mesh.position.set(178, 0.9, 72.5); mesh.rotation.y = Math.PI / 2;
  const cposts = []; for (let z = 25; z <= 120; z += 3) cposts.push(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6).translate(178, 0.95, z));
  cposts.push(new THREE.CylinderGeometry(0.02, 0.02, 95, 6).rotateX(Math.PI / 2).translate(178, 1.82, 72.5));
  add(mergeGeometries(cposts), metal);
  colliders.push({ x1: 177.9, x2: 178.1, z1: 25, z2: 120, y1: 0, y2: 1.9 });

  // ----- flagpoles in front of Sanger West High (SV: three poles) -----
  const flags = [['ca', -81, -236, 9.5], ['us', -81, -231, 11.5], ['school', -81, -226, 9.5]];
  for (const [kind, x, z, h] of flags) {
    add(new THREE.CylinderGeometry(0.06, 0.11, h, 10).translate(x, h / 2, z), metal);
    add(new THREE.SphereGeometry(0.12, 10, 8).translate(x, h + 0.08, z), std(0xd6b04a, { metalness: 0.8, roughness: 0.3 }));
    const fg = new THREE.PlaneGeometry(2.4, 1.35, 12, 1);
    const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 1.2) / 2.4; p.setZ(i, Math.sin(u * 5.5) * 0.12 * u); }
    fg.computeVertexNormals(); fg.translate(1.2 + 0.06, 0, 0);
    const f = add(fg, new THREE.MeshStandardMaterial({ map: flagTex(kind), side: THREE.DoubleSide, roughness: 0.8 }));
    f.position.set(x, h - 0.75, z); f.rotation.y = 0.5;
    block(x, z, 0.2, h);
  }
  add(new THREE.CylinderGeometry(4.2, 4.2, 0.12, 24).translate(-81, 0.06, -231), M.concrete || std(0xcfcac2), false);

  // ----- yellow tactile warning pads at curb ramps (SV) -----
  const dome = std(0xe9b22b, { roughness: 0.7 });
  for (const [x, z, w, d] of [[9.9, 76.8, 2.2, 0.6], [9.9, 85.9, 2.2, 0.6], [160.2, 148.9, 1.6, 0.9], [-108, 45.5, 0.7, 2.2]]) {
    const m = add(new THREE.BoxGeometry(w, 0.025, d), dome, false); m.position.set(x, 0.02, z);
  }

  return { group };
}
