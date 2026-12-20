import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { createToonMaterial } from '../core/ToonStyle.js';

/**
 * Posterizes an embedded PBR diffuse image into crisp flat comic color bands (4 levels)
 * so external .glb/.fbx props blend seamlessly with 2-tone cel shading & ComicInkPass.
 */
function posterizeToComicTexture(img, flipY = false, levels = 4) {
  const w = Math.min(512, img.naturalWidth || img.width || 512);
  const h = Math.min(512, img.naturalHeight || img.height || 512);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const step = 255 / Math.max(2, levels - 1);
  for (let i = 0; i < d.length; i += 4) {
    d[i]     = Math.round(Math.round(d[i] / step) * step);
    d[i + 1] = Math.round(Math.round(d[i + 1] / step) * step);
    d[i + 2] = Math.round(Math.round(d[i + 2] / step) * step);
  }
  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = flipY;
  tex.needsUpdate = true;
  return tex;
}

/**
 * ComicPropLoader — Universal 1-line loader for external sculpted .glb / .gltf / .fbx props.
 *
 * Example:
 *   const chair = await ComicPropLoader.load('./models/chair.glb', {
 *     height: 0.92,
 *     groundY: 0.27,
 *     posterize: true,
 *     palette: { wood: '#C68B53', cushion: '#D95338' }
 *   });
 *   engine.scene.add(chair);
 */
export class ComicPropLoader {
  static load(url, options = {}) {
    const isFbx = /\.fbx(\?.*)?$/i.test(url);
    const palette = options.palette || {};
    const posterize = options.posterize !== false;

    return new Promise((resolve, reject) => {
      const finish = (rawModel) => {
        const group = new THREE.Group();
        group.add(rawModel);

        // 1. Normalize scale by target height or width
        rawModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(rawModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        let scale = options.scale ?? 1;
        if (options.height) scale = options.height / Math.max(1e-4, size.y);
        else if (options.width) scale = options.width / Math.max(1e-4, size.x);
        rawModel.scale.setScalar(scale);

        // 2. Center X/Z and snap bottom cleanly to groundY
        rawModel.updateMatrixWorld(true);
        const sBox = new THREE.Box3().setFromObject(rawModel);
        const center = new THREE.Vector3();
        sBox.getCenter(center);
        rawModel.position.set(-center.x, -sBox.min.y, -center.z);
        group.position.y = options.groundY ?? 0;

        // 3. Convert every mesh to crisp 2-tone MeshToonMaterial
        rawModel.traverse((child) => {
          if (!child.isMesh) return;
          child.castShadow = true;
          child.receiveShadow = true;
          const mName = (child.name || '').toLowerCase();

          // Check explicit palette override by mesh/material substring
          let overrideHex = palette['*'] || null;
          for (const [key, hex] of Object.entries(palette)) {
            if (key !== '*' && mName.includes(key.toLowerCase())) {
              overrideHex = hex;
              break;
            }
          }
          if (overrideHex) {
            child.material = createToonMaterial(overrideHex, { steps: 2 });
            return;
          }

          const oldMats = Array.isArray(child.material) ? child.material : [child.material];
          const newMats = oldMats.map((m) => {
            if (!m) return createToonMaterial('#CCCCCC', { steps: 2 });
            if (m.map && m.map.image) {
              const map = posterize ? posterizeToComicTexture(m.map.image, isFbx, options.levels || 4) : m.map;
              return createToonMaterial('#FFFFFF', { map, steps: 2 });
            }
            const col = m.color ? '#' + m.color.getHexString() : '#CCCCCC';
            return createToonMaterial(col, { steps: 2 });
          });
          child.material = Array.isArray(child.material) ? newMats : newMats[0];
        });

        resolve(group);
      };

      if (isFbx) {
        new FBXLoader().load(url, finish, undefined, reject);
      } else {
        new GLTFLoader().load(url, (gltf) => finish(gltf.scene), undefined, reject);
      }
    });
  }
}
