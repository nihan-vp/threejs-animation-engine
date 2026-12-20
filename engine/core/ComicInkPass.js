import * as THREE from 'three';

/**
 * ComicInkPass — Screen-Space Depth + Normal Sobel Comic Outline Renderer
 * Delivers uniform ~2px Grease-Pencil-style black ink lines on BOTH silhouettes
 * and interior creases in 100% pure Three.js (zero inverted-hull bloat).
 *
 * - Any mesh/sprite/points with `userData.noInk = true` is excluded from edge detection.
 * - Any volumetric FX object with `userData.postInk = true` (placed on Three.js Layer 2)
 *   is rendered in Pass 4 AFTER the ink composite with access to `uSceneDepth` for
 *   exact 3D occlusion, soft-particle intersection fading, and natural ink veiling.
 */
export const POST_INK_LAYER = 2;

export class ComicInkPass {
  constructor(renderer, width = 1080, height = 1920, options = {}) {
    this.renderer = renderer;
    this.width = width;
    this.height = height;

    this.colorTarget = this._makeTarget(width, height, true);
    this.normalTarget = this._makeTarget(width, height, false);
    this.normalMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });

    this.fsScene = new THREE.Scene();
    this.fsCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      tDiffuse: { value: this.colorTarget.texture },
      tDepth: { value: this.colorTarget.depthTexture },
      tNormal: { value: this.normalTarget.texture },
      uResolution: { value: new THREE.Vector2(width, height) },
      uNear: { value: 0.1 },
      uFar: { value: 100.0 },
      uLineWidth: { value: options.lineWidth !== undefined ? options.lineWidth : 1.45 },
      uDepthThreshold: { value: options.depthThreshold !== undefined ? options.depthThreshold : 0.28 },
      uNormalThreshold: { value: options.normalThreshold !== undefined ? options.normalThreshold : 0.34 },
      uInkColor: { value: new THREE.Color(options.inkColor || '#111318') },
      // Optional depth of field (uBlurPx = 0 -> disabled, output identical to before)
      uFocus: { value: 6.0 },
      uFocusRange: { value: 1.5 },
      uBlurPx: { value: 0.0 }
    };

    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        #include <packing>
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform sampler2D tNormal;
        uniform vec2 uResolution;
        uniform float uNear;
        uniform float uFar;
        uniform float uLineWidth;
        uniform float uDepthThreshold;
        uniform float uNormalThreshold;
        uniform vec3 uInkColor;
        uniform float uFocus;
        uniform float uFocusRange;
        uniform float uBlurPx;
        varying vec2 vUv;

        float getLinearDepth(vec2 uv) {
          float fragCoordZ = texture2D(tDepth, uv).x;
          float viewZ = perspectiveDepthToViewZ(fragCoordZ, uNear, uFar);
          return -viewZ;
        }

        vec3 getNormal(vec2 uv) {
          return texture2D(tNormal, uv).rgb * 2.0 - 1.0;
        }

        void main() {
          vec4 baseColor = texture2D(tDiffuse, vUv);
          float coc = 0.0;
          if (uBlurPx > 0.0) {
            float dd = getLinearDepth(vUv);
            coc = clamp((abs(dd - uFocus) - uFocusRange) / max(0.001, uFocusRange * 1.5), 0.0, 1.0);
            if (coc > 0.01) {
              vec3 acc = baseColor.rgb;
              float wsum = 1.0;
              for (int i = 0; i < 14; i++) {
                float fi = float(i) + 1.0;
                float r = sqrt(fi / 15.0) * coc * uBlurPx;
                float a = fi * 2.399963;
                vec2 off = vec2(cos(a), sin(a)) * r / uResolution;
                acc += texture2D(tDiffuse, vUv + off).rgb;
                wsum += 1.0;
              }
              baseColor.rgb = acc / wsum;
            }
          }
          vec2 texel = (1.0 / uResolution) * uLineWidth;

          // 3x3 Sobel sample offsets
          vec2 o0 = vec2(-texel.x,  texel.y);
          vec2 o1 = vec2( 0.0,      texel.y);
          vec2 o2 = vec2( texel.x,  texel.y);
          vec2 o3 = vec2(-texel.x,  0.0);
          vec2 o5 = vec2( texel.x,  0.0);
          vec2 o6 = vec2(-texel.x, -texel.y);
          vec2 o7 = vec2( 0.0,     -texel.y);
          vec2 o8 = vec2( texel.x, -texel.y);

          // Linear depth Sobel (normalized by local distance so far edges don't vanish)
          float dc = max(0.5, getLinearDepth(vUv));
          float d0 = getLinearDepth(vUv + o0);
          float d1 = getLinearDepth(vUv + o1);
          float d2 = getLinearDepth(vUv + o2);
          float d3 = getLinearDepth(vUv + o3);
          float d5 = getLinearDepth(vUv + o5);
          float d6 = getLinearDepth(vUv + o6);
          float d7 = getLinearDepth(vUv + o7);
          float d8 = getLinearDepth(vUv + o8);

          float dGx = (d2 + 2.0 * d5 + d8) - (d0 + 2.0 * d3 + d6);
          float dGy = (d0 + 2.0 * d1 + d2) - (d6 + 2.0 * d7 + d8);
          float depthEdge = sqrt(dGx * dGx + dGy * dGy) / (dc * 0.25);

          // View-space Normal Sobel (catches interior creases & sharp panel corners)
          vec3 n0 = getNormal(vUv + o0);
          vec3 n1 = getNormal(vUv + o1);
          vec3 n2 = getNormal(vUv + o2);
          vec3 n3 = getNormal(vUv + o3);
          vec3 n5 = getNormal(vUv + o5);
          vec3 n6 = getNormal(vUv + o6);
          vec3 n7 = getNormal(vUv + o7);
          vec3 n8 = getNormal(vUv + o8);

          vec3 nGx = (n2 + 2.0 * n5 + n8) - (n0 + 2.0 * n3 + n6);
          vec3 nGy = (n0 + 2.0 * n1 + n2) - (n6 + 2.0 * n7 + n8);
          float normalEdge = sqrt(dot(nGx, nGx) + dot(nGy, nGy)) * 0.25;

          float dMask = smoothstep(uDepthThreshold * 0.7, uDepthThreshold * 1.45, depthEdge);
          float nMask = smoothstep(uNormalThreshold * 0.75, uNormalThreshold * 1.4, normalEdge);
          float ink = clamp(max(dMask, nMask), 0.0, 1.0);
          ink *= (1.0 - 0.85 * coc);

          vec3 finalRgb = mix(baseColor.rgb, uInkColor, ink);
          gl_FragColor = vec4(finalRgb, 1.0);
          #include <colorspace_fragment>
        }
      `
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.fsScene.add(quad);
  }

  _makeTarget(width, height, withDepth) {
    const rt = new THREE.WebGLRenderTarget(width, height, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      samples: 0
    });
    if (withDepth) {
      rt.depthTexture = new THREE.DepthTexture(width, height);
      rt.depthTexture.type = THREE.UnsignedIntType;
    }
    return rt;
  }

  setSize(width, height) {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.colorTarget.setSize(w, h);
    this.normalTarget.setSize(w, h);
    this.uniforms.uResolution.value.set(w, h);
  }

  render(scene, camera) {
    this.uniforms.uNear.value = camera.near;
    this.uniforms.uFar.value = camera.far;

    const prevLayerMask = camera.layers.mask;

    // 1. Render full cel-shaded color + depth buffer (Layer 0 only; excludes Layer 2 postInk FX)
    camera.layers.set(0);
    this.renderer.setRenderTarget(this.colorTarget);
    this.renderer.clear();
    this.renderer.render(scene, camera);

    // 2. Render normals (skipping noInk FX & legacy BackSide outlines)
    const hidden = [];
    let hasPostInk = false;
    scene.traverse((obj) => {
      if (obj.userData && obj.userData.postInk && obj.visible) {
        hasPostInk = true;
        const mat = obj.material;
        if (mat && mat.uniforms && mat.uniforms.uSceneDepth) {
          mat.uniforms.uSceneDepth.value = this.colorTarget.depthTexture;
          mat.uniforms.uHasSceneDepth.value = 1.0;
          mat.uniforms.uResolution.value.set(this.width, this.height);
          mat.uniforms.uNear.value = camera.near;
          mat.uniforms.uFar.value = camera.far;
        }
      }
      if ((obj.isMesh || obj.isSprite || obj.isPoints) && obj.visible && (obj.userData.noInk || obj.userData.isOutline)) {
        obj.visible = false;
        hidden.push(obj);
      }
    });
    const prevOverride = scene.overrideMaterial;
    const prevBg = scene.background;
    scene.overrideMaterial = this.normalMaterial;
    scene.background = new THREE.Color('#8080FF');

    this.renderer.setRenderTarget(this.normalTarget);
    this.renderer.clear();
    this.renderer.render(scene, camera);

    scene.overrideMaterial = prevOverride;
    scene.background = prevBg;
    for (const obj of hidden) obj.visible = true;

    // 3. Composite Sobel comic ink pass to screen
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.fsScene, this.fsCamera);

    // 4. Composite Post-Ink Soft Volumetric FX (Layer 2: real smoke, steam, powder)
    //    Uses uSceneDepth for exact 3D occlusion & soft-particle intersection fading!
    if (hasPostInk) {
      const prevAutoClear = this.renderer.autoClear;
      const prevSceneBg = scene.background;
      scene.background = null;
      this.renderer.autoClear = false;
      camera.layers.set(POST_INK_LAYER);
      this.renderer.render(scene, camera);
      scene.background = prevSceneBg;
      this.renderer.autoClear = prevAutoClear;
    }

    camera.layers.mask = prevLayerMask;
  }
}
