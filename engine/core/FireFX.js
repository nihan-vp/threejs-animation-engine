/**
 * FireFX.js — Real 3D Fire, Flames, Gas Stove Burners, Flamethrower Jets & Rising Embers
 *
 * 100% deterministic (pure function of `t`), zero-build Vanilla ES Module GLSL VFX
 * engineered to composite cleanly over `ComicInkPass` Layer 2 (`POST_INK_LAYER = 2`)
 * with full `uSceneDepth` soft-particle occlusion.
 *
 * Uses `NormalBlending` with bright blackbody emission on flame tongues so fire reads
 * vividly in BOTH bright daylight dioramas (e.g. kitchen pan fire) and dark night scenes
 * (e.g. campfire), paired with `AdditiveBlending` incandescent rising embers and a
 * deterministic flickering `THREE.PointLight`.
 */

import * as THREE from 'three';
import { POST_INK_LAYER } from './ComicInkPass.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FIRE_PRESETS = {
  campfire: {
    flameCount: 44,
    emberCount: 52,
    radius: 0.34,
    ringRadius: 0,
    height: 1.05,
    baseScale: [0.46, 0.86],
    riseSpeed: 1.55,
    scrollSpeed: 2.8,
    turbulence: 0.42,
    sway: 0.12,
    coreColor: '#fffde8',
    innerColor: '#ffdd44',
    midColor: '#ff6a08',
    tipColor: '#b81d00',
    opacity: 0.96,
    softEdge: 0.25,
    emberColorA: '#fff0a0',
    emberColorB: '#ff5a00',
    emberHeight: 2.4,
    emberSpread: 0.75,
    emberSize: 9.0,
    lightColor: '#ff8a2b',
    lightIntensity: 2.8,
    lightDistance: 8.5,
    direction: [0, 1, 0],
    jetLength: 0,
    jetSpread: 0.2,
    celMix: 0.22,
  },
  panFire: {
    flameCount: 36,
    emberCount: 32,
    radius: 0.16,
    ringRadius: 0,
    height: 0.68,
    baseScale: [0.32, 0.58],
    riseSpeed: 2.15,
    scrollSpeed: 3.4,
    turbulence: 0.48,
    sway: 0.08,
    coreColor: '#ffffff',
    innerColor: '#ffe34d',
    midColor: '#ff5e00',
    tipColor: '#b31200',
    opacity: 0.98,
    softEdge: 0.14,
    emberColorA: '#fff4b0',
    emberColorB: '#ff4800',
    emberHeight: 1.4,
    emberSpread: 0.38,
    emberSize: 7.0,
    lightColor: '#ff8822',
    lightIntensity: 1.9,
    lightDistance: 5.0,
    direction: [0, 1, 0],
    jetLength: 0,
    jetSpread: 0.15,
    celMix: 0.28,
  },
  stoveBurner: {
    flameCount: 28,
    emberCount: 0,
    radius: 0.012,
    ringRadius: 0.118,
    height: 0.068,
    baseScale: [0.052, 0.088],
    riseSpeed: 2.8,
    scrollSpeed: 4.5,
    turbulence: 0.18,
    sway: 0.01,
    coreColor: '#e8fbff',
    innerColor: '#4be3ff',
    midColor: '#0078ff',
    tipColor: '#2a18c8',
    opacity: 0.95,
    softEdge: 0.04,
    emberColorA: '#80eeff',
    emberColorB: '#ff9933',
    emberHeight: 0.2,
    emberSpread: 0.12,
    emberSize: 4.0,
    lightColor: '#36b8ff',
    lightIntensity: 1.15,
    lightDistance: 2.2,
    direction: [0, 1, 0],
    jetLength: 0,
    jetSpread: 0.05,
    outwardTilt: 0.45,
    celMix: 0.18,
  },
  candle: {
    flameCount: 6,
    emberCount: 0,
    radius: 0.006,
    ringRadius: 0,
    height: 0.14,
    baseScale: [0.055, 0.145],
    riseSpeed: 1.1,
    scrollSpeed: 1.9,
    turbulence: 0.12,
    sway: 0.018,
    coreColor: '#ffffff',
    innerColor: '#ffea75',
    midColor: '#ff8c1a',
    tipColor: '#d94800',
    opacity: 0.96,
    softEdge: 0.04,
    emberColorA: '#ffe899',
    emberColorB: '#ff7711',
    emberHeight: 0.3,
    emberSpread: 0.06,
    emberSize: 4.0,
    lightColor: '#ffaa44',
    lightIntensity: 0.85,
    lightDistance: 2.6,
    direction: [0, 1, 0],
    jetLength: 0,
    jetSpread: 0.03,
    celMix: 0.15,
  },
  torch: {
    flameCount: 24,
    emberCount: 28,
    radius: 0.07,
    ringRadius: 0,
    height: 0.44,
    baseScale: [0.19, 0.36],
    riseSpeed: 2.35,
    scrollSpeed: 3.6,
    turbulence: 0.38,
    sway: 0.07,
    coreColor: '#fffde0',
    innerColor: '#ffda3d',
    midColor: '#ff6405',
    tipColor: '#a81800',
    opacity: 0.96,
    softEdge: 0.12,
    emberColorA: '#ffee99',
    emberColorB: '#ff4e00',
    emberHeight: 1.25,
    emberSpread: 0.35,
    emberSize: 6.5,
    lightColor: '#ff8828',
    lightIntensity: 1.8,
    lightDistance: 5.5,
    direction: [0, 1, 0],
    jetLength: 0,
    jetSpread: 0.12,
    celMix: 0.24,
  },
  flamethrower: {
    flameCount: 96,
    emberCount: 84,
    radius: 0.03,
    ringRadius: 0,
    height: 0.46,
    baseScale: [0.36, 0.68],
    riseSpeed: 2.55,
    scrollSpeed: 5.0,
    turbulence: 0.50,
    sway: 0.06,
    coreColor: '#ffffff',
    innerColor: '#ffe95c',
    midColor: '#ff6200',
    tipColor: '#9e1100',
    opacity: 0.96,
    softEdge: 0.22,
    emberColorA: '#fff2a8',
    emberColorB: '#ff4400',
    emberHeight: 0.85,
    emberSpread: 0.45,
    emberSize: 8.5,
    lightColor: '#ff7a18',
    lightIntensity: 3.4,
    lightDistance: 9.0,
    direction: [1, 0.14, 0],
    jetLength: 2.25,
    jetSpread: 0.32,
    celMix: 0.22,
  },
};

const FLAME_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec4 aParams;   // x: phase, y: scaleMul, z: speedMul, w: seed
  attribute vec2 aAngles;   // x: radialAngle, y: outwardTilt

  uniform float uTime;
  uniform float uIntensity;
  uniform vec2 uBaseScale;
  uniform float uHeight;
  uniform float uRiseSpeed;
  uniform float uSway;
  uniform vec3 uDirection;
  uniform float uJetLength;
  uniform float uJetSpread;

  varying vec2 vUv;
  varying float vAge;
  varying float vSeed;
  varying float vViewZ;

  void main() {
    vUv = uv;
    vSeed = aParams.w;

    float age = fract(uTime * uRiseSpeed * aParams.z + aParams.x);
    vAge = age;

    vec3 dir = normalize(uDirection);
    vec3 upRef = abs(dir.y) > 0.95 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    vec3 sideA = normalize(cross(upRef, dir));
    vec3 sideB = normalize(cross(dir, sideA));

    float angle = aAngles.x;
    float tilt = aAngles.y;

    vec3 localCenter = aOffset;
    float wScale = uBaseScale.x * aParams.y * uIntensity;
    float hScale = uBaseScale.y * aParams.y * uIntensity;
    float pivotY = 0.44; // Root flame cleanly at its base (spans -0.06..+0.94)

    if (uJetLength > 0.01) {
      // Pressurized directional flame jet (flamethrower)
      float dist = pow(age, 0.88) * uJetLength * uIntensity;
      float coneR = (0.02 + pow(age, 0.85) * uJetSpread) * (0.35 + 0.65 * fract(aParams.w * 7.13));
      float swirlAng = angle + age * 4.5 + uTime * 2.2;
      float buoyancy = age * age * uHeight * 0.48;
      localCenter += dir * dist
                   + (sideA * cos(swirlAng) + sideB * sin(swirlAng)) * coneR
                   + vec3(0.0, buoyancy, 0.0);

      float env = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.75, 1.0, age));
      float grow = mix(0.45, 1.55, age);
      wScale *= grow * (0.35 + 0.65 * env);
      hScale *= grow * (0.35 + 0.65 * env);
      pivotY = 0.10;
    } else if (tilt > 0.01) {
      // Gas stove burner ring petal flames
      float flutter = 0.88 + 0.18 * sin(uTime * 19.0 + aParams.x * 28.0);
      vec3 radialOut = vec3(cos(angle), 0.0, sin(angle));
      localCenter += radialOut * (0.008 * tilt) + vec3(0.0, 0.004, 0.0);
      wScale *= flutter;
      hScale *= flutter;
      pivotY = 0.46;
    } else {
      // Rising organic flame tongues (campfire, panFire, torch, candle)
      float rise = age * uHeight * 0.56 * uIntensity;
      float swayX = sin(uTime * (4.2 + aParams.z * 2.0) + aParams.x * 12.0 + age * 4.0) * uSway * (0.3 + age);
      float swayZ = cos(uTime * (3.7 + aParams.z * 1.8) + aParams.w * 15.0 + age * 3.5) * uSway * (0.3 + age);
      vec3 inward = vec3(-aOffset.x, 0.0, -aOffset.z) * (age * 0.42);
      localCenter += vec3(swayX, rise, swayZ) + inward;

      float grow = smoothstep(0.0, 0.18, age) * (1.0 - smoothstep(0.62, 1.0, age));
      float stretchY = mix(0.85, 1.28, age);
      float taperX = mix(1.05, 0.58, age);
      wScale *= taperX * (0.55 + 0.45 * grow);
      hScale *= stretchY * (0.55 + 0.45 * grow);
    }

    vec4 worldOrigin = modelMatrix * vec4(localCenter, 1.0);
    vec4 mvCenter = viewMatrix * worldOrigin;

    vec3 camRight = vec3(1.0, 0.0, 0.0);
    vec3 camUp = vec3(0.0, 1.0, 0.0);

    if (tilt > 0.01) {
      vec3 worldRadial = normalize(mat3(modelMatrix) * vec3(cos(angle), 0.0, sin(angle)));
      vec3 viewRadial = normalize((viewMatrix * vec4(worldRadial, 0.0)).xyz);
      camUp = normalize(vec3(0.0, 1.0, 0.0) + viewRadial * tilt);
      camRight = normalize(cross(camUp, vec3(0.0, 0.0, 1.0)));
    } else if (uJetLength > 0.01) {
      vec3 worldDir = normalize(mat3(modelMatrix) * dir);
      vec3 viewDir = (viewMatrix * vec4(worldDir, 0.0)).xyz;
      vec2 proj = viewDir.xy;
      if (length(proj) > 0.08) {
        vec2 nProj = normalize(proj);
        camUp = vec3(nProj.x, nProj.y, 0.0);
        camRight = vec3(-nProj.y, nProj.x, 0.0);
      }
    }

    vec3 offsetView = camRight * (position.x * wScale) + camUp * ((position.y + pivotY) * hScale);
    vec4 mvPos = mvCenter + vec4(offsetView, 0.0);
    vViewZ = -mvPos.z;

    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAME_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uScrollSpeed;
  uniform float uTurbulence;
  uniform float uOpacity;
  uniform float uSoftEdge;
  uniform float uCelMix;
  uniform vec3 uCoreColor;
  uniform vec3 uInnerColor;
  uniform vec3 uMidColor;
  uniform vec3 uTipColor;

  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;

  varying vec2 vUv;
  varying float vAge;
  varying float vSeed;
  varying float vViewZ;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.04 + vec2(11.3, 5.7);
      amp *= 0.5;
    }
    return v;
  }

  float linearizeDepth(float d) {
    float z = d * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
  }

  void main() {
    float depthFade = 1.0;
    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / uResolution;
      float rawDepth = texture2D(uSceneDepth, screenUv).r;
      if (rawDepth < 0.9999) {
        float sceneZ = linearizeDepth(rawDepth);
        float diff = sceneZ - vViewZ;
        if (diff <= 0.0) discard;
        depthFade = smoothstep(0.0, max(0.01, uSoftEdge), diff);
      }
    }

    vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float seedShift = vSeed * 23.7;

    vec2 flowUv = vec2(p.x * 1.85 + seedShift, p.y * 2.5 - uTime * uScrollSpeed);
    float n1 = fbm(flowUv);
    float n2 = fbm(flowUv * 1.7 + vec2(n1 * 1.2, -uTime * uScrollSpeed * 0.55));

    float heightFactor = pow(clamp(p.y, 0.0, 1.0), 0.72);
    float warpX = (n2 - 0.5) * 2.0 * uTurbulence * (0.28 + 1.15 * heightFactor);
    float warpY = (n1 - 0.5) * 0.45 * uTurbulence * heightFactor;

    vec2 q = vec2(p.x + warpX, clamp(p.y + warpY, 0.0, 1.25));

    float halfWidth = mix(0.76, 0.04, pow(clamp(q.y, 0.0, 1.0), 0.78));
    float baseCap = smoothstep(0.0, 0.16, q.y);
    halfWidth *= mix(0.45, 1.0, baseCap);

    float radial = abs(q.x) / max(0.03, halfWidth);
    float baseCut = smoothstep(0.0, 0.14, p.y);
    float topCut = 1.0 - smoothstep(0.68, 0.99, q.y + (n2 - 0.5) * 0.25);

    float shape = (1.0 - smoothstep(0.55, 1.05, radial)) * baseCut * topCut;
    float lick = smoothstep(0.22, 0.78, n2 + (1.0 - p.y) * 0.48);
    float density = shape * mix(1.0, lick, heightFactor * 0.85);

    float lifeAlpha = smoothstep(0.0, 0.12, vAge) * (1.0 - smoothstep(0.74, 1.0, vAge));
    float alpha = smoothstep(0.08, 0.46, density) * lifeAlpha * uOpacity * depthFade;
    if (alpha < 0.015) discard;

    float coreProx = (1.0 - clamp(radial, 0.0, 1.0)) * (1.0 - clamp(p.y * 1.08, 0.0, 1.0));
    float temp = clamp(coreProx * 1.18 + density * 0.35 + (n1 - 0.5) * 0.18, 0.0, 1.0);

    float qTemp = floor(temp * 5.0 + 0.5) / 5.0;
    float tRamp = mix(temp, qTemp, uCelMix);

    vec3 col = uTipColor;
    col = mix(col, uMidColor, smoothstep(0.12, 0.42, tRamp));
    col = mix(col, uInnerColor, smoothstep(0.42, 0.72, tRamp));
    col = mix(col, uCoreColor, smoothstep(0.72, 0.94, tRamp));
    col *= (1.0 + 0.22 * smoothstep(0.65, 1.0, temp));

    gl_FragColor = vec4(col, alpha);
  }
`;

const EMBER_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aSeed; // x: phase, y: angle, z: radiusMul

  uniform float uTime;
  uniform float uIntensity;
  uniform float uRiseSpeed;
  uniform float uEmberHeight;
  uniform float uEmberSpread;
  uniform float uEmberSize;
  uniform vec3 uDirection;
  uniform float uJetLength;

  varying float vAge;
  varying float vSeed;
  varying float vViewZ;

  void main() {
    float age = fract(uTime * (uRiseSpeed * 0.55) * (0.7 + 0.6 * aSeed.z) + aSeed.x);
    vAge = age;
    vSeed = aSeed.x;

    vec3 dir = normalize(uDirection);
    vec3 upRef = abs(dir.y) > 0.95 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    vec3 sideA = normalize(cross(upRef, dir));
    vec3 sideB = normalize(cross(dir, sideA));

    vec3 pos = position;
    if (uJetLength > 0.01) {
      float dist = age * uJetLength * 1.35 * uIntensity;
      float ang = aSeed.y + age * 6.0;
      float r = (0.04 + age * uEmberSpread) * aSeed.z;
      pos += dir * dist
           + (sideA * cos(ang) + sideB * sin(ang)) * r
           + vec3(0.0, age * age * uEmberHeight * 0.7, 0.0);
    } else {
      float swirl = aSeed.y + age * 5.2 + sin(uTime * 2.5 + aSeed.x * 20.0) * 0.6;
      float r = (0.06 + pow(age, 0.7) * uEmberSpread) * aSeed.z;
      pos += vec3(
        cos(swirl) * r,
        age * uEmberHeight * uIntensity,
        sin(swirl) * r
      );
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewZ = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;

    float sizeEnv = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.65, 1.0, age));
    float flicker = 0.75 + 0.35 * sin(uTime * 22.0 + aSeed.x * 41.0);
    gl_PointSize = max(1.5, uEmberSize * sizeEnv * flicker * uIntensity * (3.2 / max(0.6, vViewZ)));
  }
`;

const EMBER_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;

  varying float vAge;
  varying float vSeed;
  varying float vViewZ;

  float linearizeDepth(float d) {
    float z = d * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
  }

  void main() {
    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / uResolution;
      float rawDepth = texture2D(uSceneDepth, screenUv).r;
      if (rawDepth < 0.9999) {
        float sceneZ = linearizeDepth(rawDepth);
        if (sceneZ - vViewZ <= 0.0) discard;
      }
    }

    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    float core = smoothstep(0.5, 0.05, d);
    float fade = smoothstep(0.0, 0.1, vAge) * (1.0 - smoothstep(0.62, 1.0, vAge));
    vec3 col = mix(uColorA, uColorB, smoothstep(0.15, 0.85, vAge));
    gl_FragColor = vec4(col * 1.4, core * fade);
  }
`;

/**
 * Create a deterministic 3D GLSL fire system with volumetric licking flames,
 * rising incandescent embers, and an optional flickering warm PointLight.
 *
 * Returns a `THREE.Group` with `.update(t)`, `.setIntensity(v)`, `.dispose()`,
 * `.flamesMesh`, `.embersPoints`, `.light`, and `.group` (self-alias).
 */
export function createRealFire(options = {}) {
  const presetName = options.preset || 'campfire';
  const base = FIRE_PRESETS[presetName] || FIRE_PRESETS.campfire;
  const cfg = { ...base, ...options };

  const rand = mulberry32(cfg.seed ?? 404);
  const group = new THREE.Group();
  group.name = `RealFire_${presetName}`;

  if (cfg.position) {
    if (Array.isArray(cfg.position)) group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    else group.position.copy(cfg.position);
  }
  const overallScale = cfg.scale ?? 1.0;
  group.scale.setScalar(overallScale);

  const count = Math.max(1, cfg.flameCount ?? 32);
  const quad = new THREE.PlaneGeometry(1, 1);
  const geom = new THREE.InstancedBufferGeometry();
  geom.index = quad.index;
  geom.attributes.position = quad.attributes.position;
  geom.attributes.uv = quad.attributes.uv;
  geom.instanceCount = count;

  const offsets = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);
  const angles = new Float32Array(count * 2);

  const ringR = cfg.ringRadius ?? 0;
  const radius = cfg.radius ?? 0.25;
  const outwardTilt = cfg.outwardTilt ?? 0;

  for (let i = 0; i < count; i++) {
    let ang = rand() * Math.PI * 2;
    let ox = 0;
    let oy = 0;
    let oz = 0;

    if (ringR > 0.001) {
      ang = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.06;
      const r = ringR + (rand() - 0.5) * radius;
      ox = Math.cos(ang) * r;
      oz = Math.sin(ang) * r;
    } else {
      const r = Math.pow(rand(), 0.72) * radius;
      ox = Math.cos(ang) * r;
      oz = Math.sin(ang) * r;
      oy = rand() * 0.03;
    }

    offsets[i * 3 + 0] = ox;
    offsets[i * 3 + 1] = oy;
    offsets[i * 3 + 2] = oz;

    params[i * 4 + 0] = rand();
    params[i * 4 + 1] = 0.72 + rand() * 0.58;
    params[i * 4 + 2] = 0.8 + rand() * 0.45;
    params[i * 4 + 3] = rand();

    angles[i * 2 + 0] = ang;
    angles[i * 2 + 1] = outwardTilt;
  }

  geom.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  geom.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 4));
  geom.setAttribute('aAngles', new THREE.InstancedBufferAttribute(angles, 2));

  const dirVec = Array.isArray(cfg.direction)
    ? new THREE.Vector3(cfg.direction[0], cfg.direction[1], cfg.direction[2]).normalize()
    : (cfg.direction ? cfg.direction.clone().normalize() : new THREE.Vector3(0, 1, 0));

  const flameUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: cfg.intensity ?? 1.0 },
    uBaseScale: { value: new THREE.Vector2(cfg.baseScale[0], cfg.baseScale[1]) },
    uHeight: { value: cfg.height },
    uRiseSpeed: { value: cfg.riseSpeed },
    uScrollSpeed: { value: cfg.scrollSpeed },
    uTurbulence: { value: cfg.turbulence },
    uSway: { value: cfg.sway },
    uOpacity: { value: cfg.opacity },
    uSoftEdge: { value: cfg.softEdge },
    uCelMix: { value: cfg.celMix ?? 0.22 },
    uDirection: { value: dirVec },
    uJetLength: { value: cfg.jetLength ?? 0 },
    uJetSpread: { value: cfg.jetSpread ?? 0.2 },
    uCoreColor: { value: new THREE.Color(cfg.coreColor) },
    uInnerColor: { value: new THREE.Color(cfg.innerColor) },
    uMidColor: { value: new THREE.Color(cfg.midColor) },
    uTipColor: { value: new THREE.Color(cfg.tipColor) },
    uSceneDepth: { value: null },
    uHasSceneDepth: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1080, 1920) },
    uNear: { value: 0.1 },
    uFar: { value: 100.0 },
  };

  const flameMat = new THREE.ShaderMaterial({
    vertexShader: FLAME_VERTEX_SHADER,
    fragmentShader: FLAME_FRAGMENT_SHADER,
    uniforms: flameUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });

  const flamesMesh = new THREE.Mesh(geom, flameMat);
  flamesMesh.frustumCulled = false;
  flamesMesh.renderOrder = 22;
  flamesMesh.userData.noInk = true;
  flamesMesh.userData.postInk = true;
  flamesMesh.layers.set(POST_INK_LAYER);
  group.add(flamesMesh);

  let embersPoints = null;
  let emberUniforms = null;
  const emberCount = cfg.emberCount ?? 0;

  if (emberCount > 0) {
    const ePos = new Float32Array(emberCount * 3);
    const eSeed = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * Math.max(0.05, radius * 0.85);
      ePos[i * 3 + 0] = Math.cos(a) * r;
      ePos[i * 3 + 1] = 0.05 + rand() * 0.12;
      ePos[i * 3 + 2] = Math.sin(a) * r;

      eSeed[i * 3 + 0] = rand();
      eSeed[i * 3 + 1] = rand() * Math.PI * 2;
      eSeed[i * 3 + 2] = 0.35 + rand() * 0.85;
    }

    const eGeom = new THREE.BufferGeometry();
    eGeom.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    eGeom.setAttribute('aSeed', new THREE.BufferAttribute(eSeed, 3));

    emberUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: cfg.intensity ?? 1.0 },
      uRiseSpeed: { value: cfg.riseSpeed },
      uEmberHeight: { value: cfg.emberHeight },
      uEmberSpread: { value: cfg.emberSpread },
      uEmberSize: { value: cfg.emberSize },
      uDirection: { value: dirVec },
      uJetLength: { value: cfg.jetLength ?? 0 },
      uColorA: { value: new THREE.Color(cfg.emberColorA) },
      uColorB: { value: new THREE.Color(cfg.emberColorB) },
      uSceneDepth: { value: null },
      uHasSceneDepth: { value: 0.0 },
      uResolution: { value: new THREE.Vector2(1080, 1920) },
      uNear: { value: 0.1 },
      uFar: { value: 100.0 },
    };

    const eMat = new THREE.ShaderMaterial({
      vertexShader: EMBER_VERTEX_SHADER,
      fragmentShader: EMBER_FRAGMENT_SHADER,
      uniforms: emberUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    embersPoints = new THREE.Points(eGeom, eMat);
    embersPoints.frustumCulled = false;
    embersPoints.renderOrder = 23;
    embersPoints.userData.noInk = true;
    embersPoints.userData.postInk = true;
    embersPoints.layers.set(POST_INK_LAYER);
    group.add(embersPoints);
  }

  let light = null;
  const baseLightIntensity = cfg.lightIntensity ?? 2.0;
  const lightBaseY = cfg.jetLength > 0.01 ? 0.25 : Math.max(0.18, cfg.height * 0.45);
  const lightOffset = cfg.jetLength > 0.01
    ? dirVec.clone().multiplyScalar(cfg.jetLength * 0.45)
    : new THREE.Vector3(0, lightBaseY, 0);

  if (cfg.enableLight !== false && baseLightIntensity > 0) {
    light = new THREE.PointLight(cfg.lightColor, baseLightIntensity, cfg.lightDistance ?? 6.0, 1.6);
    light.position.copy(lightOffset);
    group.add(light);
  }

  let currentIntensity = cfg.intensity ?? 1.0;

  group.setIntensity = (v) => {
    currentIntensity = Math.max(0, v);
    flameUniforms.uIntensity.value = currentIntensity;
    if (emberUniforms) emberUniforms.uIntensity.value = currentIntensity;
    if (light) {
      // Keep the PointLight in lock-step with intensity — a hidden flame must not
      // keep a stale glow (and setIntensity(0) must reach the same state on every seek).
      light.intensity = baseLightIntensity * currentIntensity;
      if (currentIntensity <= 0) light.position.copy(lightOffset);
    }
  };

  group.update = (t) => {
    flameUniforms.uTime.value = t;
    if (emberUniforms) emberUniforms.uTime.value = t;
    if (light) {
      const flicker = 0.86
        + 0.11 * Math.sin(t * 17.3 + (cfg.seed ?? 404))
        + 0.07 * Math.sin(t * 29.7 + 1.4)
        + 0.05 * Math.cos(t * 43.1);
      light.intensity = baseLightIntensity * currentIntensity * flicker;
      light.position.set(
        lightOffset.x + Math.sin(t * 13.1) * 0.03,
        lightOffset.y + Math.cos(t * 19.3) * 0.03,
        lightOffset.z + Math.sin(t * 15.7) * 0.03,
      );
    }
  };

  group.dispose = () => {
    quad.dispose();
    geom.dispose();
    flameMat.dispose();
    if (embersPoints) {
      embersPoints.geometry.dispose();
      embersPoints.material.dispose();
    }
  };

  group.group = group;
  group.flamesMesh = flamesMesh;
  group.embersPoints = embersPoints;
  group.light = light;
  group.userData.config = cfg;

  return group;
}
