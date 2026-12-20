import * as THREE from 'three';

const gradientCache = new Map();
const hatchTexCache = new Map();

function getToonGradient(steps = 2) {
  if (gradientCache.has(steps)) return gradientCache.get(steps);
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const shade = steps === 2
      ? (i === 0 ? 182 : 255)
      : Math.round(150 + (105 * i) / (steps - 1));
    data[i * 4 + 0] = shade;
    data[i * 4 + 1] = shade;
    data[i * 4 + 2] = shade;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  gradientCache.set(steps, tex);
  return tex;
}

export function createToonMaterial(color, options = {}) {
  const steps = options.steps || 2;
  return new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    map: options.map || null,
    gradientMap: getToonGradient(steps),
    transparent: Boolean(options.transparent),
    opacity: options.opacity !== undefined ? options.opacity : 1.0,
    side: options.side !== undefined ? options.side : THREE.FrontSide
  });
}

/**
 * True @codebruh Hard-Edged Vector-Cel Shader:
 * - ZERO blurry/airbrushed 3D gradients!
 * - Crisp hard-stepped 2-tone cel body (clean saturated lit color + rich warm shadow color)
 * - Razor-sharp hard-edged specular highlight shape (matching Blender Grease Pencil / Shader-to-RGB ColorRamp Constant!)
 * - Supports narrator part-highlight pulse (`uHighlightMix`, `uHighlightColor`) and bottom-up golden sweep.
 */
export function createMetallicToonMaterial(color, options = {}) {
  const baseCol = new THREE.Color(color);
  // Default shadow color: warmer, richer darkened hue (never muddy grey!)
  const defaultShadow = baseCol.clone().multiplyScalar(0.74);
  const shadowCol = options.shadowColor ? new THREE.Color(options.shadowColor) : defaultShadow;
  const specCol = new THREE.Color(options.specColor || '#FFF5DC');
  const lightDir = options.lightDir
    ? new THREE.Vector3(...options.lightDir).normalize()
    : new THREE.Vector3(-0.32, 0.72, 0.62).normalize();

  const uniforms = {
    uBaseColor: { value: baseCol },
    uShadowColor: { value: shadowCol },
    uSpecColor: { value: specCol },
    uLightDir: { value: lightDir },
    uShadowThreshold: { value: options.shadowThreshold !== undefined ? options.shadowThreshold : 0.16 },
    uSpecThreshold: { value: options.specThreshold !== undefined ? options.specThreshold : 0.965 },
    uSpecStrength: { value: options.specStrength !== undefined ? options.specStrength : 0.58 },
    uHighlightColor: { value: new THREE.Color(options.highlightColor || '#FFD43B') },
    uHighlightMix: { value: 0.0 },
    uSweepY: { value: -10.0 },
    uSweepWidth: { value: 0.25 },
    uSweepStrength: { value: 0.0 },
    uSweepColor: { value: new THREE.Color('#FFF8D6') }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: options.side !== undefined ? options.side : THREE.FrontSide,
    transparent: Boolean(options.transparent),
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uShadowColor;
      uniform vec3 uSpecColor;
      uniform vec3 uLightDir;
      uniform float uShadowThreshold;
      uniform float uSpecThreshold;
      uniform float uSpecStrength;
      uniform vec3 uHighlightColor;
      uniform float uHighlightMix;
      uniform float uSweepY;
      uniform float uSweepWidth;
      uniform float uSweepStrength;
      uniform vec3 uSweepColor;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 N = normalize(vWorldNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uLightDir);
        vec3 H = normalize(L + V);

        // Hard-edged 2-tone cel diffuse (tiny AA feather of 0.018 so curves stay razor-clean without jaggies)
        float ndl = dot(N, L);
        float litMask = smoothstep(uShadowThreshold - 0.015, uShadowThreshold + 0.015, ndl);
        vec3 col = mix(uShadowColor, uBaseColor, litMask);

        // Razor-sharp hard-edged specular shape (just like Blender Constant ColorRamp)
        float ndh = max(dot(N, H), 0.0);
        float specMask = smoothstep(uSpecThreshold - 0.008, uSpecThreshold + 0.008, ndh);
        col = mix(col, uSpecColor, specMask * uSpecStrength);

        // Narrator part-highlight pulse
        col = mix(col, uHighlightColor, clamp(uHighlightMix, 0.0, 1.0));

        // Bottom-up golden sweep
        if (uSweepStrength > 0.001) {
          float distY = abs(vWorldPos.y - uSweepY);
          float band = 1.0 - smoothstep(0.0, uSweepWidth, distY);
          col = mix(col, uSweepColor, clamp(band * uSweepStrength, 0.0, 0.92));
        }

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `
  });

  mat.userData.metallicUniforms = uniforms;
  return mat;
}

export function setPartHighlight(material, mixAmount, hexColor = null) {
  const u = material?.userData?.metallicUniforms;
  if (!u) return;
  u.uHighlightMix.value = mixAmount;
  if (hexColor) u.uHighlightColor.value.set(hexColor);
}

/**
 * Clean, bright, unlit-style subtle +45-degree CAD cutaway cross-hatching texture
 * (matches @codebruh's warm cream-gold / steel / olive flat-lit hatched cross-sections).
 */
export function createCADHatchTexture(options = {}) {
  const baseColor = options.baseColor || '#F2C96B';
  const stripeColor = options.stripeColor || '#E0B252';
  const stripeWidth = options.stripeWidth || 22;
  const spacing = options.spacing || 64;
  const angleDeg = options.angleDeg !== undefined ? options.angleDeg : 45;
  const key = `${baseColor}|${stripeColor}|${stripeWidth}|${spacing}|${angleDeg}|${options.repeatX || 1}|${options.repeatY || 1}`;
  if (hatchTexCache.has(key)) return hatchTexCache.get(key);

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  const bands = Math.max(4, Math.round(size / spacing));
  const step = size / bands;
  const dir = angleDeg >= 0 ? -1 : 1; // +45 deg => bottom-left to top-right (/)
  ctx.strokeStyle = stripeColor;
  ctx.lineWidth = stripeWidth;
  ctx.lineCap = 'square';
  for (let i = -bands; i <= bands * 2; i++) {
    const x0 = i * step;
    ctx.beginPath();
    if (dir < 0) {
      ctx.moveTo(x0, size);
      ctx.lineTo(x0 + size, 0);
    } else {
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + size, size);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.repeat.set(options.repeatX || 1.0, options.repeatY || 1.0);
  tex.needsUpdate = true;

  hatchTexCache.set(key, tex);
  return tex;
}

/**
 * Unlit / Flat-Lit Bright CAD Cutaway Cross-Section Material (pops cleanly off concave shaded bores!).
 * Presets: 'brass', 'steel', 'darkSteel', 'olive', 'copper'
 */
export function createCADHatchMaterial(presetOrColor = 'steel', options = {}) {
  const PRESETS = {
    brass:     { baseColor: '#F2CA6E', stripeColor: '#E1B454' },
    steel:     { baseColor: '#C2D0DC', stripeColor: '#A9BAC9' },
    darkSteel: { baseColor: '#7E90A0', stripeColor: '#697B8B' },
    olive:     { baseColor: '#A5B878', stripeColor: '#90A464' },
    copper:    { baseColor: '#E27A54', stripeColor: '#CC643E' }
  };

  const p = PRESETS[presetOrColor] || {
    baseColor: presetOrColor,
    stripeColor: options.stripeColor || '#9AA8B6'
  };

  const tex = createCADHatchTexture({
    baseColor: options.baseColor || p.baseColor,
    stripeColor: options.stripeColor || p.stripeColor,
    stripeWidth: options.stripeWidth || 20,
    spacing: options.spacing || 64,
    angleDeg: options.angleDeg !== undefined ? options.angleDeg : 45,
    repeatX: options.repeatX || 1.0,
    repeatY: options.repeatY || 1.0
  });

  // Flat MeshBasicMaterial so hatched CAD cut faces stay bright, crisp, and flat like a technical illustration!
  return new THREE.MeshBasicMaterial({
    map: tex,
    side: options.side !== undefined ? options.side : THREE.DoubleSide
  });
}

export function attachInkOutline(rootObject, thickness = 0.016, inkColor = '#14181F', forceLegacy = false) {
  if (!forceLegacy) return;
  const outlineMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(inkColor),
    side: THREE.BackSide
  });

  const targets = [];
  rootObject.traverse((child) => {
    if (child.isMesh && !child.userData.noInk && !child.userData.isOutline) {
      targets.push(child);
    }
  });

  for (const mesh of targets) {
    if (mesh.children.some((c) => c.userData.isOutline)) continue;
    const outline = new THREE.Mesh(mesh.geometry, outlineMat);
    outline.userData.isOutline = true;
    outline.userData.noInk = true;
    outline.scale.setScalar(1 + thickness);
    outline.renderOrder = -1;
    mesh.add(outline);
  }
}

/**
 * @codebruh-style 2-Layer External Silhouette Glow Aura (matching image_a5a920.png):
 * - Layer 1 (Inner): Crisp bright golden contour hugging just outside the black ink outline
 * - Layer 2 (Outer): Soft wide feathered warm amber bloom radiating outward
 * - Rendered behind the hero (`side: THREE.BackSide`, `noInk: true`, `depthWrite: false`)
 * - Supports animated bottom-up reveal (`setReveal(0..1)`)!
 */
export function createSilhouetteAura(sourceGroup, options = {}) {
  const innerColor = new THREE.Color(options.innerColor || '#FFE86E');
  const outerColor = new THREE.Color(options.outerColor || '#FFC938');
  const innerOffset = options.innerOffset !== undefined ? options.innerOffset : 0.036;
  const outerOffset = options.outerOffset !== undefined ? options.outerOffset : 0.115;
  const minY = options.minY !== undefined ? options.minY : -0.55;
  const maxY = options.maxY !== undefined ? options.maxY : 0.80;

  const auraGroup = new THREE.Group();
  auraGroup.name = 'SilhouetteAura';

  const makeLayerMat = (color, offset, opacity, edgeFeather) => {
    const uniforms = {
      uColor: { value: color },
      uOffset: { value: offset },
      uOpacity: { value: opacity },
      uRevealY: { value: maxY + 1.0 },
      uMinY: { value: minY },
      uEdgeFeather: { value: edgeFeather }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uOffset;
        varying float vLocalY;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vLocalY = position.y;
          // Push vertex outward along smooth normal to form uniform silhouette halo
          vec3 pushed = position + normalize(normal) * uOffset;
          vec4 mvPos = modelViewMatrix * vec4(pushed, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uRevealY;
        uniform float uMinY;
        uniform float uEdgeFeather;
        varying float vLocalY;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          if (vLocalY > uRevealY || vLocalY < uMinY - 0.02) discard;
          // Soft top reveal feather
          float topFade = 1.0 - smoothstep(uRevealY - 0.12, uRevealY, vLocalY);
          // View-angle grazing fade so outer halo feathers softly while inner stays crisp
          float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
          float rimFade = uEdgeFeather > 0.01 ? pow(ndv, uEdgeFeather) : 1.0;
          float alpha = uOpacity * topFade * rimFade;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(uColor, alpha);
          #include <colorspace_fragment>
        }
      `
    });
    mat.userData.auraUniforms = uniforms;
    return mat;
  };

  const innerMat = makeLayerMat(innerColor, innerOffset, options.innerOpacity ?? 0.88, 0.0);
  const outerMat = makeLayerMat(outerColor, outerOffset, options.outerOpacity ?? 0.44, 1.25);

  sourceGroup.updateMatrixWorld(true);
  sourceGroup.traverse((child) => {
    if (!child.isMesh || child.userData.noInk || child.userData.isOutline) return;
    const mInner = new THREE.Mesh(child.geometry, innerMat);
    mInner.position.copy(child.position);
    mInner.rotation.copy(child.rotation);
    mInner.scale.copy(child.scale);
    mInner.userData.noInk = true;
    mInner.renderOrder = 2;
    auraGroup.add(mInner);

    const mOuter = new THREE.Mesh(child.geometry, outerMat);
    mOuter.position.copy(child.position);
    mOuter.rotation.copy(child.rotation);
    mOuter.scale.copy(child.scale);
    mOuter.userData.noInk = true;
    mOuter.renderOrder = 1;
    auraGroup.add(mOuter);
  });

  function setReveal(progress01) {
    const p = Math.max(0, Math.min(1, progress01));
    auraGroup.visible = p > 0.005;
    const ry = minY + (maxY - minY + 0.25) * p;
    innerMat.userData.auraUniforms.uRevealY.value = ry;
    outerMat.userData.auraUniforms.uRevealY.value = ry;
  }

  return { group: auraGroup, setReveal, innerMat, outerMat };
}
