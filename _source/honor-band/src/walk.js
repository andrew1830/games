import * as THREE from 'three';
import { F2, EYE } from './campus.js';
import { FluteView, FluteSynth, NOTES, midiHz } from './flute.js';

// ---------------- routes ----------------
const cp = (p, title, text, o = {}) => ({ p, cp: { title, text, stop: true, ...o } });
const STAIR_UP = [
  [-46.5, 0, 22.6], [-46.5, 0, 21], [-46.5, F2, 9], [-46.5, F2, 8], [-43.4, F2, 8], [-42.4, F2, 6],
  cp([-42.4, F2, -20.5], 'Passing A207', 'This is the audition room. Warm up first: A206 is the next door north.', { stop: false }),
  [-42.4, F2, -33.25], [-40.8, F2, -33.25],
  cp([-36, F2, -33.25], 'Warm up in A206', 'MS Flute warm-up room. Stay here until about 7:55. Tap Play flute to warm up.'),
  [-40.8, F2, -33.25], [-42.4, F2, -31],
  cp([-43.2, F2, -25.6], 'Wait outside A207', 'Ella is second in line. Wait here until 1 to 2 students before 8:05.'),
  [-40.8, F2, -22.75],
  cp([-36, F2, -22.75], 'Audition in A207', 'MS Flute audition room. Timed. Being stopped early is normal. Tap Play flute to try the room.', { final: true }),
];

export const ROUTES = {
  jensen: {
    name: 'From the Jensen Ave lot', short: 'Jensen lot', car: 'jensen',
    pts: [
      cp([-45, 0, 111.5], 'Park in the Jensen Ave lot', 'West end, under the solar canopies. Walk north toward the school.'),
      [-45, 0, 102], [-45, 0, 81], [9, 0, 81],
      cp([10, 0, 75], 'South entrance', 'The gate in the fence at the south end of the plaza.', { stop: false }),
      [8, 0, 62], [-2, 0, 44], [-9, 0, 38], [-10, 0, 22], [-27, 0, 18.4],
      cp([-30.4, 0, 18], 'A-Building east doors', 'Under the blue canopy, facing the plaza. Inside is a two-storey atrium with open stairs.', { stop: false }),
      [-35, 0, 18.5], [-42, 0, 22.6],
      ...STAIR_UP,
    ],
  },
  fowler: {
    name: 'From the Fowler Ave lot', short: 'Fowler lot', car: 'fowler',
    pts: [
      cp([-99.4, 0, -48], 'Park in the Fowler Ave lot', 'The long lot along Fowler. Walk north to the campus gate.'),
      [-97.2, 0, -52], [-97.2, 0, -72], [-90, 0, -74.5],
      cp([-84.5, 0, -74.5], 'Fowler entrance', 'Gate in the fence beside the Fowler lot.', { stop: false }),
      [-77, 0, -71], [-76, 0, -30], [-71, 0, -26],
      cp([-66.2, 0, -26], 'A-Building west doors', 'Through the short hallway into the atrium.', { stop: false }),
      [-60, 0, -26], [-54, 0, -26], [-54, 0, 10], [-50, 0, 20],
      ...STAIR_UP,
    ],
  },
  gym: {
    name: 'Rehearsal: JFK Gym', short: 'JFK Gym', car: 'gym',
    pts: [
      cp([55, 0, 111.5], 'Park in the Jensen Ave lot', 'Middle of the lot works best for the gym.'),
      [55, 0, 102], [55, 0, 81], [11, 0, 81],
      cp([10, 0, 75], 'South entrance', 'Same gate as the audition morning.', { stop: false }),
      [20, 0, 64], [27, 0, 58], [34.5, 0, 50], [34.5, 0, 32],
      cp([38.2, 0, 30], 'Gym west doors', 'Under the blue canopy.', { stop: false }),
      cp([46, 0, 30], 'JFK Gym', 'Intermediate Honor Band rehearses here.', { final: true }),
    ],
  },
};

export function routePath(key) {
  const r = ROUTES[key];
  const pts = r.pts.map((e) => new THREE.Vector3(...(Array.isArray(e) ? e : e.p)));
  const cps = [];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  r.pts.forEach((e, i) => { if (!Array.isArray(e)) cps.push({ ...e.cp, s: cum[i], pos: pts[i] }); });
  return { pts, cum, cps, length: cum[cum.length - 1] };
}

function pointAt(path, s, out = new THREE.Vector3()) {
  const { pts, cum } = path;
  if (s <= 0) return out.copy(pts[0]);
  if (s >= path.length) return out.copy(pts[pts.length - 1]);
  let i = 1; while (cum[i] < s) i++;
  const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  return out.lerpVectors(pts[i - 1], pts[i], t);
}

function nearestS(path, p) {
  let best = Infinity, bestS = 0;
  const a = new THREE.Vector3(), ab = new THREE.Vector3(), ap = new THREE.Vector3();
  for (let i = 1; i < path.pts.length; i++) {
    a.copy(path.pts[i - 1]); ab.subVectors(path.pts[i], a); ap.subVectors(p, a);
    const L = ab.lengthSq() || 1; const t = THREE.MathUtils.clamp(ap.dot(ab) / L, 0, 1);
    const q = a.clone().addScaledVector(ab, t); const d = q.distanceToSquared(p);
    if (d < best) { best = d; bestS = path.cum[i - 1] + t * Math.sqrt(L); }
  }
  return bestS;
}

// ---------------- first-person walker ----------------
export class Walker {
  constructor({ scene, camera, campus, el, onExit }) {
    this.scene = scene; this.camera = camera; this.campus = campus; this.el = el; this.onExit = onExit;
    this.active = false; this.mode = 'guided'; this.playing = true; this.speedMul = 1;
    this.yaw = 0; this.pitch = -0.04; this.lookYaw = 0; this.lookPitch = 0; this.lastLook = 0;
    this.pos = new THREE.Vector3(); this.y = 0; this.s = 0; this.hold = 0; this.passed = new Set();
    this.keys = new Set(); this.joy = { x: 0, y: 0 }; this.dist = 0;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.fp = new FluteView(); this.synth = new FluteSynth(); this.flutePlaying = false; this.room = null;
    this.held = []; this.octUp = false; this.shift = false; this._scaleTimer = null;
    this._buildMarkers(); this._buildHud(); this._bindInput();
  }

  _buildMarkers() {
    const g = new THREE.Group(); this.markers = g; g.visible = false; this.scene.add(g);
    // chevrons
    const sh = new THREE.Shape(); sh.moveTo(0, 0.45); sh.lineTo(0.42, -0.15); sh.lineTo(0.22, -0.15); sh.lineTo(0, 0.13); sh.lineTo(-0.22, -0.15); sh.lineTo(-0.42, -0.15); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2);
    this.chevGeo = geo;
    this.chevMat = new THREE.MeshBasicMaterial({ color: 0xf4a42b });
    // beacon
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 48), new THREE.MeshBasicMaterial({ color: 0xf4a42b, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0xf4a42b }));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0xf4a42b, transparent: true, opacity: 0.5 }));
    this.beacon = new THREE.Group(); this.beacon.add(ring, gem, beam); gem.position.y = 2.4; beam.position.y = 1.4;
    this.beaconGem = gem; this.beaconRing = ring; g.add(this.beacon);
  }

  _buildHud() {
    const h = document.createElement('div'); h.className = 'hud'; h.hidden = true;
    h.innerHTML = `
      <div class="hud-top">
        <button class="hud-btn hud-exit" data-act="exit" aria-label="Exit walkthrough">✕</button>
        <div class="hud-objective"><div class="hud-obj-k">Objective</div><div class="hud-obj-t"></div><div class="hud-obj-d"></div></div>
        <canvas class="hud-compass" width="440" height="48" aria-hidden="true"></canvas>
      </div>
      <div class="hud-toast" role="status" aria-live="polite"></div>
      <div class="hud-card" hidden><div class="hud-card-k"></div><div class="hud-card-t"></div><p class="hud-card-p"></p><div class="hud-card-actions"></div></div>
      <canvas class="hud-map" width="320" height="320" aria-label="Minimap"></canvas>
      <div class="hud-floor"></div>
      <div class="hud-joy" aria-hidden="true"><div class="hud-joy-knob"></div></div>
      <button class="hud-door" data-act="door" hidden><span>Open door</span><kbd>E</kbd></button>
      <button class="hud-flute" data-act="flute" hidden><span>Play flute</span><kbd>P</kbd></button>
      <div class="hud-pads" hidden>
        <div class="hud-pads-head">
          <div class="hud-pads-t"><b class="hud-pads-room"></b><span class="hud-pads-hint"></span><span class="hud-sound" role="status"></span></div>
          <div class="hud-pads-acts">
            <button class="hud-btn" data-act="scale">Play the scale</button>
            <button class="hud-btn hud-oct" data-act="octave" aria-pressed="false">Octave up</button>
            <button class="hud-btn hud-done" data-act="flute-stop">Done</button>
          </div>
        </div>
        <div class="hud-pads-row">${NOTES.map((n, i) => `<button class="hud-pad" data-note="${i}"><b>${n.name}</b><kbd>${'ASDFGHJK'[i]}</kbd></button>`).join('')}</div>
      </div>
      <div class="hud-bottom">
        <div class="hud-progress"><div class="hud-progress-fill"></div><div class="hud-progress-cps"></div></div>
        <div class="hud-controls">
          <button class="hud-btn" data-act="restart" aria-label="Restart from the car">↺</button>
          <button class="hud-btn" data-act="prev" aria-label="Back to previous checkpoint">⏮</button>
          <button class="hud-btn hud-play" data-act="play" aria-label="Pause">❚❚</button>
          <button class="hud-btn" data-act="next" aria-label="Skip to next checkpoint">⏭</button>
          <button class="hud-btn hud-speed" data-act="speed" aria-label="Walking speed">Speed 1×</button>
          <div class="hud-seg" role="group" aria-label="Movement mode">
            <button data-act="guided" aria-pressed="true">Guided</button>
            <button data-act="free" aria-pressed="false">Free walk</button>
          </div>
        </div>
        <div class="hud-hint"></div>
      </div>`;
    this.el.appendChild(h); this.hud = h;
    this.$ = (s) => h.querySelector(s);
    h.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act;
      if (a === 'exit') this.stop();
      if (a === 'play') this.togglePlay();
      if (a === 'restart') this.restart();
      if (a === 'next') this.skipNext();
      if (a === 'prev') this.skipPrev();
      if (a === 'door') this.toggleDoor();
      if (a === 'flute') this.startFlute();
      if (a === 'flute-stop') this.stopFlute();
      if (a === 'scale') this.playScale();
      if (a === 'octave') { this.octUp = !this.octUp; b.setAttribute('aria-pressed', String(this.octUp)); this._repitch(); }
      if (a === 'speed') { this.speedMul = this.speedMul >= 3 ? 1 : this.speedMul + 1; b.textContent = `Speed ${this.speedMul}×`; }
      if (a === 'guided' || a === 'free') this.setMode(a);
      if (a === 'continue') { this.hideCard(); this.hold = 0; this.playing = true; this._syncPlay(); }
      if (a === 'again') this.restart();
    });
    this.compass = this.$('.hud-compass').getContext('2d');
    this.map = this.$('.hud-map').getContext('2d');
  }

  _bindInput() {
    const c = this.el;
    let drag = null;
    c.addEventListener('pointerdown', (e) => {
      if (!this.active || e.target.closest('.hud-bottom,.hud-top,.hud-card,.hud-map,.hud-joy,.hud-door,.hud-flute,.hud-pads')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; c.setPointerCapture?.(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      const k = 0.0042;
      if (this.mode === 'free') { this.yaw -= dx * k; this.pitch = THREE.MathUtils.clamp(this.pitch - dy * k, -1.2, 1.2); }
      else { this.lookYaw -= dx * k; this.lookPitch = THREE.MathUtils.clamp(this.lookPitch - dy * k, -1.1, 1.1); this.lastLook = performance.now(); }
    });
    const end = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    addEventListener('keydown', (e) => {
      if (!this.active) return;
      const k = e.key.toLowerCase();
      if (this.flutePlaying) {
        if (k === 'shift') { this.shift = true; this._repitch(); return; }
        if (k === 'escape' || k === 'p') { this.stopFlute(); e.preventDefault(); return; }
        const i = 'asdfghjk'.indexOf(k) >= 0 ? 'asdfghjk'.indexOf(k) : '12345678'.indexOf(k);
        if (i >= 0 && k.length === 1) { if (!e.repeat) { this.synth.unlock(); this._press(k, i); this._soundStatus(); } e.preventDefault(); }
        return;
      }
      if (k === 'p' && this.room) { this.startFlute(); return; }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        this.keys.add(k); if (this.mode === 'guided' && k !== 'shift') this.setMode('free'); e.preventDefault();
      }
      if (k === ' ') { this.togglePlay(); e.preventDefault(); }
      if (k === 'escape') this.stop();
      if (k === 'n') this.skipNext();
      if (k === 'b') this.skipPrev();
      if (k === 'e' || k === 'f') this.toggleDoor();
    });
    addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase(); this.keys.delete(k);
      if (k === 'shift' && this.shift) { this.shift = false; this._repitch(); }
      if (this.flutePlaying) this._release(k);
    });
    // note pads: hold to play, slide across to change notes
    const pads = this.$('.hud-pads-row'); let padPtr = null;
    const padAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('.hud-pad');
    const unlock = () => { if (this.flutePlaying) { this.synth.unlock(); this._soundStatus(); } };
    const panel = this.$('.hud-pads');
    ['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) => panel.addEventListener(ev, unlock, { passive: true }));
    pads.addEventListener('touchstart', unlock, { passive: true });
    pads.addEventListener('pointerdown', (e) => { unlock(); const p = e.target.closest('.hud-pad'); if (!p) return; padPtr = e.pointerId; pads.setPointerCapture(e.pointerId); this._press('pad', +p.dataset.note); e.preventDefault(); });
    pads.addEventListener('pointermove', (e) => { if (e.pointerId !== padPtr) return; const p = padAt(e); if (p && +p.dataset.note !== this._padNote) this._press('pad', +p.dataset.note); });
    const padEnd = (e) => { if (e.pointerId !== padPtr) return; padPtr = null; this._release('pad'); };
    pads.addEventListener('pointerup', padEnd); pads.addEventListener('pointercancel', padEnd);
    pads.addEventListener('contextmenu', (e) => e.preventDefault());
    // progress bar: click or drag to scrub
    const bar = this.$('.hud-progress'); let scrub = false;
    const seek = (e) => { const r = bar.getBoundingClientRect(); const f = THREE.MathUtils.clamp((e.clientX - r.left) / r.width, 0, 1); this.jumpTo(f * this.path.length); };
    bar.addEventListener('pointerdown', (e) => { scrub = true; bar.setPointerCapture(e.pointerId); seek(e); e.stopPropagation(); });
    bar.addEventListener('pointermove', (e) => { if (scrub) seek(e); });
    bar.addEventListener('pointerup', () => (scrub = false)); bar.addEventListener('pointercancel', () => (scrub = false));
    // joystick
    const joy = this.$('.hud-joy'), knob = this.$('.hud-joy-knob');
    let jid = null, jc = null;
    joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; const r = joy.getBoundingClientRect(); jc = { x: r.left + r.width / 2, y: r.top + r.height / 2, R: r.width / 2 }; joy.setPointerCapture(e.pointerId); move(e); e.stopPropagation(); });
    const move = (e) => {
      if (e.pointerId !== jid) return;
      let dx = e.clientX - jc.x, dy = e.clientY - jc.y; const L = Math.hypot(dx, dy), R = jc.R * 0.7;
      if (L > R) { dx *= R / L; dy *= R / L; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`; this.joy = { x: dx / R, y: dy / R };
    };
    joy.addEventListener('pointermove', move);
    const jend = (e) => { if (e.pointerId !== jid) return; jid = null; this.joy = { x: 0, y: 0 }; knob.style.transform = ''; };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
  }

  start(routeKey) {
    this.routeKey = routeKey; this.route = ROUTES[routeKey]; this.path = routePath(routeKey);
    this.active = true; this.hud.hidden = false; this.markers.visible = true;
    this._layoutChevrons(); this._layoutProgressCps();
    Object.entries(this.campus.yourCars).forEach(([k, c]) => (c.visible = k === this.route.car));
    this.restart();
    this.setMode('guided');
    this.$('.hud-hint').textContent = matchMedia('(pointer: coarse)').matches
      ? 'Drag to look around. Free walk adds a joystick. Tap the progress bar to jump.'
      : 'Drag to look. WASD to walk (Shift runs). B and N step between checkpoints. Space pauses.';
  }

  stop() {
    this.stopFlute(); this.active = false; this.hud.hidden = true; this.markers.visible = false; this.hideCard();
    this.onExit?.();
  }

  restart() {
    this.stopFlute();
    for (const d of this.campus.doors) { d.target = 0; d.t = 0; d.pivot.rotation.y = 0; }
    this.s = 0; this.hold = 0; this.passed.clear(); this.playing = true; this.lookYaw = 0; this.lookPitch = 0; this.dist = 0;
    pointAt(this.path, 0, this.pos); this.y = this.pos.y;
    const ahead = pointAt(this.path, 3);
    this.yaw = Math.atan2(-(ahead.x - this.pos.x), -(ahead.z - this.pos.z)); this.pitch = -0.04;
    this.hideCard(); this._syncPlay();
    const first = this.path.cps[0]; if (first) this.toast(first.title);
    this.passed.add(0);
  }

  togglePlay() {
    if (this.mode === 'free') this.setMode('guided');
    else { this.playing = !this.playing; if (this.playing && this.hold > 0) { this.hold = 0; this.hideCard(); } }
    this._syncPlay();
  }
  _syncPlay() { const b = this.$('.hud-play'); b.textContent = this.playing && this.mode === 'guided' ? '❚❚' : '▶'; b.setAttribute('aria-label', this.playing ? 'Pause' : 'Play'); }

  skipNext() {
    const next = this.path.cps.find((c) => c.s > this.s + 0.5 && (c.stop || c.final));
    if (next) this.jumpTo(next.s, next);
  }
  skipPrev() {
    const prev = [...this.path.cps].reverse().find((c) => (c.stop || c.final) && c.s < this.s - 1.5);
    if (!prev || prev.s === 0) { this.restart(); return; }
    this.jumpTo(prev.s, prev);
  }
  jumpTo(s, cp) {
    this.stopFlute();
    if (this.mode === 'free') this.setMode('guided');
    this.s = THREE.MathUtils.clamp(s, 0, this.path.length);
    this.passed = new Set(this.path.cps.filter((c) => c.s <= this.s + 0.01).map((c) => c.s));
    this.hold = 0; pointAt(this.path, this.s, this.pos); this.y = this.pos.y;
    const ahead = pointAt(this.path, Math.min(this.path.length, this.s + 2.6));
    if (ahead.distanceTo(this.pos) > 0.2) this.yaw = Math.atan2(-(ahead.x - this.pos.x), -(ahead.z - this.pos.z));
    else { const back = pointAt(this.path, Math.max(0, this.s - 2.6)); if (back.distanceTo(this.pos) > 0.2) this.yaw = Math.atan2(-(this.pos.x - back.x), -(this.pos.z - back.z)); }
    this.lookYaw = this.lookPitch = 0;
    if (cp) { this.playing = false; this.showCard(cp, !!cp.final); } else this.hideCard();
    this._syncPlay();
  }
  toggleDoor() {
    let d = this.nearDoor;
    if (!d) { // fall back to the closest door within reach, whichever way you face
      let bd = 3;
      for (const o of this.campus.doors) { const dd = Math.hypot(o.centre.x - this.pos.x, o.centre.z - this.pos.z); if (dd < bd && Math.abs(o.centre.y - this.y) < 1.5) { bd = dd; d = o; } }
    }
    if (!d) return;
    const to = d.target ? 0 : 1;
    if (!to && Math.hypot(d.centre.x - this.pos.x, d.centre.z - this.pos.z) < 0.7) return; // standing in the doorway
    const group = d.kind === 'glass' ? this.campus.doors.filter((o) => o.kind === 'glass' && o.centre.distanceTo(d.centre) < 2.6) : [d];
    group.forEach((o) => (o.target = to));
  }
  _updateDoors(dt) {
    const k = Math.min(1, dt * 5);
    const fx = -Math.sin(this.yaw + this.lookYaw), fz = -Math.cos(this.yaw + this.lookYaw);
    let best = null, bestScore = Infinity;
    for (const d of this.campus.doors) {
      const dx = d.centre.x - this.pos.x, dz = d.centre.z - this.pos.z, dist = Math.hypot(dx, dz);
      const same = Math.abs(d.centre.y - this.y) < 1.5;
      if (same && this.mode === 'guided' && dist < 4.2) d.target = 1;
      if (same && this.mode === 'free' && dist < 2.8) {
        // generous reach: anything ahead within ~2.8 m, or any door within 1.4 m; prefer what you're looking at
        const facing = (dx * fx + dz * fz) / (dist || 1);
        if (facing > 0.1 || dist < 1.4) { const score = dist * (1.6 - facing); if (score < bestScore) { best = d; bestScore = score; } }
      }
      if (d.t !== d.target) { d.t += (d.target - d.t) * k; if (Math.abs(d.t - d.target) < 0.003) d.t = d.target; d.pivot.rotation.y = d.openAngle * d.t; }
    }
    this.nearDoor = best;
    const btn = this.$('.hud-door');
    if (best && this.mode === 'free' && !this.flutePlaying) { btn.hidden = false; btn.querySelector('span').textContent = `${best.target ? 'Close' : 'Open'} ${best.name && best.kind === 'room' ? best.name : 'door'}`; }
    else btn.hidden = true;
  }

  setMode(m) {
    if (m === 'guided' && this.mode === 'free') {
      // snap progress to where the player is
      this.s = nearestS(this.path, this.pos); this.lookYaw = 0; this.lookPitch = 0; this.playing = true;
    }
    this.mode = m;
    this.hud.classList.toggle('is-free', m === 'free');
    this.hud.querySelectorAll('.hud-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.act === m)));
    if (m === 'free') { this.yaw += this.lookYaw; this.pitch += this.lookPitch; this.lookYaw = this.lookPitch = 0; this.hideCard(); }
    this._syncPlay();
  }

  toast(t) {
    const el = this.$('.hud-toast'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
  showCard(c, final) {
    const card = this.$('.hud-card'); card.hidden = false;
    this.$('.hud-card-k').textContent = final ? 'You made it' : 'Checkpoint';
    this.$('.hud-card-t').textContent = c.title; this.$('.hud-card-p').textContent = c.text;
    const mins = this.path.length / 1.35 / 60;
    this.$('.hud-card-actions').innerHTML = final
      ? `<p class="hud-card-meta">About ${Math.round(this.path.length)} m, roughly ${Math.max(1, Math.round(mins))} min at a normal walking pace.</p><button class="btn btn-amber" data-act="again">Walk it again</button><button class="btn btn-ghost" data-act="exit">Back to the map</button>`
      : `<button class="btn btn-amber" data-act="continue">Continue</button>`;
    if (/A20[67]/.test(c.title)) this.$('.hud-card-actions').insertAdjacentHTML('afterbegin', '<button class="btn btn-ink" data-act="flute">Play flute</button>');
  }
  hideCard() { this.$('.hud-card').hidden = true; }

  _layoutChevrons() {
    if (this.chev) { this.markers.remove(this.chev); this.chev.dispose(); }
    const step = 2.2; const n = Math.floor(this.path.length / step);
    const inst = new THREE.InstancedMesh(this.chevGeo, this.chevMat, n);
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), p2 = new THREE.Vector3();
    this.chevS = [];
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * step; pointAt(this.path, s, p); pointAt(this.path, s + 0.5, p2);
      const yaw = Math.atan2(p2.x - p.x, p2.z - p.z);
      const up = p2.y - p.y; const pitch = Math.atan2(up, Math.hypot(p2.x - p.x, p2.z - p.z));
      q.setFromEuler(new THREE.Euler(pitch, yaw + Math.PI, 0, 'YXZ'));
      // sit clearly above the floor; on stairs, clear the step noses
      mm.compose(p.clone().setY(p.y + (Math.abs(up) > 0.01 ? 0.3 : 0.12)), q, new THREE.Vector3(1, 1, 1));
      inst.setMatrixAt(i, mm); this.chevS.push(s);
    }
    inst.frustumCulled = false; this.chev = inst; this.markers.add(inst);
    this._chevBase = Array.from({ length: n }, (_, i) => { const m = new THREE.Matrix4(); inst.getMatrixAt(i, m); return m; });
    this._chevVis = new Array(n).fill(true);
  }

  _layoutProgressCps() {
    const wrap = this.$('.hud-progress-cps'); wrap.innerHTML = '';
    this.path.cps.forEach((c) => { const d = document.createElement('i'); d.style.left = (c.s / this.path.length) * 100 + '%'; if (c.stop) d.className = 'stop'; wrap.appendChild(d); });
  }

  // --- movement & collisions (free mode) ---
  _blocked(x, z, y) {
    const r = 0.28;
    for (const c of this.campus.colliders) {
      if (c.y2 < y + 0.35 || c.y1 > y + 1.75) continue;
      if (c.door && c.door.t > 0.5) continue;
      if (x + r > c.x1 && x - r < c.x2 && z + r > c.z1 && z - r < c.z2) return true;
    }
    const b = this.campus.bounds; if (x < b.x1 || x > b.x2 || z < b.z1 || z > b.z2) return true;
    return false;
  }
  _heightAt(x, z, curY) {
    for (const st of this.campus.stairs) {
      const zmin = Math.min(st.zBottom, st.zTop), zmax = Math.max(st.zBottom, st.zTop);
      if (x > st.x1 + 0.15 && x < st.x2 - 0.15 && z >= zmin - 0.35 && z <= zmax + 0.35) {
        const h = THREE.MathUtils.clamp(F2 * (z - st.zBottom) / (st.zTop - st.zBottom), 0, F2);
        return Math.abs(h - curY) < 0.75 ? h : null;
      }
    }
    if (curY > F2 - 0.7) {
      // adjacent slabs act as one floor: every sample point around the player must land on some slab
      const r = 0.22, S = this.campus.slabs2;
      const on = (px, pz) => S.some((q) => px >= q.x1 - 0.02 && px <= q.x2 + 0.02 && pz >= q.z1 - 0.02 && pz <= q.z2 + 0.02);
      const ok = on(x, z) && on(x + r, z) && on(x - r, z) && on(x, z + r) && on(x, z - r);
      return ok ? F2 : null;
    }
    return 0;
  }
  _tryMove(dx, dz) {
    const tx = this.pos.x + dx, tz = this.pos.z + dz;
    let h = this._heightAt(tx, this.pos.z, this.y);
    if (h !== null && !this._blocked(tx, this.pos.z, h)) { this.pos.x = tx; this.y = h; }
    h = this._heightAt(this.pos.x, tz, this.y);
    if (h !== null && !this._blocked(this.pos.x, tz, h)) { this.pos.z = tz; this.y = h; }
  }

  update(dt, t) {
    if (!this.active) return;
    dt = Math.min(dt, 0.05);
    const path = this.path;
    let moved = 0;
    if (this.mode === 'guided') {
      if (this.flutePlaying) { /* standing still to play */ }
      else if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0) { this.hideCard(); } }
      else if (this.playing) {
        const s0 = this.s; this.s = Math.min(path.length, this.s + 1.35 * this.speedMul * dt); moved = this.s - s0;
        for (const c of path.cps) {
          const key = c.s;
          if (c.s > s0 && c.s <= this.s + 1e-6 && !this.passed.has(key)) {
            this.passed.add(key);
            if (c.final) { this.playing = false; this.showCard(c, true); this._syncPlay(); }
            else if (c.stop) { this.hold = 2.8 / Math.sqrt(this.speedMul); this.showCard(c, false); this.toast('Checkpoint: ' + c.title); }
            else this.toast(c.title);
          }
        }
      }
      pointAt(path, this.s, this.pos); this.y = this.pos.y;
      const ahead = pointAt(path, Math.min(path.length, this.s + 2.6));
      if (ahead.distanceTo(this.pos) > 0.2) {
        const target = Math.atan2(-(ahead.x - this.pos.x), -(ahead.z - this.pos.z));
        let d = target - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.yaw += d * Math.min(1, dt * 3.2);
        const climb = (ahead.y - this.pos.y) / Math.max(0.5, Math.hypot(ahead.x - this.pos.x, ahead.z - this.pos.z));
        this.pitch += (THREE.MathUtils.clamp(climb * 0.5, -0.25, 0.3) - 0.04 - this.pitch) * Math.min(1, dt * 2.5);
      }
      if (performance.now() - this.lastLook > 1600) { this.lookYaw *= 1 - Math.min(1, dt * 2); this.lookPitch *= 1 - Math.min(1, dt * 2); }
    } else {
      let fx = 0, fz = 0;
      const K = this.keys;
      if (K.has('w') || K.has('arrowup')) fz -= 1; if (K.has('s') || K.has('arrowdown')) fz += 1;
      if (K.has('a')) fx -= 1; if (K.has('d')) fx += 1;
      if (K.has('arrowleft')) this.yaw += dt * 1.8; if (K.has('arrowright')) this.yaw -= dt * 1.8;
      fx += this.joy.x; fz += this.joy.y;
      if (this.flutePlaying) { fx = 0; fz = 0; }
      const L = Math.hypot(fx, fz);
      if (L > 0.05) {
        const base = 2.6 * this.speedMul;
        const sp = (K.has('shift') ? base * 1.8 : base) * Math.min(1, L) / L;
        const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
        const dx = (fx * cos + fz * sin) * sp * dt, dz = (-fx * sin + fz * cos) * sp * dt;
        const x0 = this.pos.x, z0 = this.pos.z;
        this._tryMove(dx, dz); moved = Math.hypot(this.pos.x - x0, this.pos.z - z0);
      }
      this.s = nearestS(path, new THREE.Vector3(this.pos.x, this.y, this.pos.z));
    }
    this.dist += moved;
    const bob = this.reduced ? 0 : Math.sin(this.dist * 5.2) * 0.035 * Math.min(1, moved / (dt * 1.2 + 1e-6));
    this.camera.position.set(this.pos.x, this.y + EYE + bob, this.pos.z);
    this.camera.rotation.set(this.pitch + this.lookPitch, this.yaw + this.lookYaw, 0, 'YXZ');

    this._updateDoors(dt);
    this._updateRoom();
    this.fp.update(dt, { moving: Math.min(1, moved / (dt * 1.2 + 1e-6)), yaw: this.yaw + this.lookYaw, reduced: this.reduced });
    this._updateMarkers(t);
    this._updateHud();
  }

  // --- the flute ---
  _roomAt() {
    if (this.y < F2 - 0.3 || this.pos.x < -40.35 || this.pos.x > -30.8) return null;
    if (this.pos.z > -38.4 && this.pos.z < -28.1) return 'A206';
    if (this.pos.z > -27.9 && this.pos.z < -17.6) return 'A207';
    return null;
  }
  _updateRoom() {
    const r = this._roomAt();
    if (r !== this.room) {
      this.room = r;
      if (r && !this.flutePlaying) this.toast(`${r}: you can play your flute here`);
      if (!r && this.flutePlaying) this.stopFlute();
    }
    this.$('.hud-flute').hidden = !this.room || this.flutePlaying;
  }
  startFlute() {
    if (!this.room || this.flutePlaying) return;
    this.synth.unlock();              // audio must start from a tap or key press
    this.synth.onstate = () => this._soundStatus();
    this.flutePlaying = true; this.playing = false; this.hold = 0; this.hideCard(); this._syncPlay();
    this.keys.clear(); this.joy = { x: 0, y: 0 };
    this.hud.classList.add('is-playing'); this.$('.hud-pads').hidden = false;
    this.$('.hud-pads-room').textContent = this.room === 'A206' ? 'A206 warm-up room' : 'A207 audition room';
    this.$('.hud-pads-hint').textContent = matchMedia('(pointer: coarse)').matches
      ? 'Hold a note to play it. Slide across to change notes.'
      : 'Hold A to K (or 1 to 8) to play. Shift plays an octave up. P or Esc to stop.';
    this.fp.setPlaying(true); this.fp.setFingering(null);
    this._soundStatus(); setTimeout(() => this._soundStatus(), 400);
  }
  _soundStatus() {
    const el = this.$('.hud-sound'); if (!el) return;
    const st = this.synth.state(), ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    el.dataset.state = st;
    el.textContent = st === 'running'
      ? (ios ? 'Sound on. Nothing? Turn the volume up and check the silent switch.' : 'Sound on. Nothing? Turn the volume up.')
      : st === 'none' ? 'This browser can\'t make sound.' : 'Tap a note to turn the sound on.';
  }
  stopFlute() {
    if (!this.flutePlaying) return;
    this._stopScale(); this.held = []; this._padNote = null; this.synth.noteOff(); this.synth.release(); this._litPad(-1);
    this.flutePlaying = false; this.hud.classList.remove('is-playing'); this.$('.hud-pads').hidden = true;
    this.fp.setPlaying(false); this.fp.setFingering(null);
  }
  _press(src, i) {
    if (src !== 'scale') this._stopScale();
    if (src === 'pad') this._padNote = i;
    this.held = this.held.filter((h) => h.src !== src); this.held.push({ src, i });
    this._sound(i);
  }
  _release(src) {
    const before = this.held.length; this.held = this.held.filter((h) => h.src !== src);
    if (src === 'pad') this._padNote = null;
    if (before === this.held.length) return;
    const last = this.held[this.held.length - 1];
    if (last) this._sound(last.i); else { this.synth.noteOff(); this._litPad(-1); this.fp.setFingering(null); }
  }
  _sound(i) {
    const n = NOTES[i], up = this.octUp || this.shift;
    this.synth.noteOn(midiHz(n.midi + (up ? 12 : 0)));
    this.fp.setFingering(n.f); this._litPad(i); this._cur = i;
  }
  _repitch() { if (this.flutePlaying && this.held.length) this._sound(this.held[this.held.length - 1].i); }
  _litPad(i) { this.hud.querySelectorAll('.hud-pad').forEach((p, j) => p.classList.toggle('on', j === i)); }
  playScale() {
    this._stopScale(); this.held = [];
    const seq = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0]; let k = 0;
    const step = () => {
      if (!this.flutePlaying) return;
      if (k >= seq.length) { this._release('scale'); this._scaleTimer = null; return; }
      const last = k === seq.length - 1;
      this._press('scale', seq[k++]);
      this._scaleTimer = setTimeout(() => {
        // a tiny gap between notes so each one is tongued
        this.synth.noteOff();
        this._scaleTimer = setTimeout(step, 40);
      }, last ? 900 : 300);
    };
    step();
  }
  _stopScale() { if (this._scaleTimer) { clearTimeout(this._scaleTimer); this._scaleTimer = null; this.held = this.held.filter((h) => h.src !== 'scale'); if (!this.held.length) { this.synth.noteOff(); this._litPad(-1); this.fp.setFingering(null); } } }
  renderOverlay(renderer) { if (this.active) this.fp.render(renderer); }

  _nextCp() { return this.path.cps.find((c) => c.s > this.s + 0.3) || this.path.cps[this.path.cps.length - 1]; }

  _updateMarkers(t) {
    const next = this._nextCp();
    this.beacon.position.copy(next.pos);
    this.beaconGem.position.y = 2.3 + Math.sin(t * 2.4) * 0.12; this.beaconGem.rotation.y = t * 1.6;
    const sc = 1 + 0.12 * Math.sin(t * 3); this.beaconRing.scale.set(sc, sc, sc);
    const camD = Math.hypot(next.pos.x - this.pos.x, next.pos.z - this.pos.z);
    this.beacon.visible = camD > 3.5;
    // chevrons: steady solid markers; only those already walked past (or far ahead) are hidden
    const zero = new THREE.Matrix4().makeScale(0, 0, 0); let dirty = false;
    for (let i = 0; i < this.chevS.length; i++) {
      const ds = this.chevS[i] - this.s, vis = ds > 0.4 && ds < 70;
      if (vis !== this._chevVis[i]) { this._chevVis[i] = vis; this.chev.setMatrixAt(i, vis ? this._chevBase[i] : zero); dirty = true; }
    }
    if (dirty) this.chev.instanceMatrix.needsUpdate = true;
  }

  _updateHud() {
    const next = this._nextCp();
    const remaining = this.mode === 'guided' ? Math.max(0, next.s - this.s) : next.pos.distanceTo(new THREE.Vector3(this.pos.x, this.y, this.pos.z));
    this.$('.hud-obj-t').textContent = next.title;
    this.$('.hud-obj-d').textContent = remaining < 1 ? 'Here' : `${Math.round(remaining)} m, about ${Math.max(1, Math.round(remaining / 1.35))} s`;
    this.$('.hud-progress-fill').style.width = (this.s / this.path.length) * 100 + '%';
    this.$('.hud-floor').textContent = this.y > F2 - 0.3 ? 'A-Building, 2nd floor' : this.y > 0.3 ? 'Stairs' : this._insideA() ? 'A-Building, 1st floor' : 'Outside';
    this._drawCompass(); this._drawMap(next);
  }
  _insideA() { return this.pos.x > -70 && this.pos.x < -22 && this.pos.z > -88 && this.pos.z < 55; }

  _drawCompass() {
    const g = this.compass, W = 440, Hh = 48; g.clearRect(0, 0, W, Hh);
    const heading = ((-(this.yaw + this.lookYaw) * 180) / Math.PI + 360) % 360; // 0 = north
    g.font = '600 20px "Atkinson Hyperlegible", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 15) {
      let off = d - heading; off = ((off + 540) % 360) - 180;
      const x = W / 2 + off * 3.2; if (x < 0 || x > W) continue;
      const lbl = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d];
      g.fillStyle = lbl ? '#ffffff' : 'rgba(255,255,255,.45)';
      if (lbl) g.fillText(lbl, x, 26); else g.fillRect(x - 1, d % 45 === 0 ? 18 : 22, 2, d % 45 === 0 ? 14 : 8);
    }
    g.fillStyle = '#F4A42B'; g.beginPath(); g.moveTo(W / 2 - 7, 2); g.lineTo(W / 2 + 7, 2); g.lineTo(W / 2, 11); g.fill();
  }

  _drawMap(next) {
    const g = this.map, W = 320, R = 60; // metres from centre
    const k = W / (2 * R), cx = this.pos.x, cz = this.pos.z;
    const X = (x) => W / 2 + (x - cx) * k, Z = (z) => W / 2 + (z - cz) * k;
    g.clearRect(0, 0, W, W);
    g.save(); g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, Math.PI * 2); g.clip();
    g.fillStyle = 'rgba(23,33,43,.86)'; g.fillRect(0, 0, W, W);
    const upper = this.y > F2 - 0.3;
    for (const f of this.campus.footprints) {
      if (f.kind === 'room2' && !upper) continue;
      if (f.kind === 'room1' && upper) continue;
      if ((f.kind === 'room1' || f.kind === 'room2') && !this._insideA() && !upper) { /* show rooms only when near */ if (Math.hypot(cx + 46, cz + 16) > 90) continue; }
      g.fillStyle = f.kind === 'lot' ? 'rgba(255,255,255,.08)' : f.kind === 'court' ? 'rgba(80,140,200,.25)' : f.kind === 'target' ? 'rgba(244,164,43,.12)' : f.kind.startsWith('room') ? (f.hot ? 'rgba(244,164,43,.55)' : 'rgba(255,255,255,.12)') : 'rgba(255,255,255,.22)';
      g.strokeStyle = f.kind === 'target' ? '#F4A42B' : 'rgba(255,255,255,.35)'; g.lineWidth = f.kind === 'target' ? 2.5 : 1;
      g.fillRect(X(f.x1), Z(f.z1), (f.x2 - f.x1) * k, (f.z2 - f.z1) * k); g.strokeRect(X(f.x1), Z(f.z1), (f.x2 - f.x1) * k, (f.z2 - f.z1) * k);
      if (f.kind.startsWith('room') && (f.x2 - f.x1) * k > 26) { g.fillStyle = f.hot ? '#1F2A36' : 'rgba(255,255,255,.7)'; g.font = '600 12px "Atkinson Hyperlegible", sans-serif'; g.textAlign = 'center'; g.fillText(f.label, X((f.x1 + f.x2) / 2), Z((f.z1 + f.z2) / 2) + 4); }
    }
    // route
    g.strokeStyle = '#F4A42B'; g.lineWidth = 4; g.lineJoin = 'round'; g.setLineDash([8, 6]); g.beginPath();
    this.path.pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#F4A42B'; g.beginPath(); g.arc(X(next.pos.x), Z(next.pos.z), 7, 0, Math.PI * 2); g.fill();
    // player
    g.translate(W / 2, W / 2); g.rotate(-(this.yaw + this.lookYaw));
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 9); g.lineTo(0, 4); g.lineTo(-9, 9); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '700 16px "Atkinson Hyperlegible", sans-serif'; g.textAlign = 'center'; g.fillText('N', W / 2, 22);
  }
}
