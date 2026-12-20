import * as THREE from 'three';
import { POST_INK_LAYER } from './ComicInkPass.js';

/**
 * WaterFX — Production-grade, 100% deterministic real 3D Water for pure Three.js
 * (@codebruhh Comic Ink Edition).
 *
 * 1. `createRealWater(options)`   — Gerstner 3D wave surface with ComicInkPass Layer-2
 *    `uSceneDepth` Beer-Lambert depth absorption, automatic shore/obstacle contact foam,
 *    animated underwater caustics, Fresnel reflection, and crisp sun glints.
 *    Presets: 'pool' | 'ocean' | 'river' | 'puddle'
 * 2. `createWaterSplash(options)` — Glossy specular ballistic water droplets + white
 *    aerated spray mist + expanding surface ripple rings.
 * 3. `createWaterStream(options)` — Animated scrolling-streak pouring water jet (faucet,
 *    hose, waterfall) along a gravity parabola with impact splash mist.
 */

const clamp01 = (x) => Math.max(0, Math.min(1, x));

function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
  return t * t * (3 - 2 * t);
}

function createRng(seed = 5151) {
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
// 1. REAL WATER SURFACE (Gerstner Waves + uSceneDepth Absorption + Contact Foam)
// ============================================================================

const WATER_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform float uWaveFreq;
  uniform float uWaveSpeed;
  uniform vec2 uFlowDir;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying float vViewZ;
  varying float vCrest;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec2 xz = wp.xz;
    float t = uTime * uWaveSpeed;

    // 4 layered directional Gerstner-inspired wave trains
    vec2 d1 = normalize(vec2(1.0, 0.35) + uFlowDir * 0.5);
    vec2 d2 = normalize(vec2(-0.45, 0.90));
    vec2 d3 = normalize(vec2(0.70, -0.72));
    vec2 d4 = normalize(vec2(-0.85, -0.35));

    float f1 = uWaveFreq * 1.0;
    float f2 = uWaveFreq * 1.55;
    float f3 = uWaveFreq * 2.35;
    float f4 = uWaveFreq * 3.40;

    float p1 = dot(xz, d1) * f1 + t * 1.35;
    float p2 = dot(xz, d2) * f2 + t * 1.75;
    float p3 = dot(xz, d3) * f3 - t * 2.15;
    float p4 = dot(xz, d4) * f4 + t * 2.65;

    float a1 = uWaveAmp * 0.48;
    float a2 = uWaveAmp * 0.28;
    float a3 = uWaveAmp * 0.15;
    float a4 = uWaveAmp * 0.09;

    float h = sin(p1) * a1 + sin(p2) * a2 + sin(p3) * a3 + sin(p4) * a4;
    // Slight horizontal Gerstner pinch for sharper natural wave crests
    wp.x += (cos(p1) * d1.x * a1 + cos(p2) * d2.x * a2) * 0.45;
    wp.z += (cos(p1) * d1.y * a1 + cos(p2) * d2.y * a2) * 0.45;
    wp.y += h;

    // Analytical surface gradient -> wave normal
    float dhdx = cos(p1) * d1.x * f1 * a1 + cos(p2) * d2.x * f2 * a2 + cos(p3) * d3.x * f3 * a3 + cos(p4) * d4.x * f4 * a4;
    float dhdz = cos(p1) * d1.y * f1 * a1 + cos(p2) * d2.y * f2 * a2 + cos(p3) * d3.y * f3 * a3 + cos(p4) * d4.y * f4 * a4;

    vNormal = normalize(vec3(-dhdx, 1.0, -dhdz));
    vWorldPos = wp.xyz;
    vCrest = clamp((h / max(0.001, uWaveAmp)) * 0.5 + 0.5, 0.0, 1.0);

    vec4 mvPos = viewMatrix * wp;
    vViewZ = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const WATER_FRAG = /* glsl */ `
  #include <packing>
  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;

  uniform float uTime;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSkyColor;
  uniform vec3 uLightDir;
  uniform float uDepthRange;
  uniform float uFoamWidth;
  uniform float uCausticsStrength;
  uniform float uOpacityMin;
  uniform float uOpacityMax;
  uniform float uRippleScale;
  uniform vec2 uFlowDir;
  uniform float uWhitecap;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying float vViewZ;
  varying float vCrest;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 3; i++) {
      v += amp * noise(p);
      p = p * 2.07 + vec2(3.1, 5.7);
      amp *= 0.5;
    }
    return v;
  }

  // Sharp cellular caustics interference pattern
  float causticPattern(vec2 uv, float t) {
    vec2 p1 = uv * 3.2 + vec2(t * 0.45, t * 0.28);
    vec2 p2 = uv * 3.7 - vec2(t * 0.35, -t * 0.40);
    float n1 = abs(noise(p1) * 2.0 - 1.0);
    float n2 = abs(noise(p2) * 2.0 - 1.0);
    float c = 1.0 - min(n1, n2);
    return pow(clamp(c, 0.0, 1.0), 4.5);
  }

  void main() {
    // 1. Depth occlusion + true water depth from uSceneDepth
    float waterDepth = uDepthRange * 0.65;
    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
      float sceneFragZ = texture2D(uSceneDepth, screenUv).x;
      float sceneLinearDepth = -perspectiveDepthToViewZ(sceneFragZ, uNear, uFar);
      waterDepth = sceneLinearDepth - vViewZ;
      if (waterDepth < -0.015) discard;
      waterDepth = max(0.0, waterDepth);
    }

    // 2. Fine procedural micro-ripples perturb surface normal
    vec2 flowUv = vWorldPos.xz * uRippleScale + uFlowDir * uTime * 0.55;
    float r1 = fbm(flowUv + vec2(uTime * 0.28, -uTime * 0.19));
    float r2 = fbm(flowUv * 1.45 - vec2(uTime * 0.22, uTime * 0.31) + 4.2);
    vec3 N = normalize(vNormal + vec3((r1 - 0.5) * 0.32, 0.0, (r2 - 0.5) * 0.32));

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uLightDir);
    vec3 H = normalize(L + V);

    // 3. Beer-Lambert depth absorption (crystal shallow -> rich deep)
    float depthFactor = clamp(1.0 - exp(-waterDepth / max(0.08, uDepthRange)), 0.0, 1.0);
    vec3 baseCol = mix(uShallowColor, uDeepColor, depthFactor);

    // 4. Shimmering underwater caustics strongest in shallow-to-mid water
    float caust = causticPattern(vWorldPos.xz * 0.95 + uFlowDir * uTime * 0.35, uTime);
    float caustMask = (1.0 - smoothstep(0.15, uDepthRange * 1.8, waterDepth)) * uCausticsStrength;
    baseCol += vec3(0.75, 0.96, 1.0) * caust * caustMask;

    // 5. Fresnel sky reflection + crisp sunlit specular glints
    float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 3.0);
    baseCol = mix(baseCol, uSkyColor, fresnel * 0.52);

    float specBroad = pow(max(dot(N, H), 0.0), 42.0) * 0.45;
    float specCrisp = smoothstep(0.965, 0.992, max(dot(N, H), 0.0)) * 0.95;
    baseCol += vec3(1.0, 0.99, 0.94) * (specBroad + specCrisp);

    // 6. Automatic shore/obstacle contact foam + energetic wave-crest whitecaps
    float foamNoise = fbm(vWorldPos.xz * 3.8 + vec2(uTime * 0.35, -uTime * 0.25));
    float shoreBand = 1.0 - smoothstep(0.0, max(0.03, uFoamWidth), waterDepth);
    float shoreFoam = smoothstep(0.28, 0.58, shoreBand * 0.85 + foamNoise * 0.52) * step(0.001, shoreBand);

    float crestFoam = smoothstep(0.72, 0.95, vCrest + (foamNoise - 0.5) * 0.32) * uWhitecap;
    float foam = clamp(max(shoreFoam, crestFoam), 0.0, 1.0);

    vec3 finalCol = mix(baseCol, uFoamColor, foam);
    float alpha = mix(uOpacityMin, uOpacityMax, depthFactor);
    alpha = max(alpha, foam * 0.92);
    // Feather ultra-thin shoreline edge for zero harsh clipping
    alpha *= smoothstep(0.0, 0.03, waterDepth + 0.015);

    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.98));
    #include <colorspace_fragment>
  }
`;

export const WATER_PRESETS = {
  pool: {
    width: 4.5,
    depth: 4.5,
    segments: 56,
    waveAmp: 0.025,
    waveFreq: 2.6,
    waveSpeed: 1.4,
    flowDir: [0.2, 0.15],
    shallowColor: '#56E2E8',
    deepColor: '#1289B8',
    foamColor: '#F5FCFF',
    skyColor: '#C8F1FF',
    depthRange: 0.95,
    foamWidth: 0.22,
    causticsStrength: 0.65,
    opacityMin: 0.42,
    opacityMax: 0.84,
    rippleScale: 1.8,
    whitecap: 0.05
  },
  ocean: {
    width: 14.0,
    depth: 10.0,
    segments: 72,
    waveAmp: 0.14,
    waveFreq: 1.35,
    waveSpeed: 1.65,
    flowDir: [0.0, 1.0],
    shallowColor: '#3ED5CE',
    deepColor: '#0C4C78',
    foamColor: '#F8FDFF',
    skyColor: '#A9E2FA',
    depthRange: 1.45,
    foamWidth: 0.42,
    causticsStrength: 0.38,
    opacityMin: 0.56,
    opacityMax: 0.94,
    rippleScale: 1.35,
    whitecap: 0.72
  },
  river: {
    width: 3.5,
    depth: 8.0,
    segments: 56,
    waveAmp: 0.045,
    waveFreq: 2.2,
    waveSpeed: 2.6,
    flowDir: [0.0, 1.4],
    shallowColor: '#5CDAD5',
    deepColor: '#1B7B9C',
    foamColor: '#F2FBFF',
    skyColor: '#C4ECFF',
    depthRange: 0.85,
    foamWidth: 0.28,
    causticsStrength: 0.52,
    opacityMin: 0.46,
    opacityMax: 0.86,
    rippleScale: 2.1,
    whitecap: 0.32
  },
  puddle: {
    width: 1.6,
    depth: 1.6,
    segments: 32,
    waveAmp: 0.008,
    waveFreq: 4.5,
    waveSpeed: 1.2,
    flowDir: [0.1, 0.1],
    shallowColor: '#78C7E8',
    deepColor: '#3887B5',
    foamColor: '#EBF8FF',
    skyColor: '#DDF4FF',
    depthRange: 0.45,
    foamWidth: 0.06,
    causticsStrength: 0.25,
    opacityMin: 0.48,
    opacityMax: 0.74,
    rippleScale: 2.8,
    whitecap: 0.0
  }
};

/**
 * Create a real 3D Gerstner-wave water surface with automatic depth absorption,
 * underwater caustics, Fresnel reflections, and shore/obstacle contact foam.
 */
export function createRealWater(options = {}) {
  const base = WATER_PRESETS[options.preset] || WATER_PRESETS.pool;
  const cfg = { ...base, ...options };

  const segs = cfg.segments || 56;
  const geo = new THREE.PlaneGeometry(cfg.width, cfg.depth, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uSceneDepth: { value: null },
      uHasSceneDepth: { value: 0.0 },
      uResolution: { value: new THREE.Vector2(1080, 1920) },
      uNear: { value: 0.1 },
      uFar: { value: 100.0 },
      uTime: { value: 0.0 },
      uWaveAmp: { value: cfg.waveAmp },
      uWaveFreq: { value: cfg.waveFreq },
      uWaveSpeed: { value: cfg.waveSpeed },
      uFlowDir: { value: new THREE.Vector2(...(cfg.flowDir || [0.2, 0.15])) },
      uShallowColor: { value: new THREE.Color(cfg.shallowColor) },
      uDeepColor: { value: new THREE.Color(cfg.deepColor) },
      uFoamColor: { value: new THREE.Color(cfg.foamColor) },
      uSkyColor: { value: new THREE.Color(cfg.skyColor) },
      uLightDir: { value: new THREE.Vector3(0.45, 0.85, 0.55).normalize() },
      uDepthRange: { value: cfg.depthRange },
      uFoamWidth: { value: cfg.foamWidth },
      uCausticsStrength: { value: cfg.causticsStrength },
      uOpacityMin: { value: cfg.opacityMin },
      uOpacityMax: { value: cfg.opacityMax },
      uRippleScale: { value: cfg.rippleScale },
      uWhitecap: { value: cfg.whitecap }
    }
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `RealWater_${cfg.preset || 'custom'}`;
  if (cfg.position) mesh.position.set(...cfg.position);
  mesh.renderOrder = 18; // Render water surface BEFORE splash droplets & mist (20-22)
  mesh.userData.noInk = true;
  mesh.userData.postInk = true;
  mesh.layers.set(POST_INK_LAYER);

  mesh.update = (t) => {
    mat.uniforms.uTime.value = t;
  };
  return mesh;
}

// ============================================================================
// 2. REAL WATER SPLASH (Specular Droplets + White Spray Mist + Ripple Rings)
// ============================================================================

const DROPLET_VERT = /* glsl */ `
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
    gl_PointSize = clamp((aSize * 760.0 * uPixelRatio) / max(0.35, -mvPos.z), 3.0, 34.0);
  }
`;

const DROPLET_FRAG = /* glsl */ `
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

    // Glossy spherical water droplet with dark refractive rim + bright white specular glint!
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float body = 1.0 - smoothstep(0.68, 1.0, r);
    float rim = smoothstep(0.55, 0.92, r);
    vec3 col = mix(vColor, vec3(0.95, 0.99, 1.0), rim * 0.55);

    // Crisp top-left specular highlight
    float spec = 1.0 - smoothstep(0.0, 0.34, length(p - vec2(-0.32, -0.34)));
    col = mix(col, vec3(1.0), spec * 0.92);

    gl_FragColor = vec4(col, body * vAlpha);
    #include <colorspace_fragment>
  }
`;

const RIPPLE_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float ring1 = 1.0 - smoothstep(0.0, 0.08, abs(r - uProgress));
    float ring2 = 1.0 - smoothstep(0.0, 0.07, abs(r - max(0.0, uProgress - 0.24)));
    float ring3 = 1.0 - smoothstep(0.0, 0.06, abs(r - max(0.0, uProgress - 0.48)));
    float mask = clamp(ring1 + ring2 * 0.65 + ring3 * 0.35, 0.0, 1.0);
    float fade = (1.0 - smoothstep(0.45, 1.0, uProgress)) * uOpacity;
    float alpha = mask * fade;
    if (alpha <= 0.005) discard;
    gl_FragColor = vec4(uColor, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * Create a glossy 3D water splash burst (ballistic specular droplets + expanding foam ripple rings).
 */
export function createWaterSplash(options = {}) {
  const cfg = {
    dropletCount: 420,
    lifetime: 1.15,
    burstSpeed: 3.4,
    gravity: 9.2,
    spread: 1.0,
    dropletSize: 0.026,
    surfaceY: options.surfaceY ?? 0.0,
    rippleRadius: 1.15,
    scale: 1.0,
    seed: 6161,
    colors: ['#A6ECFF', '#DDF7FF', '#FFFFFF', '#64D2F0'],
    ...options
  };

  const rng = createRng(cfg.seed);
  const group = new THREE.Group();
  group.name = 'RealWaterSplash';
  if (cfg.position) group.position.set(...cfg.position);

  const palette = cfg.colors.map((h) => new THREE.Color(h));
  const count = cfg.dropletCount;
  const dPos = new Float32Array(count * 3);
  const dSize = new Float32Array(count);
  const dAlpha = new Float32Array(count);
  const dColor = new Float32Array(count * 3);

  const drops = [];
  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    // Crown-shaped upward splash cone (35 deg to 82 deg elevation)
    const elev = (0.55 + rng() * 0.88);
    const cosE = Math.cos(elev);
    const col = palette[Math.floor(rng() * palette.length)];
    drops.push({
      delay: rng() * 0.09,
      vx: Math.cos(theta) * cosE * cfg.burstSpeed * (0.45 + rng() * 0.85) * cfg.spread,
      vy: Math.sin(elev) * cfg.burstSpeed * (0.65 + rng() * 0.65),
      vz: Math.sin(theta) * cosE * cfg.burstSpeed * (0.45 + rng() * 0.85) * cfg.spread,
      size: cfg.dropletSize * (0.45 + Math.pow(rng(), 1.3) * 1.45) * cfg.scale,
      lifeScale: 0.72 + rng() * 0.45
    });
    dColor[i * 3 + 0] = col.r;
    dColor[i * 3 + 1] = col.g;
    dColor[i * 3 + 2] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(dSize, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(dAlpha, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(dColor, 3));

  const mat = new THREE.ShaderMaterial({
    vertexShader: DROPLET_VERT,
    fragmentShader: DROPLET_FRAG,
    transparent: true,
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
  points.renderOrder = 23;
  points.userData.noInk = true;
  points.userData.postInk = true;
  points.layers.set(POST_INK_LAYER);
  group.add(points);

  // Expanding concentric foam ripple ring on water surface
  const ripGeo = new THREE.PlaneGeometry(cfg.rippleRadius * 2 * cfg.scale, cfg.rippleRadius * 2 * cfg.scale);
  ripGeo.rotateX(-Math.PI / 2);
  const ripMat = new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: RIPPLE_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uProgress: { value: 0.0 },
      uOpacity: { value: 0.88 },
      uColor: { value: new THREE.Color('#F5FCFF') }
    }
  });
  const rippleMesh = new THREE.Mesh(ripGeo, ripMat);
  rippleMesh.renderOrder = 21;
  rippleMesh.userData.noInk = true;
  rippleMesh.userData.postInk = true;
  rippleMesh.layers.set(POST_INK_LAYER);
  group.add(rippleMesh);

  function evaluate(t, tStart = 0) {
    const localSurfY = cfg.surfaceY - group.position.y;
    const elapsed = t - tStart;
    if (elapsed < 0 || elapsed > cfg.lifetime * 1.4) {
      points.visible = false;
      rippleMesh.visible = false;
      return;
    }

    let any = false;
    for (let i = 0; i < count; i++) {
      const d = drops[i];
      const dt = elapsed - d.delay;
      const life = cfg.lifetime * d.lifeScale;
      if (dt < 0 || dt > life) {
        dAlpha[i] = 0;
        dSize[i] = 0;
        continue;
      }
      const x = d.vx * dt * cfg.scale;
      const y = (d.vy * dt - 0.5 * cfg.gravity * dt * dt) * cfg.scale;
      const z = d.vz * dt * cfg.scale;
      if (y < localSurfY - 0.02) {
        dAlpha[i] = 0;
        dSize[i] = 0;
        continue;
      }
      any = true;
      const age = dt / life;
      dPos[i * 3 + 0] = x;
      dPos[i * 3 + 1] = y;
      dPos[i * 3 + 2] = z;
      dSize[i] = d.size;
      dAlpha[i] = smoothstep(0.0, 0.06, age) * (1.0 - smoothstep(0.65, 1.0, age)) * 0.96;
    }
    points.visible = any;
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aSize.needsUpdate = true;
    geo.attributes.aAlpha.needsUpdate = true;

    const ripP = clamp01(elapsed / (cfg.lifetime * 1.15));
    rippleMesh.visible = ripP > 0.01 && ripP < 0.99;
    rippleMesh.position.y = localSurfY + 0.015;
    ripMat.uniforms.uProgress.value = ripP;
  }

  group.play = (t, tStart = 0) => evaluate(t, tStart);
  group.update = (t) => evaluate(t % (cfg.lifetime * 1.3), 0);
  return group;
}

// ============================================================================
// 3. REAL POURING WATER STREAM (Faucet / Hose / Waterfall Jet + Basin Splash)
// ============================================================================

const STREAM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uFoamColor;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    // Fast downward scrolling liquid streaks + foamy bubbles
    float streak1 = noise(vec2(vUv.y * 8.0, vUv.x * 10.0 - uTime * 7.5));
    float streak2 = noise(vec2(vUv.y * 14.0 + 3.0, vUv.x * 16.0 - uTime * 11.0));
    float foam = smoothstep(0.55, 0.85, streak1 * 0.6 + streak2 * 0.6);
    float edgeHighlight = pow(abs(vUv.y * 2.0 - 1.0), 2.0) * 0.45;
    vec3 col = mix(uColor, uFoamColor, clamp(foam + edgeHighlight, 0.0, 1.0));
    float alpha = 0.72 + foam * 0.24;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * Create a pouring water stream (faucet, hose, waterfall) arching under gravity
 * with scrolling liquid streaks and continuous impact splash droplets at the bottom.
 */
export function createWaterStream(options = {}) {
  const cfg = {
    origin: [0, 1.2, 0],
    velocity: [0, -0.35, 0.25],
    floorY: 0.92,
    radius: 0.018,
    color: '#62D8F5',
    foamColor: '#F5FCFF',
    ...options
  };

  const group = new THREE.Group();
  group.name = 'RealWaterStream';

  // Build ballistic arc curve from origin down to floorY
  const pts = [];
  const [ox, oy, oz] = cfg.origin;
  const [vx, vy, vz] = cfg.velocity;
  const g = 9.8;
  // Solve oy + vy*T - 0.5*g*T^2 = floorY
  const disc = Math.max(0.001, vy * vy + 2 * g * Math.max(0.02, oy - cfg.floorY));
  const tHit = (vy + Math.sqrt(disc)) / g;

  for (let i = 0; i <= 16; i++) {
    const s = (i / 16) * tHit;
    pts.push(new THREE.Vector3(
      ox + vx * s,
      oy + vy * s - 0.5 * g * s * s,
      oz + vz * s
    ));
  }
  const impactPt = pts[pts.length - 1];

  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, cfg.radius, 12, false);
  const streamMat = new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: STREAM_FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0.0 },
      uColor: { value: new THREE.Color(cfg.color) },
      uFoamColor: { value: new THREE.Color(cfg.foamColor) }
    }
  });
  const streamMesh = new THREE.Mesh(tubeGeo, streamMat);
  streamMesh.userData.noInk = true;
  streamMesh.userData.postInk = true;
  streamMesh.layers.set(POST_INK_LAYER);
  streamMesh.renderOrder = 22;
  group.add(streamMesh);

  // Continuous mini-splash at impact point
  const splash = createWaterSplash({
    position: [impactPt.x, impactPt.y + 0.01, impactPt.z],
    surfaceY: impactPt.y,
    dropletCount: 160,
    burstSpeed: 1.15,
    lifetime: 0.42,
    dropletSize: 0.014,
    rippleRadius: 0.24,
    spread: 1.15
  });
  group.add(splash);

  group.update = (t) => {
    streamMat.uniforms.uTime.value = t;
    splash.update(t);
  };
  return group;
}
