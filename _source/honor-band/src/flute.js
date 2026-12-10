import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ---------------------------------------------------------------------------
// First-person flute: hands, arms and a concert flute drawn in their own pass
// on top of the world, so they never clip into walls. Two poses: carrying it
// in the right hand while walking, and raised to play.
// Flute frame: +x runs crown -> foot, +y is the key side, +z faces the player.
// Hand frame: wrist at the origin, fingers point -z, back of the hand +y.
// ---------------------------------------------------------------------------

const KEY_Y = 0.0125;                       // top of the key cups
const L_KEYS = [0.262, 0.292, 0.322];       // left index, middle, ring
const R_KEYS = [0.412, 0.442, 0.472];       // right index, middle, ring
const SKIN = 0xc98f6b, SLEEVE = 0x2350d8;

// The notes on the pads: a concert B-flat major scale, the usual band warm-up.
export const NOTES = [
  { name: 'B♭', midi: 70, f: [1, 1, 1, 1, 0, 0] },
  { name: 'C', midi: 72, f: [1, 0, 0, 0, 0, 0] },
  { name: 'D', midi: 74, f: [0, 1, 1, 1, 1, 1] },
  { name: 'E♭', midi: 75, f: [1, 1, 1, 1, 1, 1] },
  { name: 'F', midi: 77, f: [1, 1, 1, 1, 0, 0] },
  { name: 'G', midi: 79, f: [1, 1, 1, 0, 0, 0] },
  { name: 'A', midi: 81, f: [1, 1, 0, 0, 0, 0] },
  { name: 'B♭', midi: 82, f: [1, 0, 0, 1, 0, 0] },
];
export const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

const basis = (x, y) => {
  const X = x.clone().normalize();
  const Y = y.clone().sub(X.clone().multiplyScalar(y.dot(X))).normalize();
  const Z = new THREE.Vector3().crossVectors(X, Y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => t * t * (3 - 2 * t);

function buildFlute(silver, dark) {
  const g = new THREE.Group();
  const tube = (x1, x2, r1, r2, mat = silver, seg = 28) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, x2 - x1, seg, 1), mat);
    m.rotation.z = -Math.PI / 2; m.position.x = (x1 + x2) / 2; g.add(m); return m;
  };
  tube(-0.014, 0.0, 0.0108, 0.0108);                        // crown cap
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 20, 12), silver); fin.position.x = -0.016; fin.scale.x = 0.45; g.add(fin);
  tube(0.0, 0.205, 0.0092, 0.0096);                          // head joint (slight taper)
  tube(0.195, 0.212, 0.0106, 0.0106);                        // joint ring
  tube(0.205, 0.565, 0.0096, 0.0096);                        // body
  tube(0.556, 0.572, 0.0106, 0.0106);                        // joint ring
  tube(0.565, 0.672, 0.0096, 0.0096);                        // foot joint
  tube(0.666, 0.674, 0.0104, 0.0104);
  // lip plate with the embouchure hole, facing the player
  const lip = new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.004, 0.024, 2, 0.0018), silver);
  lip.position.set(0.052, 0.006, 0.009); lip.rotation.x = 0.9; g.add(lip);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0052, 20), dark);
  hole.scale.set(1.35, 1, 1); hole.position.set(0.052, 0.0081, 0.0118); hole.rotation.x = -0.68; g.add(hole);
  // key cups with open-hole centres, plus a rod running along the far side
  const cup = new THREE.CylinderGeometry(0.0072, 0.0072, 0.0032, 22);
  const cupHole = new THREE.CylinderGeometry(0.0026, 0.0026, 0.0036, 14);
  const addKey = (x, r = 1, z = 0) => {
    const k = new THREE.Mesh(cup, silver); k.position.set(x, KEY_Y - 0.0016, z); k.scale.set(r, 1, r); g.add(k);
    if (r === 1) { const h = new THREE.Mesh(cupHole, dark); h.position.copy(k.position); g.add(h); }
  };
  [...L_KEYS, ...R_KEYS].forEach((x) => addKey(x));
  addKey(0.236, 0.85); addKey(0.348, 0.8, -0.004); addKey(0.385, 0.75); addKey(0.5, 0.82, -0.004);
  addKey(0.6, 0.8); addKey(0.63, 0.8); addKey(0.655, 0.75);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.42, 8), silver);
  rod.rotation.z = -Math.PI / 2; rod.position.set(0.44, 0.006, -0.009); g.add(rod);
  const arm = new THREE.BoxGeometry(0.004, 0.006, 0.006);
  [...L_KEYS, ...R_KEYS, 0.6, 0.63].forEach((x) => { const a = new THREE.Mesh(arm, silver); a.position.set(x, 0.009, -0.006); g.add(a); });
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}

function buildHand(side, skin, sleeve) {
  // side: 'R' (thumb at -x) or 'L' (thumb at +x)
  const s = side === 'R' ? -1 : 1; // thumb side
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.076, 0.024, 0.084, 4, 0.0115), skin);
  palm.position.set(0, -0.002, -0.046); g.add(palm);
  const arm = new THREE.Group(); arm.position.z = 0.004; g.add(arm);
  const wj = new THREE.Mesh(new THREE.SphereGeometry(0.026, 18, 12), skin); wj.scale.set(1.25, 0.8, 1); g.add(wj);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.027, 0.05, 20), skin);
  wrist.rotation.x = Math.PI / 2; wrist.position.z = 0.02; wrist.scale.x = 1.25; arm.add(wrist);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 22), sleeve);
  cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.06; cuff.scale.x = 1.15; arm.add(cuff);
  const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.042, 0.46, 22), sleeve);
  fore.rotation.x = Math.PI / 2; fore.position.z = 0.3; fore.scale.x = 1.12; arm.add(fore);

  const seg = (r, L) => { const geo = new THREE.CapsuleGeometry(r, L, 4, 12); geo.rotateX(Math.PI / 2); geo.translate(0, 0, -L / 2); return geo; };
  const spec = [ // x (thumb side positive for s=+1), L1, L2, radius, z
    [0.03, 0.043, 0.038, 0.0085, -0.088], [0.0, 0.047, 0.042, 0.0088, -0.091],
    [-0.03, 0.044, 0.038, 0.0083, -0.088], [-0.052, 0.034, 0.03, 0.0074, -0.08],
  ];
  const fingers = spec.map(([x, L1, L2, r, z]) => {
    const p1 = new THREE.Group(); p1.position.set(x * s, 0.004, z); g.add(p1);
    const m1 = new THREE.Mesh(seg(r, L1), skin); p1.add(m1);
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(r * 1.22, 14, 10), skin); knuckle.position.y = 0.0015; p1.add(knuckle);
    const joint = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 12, 8), skin);
    const p2 = new THREE.Group(); p2.position.z = -L1; p1.add(p2); p2.add(joint);
    const m2 = new THREE.Mesh(seg(r * 0.94, L2), skin); p2.add(m2);
    return { p1, p2, L1, L2, base: new THREE.Vector3(x * s, 0.004, z), a1: 0, a2: 0 };
  });
  const t1 = new THREE.Group(); t1.position.set(0.036 * s, -0.008, -0.022); g.add(t1);
  t1.add(new THREE.Mesh(seg(0.0098, 0.036), skin));
  const t2 = new THREE.Group(); t2.position.z = -0.036; t1.add(t2);
  t2.add(new THREE.Mesh(seg(0.0092, 0.03), skin));
  // a plain fist for carrying: the fingers as one rounded roll around the flute
  const rollGeo = new THREE.CapsuleGeometry(0.022, 0.052, 6, 18); rollGeo.rotateZ(Math.PI / 2);
  const fist = new THREE.Mesh(rollGeo, skin); fist.position.set(0, -0.016, -0.072); fist.visible = false; g.add(fist);
  return { group: g, fingers, thumb: { t1, t2 }, arm, fist, s };
}

// two-bone solve for one finger in its curl plane (hand y/z), target in hand coords
function solveFinger(fg, target) {
  const ty = target.y - fg.base.y, tz = target.z - fg.base.z;
  let r = Math.hypot(ty, tz); const { L1, L2 } = fg;
  r = THREE.MathUtils.clamp(r, Math.abs(L1 - L2) + 1e-4, L1 + L2 - 1e-4);
  const alpha = Math.atan2(ty, -tz);
  const beta = Math.acos(THREE.MathUtils.clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1));
  const gamma = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1));
  return [alpha + beta, -(Math.PI - gamma)];
}

export class FluteView {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.01, 5);
    this.scene.add(new THREE.HemisphereLight(0xf4f7ff, 0x5a5048, 1.25));
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-0.6, 1, 0.8); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xffe2b8, 0.6); rim.position.set(1, 0.3, -0.6); this.scene.add(rim);
    this.silver = new THREE.MeshStandardMaterial({ color: 0xe4e8ee, metalness: 0.92, roughness: 0.2 });
    this.dark = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.6 });
    this.skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.62 });
    this.sleeve = new THREE.MeshStandardMaterial({ color: SLEEVE, roughness: 0.85 });

    this.rig = new THREE.Group(); this.camera.add(this.rig); this.scene.add(this.camera);
    this.flute = buildFlute(this.silver, this.dark); this.rig.add(this.flute);
    this.R = buildHand('R', this.skin, this.sleeve); this.L = buildHand('L', this.skin, this.sleeve);
    this.flute.add(this.R.group, this.L.group);

    this.blend = 0; this.target = 0; this.aspect = 1.6; this.fingering = null; this.t = 0;
    this.sway = new THREE.Vector2(); this._lastYaw = null;
    this.carryCfg = {
      crown: [-0.66, 0.66, -0.2],   // direction from the hand to the crown, in view space (45 degrees up-left)
      elbow: [0.3, -0.9, 0.6],      // rough direction from the wrist back to the elbow (down and back)
      grip: [0.6, -0.62], gripTall: [0.48, -0.6], depth: 0.42,
      G: [0, -0.016, -0.072],       // where the rod sits inside the fist (hand coords): centre of the finger roll
      gripAt: 0.36,                 // distance from the crown to the hand along the flute
      fist: [[-1.45, -1.75], [-1.5, -1.8], [-1.5, -1.8], [-1.45, -1.75]],
      thumb: [[0.9, -0.4, 0], [-0.9, 0, 0]],     // wraps across the front of the fist
    };
    this._buildPoses();
  }

  init(renderer) {
    const pm = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  }

  setAspect(a) { this.aspect = a; this.camera.aspect = a; this.camera.updateProjectionMatrix(); this._buildPoses(); }

  _buildPoses() {
    const a = this.aspect, tanH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    // place points by screen position: nx, ny in -1..1 at depth d (metres in front of the eye)
    const P = (nx, ny, d) => V(nx * d * tanH * a, ny * d * tanH, -d);
    const tall = a < 1;
    // ---- playing: flute across the lower part of the view, crown under the chin
    const crown = tall ? P(-0.05, -0.18, 0.2) : P(-0.14, -0.3, 0.2);
    const footAim = tall ? P(1.0, -0.4, 0.7) : P(0.92, -0.5, 0.62);
    const D = footAim.clone().sub(crown).normalize();
    const fluteQ = basis(D, V(0, 1, 0.6));
    this.playFlute = { pos: crown, q: fluteQ };
    // hands relative to the flute
    const lq = basis(V(-1, 0, 0), V(0, 0.55, -1));    // hand x -> -flute x, back of hand -> far side, fingers rise toward you
    const rq = basis(V(1, 0, 0), V(0, 0.55, 1));      // hand x -> +flute x, back of hand -> you, fingers rise toward the flute
    const knuckle = V(0, 0, -0.088);
    const place = (q, k) => k.clone().sub(knuckle.clone().applyQuaternion(q));
    this.playL = { pos: place(lq, V(0.292, 0.046, -0.058)), q: lq };
    this.playR = { pos: place(rq, V(0.442, 0.046, 0.06)), q: rq };
    // left thumb tucks under toward the crown, right thumb under the body
    this.playThumbL = [V(-0.2, 0.0, 0.9), V(-0.5, 0, 0)];
    this.playThumbR = [V(-0.3, 0.0, -0.8), V(-0.6, 0, 0)];
    this.playArmL = V(0.95, 0.75, 0); this.playArmR = V(-0.2, 0.75, 0);

    // ---- carrying: an upright right fist at the lower right, flute rising up and left at ~45 degrees.
    // The rod runs along the knuckle line (hand x); the crown comes out on the thumb side.
    const C = this.carryCfg;
    const hx = V(...C.crown).normalize().negate();                       // hand +x = pinky side = toward the foot
    const z0 = V(...C.elbow); const hz = z0.sub(hx.clone().multiplyScalar(z0.dot(hx))).normalize();
    const hy = new THREE.Vector3().crossVectors(hz, hx);                 // back of the hand
    const handQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, hy, hz));
    const grip = tall ? P(C.gripTall[0], C.gripTall[1], C.depth) : P(C.grip[0], C.grip[1], C.depth);
    const G = V(...C.G), gripAt = C.gripAt;
    this.carryFlute = { pos: grip.clone().sub(hx.clone().multiplyScalar(gripAt)), q: handQ };
    this.carryR = { pos: V(gripAt, 0, 0).sub(G), q: new THREE.Quaternion() };
    this.carryL = { pos: this.playL.pos.clone().add(V(0, -0.45, 0.2)), q: lq };
    // finger targets in each hand's own frame
    const toHand = (pose, p) => p.clone().sub(pose.pos).applyQuaternion(pose.q.clone().invert());
    this.targets = {
      L: L_KEYS.map((x) => ({ down: toHand(this.playL, V(x, KEY_Y + 0.0082, 0)), up: toHand(this.playL, V(x, KEY_Y + 0.02, -0.006)) })),
      R: R_KEYS.map((x) => ({ down: toHand(this.playR, V(x, KEY_Y + 0.0082, 0)), up: toHand(this.playR, V(x, KEY_Y + 0.02, 0.006)) })),
      Lp: toHand(this.playL, V(0.347, KEY_Y + 0.012, -0.004)),
      Rp: toHand(this.playR, V(0.5, KEY_Y + 0.008, -0.004)),
    };
  }

  setPlaying(on) { this.target = on ? 1 : 0; }
  setFingering(f) { this.fingering = f; }

  update(dt, { moving = 0, yaw = 0, reduced = false } = {}) {
    this.t += dt;
    const k = Math.min(1, dt / 0.42);
    this.blend += Math.sign(this.target - this.blend) * Math.min(Math.abs(this.target - this.blend), k);
    const b = ease(this.blend);
    // look sway: the rig lags a touch when you turn
    if (this._lastYaw !== null && !reduced) {
      let dy = yaw - this._lastYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      this.sway.x += (THREE.MathUtils.clamp(dy / Math.max(dt, 1e-3) * 0.012, -0.03, 0.03) - this.sway.x) * Math.min(1, dt * 8);
    }
    this._lastYaw = yaw;
    const lerpPose = (A, B, o) => { o.position.lerpVectors(A.pos, B.pos, b); o.quaternion.slerpQuaternions(A.q, B.q, b); };
    lerpPose(this.carryFlute, this.playFlute, this.flute);
    lerpPose(this.carryR, this.playR, this.R.group);
    lerpPose(this.carryL, this.playL, this.L.group);
    this.L.group.visible = b > 0.02;
    // carrying shows a simple fist; the separate fingers appear as the flute comes up to play
    const detailed = b > 0.35;
    this.R.fist.visible = !detailed; this.R.thumb.t1.visible = detailed;
    this.R.fingers.forEach((fg) => { fg.p1.visible = detailed; });
    // walking bob and breathing
    const bobAmt = reduced ? 0 : moving * (1 - b);
    this.rig.position.set(
      Math.cos(this.t * 5.4) * 0.007 * bobAmt + this.sway.x,
      Math.abs(Math.sin(this.t * 5.4)) * -0.011 * bobAmt + (reduced ? 0 : Math.sin(this.t * 1.6) * 0.0018 * b),
      0);
    this.rig.rotation.z = -this.sway.x * 1.4;

    // fingers: fist when carrying, keys when playing
    const FI = this.carryCfg.fist;
    const f = this.fingering;
    const pose = (hand, list, pinky, pressedArr, off) => {
      hand.fingers.forEach((fg, i) => {
        let pa;
        if (i < 3) { const tg = list[i]; pa = solveFinger(fg, (pressedArr ? pressedArr[off + i] : 0) ? tg.down : tg.up); }
        else pa = solveFinger(fg, pinky);
        const kk = Math.min(1, dt * 22);
        const fist = hand === this.R ? FI[i] : [-1.5, -1.7];
        fg.a1 += (THREE.MathUtils.lerp(fist[0], pa[0], b) - fg.a1) * kk;
        fg.a2 += (THREE.MathUtils.lerp(fist[1], pa[1], b) - fg.a2) * kk;
        fg.p1.rotation.x = fg.a1; fg.p2.rotation.x = fg.a2;
      });
    };
    pose(this.R, this.targets.R, this.targets.Rp, f, 3);
    pose(this.L, this.targets.L, this.targets.Lp, f, 0);
    const thumb = (hand, play, carry) => {
      hand.thumb.t1.rotation.set(...play[0].clone().lerp(carry[0], 1 - b).toArray());
      hand.thumb.t2.rotation.set(...play[1].clone().lerp(carry[1], 1 - b).toArray());
    };
    thumb(this.R, this.playThumbR, [V(...this.carryCfg.thumb[0]), V(...this.carryCfg.thumb[1])]);
    this.R.arm.rotation.set(...this.playArmR.clone().multiplyScalar(b).toArray());
    this.L.arm.rotation.set(...this.playArmL.toArray());
    thumb(this.L, this.playThumbL, [V(-0.4, 0, 0.5), V(-0.5, 0, 0)]);
  }

  render(renderer) {
    const ac = renderer.autoClear; renderer.autoClear = false;
    renderer.clearDepth(); renderer.render(this.scene, this.camera);
    renderer.autoClear = ac;
  }
}

// ---------------------------------------------------------------------------
// A small flute voice: soft harmonics, breath noise, delayed vibrato and a
// classroom-sized reverb. Monophonic with legato glides, like the real thing.
// ---------------------------------------------------------------------------
// a quarter second of silence as a WAV, used to switch iPhones into media playback
function silentWavUrl() {
  const n = 2000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

export class FluteSynth {
  // Call from inside a tap or key handler. iOS only allows sound to start there, and
  // mutes Web Audio when the ringer switch is on silent unless the page is playing media.
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ }
    if (!this.ensure()) return;
    try { const src = this.ctx.createBufferSource(); src.buffer = this.ctx.createBuffer(1, 1, 22050); src.connect(this.ctx.destination); src.start(0); } catch (e) { /* ignore */ }
    if (!this.media) {
      const a = document.createElement('audio'); a.src = silentWavUrl(); a.loop = true; a.setAttribute('playsinline', ''); a.preload = 'auto';
      a.setAttribute('x-webkit-airplay', 'deny'); this.media = a;
    }
    if (this.media.paused) this.media.play().catch(() => {});
  }
  release() { if (this.media && !this.media.paused) this.media.pause(); }
  state() { return this.ctx ? this.ctx.state : 'none'; }
  level() { if (!this.meter) return 0; const d = new Float32Array(this.meter.fftSize); this.meter.getFloatTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); return m; }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      const ctx = new AC(); this.ctx = ctx;
      const out = ctx.createGain(); out.gain.value = 0.55;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
      out.connect(comp).connect(ctx.destination);
      this.meter = ctx.createAnalyser(); this.meter.fftSize = 1024; comp.connect(this.meter);
      ctx.onstatechange = () => this.onstate?.(ctx.state);
      const conv = ctx.createConvolver(); conv.buffer = this._impulse(1.5, 3); const wet = ctx.createGain(); wet.gain.value = 0.26;
      conv.connect(wet).connect(out);
      const bus = ctx.createGain(); bus.connect(out); bus.connect(conv);
      const osc = ctx.createOscillator();
      const imag = new Float32Array([0, 1, 0.38, 0.13, 0.06, 0.025, 0.012]);
      osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(imag.length), imag));
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3500; lp.Q.value = 0.4;
      const amp = ctx.createGain(); amp.gain.value = 0;
      osc.connect(lp).connect(amp).connect(bus);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.1; const vib = ctx.createGain(); vib.gain.value = 0;
      lfo.connect(vib).connect(osc.detune);
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.7;
      const breath = ctx.createGain(); breath.gain.value = 0;
      noise.connect(bp).connect(breath).connect(bus);
      osc.start(); lfo.start(); noise.start();
      Object.assign(this, { osc, lp, amp, vib, bp, breath, sounding: false });
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }
  _impulse(sec, decay) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec), buf = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return buf;
  }
  noteOn(hz) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    if (this.sounding) this.osc.frequency.setTargetAtTime(hz, t, 0.014);
    else { this.osc.frequency.cancelScheduledValues(t); this.osc.frequency.setValueAtTime(hz, t); }
    const peak = 0.3 * (hz > 1000 ? 0.8 : 1);
    this.amp.gain.cancelScheduledValues(t); this.amp.gain.setTargetAtTime(peak, t, this.sounding ? 0.02 : 0.035);
    this.lp.frequency.setTargetAtTime(Math.min(8000, hz * 4.5), t, 0.03);
    this.bp.frequency.setTargetAtTime(Math.min(7000, hz * 2.6), t, 0.03);
    this.breath.gain.cancelScheduledValues(t);
    this.breath.gain.setValueAtTime(this.breath.gain.value, t);
    this.breath.gain.linearRampToValueAtTime(this.sounding ? 0.03 : 0.075, t + 0.025);
    this.breath.gain.setTargetAtTime(0.016, t + 0.04, 0.08);
    this.vib.gain.cancelScheduledValues(t); this.vib.gain.setValueAtTime(this.sounding ? this.vib.gain.value * 0.4 : 0, t);
    this.vib.gain.linearRampToValueAtTime(0, t + 0.18); this.vib.gain.linearRampToValueAtTime(13, t + 0.65);
    this.sounding = true;
  }
  noteOff() {
    if (!this.ctx || !this.sounding) return;
    const t = this.ctx.currentTime;
    this.amp.gain.cancelScheduledValues(t); this.amp.gain.setTargetAtTime(0, t, 0.06);
    this.breath.gain.cancelScheduledValues(t); this.breath.gain.setTargetAtTime(0, t, 0.04);
    this.vib.gain.cancelScheduledValues(t); this.vib.gain.setTargetAtTime(0, t, 0.1);
    this.sounding = false;
  }
}
