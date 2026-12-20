import * as THREE from 'three';
import { POST_INK_LAYER } from './ComicInkPass.js';

/**
 * ElectricFX — Production-grade, 100% deterministic real 3D Electricity, Lightning,
 * Crackling Auras & Ballistic Spark Showers for pure Three.js (@codebruhh Comic Ink Edition).
 *
 * - Rendered on `ComicInkPass` Layer 2 (`POST_INK_LAYER`) with `AdditiveBlending`
 *   and `uSceneDepth` occlusion so bolts wrap cleanly around 3D props/characters with
 *   a white-hot core, ionized plasma corona, and soft outer bloom (zero ink outlines!).
 * - 100% deterministic (seeded from `Math.floor(t * flickerHz)`).
 */

const clamp01 = (x) => Math.max(0, Math.min(1, x));

function createRng(seed = 8087) {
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
// 1. PLASMA BOLT RIBBON SHADER (White-Hot Core + Corona + Wide Soft Glow)
// ============================================================================

const BOLT_VERT = /* glsl */ `
  attribute float aEnergy;
  varying vec2 vUv;
  varying float vEnergy;
  varying float vViewZ;

  void main() {
    vUv = uv;
    vEnergy = aEnergy;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewZ = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BOLT_FRAG = /* glsl */ `
  #include <packing>
  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;

  uniform vec3 uCoreColor;
  uniform vec3 uGlowColor;
  uniform float uIntensity;
  uniform float uTime;

  varying vec2 vUv;
  varying float vEnergy;
  varying float vViewZ;

  void main() {
    if (vEnergy <= 0.005) discard;

    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
      float sceneFragZ = texture2D(uSceneDepth, screenUv).x;
      float sceneLinearDepth = -perspectiveDepthToViewZ(sceneFragZ, uNear, uFar);
      if (vViewZ > sceneLinearDepth + 0.04) discard;
    }

    // Distance from ribbon centerline (0 at center, 1 at outer bloom edge)
    float d = abs(vUv.y * 2.0 - 1.0);
    // Subtle high-frequency plasma shimmer along length
    float crackle = 0.90 + 0.10 * sin(vUv.x * 48.0 + uTime * 35.0);

    // 3 concentric additive plasma layers in one draw call:
    float core = exp(-d * d * 42.0);               // Razor-sharp white-hot filament
    float corona = exp(-d * d * 8.5) * 0.85;       // Vibrant ionized plasma corona
    float bloom = pow(max(0.0, 1.0 - d), 2.4) * 0.42; // Wide atmospheric glow

    vec3 col = uGlowColor * (corona + bloom) + uCoreColor * core * 1.35;
    float alpha = clamp((core + corona + bloom) * vEnergy * uIntensity * crackle, 0.0, 1.0);
    if (alpha <= 0.005) discard;

    gl_FragColor = vec4(col * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

export const ELECTRIC_PRESETS = {
  tesla: {
    coreColor: '#FFFFFF',
    glowColor: '#2EE6FF',
    lightColor: '#4DE8FF',
    width: 0.14,
    jaggedness: 0.24,
    segments: 18,
    branches: 3,
    bolts: 2,
    flickerHz: 18,
    intensity: 1.25
  },
  lightning: {
    coreColor: '#FFFFFF',
    glowColor: '#8FB8FF',
    lightColor: '#B8D4FF',
    width: 0.22,
    jaggedness: 0.42,
    segments: 22,
    branches: 5,
    bolts: 1,
    flickerHz: 14,
    intensity: 1.45
  },
  overload: {
    coreColor: '#FFFDF0',
    glowColor: '#FFBA26',
    lightColor: '#FFD466',
    width: 0.13,
    jaggedness: 0.26,
    segments: 16,
    branches: 3,
    bolts: 2,
    flickerHz: 20,
    intensity: 1.30
  },
  plasma: {
    coreColor: '#FFF5FF',
    glowColor: '#C44DFF',
    lightColor: '#D680FF',
    width: 0.16,
    jaggedness: 0.28,
    segments: 18,
    branches: 4,
    bolts: 2,
    flickerHz: 16,
    intensity: 1.30
  }
};

// Build a true fractal midpoint-displaced 3D lightning polyline between `a` and `b`
function buildJaggedPath(a, b, segments, jaggedness, rng) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.01, dir.length());
  dir.divideScalar(len);

  const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const sideA = new THREE.Vector3().crossVectors(dir, up).normalize();
  const sideB = new THREE.Vector3().crossVectors(dir, sideA).normalize();

  // Recursive midpoint subdivision: natural macro-kinks + crisp micro-jags (never wild sawtooth!)
  const levels = segments >= 16 ? 4 : 3; // 16 or 8 segments
  let pts = [a.clone(), b.clone()];
  let amp = len * jaggedness * 0.55;

  for (let lvl = 0; lvl < levels; lvl++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const mid = new THREE.Vector3().addVectors(pts[i], pts[i + 1]).multiplyScalar(0.5);
      const o1 = (rng() - 0.5) * 2.0 * amp;
      const o2 = (rng() - 0.5) * 2.0 * amp;
      mid.addScaledVector(sideA, o1).addScaledVector(sideB, o2);
      next.push(mid, pts[i + 1]);
    }
    pts = next;
    amp *= 0.54;
  }
  return { pts, sideA, sideB, dir, len };
}

// Append a crossed 2-plane camera-friendly ribbon strip for a polyline into preallocated buffers
function writeCrossedRibbon(pts, width, energyStart, energyEnd, buffers, cursor) {
  const { pos, uv, energy, idx } = buffers;
  const n = pts.length;
  if (n < 2) return cursor;

  const segDir = new THREE.Vector3();
  const perp1 = new THREE.Vector3();
  const perp2 = new THREE.Vector3();
  const refUp = new THREE.Vector3(0, 1, 0);

  // Write two orthogonal ribbons (X-cross section) so the bolt has full volume from EVERY camera angle!
  for (let plane = 0; plane < 2; plane++) {
    const baseVert = cursor.v;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const p = pts[i];
      if (i < n - 1) segDir.subVectors(pts[i + 1], p);
      else segDir.subVectors(p, pts[i - 1]);
      if (segDir.lengthSq() < 1e-6) segDir.set(0, 1, 0);
      else segDir.normalize();

      refUp.set(Math.abs(segDir.y) > 0.9 ? 1 : 0, Math.abs(segDir.y) > 0.9 ? 0 : 1, 0);
      perp1.crossVectors(segDir, refUp).normalize();
      perp2.crossVectors(segDir, perp1).normalize();

      const side = plane === 0 ? perp1 : perp2;
      const halfW = width * 0.5 * (1.0 - u * 0.25);
      const en = energyStart + (energyEnd - energyStart) * u;

      const v0 = cursor.v++;
      const v1 = cursor.v++;
      pos[v0 * 3 + 0] = p.x - side.x * halfW;
      pos[v0 * 3 + 1] = p.y - side.y * halfW;
      pos[v0 * 3 + 2] = p.z - side.z * halfW;
      uv[v0 * 2 + 0] = u;
      uv[v0 * 2 + 1] = 0;
      energy[v0] = en;

      pos[v1 * 3 + 0] = p.x + side.x * halfW;
      pos[v1 * 3 + 1] = p.y + side.y * halfW;
      pos[v1 * 3 + 2] = p.z + side.z * halfW;
      uv[v1 * 2 + 0] = u;
      uv[v1 * 2 + 1] = 1;
      energy[v1] = en;

      if (i < n - 1) {
        const a = baseVert + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx[cursor.i++] = a; idx[cursor.i++] = b; idx[cursor.i++] = c;
        idx[cursor.i++] = b; idx[cursor.i++] = d; idx[cursor.i++] = c;
      }
    }
  }
  return cursor;
}

function createBoltMesh(maxVerts, maxIndices, cfg) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(maxVerts * 3);
  const uv = new Float32Array(maxVerts * 2);
  const energy = new Float32Array(maxVerts);
  const idx = new Uint32Array(maxIndices);

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aEnergy', new THREE.BufferAttribute(energy, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: BOLT_VERT,
    fragmentShader: BOLT_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uSceneDepth: { value: null },
      uHasSceneDepth: { value: 0.0 },
      uResolution: { value: new THREE.Vector2(1080, 1920) },
      uNear: { value: 0.1 },
      uFar: { value: 100.0 },
      uCoreColor: { value: new THREE.Color(cfg.coreColor || '#FFFFFF') },
      uGlowColor: { value: new THREE.Color(cfg.glowColor || '#2EE6FF') },
      uIntensity: { value: cfg.intensity ?? 1.25 },
      uTime: { value: 0.0 }
    }
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 25;
  mesh.userData.noInk = true;
  mesh.userData.postInk = true;
  mesh.layers.set(POST_INK_LAYER);

  return { mesh, geo, mat, buffers: { pos, uv, energy, idx } };
}

/**
 * 1. Point-to-point crackling 3D electric arc / lightning bolt with forked branches & light flash.
 *
 * @example
 * const arc = createElectricArc({ preset: 'tesla', from: [-0.8, 1.5, 0], to: [0.8, 1.5, 0] });
 * engine.scene.add(arc);
 * // In update(t): arc.update(t); // or arc.play(t, tStart, duration)
 */
export function createElectricArc(options = {}) {
  const base = ELECTRIC_PRESETS[options.preset] || ELECTRIC_PRESETS.tesla;
  const cfg = {
    from: [-0.8, 1.4, 0],
    to: [0.8, 1.4, 0],
    seed: 1013,
    withLight: true,
    ...base,
    ...options
  };

  const group = new THREE.Group();
  group.name = `ElectricArc_${cfg.preset || 'custom'}`;

  const segs = cfg.segments || 18;
  const branchSegs = 8;
  const totalPaths = cfg.bolts * (1 + cfg.branches);
  const maxVerts = totalPaths * (segs + 2) * 4 + 64;
  const maxIndices = totalPaths * (segs + 2) * 12 + 128;

  const boltObj = createBoltMesh(maxVerts, maxIndices, cfg);
  group.add(boltObj.mesh);

  let light = null;
  if (cfg.withLight) {
    light = new THREE.PointLight(cfg.lightColor || cfg.glowColor, 2.2, 5.5);
    group.add(light);
  }

  const vFrom = new THREE.Vector3(...cfg.from);
  const vTo = new THREE.Vector3(...cfg.to);

  function rebuild(t, customFrom = null, customTo = null, energyMul = 1.0) {
    if (customFrom) vFrom.set(...(Array.isArray(customFrom) ? customFrom : [customFrom.x, customFrom.y, customFrom.z]));
    if (customTo) vTo.set(...(Array.isArray(customTo) ? customTo : [customTo.x, customTo.y, customTo.z]));

    if (energyMul <= 0.005) {
      boltObj.mesh.visible = false;
      if (light) { light.intensity = 0; light.position.set(0, 0, 0); } // canonical dark state for any seek order
      return;
    }
    boltObj.mesh.visible = true;

    const step = Math.floor(t * cfg.flickerHz);
    const rng = createRng(cfg.seed + step * 7919);
    const cursor = { v: 0, i: 0 };

    for (let b = 0; b < cfg.bolts; b++) {
      const main = buildJaggedPath(vFrom, vTo, segs, cfg.jaggedness, rng);
      const mainW = cfg.width * (b === 0 ? 1.0 : 0.72);
      const mainE = (b === 0 ? 1.0 : 0.78) * energyMul;
      writeCrossedRibbon(main.pts, mainW, mainE, mainE, boltObj.buffers, cursor);

      // Forked lightning sub-branches peeling off the main trunk
      for (let br = 0; br < cfg.branches; br++) {
        const maxIdx = main.pts.length - 1;
        const startIdx = Math.max(2, Math.min(maxIdx - 2, Math.floor((0.18 + rng() * 0.65) * maxIdx)));
        const origin = main.pts[startIdx];
        const bLen = main.len * (0.22 + rng() * 0.34);
        const spread = (rng() - 0.5) * 1.4;
        const spread2 = (rng() - 0.5) * 1.4;
        const tip = origin.clone()
          .addScaledVector(main.dir, bLen * (0.55 + rng() * 0.45))
          .addScaledVector(main.sideA, bLen * spread)
          .addScaledVector(main.sideB, bLen * spread2);
        const bPath = buildJaggedPath(origin, tip, branchSegs, cfg.jaggedness * 1.15, rng);
        writeCrossedRibbon(bPath.pts, mainW * 0.55, mainE * 0.85, 0.0, boltObj.buffers, cursor);
      }
    }

    boltObj.geo.setDrawRange(0, cursor.i);
    boltObj.geo.attributes.position.needsUpdate = true;
    boltObj.geo.attributes.uv.needsUpdate = true;
    boltObj.geo.attributes.aEnergy.needsUpdate = true;
    boltObj.geo.index.needsUpdate = true;
    boltObj.mat.uniforms.uTime.value = t;

    if (light) {
      light.position.lerpVectors(vFrom, vTo, 0.5);
      light.intensity = (1.6 + 1.2 * rng()) * energyMul;
    }
  }

  group.update = (t, from = null, to = null) => rebuild(t, from, to, 1.0);
  group.play = (t, tStart = 0, duration = 0.45, from = null, to = null) => {
    const dt = t - tStart;
    if (dt < 0 || dt > duration) {
      rebuild(t, from, to, 0);
      return;
    }
    const p = dt / duration;
    // Snappy electric strike flash envelope
    const flash = p < 0.12 ? (p / 0.12) : (1.0 - Math.pow((p - 0.12) / 0.88, 1.5));
    rebuild(t, from, to, clamp01(flash));
  };
  group.light = light;
  return group;
}

/**
 * 2. Crackling 3D Electric Aura crawling around a character, orb, or prop.
 */
export function createElectricAura(options = {}) {
  const base = ELECTRIC_PRESETS[options.preset] || ELECTRIC_PRESETS.plasma;
  const cfg = {
    radius: 0.55,
    height: 1.1,
    arcCount: 7,
    segments: 12,
    width: 0.10,
    jaggedness: 0.30,
    flickerHz: 16,
    seed: 3341,
    withLight: true,
    ...base,
    ...options
  };

  const group = new THREE.Group();
  group.name = 'ElectricAura';
  if (cfg.position) group.position.set(...cfg.position);

  const maxVerts = cfg.arcCount * (cfg.segments + 2) * 4 + 64;
  const maxIndices = cfg.arcCount * (cfg.segments + 2) * 12 + 128;
  const boltObj = createBoltMesh(maxVerts, maxIndices, cfg);
  group.add(boltObj.mesh);

  let light = null;
  if (cfg.withLight) {
    light = new THREE.PointLight(cfg.lightColor || cfg.glowColor, 2.0, 5.0);
    group.add(light);
  }

  group.update = (t, intensityMul = 1.0) => {
    if (intensityMul <= 0.005) {
      boltObj.mesh.visible = false;
      if (light) { light.intensity = 0; light.position.set(0, 0, 0); } // canonical dark state for any seek order
      return;
    }
    boltObj.mesh.visible = true;
    const step = Math.floor(t * cfg.flickerHz);
    const rng = createRng(cfg.seed + step * 5381);
    const cursor = { v: 0, i: 0 };

    for (let a = 0; a < cfg.arcCount; a++) {
      const ang1 = rng() * Math.PI * 2;
      const ang2 = ang1 + (0.7 + rng() * 1.4) * (rng() > 0.5 ? 1 : -1);
      const y1 = (rng() - 0.5) * cfg.height;
      const y2 = (rng() - 0.5) * cfg.height;
      const r1 = cfg.radius * (0.78 + rng() * 0.35);
      const r2 = cfg.radius * (0.78 + rng() * 0.35);

      const p1 = new THREE.Vector3(Math.cos(ang1) * r1, y1, Math.sin(ang1) * r1);
      const p2 = new THREE.Vector3(Math.cos(ang2) * r2, y2, Math.sin(ang2) * r2);

      // Push midpoints outward so arcs hug OUTSIDE the orb/character surface!
      const path = buildJaggedPath(p1, p2, cfg.segments, cfg.jaggedness, rng);
      for (let k = 1; k < path.pts.length - 1; k++) {
        const pt = path.pts[k];
        const radialLen = Math.hypot(pt.x, pt.z);
        if (radialLen < cfg.radius * 0.92 && radialLen > 0.001) {
          const push = (cfg.radius * 0.96) / radialLen;
          pt.x *= push;
          pt.z *= push;
        }
      }
      writeCrossedRibbon(path.pts, cfg.width * (0.7 + rng() * 0.5), intensityMul, intensityMul, boltObj.buffers, cursor);
    }

    boltObj.geo.setDrawRange(0, cursor.i);
    boltObj.geo.attributes.position.needsUpdate = true;
    boltObj.geo.attributes.uv.needsUpdate = true;
    boltObj.geo.attributes.aEnergy.needsUpdate = true;
    boltObj.geo.index.needsUpdate = true;
    boltObj.mat.uniforms.uTime.value = t;
    if (light) light.intensity = (1.5 + rng() * 1.2) * intensityMul;
  };
  return group;
}

// ============================================================================
// 3. BALLISTIC ELECTRIC SPARK SHOWER (Glowing Stretched Sparks + Floor Bounce)
// ============================================================================

const SPARK_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying vec3 vColor;
  varying float vViewZ;

  void main() {
    vAlpha = aAlpha;
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewZ = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp((aSize * 820.0 * uPixelRatio) / max(0.35, -mvPos.z), 3.0, 32.0);
  }
`;

const SPARK_FRAG = /* glsl */ `
  #include <packing>
  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;

  varying float vAlpha;
  varying vec3 vColor;
  varying float vViewZ;

  void main() {
    if (vAlpha <= 0.005) discard;
    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
      float sceneFragZ = texture2D(uSceneDepth, screenUv).x;
      float sceneLinearDepth = -perspectiveDepthToViewZ(sceneFragZ, uNear, uFar);
      if (vViewZ > sceneLinearDepth + 0.03) discard;
    }

    // Incandescent star-glint spark with white-hot core + glowing halo
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float core = exp(-r * r * 14.0);
    float flare = exp(-abs(p.x) * 8.0) * exp(-abs(p.y) * 2.4) * 0.45 +
                  exp(-abs(p.y) * 8.0) * exp(-abs(p.x) * 2.4) * 0.45;
    float halo = pow(max(0.0, 1.0 - r), 2.2) * 0.65;
    vec3 col = vColor * (halo + flare) + vec3(1.0, 1.0, 0.96) * core * 1.4;
    float alpha = clamp((core + halo + flare) * vAlpha, 0.0, 1.0);
    gl_FragColor = vec4(col * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * 3. Ballistic hot electric spark shower with gravity & floor bounce at `floorY`.
 */
export function createElectricSparks(options = {}) {
  const cfg = {
    count: 260,
    lifetime: 1.05,
    burstSpeed: 4.2,
    gravity: 9.8,
    floorY: options.floorY ?? 0.0,
    bounce: 0.48,
    size: 0.048,
    mode: 'burst', // 'burst' | 'continuous'
    colors: ['#FFF4B8', '#FFAE2B', '#FF6B1A', '#FFE14D'],
    seed: 9127,
    ...options
  };

  const rng = createRng(cfg.seed);
  const group = new THREE.Group();
  group.name = 'ElectricSparks';
  if (cfg.position) group.position.set(...cfg.position);

  const palette = cfg.colors.map((h) => new THREE.Color(h));
  const count = cfg.count;
  const sPos = new Float32Array(count * 3);
  const sSize = new Float32Array(count);
  const sAlpha = new Float32Array(count);
  const sColor = new Float32Array(count * 3);

  const sparks = [];
  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const elev = (rng() - 0.12) * Math.PI * 0.55;
    const cosE = Math.cos(elev);
    const spd = cfg.burstSpeed * (0.35 + Math.pow(rng(), 0.75) * 0.95);
    const col = palette[Math.floor(rng() * palette.length)];
    sparks.push({
      delay: rng() * 0.14,
      phase: i / count,
      lifeScale: 0.65 + rng() * 0.55,
      vx: Math.cos(theta) * cosE * spd,
      vy: Math.sin(elev) * spd + 0.85,
      vz: Math.sin(theta) * cosE * spd,
      size: cfg.size * (0.55 + rng() * 1.15)
    });
    sColor[i * 3 + 0] = col.r;
    sColor[i * 3 + 1] = col.g;
    sColor[i * 3 + 2] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(sAlpha, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(sColor, 3));

  const mat = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERT,
    fragmentShader: SPARK_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uSceneDepth: { value: null },
      uHasSceneDepth: { value: 0.0 },
      uResolution: { value: new THREE.Vector2(1080, 1920) },
      uNear: { value: 0.1 },
      uFar: { value: 100.0 },
      uPixelRatio: { value: 1.0 }
    }
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 26;
  points.userData.noInk = true;
  points.userData.postInk = true;
  points.layers.set(POST_INK_LAYER);
  group.add(points);

  function evaluate(t, tStart = null) {
    const isBurst = cfg.mode === 'burst' || tStart !== null;
    const localFloor = cfg.floorY - group.position.y;
    let any = false;

    for (let i = 0; i < count; i++) {
      const s = sparks[i];
      const life = cfg.lifetime * s.lifeScale;
      let dt = 0;
      let age = 0;

      if (isBurst) {
        dt = t - ((tStart ?? 0) + s.delay);
        if (dt < 0 || dt > life) {
          sAlpha[i] = 0;
          sSize[i] = 0;
          continue;
        }
        age = dt / life;
      } else {
        const raw = ((t / life) + s.phase) % 1.0;
        age = raw < 0 ? raw + 1.0 : raw;
        dt = age * life;
      }

      any = true;
      const x = s.vx * dt;
      const z = s.vz * dt;
      let y = s.vy * dt - 0.5 * cfg.gravity * dt * dt;

      // Analytical single floor bounce!
      if (y < localFloor) {
        const disc = Math.max(0, s.vy * s.vy - 2 * cfg.gravity * localFloor);
        const tHit = (s.vy + Math.sqrt(disc)) / cfg.gravity;
        const dt2 = Math.max(0, dt - tHit);
        const vHit = Math.sqrt(disc) * cfg.bounce;
        y = Math.max(localFloor + 0.01, localFloor + vHit * dt2 - 0.5 * cfg.gravity * dt2 * dt2);
      }

      sPos[i * 3 + 0] = x;
      sPos[i * 3 + 1] = y;
      sPos[i * 3 + 2] = z;
      sSize[i] = s.size * (1.0 - age * 0.45);
      sAlpha[i] = (1.0 - Math.pow(age, 1.4)) * 0.98;
    }

    points.visible = any;
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aSize.needsUpdate = true;
    geo.attributes.aAlpha.needsUpdate = true;
  }

  group.update = (t) => evaluate(t, null);
  group.play = (t, tStart = 0) => evaluate(t, tStart);
  return group;
}
