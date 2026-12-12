import * as THREE from 'three';
import { upgradeScene } from './assets.js';
import { buildStreetscape } from './streetscape.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { buildCampus } from './campus.js';
import { Walker, ROUTES, routePath } from './walk.js';

const VIEWS = {
  campus: { pos: [-260, 230, 300], target: [10, 0, -60] },
  arrival: { pos: [-150, 100, 215], target: [-25, 0, 40] },
  inside: { pos: [-5, 72, 25], target: [-46, 3, -22] },
  gym: { pos: [140, 80, 170], target: [40, 0, 40] },
};

export class CampusViewer {
  constructor(el) {
    this.el = el;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const canvasWrap = document.createElement('div'); canvasWrap.className = 'viewer-canvas'; el.appendChild(canvasWrap);
    const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
    r.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.6 : 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    canvasWrap.appendChild(r.domElement); this.renderer = r;
    const lr = new CSS2DRenderer(); lr.domElement.className = 'viewer-labels'; canvasWrap.appendChild(lr.domElement); this.labelRenderer = lr;

    const scene = new THREE.Scene(); this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.5, 3000);
    this.fpCamera = new THREE.PerspectiveCamera(72, 1, 0.08, 3200);

    // sky dome (early winter morning)
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x7fa6cf) }, mid: { value: new THREE.Color(0xc9d6e2) }, bottom: { value: new THREE.Color(0xf1d9bd) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, h)) : mix(bottom, mid, smoothstep(-0.05, 0.12, h)); gl_FragColor = vec4(c, 1.0); }',
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), this.skyMat); this.sky.renderOrder = -10; this.sky.frustumCulled = false; scene.add(this.sky);

    const hemi = new THREE.HemisphereLight(0xdfe9f5, 0x8d8466, 1.35); scene.add(hemi); this.hemi = hemi;
    const sun = new THREE.DirectionalLight(0xffe2bf, 2.1);
    sun.position.set(160, 70, 110); sun.target.position.set(0, 0, -40);
    sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 700 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
    scene.add(sun, sun.target); this.sun = sun;
    this.amb = new THREE.AmbientLight(0xffffff, 0.35); scene.add(this.amb);

    this.campus = buildCampus(scene, r);
    buildStreetscape(this.campus);

    // route ribbons for overview
    this.routeGroup = new THREE.Group(); scene.add(this.routeGroup);
    this.routeVis = {};
    for (const key of Object.keys(ROUTES)) {
      const p = routePath(key);
      const curve = new THREE.CurvePath();
      for (let i = 1; i < p.pts.length; i++) curve.add(new THREE.LineCurve3(p.pts[i - 1].clone().setY(p.pts[i - 1].y + 0.6), p.pts[i].clone().setY(p.pts[i].y + 0.6)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(80, Math.round(p.length * 1.5)), 1.3, 8, false), new THREE.MeshBasicMaterial({ color: 0xf4a42b }));
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const g = new THREE.Group(); g.add(tube, pulse); g.visible = false; this.routeGroup.add(g);
      this.routeVis[key] = { g, curve, len: p.length, pulse };
    }

    const controls = new OrbitControls(this.camera, r.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.47; controls.minDistance = 25; controls.maxDistance = 700;
    controls.screenSpacePanning = false; this.controls = controls;
    this.setView('arrival', true);

    this.walker = new Walker({ scene, camera: this.fpCamera, campus: this.campus, el, onExit: () => this.exitWalk() });
    this.walker.fp.init(r);
    this.assetsReady = upgradeScene(this);

    this.clock = new THREE.Clock();
    this._tween = null; this.mode = 'overview';
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
    this.visible = true;
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting || this.mode === 'walk'; }).observe(el);
    r.setAnimationLoop(() => this.frame());
    this.showRoute('jensen');
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h); this.labelRenderer.setSize(w, h);
    for (const c of [this.camera, this.fpCamera]) { c.aspect = w / h; c.updateProjectionMatrix(); }
    this.walker?.fp.setAspect(w / h);
  }

  setView(name, instant) {
    const v = VIEWS[name]; if (!v) return;
    const toPos = new THREE.Vector3(...v.pos), toT = new THREE.Vector3(...v.target);
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.camera.position.copy(toPos); this.controls.target.copy(toT); this.controls.update(); return; }
    this._tween = { t: 0, fromP: this.camera.position.clone(), fromT: this.controls.target.clone(), toP: toPos, toT };
  }

  setCutaway(level) { // 'none' | 'roof' | 'floor2'
    const g = this.campus.groups;
    g.roof.visible = level === 'none';
    g.aUpper.visible = level !== 'floor2';
    this.cutaway = level;
  }

  showRoute(key) {
    Object.entries(this.routeVis).forEach(([k, v]) => (v.g.visible = k === key)); this.routeKey = key;
    Object.entries(this.campus.yourCars).forEach(([k, c]) => (c.visible = k === ROUTES[key].car));
    const L = this.campus.labels; const fow = key === 'fowler';
    L.fowlerLot.visible = L.fowlerGate.visible = fow; L.jensenLot.visible = L.southGate.visible = !fow;
    L.rooms.visible = L.a.visible = key !== 'gym';
    L.drive3.visible = fow; L.drive1.visible = L.drive2.visible = !fow;
    for (const o of Object.values(L)) o.element.style.display = o.visible ? '' : 'none';
  }

  setFog(on) {
    this.fog = on;
    if (on) { this.scene.fog = new THREE.Fog(0xd5dbe0, 8, 160); this.skyMat.uniforms.top.value.set(0xc4ccd3); this.skyMat.uniforms.mid.value.set(0xd5dbe0); this.skyMat.uniforms.bottom.value.set(0xd8dde1); this.sun.intensity = 0.6; }
    else { this.scene.fog = null; this.skyMat.uniforms.top.value.set(0x7fa6cf); this.skyMat.uniforms.mid.value.set(0xc9d6e2); this.skyMat.uniforms.bottom.value.set(0xf1d9bd); this.sun.intensity = 2.1; }
    this.applySky();
  }

  // photo sky when it has loaded and the morning is clear; the plain gradient dome otherwise
  applySky() {
    const photo = !!this.skyTex && !this.fog;
    this.scene.background = photo ? this.skyTex : null;
    this.sky.visible = !photo;
    if (this.envTex) {
      this.scene.environmentIntensity = this.fog ? 0.3 : 0.55;
      this.hemi.intensity = this.fog ? 1.3 : 1.2; this.amb.intensity = this.fog ? 0.32 : 0.28;
    }
  }

  startWalk(key) {
    this.mode = 'walk'; this._home = { parent: this.el.parentNode, next: this.el.nextSibling };
    document.body.appendChild(this.el); this.el.classList.add('is-walking'); document.body.classList.add('walking');
    this.labelRenderer.domElement.style.display = 'none';
    this.campus.groups.labels.visible = false; this.routeGroup.visible = false;
    this.campus.groups.roof.visible = true; this.campus.groups.aUpper.visible = true;
    this.campus.fence.detail.visible = true; this.campus.fence.panel.visible = false;
    this.walker.start(key);
    requestAnimationFrame(() => this.resize());
    this.el.dispatchEvent(new CustomEvent('walkchange', { detail: true, bubbles: true }));
  }

  exitWalk() {
    this.mode = 'overview'; this.el.classList.remove('is-walking'); document.body.classList.remove('walking');
    if (this._home?.parent) this._home.parent.insertBefore(this.el, this._home.next);
    this.labelRenderer.domElement.style.display = '';
    this.campus.groups.labels.visible = true; this.routeGroup.visible = true; this.setCutaway(this.cutaway || 'none');
    this.campus.fence.detail.visible = false; this.campus.fence.panel.visible = true;
    requestAnimationFrame(() => this.resize());
    this.el.dispatchEvent(new CustomEvent('walkchange', { detail: false, bubbles: true }));
  }

  frame() {
    const dt = this.clock.getDelta(), t = this.clock.elapsedTime;
    if (!this.visible && this.mode !== 'walk') return;
    if (this.mode === 'walk') {
      this.walker.update(dt, t);
      this.sky.position.copy(this.fpCamera.position);
      this.renderer.render(this.scene, this.fpCamera);
      this.walker.renderOverlay(this.renderer);
      return;
    }
    if (this._tween) {
      const tw = this._tween; tw.t = Math.min(1, tw.t + dt / 1.4); const e = tw.t < 0.5 ? 4 * tw.t ** 3 : 1 - (-2 * tw.t + 2) ** 3 / 2;
      this.camera.position.lerpVectors(tw.fromP, tw.toP, e); this.controls.target.lerpVectors(tw.fromT, tw.toT, e);
      if (tw.t >= 1) this._tween = null;
    }
    const rv = this.routeVis[this.routeKey];
    if (rv) { const u = (t * 12 / rv.len) % 1; rv.pulse.position.copy(rv.curve.getPointAt(u)); }
    Object.values(this.campus.yourCars).forEach((c) => { if (c.userData.ring) { const s = 1 + 0.1 * Math.sin(t * 3); c.userData.ring.scale.set(s, s, s); } });
    this.controls.update();
    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }
}
