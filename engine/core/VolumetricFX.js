import * as THREE from 'three';
import { POST_INK_LAYER } from './ComicInkPass.js';

/**
 * VolumetricFX — Production-grade, 100% deterministic real Smoke & Powder VFX
 * for pure Three.js (@codebruhh Comic Ink Edition).
 *
 * - Single-draw-call instanced GLSL domain-warped FBM volumetric smoke puffs with
 *   pseudo-3D normal lighting, rim scatter, curl turbulence, world-core explosion heat,
 *   and true depth-buffer soft-particle fading (`ComicInkPass` Layer 2).
 * - Dual-layer real powder system:
 *   1) High-count ballistic air-drag micro-grains + clumps (`THREE.Points`) with floor settling
 *   2) Airy domain-warped matte aerosol powder mist (`InstancedBufferGeometry`)
 *   3) Optional settling ground dust splatter decal (`floorY`)
 * - Pure analytical function of clock `t` -> 100% identical across parallel render workers.
 */

const clamp01 = (x) => Math.max(0, Math.min(1, x));

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
}

function createRng(seed = 1337) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ============================================================================
// 1. DOMAIN-WARPED FBM VOLUMETRIC SMOKE SHADER (Zero Circular "Cotton Balls"!)
// ============================================================================

const SMOKE_VERT = /* glsl */ `
  attribute vec3 aCenter;
  attribute float aSize;
  attribute float aRot;
  attribute float aAlpha;
  attribute float aAge;
  attribute float aSeed;
  attribute vec3 aTint;
  attribute float aHeat;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vAge;
  varying float vSeed;
  varying float vViewZ;
  uniform float uStretchX;

  varying vec3 vTint;
  varying float vHeat;

  void main() {
    vUv = uv;
    vAlpha = aAlpha;
    vAge = aAge;
    vSeed = aSeed;
    vTint = aTint;
    vHeat = aHeat;

    vec4 mvCenter = modelViewMatrix * vec4(aCenter, 1.0);
    float c = cos(aRot);
    float s = sin(aRot);
    vec2 localPos = vec2(position.x * aSize / max(0.35, uStretchX), position.y * aSize);
    vec2 rotPos = vec2(localPos.x * c - localPos.y * s, localPos.x * s + localPos.y * c);
    mvCenter.xy += rotPos;

    vViewZ = -mvCenter.z;
    gl_Position = projectionMatrix * mvCenter;
  }
`;

const SMOKE_FRAG = /* glsl */ `
  #include <packing>
  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;
  uniform float uSoftness;
  uniform vec3 uLightColor;
  uniform vec3 uShadowColor;
  uniform vec3 uRimColor;
  uniform vec3 uLightDir;
  uniform float uCelSteps;
  uniform float uDensity;
  uniform float uNoiseScale;
  uniform float uWarpStrength;
  uniform float uUsePerTint;
  uniform float uStretchX;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vAge;
  varying float vSeed;
  varying float vViewZ;
  varying vec3 vTint;
  varying float vHeat;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.52;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.05 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    if (vAlpha <= 0.004) discard;

    // 1. Exact depth occlusion & soft-particle intersection fade against scene depth
    float softFade = 1.0;
    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
      float sceneFragZ = texture2D(uSceneDepth, screenUv).x;
      float sceneLinearDepth = -perspectiveDepthToViewZ(sceneFragZ, uNear, uFar);
      float depthDiff = sceneLinearDepth - vViewZ;
      if (depthDiff < -0.02) discard;
      softFade = smoothstep(-0.02, max(0.05, uSoftness), depthDiff);
    }

    // 2. Domain-warped 4-octave FBM cloud silhouette (completely eliminates circular discs!)
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    vec2 seedOff = vec2(vSeed * 13.7, vSeed * 29.3 - vAge * 1.55);
    vec2 q = p * uNoiseScale + seedOff;
    vec2 warp = vec2(
      fbm(q + vec2(0.0, 0.0)) - 0.5,
      fbm(q + vec2(5.2, 1.3)) - 0.5
    );
    float n1 = fbm(q + warp * uWarpStrength);
    float n2 = fbm(q + warp * uWarpStrength + vec2(0.22, -0.18));

    // Distort radial edge with warped FBM for curling wispy tendrils
    float warpedR = r + (0.52 - n1) * 0.72;
    float edgeSoft = mix(0.32, 0.52, vAge);
    float coreMask = 1.0 - smoothstep(0.18, 0.96, warpedR);
    float erode = mix(0.08, 0.44, pow(vAge, 1.15));
    float billow = coreMask * (0.45 + 0.95 * n1);
    float mask = smoothstep(erode, erode + edgeSoft, billow);

    // Extra soft feather near quad border so quad edges are 100% invisible
    float quadEdge = 1.0 - smoothstep(0.76, 1.0, r);
    float alpha = clamp(mask * quadEdge * vAlpha * uDensity * softFade, 0.0, 1.0);
    if (alpha <= 0.005) discard;

    // 3. Pseudo-3D billowing normal + directional key light + rim scattering
    float nz = sqrt(max(0.0, 1.0 - min(1.0, dot(p, p))));
    vec3 bump = vec3((n1 - n2) * 2.2, (n2 - n1) * 2.0, 0.0);
    vec3 N = normalize(vec3(p * 0.75, nz) + bump);
    float ndl = clamp(dot(N, normalize(uLightDir)) * 0.5 + 0.5, 0.0, 1.0);
    ndl = clamp(ndl * 0.75 + n1 * 0.35, 0.0, 1.0);

    if (uCelSteps > 1.5) {
      ndl = floor(ndl * uCelSteps + 0.35) / uCelSteps;
    }

    vec3 col;
    if (uUsePerTint > 0.5) {
      // Vivid multi-color pigment mode (e.g. Holi powder): shade directly from pure pigment
      vec3 darkPigment = vTint * 0.52;
      vec3 lightPigment = mix(vTint, vec3(1.0), 0.22);
      col = mix(darkPigment, lightPigment, ndl);
    } else {
      col = mix(uShadowColor, uLightColor, ndl) * vTint;
    }

    float rim = pow(clamp(1.0 - nz, 0.0, 1.0), 2.0) * (0.4 + 0.6 * n1);
    col = mix(col, uUsePerTint > 0.5 ? mix(vTint, vec3(1.0), 0.55) : uRimColor, rim * 0.35);

    // World-core explosion firelight (only puffs near the blast core glow!)
    if (vHeat > 0.01) {
      float fireNoise = smoothstep(0.30, 0.78, n1) * (1.0 - r * 0.55);
      vec3 fireCol = mix(vec3(0.95, 0.32, 0.05), vec3(1.0, 0.82, 0.32), fireNoise);
      col = mix(col, fireCol, clamp(vHeat * (0.45 + 0.75 * fireNoise), 0.0, 0.94));
    }

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

function createVolumetricCloudMesh(count, cfg) {
  const baseGeo = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = baseGeo.index;
  geo.attributes.position = baseGeo.attributes.position;
  geo.attributes.uv = baseGeo.attributes.uv;

  const centers = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const rots = new Float32Array(count);
  const alphas = new Float32Array(count);
  const ages = new Float32Array(count);
  const seeds = new Float32Array(count);
  const tints = new Float32Array(count * 3);
  const heats = new Float32Array(count);

  geo.setAttribute('aCenter', new THREE.InstancedBufferAttribute(centers, 3));
  geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(sizes, 1));
  geo.setAttribute('aRot', new THREE.InstancedBufferAttribute(rots, 1));
  geo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(alphas, 1));
  geo.setAttribute('aAge', new THREE.InstancedBufferAttribute(ages, 1));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
  geo.setAttribute('aHeat', new THREE.InstancedBufferAttribute(heats, 1));
  geo.instanceCount = count;

  const mat = new THREE.ShaderMaterial({
    vertexShader: SMOKE_VERT,
    fragmentShader: SMOKE_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uSceneDepth: { value: null },
      uHasSceneDepth: { value: 0.0 },
      uResolution: { value: new THREE.Vector2(1080, 1920) },
      uNear: { value: 0.1 },
      uFar: { value: 100.0 },
      uSoftness: { value: cfg.softness ?? 0.35 },
      uLightColor: { value: new THREE.Color(cfg.lightColor || '#F2F4F8') },
      uShadowColor: { value: new THREE.Color(cfg.shadowColor || '#6B7485') },
      uRimColor: { value: new THREE.Color(cfg.rimColor || '#FFFFFF') },
      uLightDir: { value: new THREE.Vector3(0.45, 0.82, 0.55).normalize() },
      uCelSteps: { value: cfg.celSteps ?? 0.0 },
      uDensity: { value: cfg.density ?? 0.88 },
      uNoiseScale: { value: cfg.noiseScale ?? 2.35 },
      uWarpStrength: { value: cfg.warpStrength ?? 1.25 },
      uUsePerTint: { value: cfg.usePerTint ? 1.0 : 0.0 },
      uStretchX: { value: cfg.stretchX ?? 1.0 }
    }
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.userData.noInk = true;
  mesh.userData.postInk = true;
  mesh.layers.set(POST_INK_LAYER);

  return { mesh, geo, mat, centers, sizes, rots, alphas, ages, seeds, tints, heats };
}

// ============================================================================
// 2. SMOKE PRESETS & `createRealSmoke(options)`
// ============================================================================

export const SMOKE_PRESETS = {
  steam: {
    mode: 'continuous',
    count: 68,
    lifetime: 2.3,
    spawnRadius: 0.12,
    riseSpeed: 0.72,
    spread: 0.24,
    turbulence: 0.20,
    wind: [0.09, 0, 0.02],
    sizeStart: 0.24,
    sizeEnd: 0.84,
    opacity: 0.44,
    density: 0.76,
    noiseScale: 2.4,
    warpStrength: 1.45,
    stretchX: 1.18,
    softness: 0.28,
    lightColor: '#FFFFFF',
    shadowColor: '#D5DEE8',
    rimColor: '#FFFFFF',
    celSteps: 0,
    hotCore: 0
  },
  kitchenBurn: {
    mode: 'continuous',
    count: 78,
    lifetime: 2.8,
    spawnRadius: 0.16,
    riseSpeed: 0.74,
    spread: 0.36,
    turbulence: 0.36,
    wind: [0.14, 0, 0.05],
    sizeStart: 0.26,
    sizeEnd: 1.22,
    opacity: 0.80,
    density: 0.96,
    noiseScale: 2.2,
    warpStrength: 1.35,
    softness: 0.35,
    lightColor: '#858D9B',
    shadowColor: '#242933',
    rimColor: '#C2C9D6',
    celSteps: 0,
    hotCore: 0
  },
  campfire: {
    mode: 'continuous',
    count: 72,
    lifetime: 3.4,
    spawnRadius: 0.20,
    riseSpeed: 0.88,
    spread: 0.42,
    turbulence: 0.38,
    wind: [0.22, 0, -0.06],
    sizeStart: 0.30,
    sizeEnd: 1.40,
    opacity: 0.62,
    density: 0.86,
    noiseScale: 2.25,
    warpStrength: 1.40,
    softness: 0.40,
    lightColor: '#DCE2EB',
    shadowColor: '#667080',
    rimColor: '#FFF4E0',
    celSteps: 0,
    hotCore: 0.25
  },
  explosion: {
    mode: 'burst',
    count: 84,
    lifetime: 2.2,
    spawnRadius: 0.10,
    burstSpeed: 2.6,
    drag: 2.5,
    riseSpeed: 0.58,
    spread: 0.25,
    turbulence: 0.30,
    wind: [0.06, 0, 0],
    sizeStart: 0.38,
    sizeEnd: 1.48,
    opacity: 0.88,
    density: 1.02,
    noiseScale: 2.15,
    warpStrength: 1.50,
    softness: 0.38,
    lightColor: '#9DA4B0',
    shadowColor: '#2E323C',
    rimColor: '#FFD6A0',
    celSteps: 0,
    hotCore: 1.0
  },
  dryIce: {
    mode: 'continuous',
    count: 74,
    lifetime: 3.2,
    spawnRadius: 0.24,
    riseSpeed: -0.22,
    spread: 0.92,
    turbulence: 0.26,
    wind: [0.10, 0, 0.08],
    floorY: 0.08,
    sizeStart: 0.34,
    sizeEnd: 1.32,
    opacity: 0.54,
    density: 0.82,
    noiseScale: 1.95,
    warpStrength: 1.45,
    softness: 0.32,
    lightColor: '#F5FAFF',
    shadowColor: '#B4CCE0',
    rimColor: '#FFFFFF',
    celSteps: 0,
    hotCore: 0
  },
  exhaust: {
    mode: 'continuous',
    count: 54,
    lifetime: 1.4,
    spawnRadius: 0.06,
    riseSpeed: 0.35,
    spread: 0.22,
    turbulence: 0.22,
    wind: [1.35, 0.15, 0],
    sizeStart: 0.16,
    sizeEnd: 0.78,
    opacity: 0.72,
    density: 0.90,
    noiseScale: 2.45,
    warpStrength: 1.35,
    softness: 0.25,
    lightColor: '#CFD5DF',
    shadowColor: '#5C6574',
    rimColor: '#EEF2F8',
    celSteps: 0,
    hotCore: 0
  }
};

/**
 * Create a real domain-warped FBM volumetric 3D smoke emitter (continuous plume OR burst).
 */
export function createRealSmoke(options = {}) {
  const base = SMOKE_PRESETS[options.preset] || SMOKE_PRESETS.kitchenBurn;
  const cfg = { ...base, ...options };
  const count = cfg.count || 70;
  const rng = createRng(cfg.seed || 4099);

  const group = new THREE.Group();
  group.name = `RealSmoke_${cfg.preset || 'custom'}`;
  if (cfg.position) group.position.set(...cfg.position);

  const cloud = createVolumetricCloudMesh(count, cfg);
  group.add(cloud.mesh);

  const particles = [];
  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const rad = Math.pow(rng(), 0.6);
    const dirX = Math.sin(phi) * Math.cos(theta);
    const dirY = Math.cos(phi);
    const dirZ = Math.sin(phi) * Math.sin(theta);

    particles.push({
      phase: i / count + (rng() - 0.5) * (0.35 / count),
      lifeScale: 0.80 + rng() * 0.40,
      ox: Math.cos(theta) * rad * cfg.spawnRadius,
      oy: (rng() - 0.3) * cfg.spawnRadius * 0.4,
      oz: Math.sin(theta) * rad * cfg.spawnRadius,
      dirX, dirY, dirZ,
      speedJitter: 0.45 + rng() * 0.85,
      rot0: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 1.4,
      sizeJitter: 0.75 + rng() * 0.55,
      seed: rng() * 100.0,
      curlFreq: 1.4 + rng() * 1.5,
      shadeJitter: 0.88 + rng() * 0.20
    });
    cloud.seeds[i] = particles[i].seed;
  }
  cloud.geo.attributes.aSeed.needsUpdate = true;

  const wind = cfg.wind || [0, 0, 0];
  const scaleMul = cfg.scale ?? 1.0;

  function evaluate(t, tStart = null) {
    const isBurst = cfg.mode === 'burst' || tStart !== null;
    const dur = cfg.lifetime;
    const drag = cfg.drag ?? 2.2;
    const burstSpeed = cfg.burstSpeed ?? 1.8;

    let anyVisible = false;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const life = dur * p.lifeScale;
      let ageNorm = 0;
      let dt = 0;

      if (isBurst) {
        const start = (tStart ?? 0) + p.phase * 0.14;
        dt = t - start;
        if (dt < 0 || dt > life) {
          cloud.alphas[i] = 0;
          cloud.sizes[i] = 0.001;
          cloud.heats[i] = 0;
          continue;
        }
        ageNorm = dt / life;
      } else {
        const raw = ((t / life) + p.phase) % 1.0;
        ageNorm = raw < 0 ? raw + 1.0 : raw;
        dt = ageNorm * life;
      }

      anyVisible = true;

      let x = p.ox;
      let y = p.oy;
      let z = p.oz;

      if (isBurst) {
        const travel = (burstSpeed * p.speedJitter * (1 - Math.exp(-drag * dt))) / drag;
        x += p.dirX * travel;
        y += Math.max(-0.18, p.dirY * 0.72 + 0.36) * travel + cfg.riseSpeed * dt;
        z += p.dirZ * travel;
      } else {
        const expand = Math.pow(ageNorm, 0.85) * cfg.spread * p.speedJitter;
        x += p.dirX * expand + wind[0] * dt * (0.4 + ageNorm * 0.9);
        y += cfg.riseSpeed * dt * p.speedJitter + wind[1] * dt;
        z += p.dirZ * expand + wind[2] * dt * (0.4 + ageNorm * 0.9);
      }

      const turb = (cfg.turbulence ?? 0.25) * Math.pow(ageNorm, 0.75);
      const ang = dt * p.curlFreq + p.seed;
      x += Math.sin(ang) * turb + Math.cos(ang * 0.63 + y * 1.4) * turb * 0.5;
      z += Math.cos(ang * 0.87) * turb + Math.sin(ang * 0.55 + y * 1.2) * turb * 0.5;

      if (cfg.floorY !== undefined) {
        const localFloor = cfg.floorY - group.position.y;
        if (y < localFloor) {
          const spill = (localFloor - y) * 1.65;
          y = localFloor + 0.04 * Math.sin(p.seed + dt);
          x += p.dirX * spill;
          z += p.dirZ * spill;
        }
      }

      const size = (cfg.sizeStart + (cfg.sizeEnd - cfg.sizeStart) * Math.pow(ageNorm, 0.70)) * p.sizeJitter * scaleMul;
      const fadeIn = smoothstep(0.0, isBurst ? 0.06 : 0.14, ageNorm);
      const fadeOut = 1.0 - smoothstep(0.45, 1.0, ageNorm);
      const alpha = fadeIn * fadeOut * cfg.opacity;

      // World-core explosion heat: only inner core puffs glow fiery orange-gold!
      let heat = 0;
      if (cfg.hotCore > 0.01) {
        const distFromCore = Math.hypot(x, y - 0.15, z);
        const coreProximity = 1.0 - smoothstep(0.18, 0.72, distFromCore);
        const ageCool = 1.0 - smoothstep(0.05, 0.42, ageNorm);
        heat = cfg.hotCore * coreProximity * ageCool;
      }

      cloud.centers[i * 3 + 0] = x * scaleMul;
      cloud.centers[i * 3 + 1] = y * scaleMul;
      cloud.centers[i * 3 + 2] = z * scaleMul;
      cloud.sizes[i] = size;
      cloud.rots[i] = p.rot0 + p.rotSpeed * dt;
      cloud.alphas[i] = alpha;
      cloud.ages[i] = ageNorm;
      cloud.heats[i] = heat;
      cloud.tints[i * 3 + 0] = p.shadeJitter;
      cloud.tints[i * 3 + 1] = p.shadeJitter;
      cloud.tints[i * 3 + 2] = p.shadeJitter;
    }

    cloud.mesh.visible = anyVisible;
    cloud.geo.attributes.aCenter.needsUpdate = true;
    cloud.geo.attributes.aSize.needsUpdate = true;
    cloud.geo.attributes.aRot.needsUpdate = true;
    cloud.geo.attributes.aAlpha.needsUpdate = true;
    cloud.geo.attributes.aAge.needsUpdate = true;
    cloud.geo.attributes.aHeat.needsUpdate = true;
    cloud.geo.attributes.aTint.needsUpdate = true;
  }

  group.update = (t) => evaluate(t, null);
  group.play = (t, tStart = 0) => evaluate(t, tStart);
  group.setOrigin = (x, y, z) => group.position.set(x, y, z);
  group.userData.config = cfg;

  return group;
}

// ============================================================================
// 3. REAL POWDER SYSTEM (High-Count Ballistic Grains + Airy Aerosol + Settling Decal)
// ============================================================================

const GRAIN_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  attribute float aSeed;

  uniform float uPixelRatio;
  varying float vAlpha;
  varying vec3 vColor;
  varying float vSeed;
  varying float vViewZ;

  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vSeed = aSeed;

    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewZ = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp((aSize * 680.0 * uPixelRatio) / max(0.35, -mvPos.z), 2.0, 26.0);
  }
`;

const GRAIN_FRAG = /* glsl */ `
  #include <packing>
  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;
  uniform float uSparkle;

  varying float vAlpha;
  varying vec3 vColor;
  varying float vSeed;
  varying float vViewZ;

  void main() {
    if (vAlpha <= 0.005) discard;

    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
      float sceneFragZ = texture2D(uSceneDepth, screenUv).x;
      float sceneLinearDepth = -perspectiveDepthToViewZ(sceneFragZ, uNear, uFar);
      if (vViewZ > sceneLinearDepth + 0.025) discard;
    }

    // Irregular angular matte grain / tiny powder clump silhouette
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float ang = atan(p.y, p.x);
    float wobble = 0.72 + 0.28 * sin(ang * 3.0 + vSeed * 11.0) * cos(ang * 2.0 - vSeed * 5.0);
    float r = length(p) / wobble;
    if (r > 1.0) discard;

    float edge = 1.0 - smoothstep(0.42, 1.0, r);
    float light = 0.86 + 0.20 * clamp(-p.x * 0.5 - p.y * 0.7, -0.5, 1.0);
    vec3 col = vColor * light;

    if (uSparkle > 0.01) {
      float glint = pow(max(0.0, 1.0 - r), 2.5) * uSparkle;
      col += vec3(1.0, 0.98, 0.88) * glint;
    }

    gl_FragColor = vec4(col, edge * vAlpha);
    #include <colorspace_fragment>
  }
`;

function createDustDecalTexture(hexColor = '#FFFBF0', seed = 91) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = createRng(seed);
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);

  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 118);
  grad.addColorStop(0.0, `rgba(${r},${g},${b},0.85)`);
  grad.addColorStop(0.45, `rgba(${r},${g},${b},0.50)`);
  grad.addColorStop(0.78, `rgba(${r},${g},${b},0.18)`);
  grad.addColorStop(1.0, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 480; i++) {
    const a = rng() * Math.PI * 2;
    const dist = Math.pow(rng(), 0.72) * 118;
    const x = 128 + Math.cos(a) * dist;
    const y = 128 + Math.sin(a) * dist;
    const rad = 1.0 + rng() * 3.4;
    const op = (1 - dist / 124) * (0.30 + rng() * 0.65);
    ctx.fillStyle = `rgba(${r},${g},${b},${op.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const POWDER_PRESETS = {
  flour: {
    mode: 'burst',
    grainCount: 1400,
    cloudCount: 52,
    lifetime: 2.6,
    burstSpeed: 2.85,
    drag: 2.9,
    gravity: 0.78,
    turbulence: 0.22,
    cloudSizeStart: 0.24,
    cloudSizeEnd: 1.12,
    cloudOpacity: 0.56,
    grainSize: 0.022,
    colors: ['#FFFDF7', '#FAF2E1', '#F5E9D3'],
    lightColor: '#FFFDF7',
    shadowColor: '#DCD2C2',
    rimColor: '#FFFFFF',
    decalColor: '#FFFBF2',
    decalRadius: 0.85,
    settleDecal: true,
    usePerTint: false,
    sparkle: 0.0
  },
  chalk: {
    mode: 'burst',
    grainCount: 1500,
    cloudCount: 58,
    lifetime: 3.2,
    burstSpeed: 2.75,
    drag: 4.1,
    gravity: 0.30,
    turbulence: 0.30,
    cloudSizeStart: 0.16,
    cloudSizeEnd: 1.05,
    cloudOpacity: 0.52,
    grainSize: 0.017,
    colors: ['#FFFFFF', '#F8FAFC', '#EDF2F7'],
    lightColor: '#FFFFFF',
    shadowColor: '#D6DEE8',
    rimColor: '#FFFFFF',
    decalColor: '#FFFFFF',
    decalRadius: 0.72,
    settleDecal: true,
    usePerTint: false,
    sparkle: 0.04
  },
  holi: {
    mode: 'burst',
    grainCount: 1600,
    cloudCount: 62,
    lifetime: 2.7,
    burstSpeed: 3.35,
    drag: 2.7,
    gravity: 0.72,
    turbulence: 0.28,
    cloudSizeStart: 0.26,
    cloudSizeEnd: 1.24,
    cloudOpacity: 0.54,
    grainSize: 0.025,
    colors: ['#FF2E88', '#FFD43B', '#00D4FF', '#FF6B2B', '#B855FF'],
    lightColor: '#FFFFFF',
    shadowColor: '#999999',
    rimColor: '#FFFFFF',
    decalColor: '#FF4F9A',
    decalRadius: 0.95,
    settleDecal: true,
    usePerTint: true,
    sparkle: 0.15
  },
  dust: {
    mode: 'burst',
    grainCount: 1100,
    cloudCount: 46,
    lifetime: 2.1,
    burstSpeed: 2.25,
    drag: 2.7,
    gravity: 0.62,
    turbulence: 0.24,
    ringBurst: true,
    cloudSizeStart: 0.22,
    cloudSizeEnd: 0.98,
    cloudOpacity: 0.48,
    grainSize: 0.020,
    colors: ['#E3CFAF', '#CBB088', '#B89B72'],
    lightColor: '#EBD9BC',
    shadowColor: '#8F775A',
    rimColor: '#FAF0DC',
    decalColor: '#D6BE99',
    decalRadius: 0.75,
    settleDecal: false,
    usePerTint: false,
    sparkle: 0.0
  },
  sandDune: {
    mode: 'continuous',
    grainCount: 2000,
    cloudCount: 72,
    lifetime: 2.4,
    burstSpeed: 0.45,
    drag: 1.8,
    gravity: 0.22,
    turbulence: 0.16,
    wind: [2.55, -0.16, 0.25],
    spawnBox: [2.4, 0.12, 1.3],
    stretchX: 0.52,
    alignToWind: true,
    cloudSizeStart: 0.30,
    cloudSizeEnd: 1.15,
    cloudOpacity: 0.46,
    grainSize: 0.020,
    colors: ['#FFF4D6', '#F2C97D', '#D99B48', '#B8762E'],
    lightColor: '#FCE3B4',
    shadowColor: '#C28A48',
    rimColor: '#FFF6E0',
    decalColor: '#E5BA73',
    decalRadius: 1.0,
    settleDecal: false,
    usePerTint: false,
    sparkle: 0.32
  },
  cocoa: {
    mode: 'burst',
    grainCount: 1250,
    cloudCount: 44,
    lifetime: 2.2,
    burstSpeed: 2.2,
    drag: 2.6,
    gravity: 1.15,
    turbulence: 0.16,
    cloudSizeStart: 0.18,
    cloudSizeEnd: 0.86,
    cloudOpacity: 0.56,
    grainSize: 0.022,
    colors: ['#6B4226', '#54311B', '#875636'],
    lightColor: '#8A5A3A',
    shadowColor: '#3B2111',
    rimColor: '#B58462',
    decalColor: '#5C3820',
    decalRadius: 0.72,
    settleDecal: true,
    usePerTint: false,
    sparkle: 0.0
  },
  sparkleDust: {
    mode: 'continuous',
    grainCount: 800,
    cloudCount: 32,
    lifetime: 2.8,
    burstSpeed: 0.92,
    drag: 2.4,
    gravity: -0.18,
    turbulence: 0.42,
    cloudSizeStart: 0.18,
    cloudSizeEnd: 0.74,
    cloudOpacity: 0.30,
    grainSize: 0.024,
    colors: ['#FFE066', '#72EFDD', '#FFFFFF', '#FF99C8'],
    lightColor: '#FFF3B0',
    shadowColor: '#72EFDD',
    rimColor: '#FFFFFF',
    decalColor: '#FFE066',
    decalRadius: 0.5,
    settleDecal: false,
    usePerTint: true,
    sparkle: 0.95
  }
};

/**
 * Create a dual-layer real Powder / Flour / Chalk / Dust / Holi system.
 */
export function createRealPowder(options = {}) {
  const base = POWDER_PRESETS[options.preset] || POWDER_PRESETS.flour;
  const cfg = { ...base, ...options };
  const rng = createRng(cfg.seed || 7919);
  const scaleMul = cfg.scale ?? 1.0;

  const group = new THREE.Group();
  group.name = `RealPowder_${cfg.preset || 'custom'}`;
  if (cfg.position) group.position.set(...cfg.position);

  const palette = (cfg.colors || ['#FFFDF7']).map((h) => new THREE.Color(h));

  // --- LAYER A: Airy Domain-Warped Aerosol Powder Cloud ---
  const cloudCount = cfg.cloudCount || 48;
  const cloud = createVolumetricCloudMesh(cloudCount, {
    lightColor: cfg.lightColor,
    shadowColor: cfg.shadowColor,
    rimColor: cfg.rimColor,
    density: 0.88,
    noiseScale: 2.55,
    warpStrength: 1.55,
    softness: 0.28,
    celSteps: cfg.celSteps ?? 0,
    usePerTint: Boolean(cfg.usePerTint),
    stretchX: cfg.stretchX ?? 1.0
  });
  group.add(cloud.mesh);

  const puffs = [];
  for (let i = 0; i < cloudCount; i++) {
    const theta = rng() * Math.PI * 2;
    const elev = cfg.ringBurst ? (0.08 + rng() * 0.42) : ((rng() - 0.22) * Math.PI * 0.72);
    const cosE = Math.cos(elev);
    const col = palette[i % palette.length];
    const sb = cfg.spawnBox || [0, 0, 0];
    puffs.push({
      delay: rng() * 0.14,
      phase: i / cloudCount,
      lifeScale: 0.75 + rng() * 0.45,
      ox: (rng() - 0.5) * sb[0],
      oy: (rng() - 0.5) * sb[1],
      oz: (rng() - 0.5) * sb[2],
      dirX: Math.cos(theta) * cosE,
      dirY: Math.sin(elev),
      dirZ: Math.sin(theta) * cosE,
      speed: cfg.burstSpeed * (0.28 + rng() * 0.65),
      rot0: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 1.8,
      sizeJitter: 0.72 + rng() * 0.58,
      seed: rng() * 100.0,
      r: cfg.usePerTint ? col.r : 1.0,
      g: cfg.usePerTint ? col.g : 1.0,
      b: cfg.usePerTint ? col.b : 1.0
    });
    cloud.seeds[i] = puffs[i].seed;
  }
  cloud.geo.attributes.aSeed.needsUpdate = true;

  // --- LAYER B: High-Count Ballistic Air-Drag Micro-Grains + Clumps ---
  const grainCount = cfg.grainCount || 1200;
  const gPos = new Float32Array(grainCount * 3);
  const gSize = new Float32Array(grainCount);
  const gAlpha = new Float32Array(grainCount);
  const gColor = new Float32Array(grainCount * 3);
  const gSeed = new Float32Array(grainCount);

  const grains = [];
  for (let i = 0; i < grainCount; i++) {
    const theta = rng() * Math.PI * 2;
    const elev = cfg.ringBurst ? (0.04 + rng() * 0.52) : (Math.asin(2 * rng() - 1) * 0.82 + 0.22);
    const cosE = Math.cos(elev);
    const col = palette[Math.floor(rng() * palette.length)];
    const jitter = 0.88 + rng() * 0.20;
    // 12% slightly larger powder clumps, 88% crisp fine powder dust
    const isClump = rng() < 0.12;
    const sizeFactor = isClump ? (1.45 + rng() * 1.0) : (0.45 + Math.pow(rng(), 1.4) * 1.1);

    const sb = cfg.spawnBox || [0, 0, 0];
    grains.push({
      delay: rng() * 0.12,
      phase: i / grainCount,
      lifeScale: 0.75 + rng() * 0.50,
      ox: (rng() - 0.5) * sb[0],
      oy: (rng() - 0.5) * sb[1],
      oz: (rng() - 0.5) * sb[2],
      dirX: Math.cos(theta) * cosE,
      dirY: Math.sin(elev),
      dirZ: Math.sin(theta) * cosE,
      speed: cfg.burstSpeed * (0.40 + Math.pow(rng(), 0.65) * 1.25),
      drag: cfg.drag * (0.65 + rng() * 0.65),
      gravity: cfg.gravity * (isClump ? 1.25 : (0.60 + rng() * 0.70)),
      size: cfg.grainSize * sizeFactor * scaleMul,
      seed: rng() * 100.0,
      swirlFreq: 1.8 + rng() * 2.4
    });
    gColor[i * 3 + 0] = Math.min(1, col.r * jitter);
    gColor[i * 3 + 1] = Math.min(1, col.g * jitter);
    gColor[i * 3 + 2] = Math.min(1, col.b * jitter);
    gSeed[i] = grains[i].seed;
  }

  const grainGeo = new THREE.BufferGeometry();
  grainGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  grainGeo.setAttribute('aSize', new THREE.BufferAttribute(gSize, 1));
  grainGeo.setAttribute('aAlpha', new THREE.BufferAttribute(gAlpha, 1));
  grainGeo.setAttribute('aColor', new THREE.BufferAttribute(gColor, 3));
  grainGeo.setAttribute('aSeed', new THREE.BufferAttribute(gSeed, 1));

  const grainMat = new THREE.ShaderMaterial({
    vertexShader: GRAIN_VERT,
    fragmentShader: GRAIN_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uSceneDepth: { value: null },
      uHasSceneDepth: { value: 0.0 },
      uResolution: { value: new THREE.Vector2(1080, 1920) },
      uNear: { value: 0.1 },
      uFar: { value: 100.0 },
      uPixelRatio: { value: 1.0 },
      uSparkle: { value: cfg.sparkle ?? 0.0 }
    }
  });

  const points = new THREE.Points(grainGeo, grainMat);
  points.frustumCulled = false;
  points.renderOrder = 22;
  points.userData.noInk = true;
  points.userData.postInk = true;
  points.layers.set(POST_INK_LAYER);
  group.add(points);

  // --- LAYER C: Optional Settling Ground Dusting Decal ---
  let decalMesh = null;
  if (cfg.settleDecal) {
    const dGeo = new THREE.PlaneGeometry(cfg.decalRadius * 2 * scaleMul, cfg.decalRadius * 2 * scaleMul);
    const dMat = new THREE.MeshBasicMaterial({
      map: createDustDecalTexture(cfg.decalColor || '#FFFBF2', (cfg.seed || 7919) + 17),
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    decalMesh = new THREE.Mesh(dGeo, dMat);
    decalMesh.rotation.x = -Math.PI / 2;
    decalMesh.userData.noInk = true;
    decalMesh.visible = false;
    group.add(decalMesh);
  }

  function evaluate(t, tStart = null) {
    const isBurst = cfg.mode === 'burst' || tStart !== null;
    const dur = cfg.lifetime;
    const hasFloor = cfg.floorY !== undefined;
    const localFloorY = hasFloor ? (cfg.floorY - group.position.y) : -999;

    // 1. Update Aerosol Powder Cloud
    let anyCloud = false;
    for (let i = 0; i < cloudCount; i++) {
      const p = puffs[i];
      const life = dur * p.lifeScale;
      let dt = 0;
      let ageNorm = 0;

      if (isBurst) {
        dt = t - ((tStart ?? 0) + p.delay);
        if (dt < 0 || dt > life) {
          cloud.alphas[i] = 0;
          cloud.sizes[i] = 0.001;
          continue;
        }
        ageNorm = dt / life;
      } else {
        const raw = ((t / life) + p.phase) % 1.0;
        ageNorm = raw < 0 ? raw + 1.0 : raw;
        dt = ageNorm * life;
      }

      anyCloud = true;
      const k = cfg.drag;
      const travel = (p.speed * (1 - Math.exp(-k * dt))) / k;
      const wv = cfg.wind || [0, 0, 0];
      let x = p.ox + p.dirX * travel + wv[0] * dt * (0.55 + ageNorm * 0.65);
      let y = p.oy + p.dirY * travel + wv[1] * dt - 0.16 * cfg.gravity * dt * dt;
      let z = p.oz + p.dirZ * travel + wv[2] * dt * (0.55 + ageNorm * 0.65);

      const turb = cfg.turbulence * Math.pow(ageNorm, 0.7);
      x += Math.sin(dt * 1.8 + p.seed) * turb;
      z += Math.cos(dt * 1.5 + p.seed) * turb;

      if (hasFloor && y < localFloorY + 0.14) {
        const push = (localFloorY + 0.14 - y) * 0.9;
        y = localFloorY + 0.14;
        x += p.dirX * push;
        z += p.dirZ * push;
      }

      const size = (cfg.cloudSizeStart + (cfg.cloudSizeEnd - cfg.cloudSizeStart) * Math.pow(ageNorm, 0.55)) * p.sizeJitter * scaleMul;
      const fadeIn = smoothstep(0.0, 0.06, ageNorm);
      const fadeOut = 1.0 - smoothstep(0.28, 1.0, ageNorm);

      cloud.centers[i * 3 + 0] = x * scaleMul;
      cloud.centers[i * 3 + 1] = y * scaleMul;
      cloud.centers[i * 3 + 2] = z * scaleMul;
      cloud.sizes[i] = size;
      cloud.rots[i] = cfg.alignToWind ? (Math.sin(p.seed + dt * 0.8) * 0.18) : (p.rot0 + p.rotSpeed * dt);
      cloud.alphas[i] = fadeIn * fadeOut * cfg.cloudOpacity;
      cloud.ages[i] = ageNorm;
      cloud.heats[i] = 0;
      cloud.tints[i * 3 + 0] = p.r;
      cloud.tints[i * 3 + 1] = p.g;
      cloud.tints[i * 3 + 2] = p.b;
    }
    cloud.mesh.visible = anyCloud;
    cloud.geo.attributes.aCenter.needsUpdate = true;
    cloud.geo.attributes.aSize.needsUpdate = true;
    cloud.geo.attributes.aRot.needsUpdate = true;
    cloud.geo.attributes.aAlpha.needsUpdate = true;
    cloud.geo.attributes.aAge.needsUpdate = true;
    cloud.geo.attributes.aHeat.needsUpdate = true;
    cloud.geo.attributes.aTint.needsUpdate = true;

    // 2. Update Ballistic Air-Drag Micro-Grains with Floor Collision Settling
    let anyGrain = false;
    for (let i = 0; i < grainCount; i++) {
      const g = grains[i];
      const life = dur * 1.35 * g.lifeScale;
      let dt = 0;
      let ageNorm = 0;

      if (isBurst) {
        dt = t - ((tStart ?? 0) + g.delay);
        if (dt < 0 || dt > life) {
          gAlpha[i] = 0;
          gSize[i] = 0;
          continue;
        }
        ageNorm = dt / life;
      } else {
        const raw = ((t / life) + g.phase) % 1.0;
        ageNorm = raw < 0 ? raw + 1.0 : raw;
        dt = ageNorm * life;
      }

      anyGrain = true;
      const k = g.drag;
      const travel = (g.speed * (1 - Math.exp(-k * dt))) / k;
      const wv = cfg.wind || [0, 0, 0];
      let x = g.ox + g.dirX * travel + wv[0] * dt * (0.65 + ageNorm * 0.55) + Math.sin(dt * g.swirlFreq + g.seed) * cfg.turbulence * 0.45 * ageNorm;
      let z = g.oz + g.dirZ * travel + wv[2] * dt * (0.65 + ageNorm * 0.55) + Math.cos(dt * g.swirlFreq * 0.8 + g.seed) * cfg.turbulence * 0.45 * ageNorm;
      let y = g.oy + g.dirY * travel + wv[1] * dt - (g.gravity / k) * (dt - (1 - Math.exp(-k * dt)) / k);

      let settled = false;
      if (hasFloor && y <= localFloorY) {
        y = localFloorY + 0.005;
        settled = true;
      }

      const fadeIn = smoothstep(0.0, 0.04, ageNorm);
      const fadeOut = settled
        ? (1.0 - smoothstep(0.75, 1.0, ageNorm))
        : (1.0 - smoothstep(0.58, 1.0, ageNorm));

      gPos[i * 3 + 0] = x * scaleMul;
      gPos[i * 3 + 1] = y * scaleMul;
      gPos[i * 3 + 2] = z * scaleMul;
      gSize[i] = g.size;
      gAlpha[i] = fadeIn * fadeOut * 0.96;
    }

    points.visible = anyGrain;
    grainGeo.attributes.position.needsUpdate = true;
    grainGeo.attributes.aSize.needsUpdate = true;
    grainGeo.attributes.aAlpha.needsUpdate = true;

    // 3. Update Settling Ground Dust Decal
    if (decalMesh && hasFloor) {
      const elapsed = isBurst ? (t - (tStart ?? 0)) : t;
      if (elapsed > 0.12) {
        decalMesh.visible = true;
        decalMesh.position.set(0, localFloorY + 0.006, 0);
        const settleP = smoothstep(0.12, 1.15, elapsed);
        decalMesh.scale.setScalar(0.45 + 0.55 * settleP);
        decalMesh.material.opacity = 0.88 * settleP;
      } else {
        decalMesh.visible = false;
      }
    }
  }

  group.update = (t) => evaluate(t, null);
  group.play = (t, tStart = 0) => evaluate(t, tStart);
  group.setOrigin = (x, y, z) => group.position.set(x, y, z);
  group.userData.config = cfg;

  return group;
}

export {
  createRealWater,
  createWaterSplash,
  createWaterStream,
  WATER_PRESETS
} from './WaterFX.js';

export {
  createElectricArc,
  createElectricAura,
  createElectricSparks,
  ELECTRIC_PRESETS
} from './ElectricFX.js';

export {
  createRealFire,
  FIRE_PRESETS
} from './FireFX.js';

export {
  createRealGlass,
  createGlassMaterial,
  createGlassShatter,
  createShatterBurst,
  GLASS_PRESETS
} from './GlassFX.js';
