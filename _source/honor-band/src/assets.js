import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// ---------------------------------------------------------------------------
// Realism pass with free CC0 assets from Poly Haven (polyhaven.com):
//   sky      kloofendal_48d_partly_cloudy_puresky (tonemapped, 2k)
//   ground   asphalt_02, asphalt_04, leafy_grass  (packed luminance detail + normal)
//   walls    painted_plaster_wall, exterior_wall_cladding_03, white_stucco_02, white_plaster_02
//   floors   30 cm tile grid made here, with terrazzo_tiles grain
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

// Grain and relief projected in world space (no UVs needed). Each face gets a tangent frame
// from its normal: walls run the texture horizontally with "up" as up, floors and roofs lie flat.
function patchSurface(mat, { detail, normal = null, scale = 2.4, strength = 0.3, bump = 0.6, key }) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      sDetail: { value: detail }, sNormal: { value: normal }, sScale: { value: scale },
      sStrength: { value: strength }, sBump: { value: normal ? bump : 0 },
    });
    worldVaryings(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D sDetail; uniform sampler2D sNormal; uniform float sScale, sStrength, sBump;
        vec3 sN, sT, sB; vec2 sUV;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          sN = normalize(vWNorm);
          vec3 up = abs(sN.y) > 0.7 ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0);
          sT = normalize(cross(up, sN)); sB = cross(sN, sT);
          sUV = vec2(dot(vWPos, sT), dot(vWPos, sB)) / sScale;
          float d = texture2D(sDetail, sUV).r * 2.0;
          diffuseColor.rgb *= mix(1.0, d, sStrength);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (sBump > 0.0) {
          vec3 tn = texture2D(sNormal, sUV).xyz * 2.0 - 1.0;
          vec3 wn = normalize(sT * tn.x * sBump + sB * tn.y * sBump + sN * tn.z);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
        }`);
  };
  mat.customProgramCacheKey = () => 'surface-' + key;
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

  // --- building skins: exterior cladding, stucco bands, painted interior plaster, terrazzo floors
  const tex = (f, srgb = false) => load(f).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; });
  const walls = Promise.all(['wall_detail', 'clad_d', 'clad_n', 'stucco_d', 'stucco_n', 'plaster_d', 'plaster_n', 'vct_d', 'vct_n'].map((f) => tex(f + '.jpg')))
    .then(([wd, cd, cn, sd, sn, pd, pn, td, tn]) => {
      const M = campus.materials;
      if (M.white) patchSurface(M.white, { detail: cd, normal: cn, scale: 3.0, strength: 0.32, bump: 0.9, key: 'clad' });
      for (const k of ['grey', 'charcoal', 'blue', 'teal']) if (M[k]) patchSurface(M[k], { detail: sd, normal: sn, scale: 2.2, strength: 0.28, bump: 0.6, key: 'stucco' });
      if (M.concrete) patchSurface(M.concrete, { detail: sd, normal: sn, scale: 1.8, strength: 0.25, bump: 0.5, key: 'concrete' });
      if (M.roof) patchSurface(M.roof, { detail: wd, scale: 3.5, strength: 0.3, key: 'roof' });
      if (M.wall) patchSurface(M.wall, { detail: pd, normal: pn, scale: 2.0, strength: 0.1, bump: 0.35, key: 'plaster' });
      if (M.floor) {
        patchSurface(M.floor, { detail: td, normal: tn, scale: 2.44, strength: 0.55, bump: 0.8, key: 'vct' });   // 30 cm school floor tiles
        M.floor.roughness = 0.28; M.floor.envMapIntensity = 0.12; // a little polish
      }
      // indoor surfaces shouldn't pick up the blue sky
      for (const k of ['wall', 'ceiling', 'ceilTile', 'tile', 'desk', 'board', 'leaf', 'chair', 'wood', 'gymFloor']) if (M[k]) M[k].envMapIntensity = 0;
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
