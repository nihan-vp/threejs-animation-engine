/**
 * GlassFX.js — Real 3D Translucent Fresnel Glass, Spiderweb Cracks & Voronoi Shatter Physics
 *
 * 100% deterministic (pure function of `t`), zero-build Vanilla ES Module GLSL + Voronoi
 * geometry VFX engineered for `ComicInkPass` Layer 2 (`POST_INK_LAYER = 2`) with full
 * `uSceneDepth` occlusion so inked characters and props behind glass stay razor-sharp.
 *
 * Exports:
 * - `GLASS_PRESETS`       — `'window'`, `'bottle'`, `'crystal'`, `'mirror'`, `'frosted'`, `'ice'`
 * - `createRealGlass()`   — Fresnel + diagonal comic sheen + chromatic rim glass material/mesh
 * - `createGlassShatter()`— True clipped Voronoi 3D extruded pane with intact → crack web → ballistic shatter + floor bounce + micro-glitter spray
 * - `createShatterBurst()`— Omnidirectional 3D glass/bottle/crystal chunk burst with floor bounce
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

export const GLASS_PRESETS = {
  window: {
    tintColor: '#b8e4ff',
    edgeColor: '#e8f8ff',
    rimColor: '#ffffff',
    outlineColor: '#1b2c3d',
    opacity: 0.34,
    fresnelPower: 2.4,
    sheenStrength: 0.65,
    chromatic: 0.12,
    edgeGlow: 0.85,
  },
  bottle: {
    tintColor: '#28c76f',
    edgeColor: '#a8ffcf',
    rimColor: '#e6fff2',
    outlineColor: '#0e331f',
    opacity: 0.56,
    fresnelPower: 2.1,
    sheenStrength: 0.78,
    chromatic: 0.16,
    edgeGlow: 0.92,
  },
  crystal: {
    tintColor: '#d9eeff',
    edgeColor: '#ffffff',
    rimColor: '#e5f5ff',
    outlineColor: '#24344d',
    opacity: 0.44,
    fresnelPower: 1.8,
    sheenStrength: 0.9,
    chromatic: 0.48,
    edgeGlow: 1.0,
  },
  mirror: {
    tintColor: '#cfe4f5',
    edgeColor: '#ffffff',
    rimColor: '#ffffff',
    outlineColor: '#1d2530',
    opacity: 0.82,
    fresnelPower: 1.5,
    sheenStrength: 0.95,
    chromatic: 0.08,
    edgeGlow: 0.9,
  },
  frosted: {
    tintColor: '#e2eff8',
    edgeColor: '#ffffff',
    rimColor: '#f5fbff',
    outlineColor: '#3a4a5a',
    opacity: 0.68,
    fresnelPower: 2.8,
    sheenStrength: 0.35,
    chromatic: 0.05,
    edgeGlow: 0.6,
  },
  ice: {
    tintColor: '#8ad8ff',
    edgeColor: '#e4f7ff',
    rimColor: '#ffffff',
    outlineColor: '#143852',
    opacity: 0.54,
    fresnelPower: 2.0,
    sheenStrength: 0.82,
    chromatic: 0.25,
    edgeGlow: 0.95,
  },
};

const GLASS_VERTEX_SHADER = /* glsl */ `
  attribute float aEdgeFlag;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;
  varying float vViewZ;
  varying float vEdgeFlag;

  void main() {
    vUv = uv;
    vEdgeFlag = aEdgeFlag;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 mvPos = viewMatrix * wp;
    vViewZ = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GLASS_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uTintColor;
  uniform vec3 uEdgeColor;
  uniform vec3 uRimColor;
  uniform vec3 uOutlineColor;
  uniform float uOpacity;
  uniform float uFresnelPower;
  uniform float uSheenStrength;
  uniform float uChromatic;
  uniform float uEdgeGlow;
  uniform float uCrackAmount;
  uniform vec2 uImpactUv;
  uniform float uTime;

  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;
  varying float vViewZ;
  varying float vEdgeFlag;

  float linearizeDepth(float d) {
    float z = d * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
  }

  float hash1(float n) {
    return fract(sin(n * 127.1) * 43758.5453);
  }

  // Piecewise linear jagged zig-zag for sharp crystalline glass fracture kinks
  float zigzag(float x) {
    return abs(fract(x) * 2.0 - 1.0) - 0.5;
  }

  float evalCrackWeb(vec2 uv, vec2 impact) {
    vec2 d = uv - impact;
    float r = length(d);
    float ang = atan(d.y, d.x);

    // 14 sharp jagged radial fracture spokes
    float spokes = 0.0;
    for (int i = 0; i < 14; i++) {
      float fi = float(i);
      float baseAng = -3.14159 + (fi + 0.2 + 0.6 * hash1(fi * 3.17)) * (6.28318 / 14.0);
      float kink = zigzag(r * 3.8 + hash1(fi * 11.3)) * 0.14 * r;
      float da = abs(atan(sin(ang - baseAng + kink), cos(ang - baseAng + kink)));
      float lineDist = da * max(0.02, r);
      float reach = 0.28 + 0.48 * hash1(fi * 7.31);
      float mask = 1.0 - smoothstep(reach * 0.78, reach, r);
      spokes = max(spokes, (1.0 - smoothstep(0.0018, 0.0056, lineDist)) * mask);
    }

    // 3 angular faceted concentric fracture rings
    float rings = 0.0;
    for (int j = 0; j < 3; j++) {
      float fj = float(j);
      float ringR = 0.075 + fj * 0.105 + 0.028 * zigzag(ang * (2.2 + fj * 0.6) + fj * 1.7);
      float rd = abs(r - ringR);
      float segMask = smoothstep(-0.15, 0.25, sin(ang * 4.5 + fj * 2.7));
      rings = max(rings, (1.0 - smoothstep(0.0016, 0.0052, rd)) * segMask);
    }

    float starCore = (1.0 - smoothstep(0.014, 0.058, r + 0.016 * zigzag(ang * 4.5))) * 0.96;
    return clamp(max(max(spokes, rings * 0.88), starCore), 0.0, 1.0);
  }

  void main() {
    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / uResolution;
      float rawDepth = texture2D(uSceneDepth, screenUv).r;
      if (rawDepth < 0.9999) {
        float sceneZ = linearizeDepth(rawDepth);
        if (sceneZ - vViewZ < -0.004) discard;
      }
    }

    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(vec3(0.55, 0.82, 0.45));
    vec3 H = normalize(L + V);

    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, uFresnelPower);
    float spec = pow(max(dot(N, H), 0.0), 42.0);
    float sharpSpec = smoothstep(0.32, 0.55, spec);

    float diag = vUv.x * 0.82 + vUv.y * 0.58;
    float stripe1 = smoothstep(0.06, 0.025, abs(diag - 0.52));
    float stripe2 = smoothstep(0.026, 0.010, abs(diag - 0.66)) * 0.72;
    float sheen = (stripe1 + stripe2) * uSheenStrength * (1.0 - vEdgeFlag);

    vec3 chroma = vec3(
      fresnel * 1.05,
      fresnel * 0.96,
      fresnel * (1.0 + 0.45 * uChromatic)
    );
    vec3 baseCol = mix(uTintColor, uRimColor * chroma, clamp(fresnel * 0.88 + sharpSpec * 0.9, 0.0, 1.0));
    baseCol = mix(baseCol, vec3(1.0), clamp(sheen * 0.65, 0.0, 0.85));

    if (vEdgeFlag > 0.5) {
      float edgeLit = 0.55 + 0.45 * max(dot(N, L), 0.0);
      baseCol = mix(uOutlineColor, uEdgeColor * 1.25, clamp(edgeLit * uEdgeGlow, 0.25, 1.0));
    }

    float alpha = clamp(uOpacity + fresnel * 0.52 + sharpSpec * 0.58 + sheen * 0.32, 0.14, 0.96);
    if (vEdgeFlag > 0.5) {
      alpha = clamp(alpha + 0.45, 0.78, 0.98);
    }

    if (uCrackAmount > 0.01 && vEdgeFlag < 0.5) {
      float crack = evalCrackWeb(vUv, uImpactUv) * uCrackAmount;
      if (crack > 0.05) {
        vec3 crackCol = mix(uOutlineColor, vec3(0.97, 0.99, 1.0), smoothstep(0.16, 0.62, crack));
        baseCol = mix(baseCol, crackCol, clamp(crack * 1.15, 0.0, 1.0));
        alpha = max(alpha, clamp(crack * 0.96, 0.0, 0.98));
      }
    }

    gl_FragColor = vec4(baseCol, alpha);
  }
`;

export function createGlassMaterial(options = {}) {
  const presetName = options.preset || 'window';
  const base = GLASS_PRESETS[presetName] || GLASS_PRESETS.window;
  const cfg = { ...base, ...options };

  const uniforms = {
    uTintColor: { value: new THREE.Color(cfg.tintColor) },
    uEdgeColor: { value: new THREE.Color(cfg.edgeColor) },
    uRimColor: { value: new THREE.Color(cfg.rimColor) },
    uOutlineColor: { value: new THREE.Color(cfg.outlineColor) },
    uOpacity: { value: cfg.opacity },
    uFresnelPower: { value: cfg.fresnelPower },
    uSheenStrength: { value: cfg.sheenStrength },
    uChromatic: { value: cfg.chromatic },
    uEdgeGlow: { value: cfg.edgeGlow },
    uCrackAmount: { value: cfg.crackAmount ?? 0.0 },
    uImpactUv: { value: new THREE.Vector2(cfg.impactUv?.[0] ?? 0.5, cfg.impactUv?.[1] ?? 0.5) },
    uTime: { value: 0 },
    uSceneDepth: { value: null },
    uHasSceneDepth: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1080, 1920) },
    uNear: { value: 0.1 },
    uFar: { value: 100.0 },
  };

  return new THREE.ShaderMaterial({
    vertexShader: GLASS_VERTEX_SHADER,
    fragmentShader: GLASS_FRAGMENT_SHADER,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function createRealGlass(options = {}) {
  const width = options.width ?? 1.2;
  const height = options.height ?? 1.5;
  const thickness = options.thickness ?? 0.025;
  const geom = options.geometry ? options.geometry.clone() : new THREE.BoxGeometry(width, height, thickness);

  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  const flags = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    flags[i] = Math.abs(norm.getZ(i)) < 0.5 ? 1.0 : 0.0;
  }
  geom.setAttribute('aEdgeFlag', new THREE.BufferAttribute(flags, 1));

  const mat = createGlassMaterial(options);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.userData.noInk = true;
  mesh.userData.postInk = true;
  mesh.layers.set(POST_INK_LAYER);
  mesh.renderOrder = 20;

  if (options.position) {
    if (Array.isArray(options.position)) mesh.position.set(...options.position);
    else mesh.position.copy(options.position);
  }
  mesh.setCrack = (amount, uv = [0.5, 0.5]) => {
    mat.uniforms.uCrackAmount.value = Math.max(0, Math.min(1, amount));
    mat.uniforms.uImpactUv.value.set(uv[0], uv[1]);
  };
  return mesh;
}

function clipPolygonHalfPlane(poly, mx, my, nx, ny) {
  if (poly.length < 3) return [];
  const out = [];
  const eps = 1e-6;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = (a[0] - mx) * nx + (a[1] - my) * ny;
    const db = (b[0] - mx) * nx + (b[1] - my) * ny;
    const inA = da <= eps;
    const inB = db <= eps;
    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    } else if (!inA && inB) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      out.push(b);
    }
  }
  return out;
}

function buildExtrudedShardGeometry(poly, centroid, width, height, thickness) {
  const n = poly.length;
  const halfT = thickness * 0.5;
  const positions = [];
  const normals = [];
  const uvs = [];
  const edgeFlags = [];

  const toUv = (p) => [p[0] / width + 0.5, p[1] / height + 0.5];

  for (let i = 1; i < n - 1; i++) {
    const pts = [poly[0], poly[i], poly[i + 1]];
    for (const p of pts) {
      positions.push(p[0] - centroid[0], p[1] - centroid[1], halfT);
      normals.push(0, 0, 1);
      const u = toUv(p);
      uvs.push(u[0], u[1]);
      edgeFlags.push(0.0);
    }
  }

  for (let i = 1; i < n - 1; i++) {
    const pts = [poly[0], poly[i + 1], poly[i]];
    for (const p of pts) {
      positions.push(p[0] - centroid[0], p[1] - centroid[1], -halfT);
      normals.push(0, 0, -1);
      const u = toUv(p);
      uvs.push(u[0], u[1]);
      edgeFlags.push(0.0);
    }
  }

  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const len = Math.hypot(ex, ey) || 1;
    const nx = ey / len;
    const ny = -ex / len;

    const ax = a[0] - centroid[0];
    const ay = a[1] - centroid[1];
    const bx = b[0] - centroid[0];
    const by = b[1] - centroid[1];
    const ua = toUv(a);
    const ub = toUv(b);

    const quad = [
      [ax, ay, halfT, ua],
      [bx, by, halfT, ub],
      [bx, by, -halfT, ub],
      [ax, ay, halfT, ua],
      [bx, by, -halfT, ub],
      [ax, ay, -halfT, ua],
    ];
    for (const v of quad) {
      positions.push(v[0], v[1], v[2]);
      normals.push(nx, ny, 0);
      uvs.push(v[3][0], v[3][1]);
      edgeFlags.push(1.0);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aEdgeFlag', new THREE.Float32BufferAttribute(edgeFlags, 1));
  return g;
}

const GLINT_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aVel;
  attribute vec3 aSeed;

  uniform float uDt;
  uniform float uGravity;
  uniform float uFloorY;

  varying float vAlpha;
  varying float vSparkle;
  varying float vViewZ;

  void main() {
    float t = max(0.0, uDt);
    float drag = aSeed.z;
    float expD = (1.0 - exp(-drag * t)) / max(0.001, drag);
    vec3 p = position + aVel * expD;
    p.y += 0.5 * uGravity * t * t;

    if (p.y < uFloorY) {
      p.y = uFloorY + 0.015;
    }

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vViewZ = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;

    float life = 1.0 - smoothstep(0.65, 1.75, t);
    vAlpha = smoothstep(0.0, 0.03, t) * life;
    vSparkle = 0.55 + 0.45 * sin(t * 28.0 + aSeed.y * 50.0);
    gl_PointSize = max(2.0, aSeed.x * vAlpha * (3.6 / max(0.5, vViewZ)));
  }
`;

const GLINT_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uGlintColor;
  uniform sampler2D uSceneDepth;
  uniform float uHasSceneDepth;
  uniform vec2 uResolution;
  uniform float uNear;
  uniform float uFar;

  varying float vAlpha;
  varying float vSparkle;
  varying float vViewZ;

  float linearizeDepth(float d) {
    float z = d * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
  }

  void main() {
    if (vAlpha <= 0.01) discard;
    if (uHasSceneDepth > 0.5) {
      vec2 screenUv = gl_FragCoord.xy / uResolution;
      float rawDepth = texture2D(uSceneDepth, screenUv).r;
      if (rawDepth < 0.9999) {
        float sceneZ = linearizeDepth(rawDepth);
        if (sceneZ - vViewZ <= 0.0) discard;
      }
    }

    vec2 c = abs(gl_PointCoord - 0.5) * 2.0;
    float diamond = 1.0 - smoothstep(0.25, 0.95, c.x + c.y);
    float star = max(diamond, (1.0 - smoothstep(0.05, 0.22, c.x)) * (1.0 - c.y) * 0.85);
    star = max(star, (1.0 - smoothstep(0.05, 0.22, c.y)) * (1.0 - c.x) * 0.85);
    if (star < 0.05) discard;

    gl_FragColor = vec4(uGlintColor * (1.1 + 0.6 * vSparkle), star * vAlpha * vSparkle);
  }
`;

function evalBouncePhysics(y0, vy0, g, floorY, dt, restitution = 0.34) {
  let y = y0 + vy0 * dt + 0.5 * g * dt * dt;
  if (y >= floorY) {
    return { y, bounced: false, restFactor: 0.0 };
  }
  const a = 0.5 * g;
  const b = vy0;
  const c = y0 - floorY;
  const disc = Math.max(0, b * b - 4 * a * c);
  const t1 = (-b - Math.sqrt(disc)) / (2 * a);
  const rem = Math.max(0, dt - t1);
  const vImpact = Math.abs(vy0 + g * t1);
  const vBounce1 = vImpact * restitution;
  const tApex1 = (2 * vBounce1) / Math.abs(g);

  if (rem <= tApex1 && tApex1 > 0.02) {
    return {
      y: floorY + vBounce1 * rem + 0.5 * g * rem * rem,
      bounced: true,
      restFactor: 0.45,
      tImpact: t1,
    };
  }
  const rem2 = Math.max(0, rem - tApex1);
  const vBounce2 = vBounce1 * restitution;
  const tApex2 = (2 * vBounce2) / Math.abs(g);
  if (rem2 <= tApex2 && tApex2 > 0.015) {
    return {
      y: floorY + vBounce2 * rem2 + 0.5 * g * rem2 * rem2,
      bounced: true,
      restFactor: 0.78,
      tImpact: t1,
    };
  }
  return { y: floorY, bounced: true, restFactor: 1.0, tImpact: t1 };
}

export function createGlassShatter(options = {}) {
  const presetName = options.preset || 'window';
  const base = GLASS_PRESETS[presetName] || GLASS_PRESETS.window;
  const width = options.width ?? 1.4;
  const height = options.height ?? 1.6;
  const thickness = options.thickness ?? 0.026;
  const shardCount = Math.max(12, options.shardCount ?? 46);
  const impactPoint = options.impactPoint ?? [0.0, 0.05];
  const impactUv = [impactPoint[0] / width + 0.5, impactPoint[1] / height + 0.5];
  const impactVelocity = options.impactVelocity ?? 2.6;
  const blastDirection = options.blastDirection ?? [0, 0.25, 1];
  const gravity = options.gravity ?? -9.8;
  const floorY = options.floorY ?? -1.0;
  const crackLeadSec = options.crackLeadSec ?? 0.08;
  const seed = options.seed ?? 707;
  const rand = mulberry32(seed);

  const group = new THREE.Group();
  group.name = `GlassShatter_${presetName}`;
  if (options.position) {
    if (Array.isArray(options.position)) group.position.set(...options.position);
    else group.position.copy(options.position);
  }
  if (options.rotation) {
    if (Array.isArray(options.rotation)) group.rotation.set(...options.rotation);
    else group.rotation.copy(options.rotation);
  }

  const intactMat = createGlassMaterial({ ...options, preset: presetName, impactUv, crackAmount: 0.0 });
  const intactPane = createRealGlass({
    ...options,
    preset: presetName,
    width,
    height,
    thickness,
    position: [0, 0, 0],
  });
  intactPane.material.dispose();
  intactPane.material = intactMat;
  group.add(intactPane);

  const seeds = [];
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const maxR = Math.hypot(width, height) * 0.55;

  for (let i = 0; i < shardCount; i++) {
    let sx, sy;
    if (i < Math.floor(shardCount * 0.45)) {
      const ang = rand() * Math.PI * 2;
      const r = (0.04 + Math.pow(rand(), 1.35) * 0.46) * maxR;
      sx = THREE.MathUtils.clamp(impactPoint[0] + Math.cos(ang) * r, -halfW + 0.02, halfW - 0.02);
      sy = THREE.MathUtils.clamp(impactPoint[1] + Math.sin(ang) * r, -halfH + 0.02, halfH - 0.02);
    } else {
      sx = (rand() - 0.5) * (width - 0.04);
      sy = (rand() - 0.5) * (height - 0.04);
    }
    seeds.push([sx, sy]);
  }

  const shardMat = createGlassMaterial({
    ...options,
    preset: presetName,
    opacity: Math.min(0.88, (options.opacity ?? base.opacity) + 0.16),
    crackAmount: 0.0,
  });

  const shardsGroup = new THREE.Group();
  shardsGroup.visible = false;
  group.add(shardsGroup);

  const blastDir = new THREE.Vector3(...blastDirection).normalize();
  const shardData = [];

  for (let i = 0; i < seeds.length; i++) {
    let poly = [
      [-halfW, -halfH],
      [halfW, -halfH],
      [halfW, halfH],
      [-halfW, halfH],
    ];
    const si = seeds[i];
    for (let j = 0; j < seeds.length; j++) {
      if (i === j) continue;
      const sj = seeds[j];
      const mx = (si[0] + sj[0]) * 0.5;
      const my = (si[1] + sj[1]) * 0.5;
      const nx = sj[0] - si[0];
      const ny = sj[1] - si[1];
      poly = clipPolygonHalfPlane(poly, mx, my, nx, ny);
      if (poly.length < 3) break;
    }
    if (poly.length < 3) continue;

    let cx = 0;
    let cy = 0;
    for (const p of poly) {
      cx += p[0];
      cy += p[1];
    }
    cx /= poly.length;
    cy /= poly.length;

    const geom = buildExtrudedShardGeometry(poly, [cx, cy], width, height, thickness);
    const mesh = new THREE.Mesh(geom, shardMat);
    mesh.position.set(cx, cy, 0);
    mesh.userData.noInk = true;
    mesh.userData.postInk = true;
    mesh.layers.set(POST_INK_LAYER);
    mesh.renderOrder = 21;
    shardsGroup.add(mesh);

    const dx = cx - impactPoint[0];
    const dy = cy - impactPoint[1];
    const dist = Math.hypot(dx, dy);
    const radialNorm = Math.min(1.0, dist / maxR);
    const delay = radialNorm * 0.055;

    const outSpeed = impactVelocity * (1.25 - 0.65 * radialNorm) * (0.78 + 0.44 * rand());
    const radSpeed = (0.55 + 1.05 * rand()) * (1.0 - 0.35 * radialNorm);
    const invD = dist > 0.01 ? 1 / dist : 0;

    const vx = blastDir.x * outSpeed + dx * invD * radSpeed + (rand() - 0.5) * 0.6;
    const vy = blastDir.y * outSpeed + dy * invD * radSpeed + 0.65 * rand();
    const vz = blastDir.z * outSpeed + (rand() - 0.5) * 0.45;

    shardData.push({
      mesh,
      x0: cx,
      y0: cy,
      z0: 0,
      vx,
      vy,
      vz,
      delay,
      wx: (rand() - 0.5) * 14.0,
      wy: (rand() - 0.5) * 14.0,
      wz: (rand() - 0.5) * 10.0,
      restYaw: (rand() - 0.5) * Math.PI * 2,
    });
  }

  const glintCount = options.glintCount ?? 110;
  const gPos = new Float32Array(glintCount * 3);
  const gVel = new Float32Array(glintCount * 3);
  const gSeed = new Float32Array(glintCount * 3);

  for (let i = 0; i < glintCount; i++) {
    const ang = rand() * Math.PI * 2;
    const r = rand() * 0.28;
    gPos[i * 3 + 0] = impactPoint[0] + Math.cos(ang) * r;
    gPos[i * 3 + 1] = impactPoint[1] + Math.sin(ang) * r;
    gPos[i * 3 + 2] = (rand() - 0.5) * 0.04;

    const sp = impactVelocity * (0.65 + 1.15 * rand());
    gVel[i * 3 + 0] = blastDir.x * sp + Math.cos(ang) * (1.1 + 1.9 * rand());
    gVel[i * 3 + 1] = blastDir.y * sp + Math.sin(ang) * (1.1 + 1.8 * rand()) + 0.8;
    gVel[i * 3 + 2] = blastDir.z * sp * (0.7 + 0.6 * rand());

    gSeed[i * 3 + 0] = 5.0 + rand() * 11.0;
    gSeed[i * 3 + 1] = rand();
    gSeed[i * 3 + 2] = 0.8 + rand() * 1.6;
  }

  const glintGeom = new THREE.BufferGeometry();
  glintGeom.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  glintGeom.setAttribute('aVel', new THREE.BufferAttribute(gVel, 3));
  glintGeom.setAttribute('aSeed', new THREE.BufferAttribute(gSeed, 3));

  const localFloorY = options.worldFloorY !== undefined
    ? options.worldFloorY - group.position.y + thickness * 0.6
    : floorY;

  const glintUniforms = {
    uDt: { value: -1.0 },
    uGravity: { value: gravity },
    uFloorY: { value: localFloorY },
    uGlintColor: { value: new THREE.Color(base.edgeColor) },
    uSceneDepth: { value: null },
    uHasSceneDepth: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1080, 1920) },
    uNear: { value: 0.1 },
    uFar: { value: 100.0 },
  };

  const glintMat = new THREE.ShaderMaterial({
    vertexShader: GLINT_VERTEX_SHADER,
    fragmentShader: GLINT_FRAGMENT_SHADER,
    uniforms: glintUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const glintPoints = new THREE.Points(glintGeom, glintMat);
  glintPoints.frustumCulled = false;
  glintPoints.visible = false;
  glintPoints.userData.noInk = true;
  glintPoints.userData.postInk = true;
  glintPoints.layers.set(POST_INK_LAYER);
  glintPoints.renderOrder = 22;
  group.add(glintPoints);

  group.setCracked = (amount = 1.0) => {
    intactPane.visible = true;
    shardsGroup.visible = false;
    glintPoints.visible = false;
    intactMat.uniforms.uCrackAmount.value = Math.max(0, Math.min(1, amount));
  };

  group.play = (t, tImpact = 0.0) => {
    intactMat.uniforms.uTime.value = t;
    shardMat.uniforms.uTime.value = t;

    const dt = t - tImpact;
    if (dt < -crackLeadSec) {
      intactPane.visible = true;
      shardsGroup.visible = false;
      glintPoints.visible = false;
      intactMat.uniforms.uCrackAmount.value = 0.0;
      return;
    }

    if (dt < 0.0) {
      intactPane.visible = true;
      shardsGroup.visible = false;
      glintPoints.visible = false;
      const frac = 1.0 + dt / Math.max(0.001, crackLeadSec);
      intactMat.uniforms.uCrackAmount.value = Math.min(1.0, 0.45 + 0.55 * frac);
      return;
    }

    intactPane.visible = false;
    shardsGroup.visible = true;
    glintPoints.visible = true;
    glintUniforms.uDt.value = dt;

    for (const s of shardData) {
      const sdt = Math.max(0, dt - s.delay);
      const phys = evalBouncePhysics(s.y0, s.vy, gravity, localFloorY, sdt, 0.32);

      const airT = phys.bounced && phys.tImpact !== undefined ? phys.tImpact : sdt;
      const slideT = phys.bounced && phys.tImpact !== undefined
        ? (1.0 - Math.exp(-3.8 * Math.max(0, sdt - phys.tImpact))) / 3.8
        : 0.0;
      const effT = airT + slideT * 0.45;

      s.mesh.position.set(
        s.x0 + s.vx * effT,
        phys.y,
        s.z0 + s.vz * effT
      );

      if (phys.restFactor < 0.99) {
        const spinT = airT + slideT * 0.35;
        const rx = s.wx * spinT;
        const ry = s.wy * spinT;
        const rz = s.wz * spinT;
        const flatX = Math.PI * 0.5;
        s.mesh.rotation.set(
          THREE.MathUtils.lerp(rx, flatX, phys.restFactor),
          THREE.MathUtils.lerp(ry, s.restYaw, phys.restFactor),
          THREE.MathUtils.lerp(rz, 0, phys.restFactor)
        );
      } else {
        s.mesh.rotation.set(Math.PI * 0.5, s.restYaw, 0);
      }
    }
  };

  group.update = (t) => group.play(t, 0.0);

  group.dispose = () => {
    intactPane.geometry.dispose();
    intactMat.dispose();
    shardMat.dispose();
    for (const s of shardData) s.mesh.geometry.dispose();
    glintGeom.dispose();
    glintMat.dispose();
  };

  group.intactPane = intactPane;
  group.shardsGroup = shardsGroup;
  group.glintPoints = glintPoints;
  group.shardCount = shardData.length;
  group.group = group;
  return group;
}

export function createShatterBurst(options = {}) {
  const presetName = options.preset || 'bottle';
  const base = GLASS_PRESETS[presetName] || GLASS_PRESETS.bottle;
  const shardCount = options.shardCount ?? 42;
  const radius = options.radius ?? 0.14;
  const speed = options.speed ?? 3.4;
  const gravity = options.gravity ?? -9.8;
  const seed = options.seed ?? 808;
  const rand = mulberry32(seed);

  const group = new THREE.Group();
  group.name = `ShatterBurst_${presetName}`;
  if (options.position) {
    if (Array.isArray(options.position)) group.position.set(...options.position);
    else group.position.copy(options.position);
  }

  const localFloorY = options.worldFloorY !== undefined
    ? options.worldFloorY - group.position.y + 0.015
    : (options.floorY ?? -0.8);

  const shardMat = createGlassMaterial({
    ...options,
    preset: presetName,
    opacity: Math.min(0.9, (options.opacity ?? base.opacity) + 0.14),
    crackAmount: 0.0,
  });

  const shards = [];
  for (let i = 0; i < shardCount; i++) {
    const verts = 3 + Math.floor(rand() * 3);
    const poly = [];
    const sRad = (0.045 + rand() * 0.075) * (options.shardScale ?? 1.0);
    for (let v = 0; v < verts; v++) {
      const a = (v / verts) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const r = sRad * (0.55 + 0.75 * rand());
      poly.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    const geom = buildExtrudedShardGeometry(poly, [0, 0], sRad * 2, sRad * 2, 0.016 + rand() * 0.012);
    const mesh = new THREE.Mesh(geom, shardMat);
    mesh.userData.noInk = true;
    mesh.userData.postInk = true;
    mesh.layers.set(POST_INK_LAYER);
    mesh.renderOrder = 21;
    group.add(mesh);

    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const dirX = Math.sin(phi) * Math.cos(theta);
    const dirY = Math.cos(phi);
    const dirZ = Math.sin(phi) * Math.sin(theta);

    const sp = speed * (0.45 + 0.95 * rand());
    shards.push({
      mesh,
      x0: dirX * radius * rand(),
      y0: dirY * radius * rand(),
      z0: dirZ * radius * rand(),
      vx: dirX * sp,
      vy: Math.abs(dirY) * sp * 0.85 + 1.15 * rand(),
      vz: dirZ * sp,
      wx: (rand() - 0.5) * 16.0,
      wy: (rand() - 0.5) * 16.0,
      wz: (rand() - 0.5) * 12.0,
      restYaw: rand() * Math.PI * 2,
    });
  }

  const glintCount = options.glintCount ?? 90;
  const gPos = new Float32Array(glintCount * 3);
  const gVel = new Float32Array(glintCount * 3);
  const gSeed = new Float32Array(glintCount * 3);
  for (let i = 0; i < glintCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const dx = Math.sin(phi) * Math.cos(theta);
    const dy = Math.cos(phi);
    const dz = Math.sin(phi) * Math.sin(theta);
    gPos[i * 3 + 0] = dx * radius * 0.5;
    gPos[i * 3 + 1] = dy * radius * 0.5;
    gPos[i * 3 + 2] = dz * radius * 0.5;

    const sp = speed * (0.7 + 1.1 * rand());
    gVel[i * 3 + 0] = dx * sp;
    gVel[i * 3 + 1] = Math.abs(dy) * sp * 0.9 + 1.0;
    gVel[i * 3 + 2] = dz * sp;

    gSeed[i * 3 + 0] = 5.0 + rand() * 10.0;
    gSeed[i * 3 + 1] = rand();
    gSeed[i * 3 + 2] = 0.9 + rand() * 1.4;
  }

  const glintGeom = new THREE.BufferGeometry();
  glintGeom.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  glintGeom.setAttribute('aVel', new THREE.BufferAttribute(gVel, 3));
  glintGeom.setAttribute('aSeed', new THREE.BufferAttribute(gSeed, 3));

  const glintUniforms = {
    uDt: { value: -1.0 },
    uGravity: { value: gravity },
    uFloorY: { value: localFloorY },
    uGlintColor: { value: new THREE.Color(base.edgeColor) },
    uSceneDepth: { value: null },
    uHasSceneDepth: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1080, 1920) },
    uNear: { value: 0.1 },
    uFar: { value: 100.0 },
  };
  const glintMat = new THREE.ShaderMaterial({
    vertexShader: GLINT_VERTEX_SHADER,
    fragmentShader: GLINT_FRAGMENT_SHADER,
    uniforms: glintUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const glintPoints = new THREE.Points(glintGeom, glintMat);
  glintPoints.frustumCulled = false;
  glintPoints.userData.noInk = true;
  glintPoints.userData.postInk = true;
  glintPoints.layers.set(POST_INK_LAYER);
  glintPoints.renderOrder = 22;
  group.add(glintPoints);

  group.play = (t, tStart = 0.0) => {
    const dt = t - tStart;
    const active = dt >= 0;
    group.visible = active;
    if (!active) return;

    shardMat.uniforms.uTime.value = t;
    glintUniforms.uDt.value = dt;

    for (const s of shards) {
      const phys = evalBouncePhysics(s.y0, s.vy, gravity, localFloorY, dt, 0.36);
      const airT = phys.bounced && phys.tImpact !== undefined ? phys.tImpact : dt;
      const slideT = phys.bounced && phys.tImpact !== undefined
        ? (1.0 - Math.exp(-3.6 * Math.max(0, dt - phys.tImpact))) / 3.6
        : 0.0;
      const effT = airT + slideT * 0.42;

      s.mesh.position.set(s.x0 + s.vx * effT, phys.y, s.z0 + s.vz * effT);
      const spinT = airT + slideT * 0.3;
      s.mesh.rotation.set(
        THREE.MathUtils.lerp(s.wx * spinT, Math.PI * 0.5, phys.restFactor),
        THREE.MathUtils.lerp(s.wy * spinT, s.restYaw, phys.restFactor),
        THREE.MathUtils.lerp(s.wz * spinT, 0, phys.restFactor)
      );
    }
  };

  group.update = (t) => group.play(t, 0.0);
  group.dispose = () => {
    shardMat.dispose();
    for (const s of shards) s.mesh.geometry.dispose();
    glintGeom.dispose();
    glintMat.dispose();
  };
  group.group = group;
  return group;
}
