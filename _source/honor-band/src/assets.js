import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// ---------------------------------------------------------------------------
// Realism pass with free CC0 assets from Poly Haven (polyhaven.com):
//   sky      kloofendal_48d_partly_cloudy_puresky (tonemapped, 2k)
//   ground   asphalt_02, asphalt_04, leafy_grass  (packed luminance detail + normal)
//   walls    painted_plaster_wall                (luminance detail)
//   models   SchoolChair_01, outdoor_table_chair_set_01 (512px WebP, meshopt)
// Everything loads after the scene is on screen; if any file fails, the
// hand-built look simply stays.
// ---------------------------------------------------------------------------
const BASE = 'assets3d/';

function worldVaryings(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNorm;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 dwp = vec4(transformed, 1.0); vec3 dwn = objectNormal;
      #ifdef USE_INSTANCING
        dwp = instanceMatrix * dwp; dwn = mat3(instanceMatrix) * dwn;
      #endif
      vWPos = (modelMatrix * dwp).xyz; vWNorm = normalize(mat3(modelMatrix) * dwn);`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNorm;');
}

// paved/grass detail chosen from the painted map colour, so every stripe and lawn stays put
function patchGround(mat, detail, strength) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.detailMap = { value: detail };
    shader.uniforms.detailStrength = { value: strength };
    worldVaryings(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D detailMap; uniform float detailStrength;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 base = diffuseColor.rgb;
          vec3 dA = texture2D(detailMap, vWPos.xz / 3.2).rgb;           // fine grain, ~3 m tiles
          float big = texture2D(detailMap, vWPos.zx / 41.0).g;        // broad patches, hides tiling
          float green = smoothstep(0.015, 0.07, base.g - max(base.r, base.b));
          float bright = smoothstep(0.12, 0.35, dot(base, vec3(0.299, 0.587, 0.114)));
          float d = mix(mix(dA.r, dA.g, bright), dA.b, green) * 2.0;
          float fade = 1.0 - smoothstep(60.0, 260.0, distance(cameraPosition, vWPos));
          diffuseColor.rgb *= mix(1.0, d, detailStrength * (0.45 + 0.55 * fade));
          diffuseColor.rgb *= mix(1.0, big * 2.0, 0.22 + 0.18 * green);
        }`);
  };
  mat.customProgramCacheKey = () => 'ground-detail';
  mat.needsUpdate = true;
}

// plaster grain projected in world space (no UVs needed), picked by the face direction
function patchWall(mat, detail, strength) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wallDetail = { value: detail };
    shader.uniforms.wallStrength = { value: strength };
    worldVaryings(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D wallDetail; uniform float wallStrength;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 an = abs(vWNorm);
          vec2 uv = (an.x > an.y && an.x > an.z) ? vWPos.zy : (an.z > an.y ? vWPos.xy : vWPos.xz);
          float d = texture2D(wallDetail, uv / 2.4).r * 2.0;
          diffuseColor.rgb *= mix(1.0, d, wallStrength);
        }`);
  };
  mat.customProgramCacheKey = () => 'wall-detail-' + strength;
  mat.needsUpdate = true;
}

export async function upgradeScene(viewer) {
  const { renderer, scene, campus } = viewer;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tl = new THREE.TextureLoader();
  const load = (f) => tl.loadAsync(BASE + f);
  const done = [];

  // --- sky: background plus image-based lighting and reflections
  const sky = load('sky.jpg').then((t) => {
    t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromEquirectangular(t).texture; pm.dispose();
    viewer.skyTex = t; viewer.envTex = env;
    scene.environment = env; scene.environmentIntensity = 0.5;
    scene.backgroundIntensity = 0.95;
    viewer.applySky();
    done.push('sky');
  });

  // --- ground detail and relief
  const ground = Promise.all([load('ground_detail.jpg'), load('ground_normal.jpg')]).then(([d, n]) => {
    for (const t of [d, n]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; }
    d.colorSpace = THREE.NoColorSpace; // raw luminance, not colour
    const g = campus.ground;
    patchGround(g.core.material, d, 0.55);
    patchGround(g.outer.material, d, 0.45);
    const r = g.coreRect; const n2 = n.clone(); n2.repeat.set((r.x2 - r.x1) / 3.2, (r.z2 - r.z1) / 3.2); n2.needsUpdate = true;
    g.core.material.normalMap = n2; g.core.material.normalScale = new THREE.Vector2(0.55, 0.55);
    g.core.material.roughness = 0.95; g.core.material.needsUpdate = true;
    done.push('ground');
  });

  // --- walls, curbs and roofs
  const walls = load('wall_detail.jpg').then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = THREE.NoColorSpace;
    const M = campus.materials;
    for (const k of ['grey', 'charcoal', 'roof', 'blue', 'teal']) if (M[k]) patchWall(M[k], t, 0.3);
    if (M.white) patchWall(M.white, t, 0.2);
    if (M.concrete) patchWall(M.concrete, t, 0.22);
    if (M.wall) patchWall(M.wall, t, 0.08);                 // interior drywall: barely there
    // indoor surfaces shouldn't pick up the blue sky
    for (const k of ['wall', 'floor', 'ceiling', 'ceilTile', 'tile', 'desk', 'board', 'leaf', 'chair', 'wood', 'gymFloor']) if (M[k]) M[k].envMapIntensity = 0;
    done.push('walls');
  });

  // --- furniture models
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const prep = (gltf) => {
    const s = gltf.scene;
    s.traverse((o) => { if (o.isMesh) { o.castShadow = !coarse; o.receiveShadow = true; if (o.material) o.material.envMapIntensity = 0.5; } });
    return s;
  };
  const chairs = gl.loadAsync(BASE + 'SchoolChair_01.glb').then((g) => {
    const src = prep(g);
    for (const c of campus.furniture.chairs) {
      const m = src.clone(); m.position.set(c.x, c.y, c.z);
      m.rotation.y = c.face < 0 ? Math.PI / 2 : -Math.PI / 2; // model faces +z; turn to face -x or +x
      campus.groups.aUpper.add(m);
    }
    campus.furniture.fallback.filter((o) => o.material === campus.materials.chair).forEach((o) => { o.visible = false; });
    done.push('chairs');
  });
  const patio = gl.loadAsync(BASE + 'outdoor_table_chair_set_01.glb').then((g) => {
    const src = prep(g);
    campus.furniture.patio.forEach((p, i) => {
      const m = src.clone(); m.position.set(p.x, 0, p.z); m.rotation.y = (i % 2 ? 0.35 : -0.25) + (i % 3) * 1.1;
      campus.root.add(m);
    });
    campus.furniture.fallback.filter((o) => o.material === campus.materials.alu).forEach((o) => { o.visible = false; });
    done.push('patio');
  });

  const res = await Promise.allSettled([sky, ground, walls, chairs, patio]);
  res.forEach((r) => { if (r.status === 'rejected') console.warn('Asset upgrade skipped:', r.reason?.message || r.reason); });
  viewer.assetsLoaded = done;
  return done;
}
