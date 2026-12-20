import * as THREE from 'three';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import { createWorkbenchEnv } from '../world/StoryEnvironments.js';
import { createAcousticLabEnv } from '../world/AncEnvironments.js';
import { createCalloutPlate } from '../world/AncProps.js';
import { createExtrudedCADPart } from '../world/SuppressorProps.js';
import {
  createToonMaterial,
  createMetallicToonMaterial,
  createCADHatchMaterial,
  createSilhouetteAura
} from '../core/ToonStyle.js';
import { createRealSmoke } from '../core/VolumetricFX.js';

export const episodeMeta = {
  id: 'thermos_nihanvp',
  title: 'How a Thermos Keeps Coffee Hot (@nihanvp)',
  fps: 30,
  durationSec: 23.5,
  width: 1080,
  height: 1920
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * clamp01(t);
function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
}
function easeOutBack(x) {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
function easeOut(x) {
  const t = clamp01(x);
  return 1 - (1 - t) * (1 - t);
}

// U-shaped wall profile (outer half-width xo, inner half-width xi, bottom y, top y, floor thickness)
function uShape(xo, xi, yb, yt, th) {
  const s = new THREE.Shape();
  s.moveTo(-xo, yt);
  s.lineTo(-xo, yb);
  s.lineTo(xo, yb);
  s.lineTo(xo, yt);
  s.lineTo(xi, yt);
  s.lineTo(xi, yb + th);
  s.lineTo(-xi, yb + th);
  s.lineTo(-xi, yt);
  s.closePath();
  return s;
}
function rectShape(x0, y0, x1, y1) {
  const s = new THREE.Shape();
  s.moveTo(x0, y0);
  s.lineTo(x1, y0);
  s.lineTo(x1, y1);
  s.lineTo(x0, y1);
  s.closePath();
  return s;
}

export function createEpisode(engine) {
  const scene = engine.scene;

  const studio = createWorkshopStudio(engine, { watermark: '', wallZ: -3.2 });
  studio.group.visible = false;

  // Two environments: sunny honey-oak workbench (hook + finale), luminous mint lab (cutaway beats)
  const benchEnv = createWorkbenchEnv();
  scene.add(benchEnv.root);
  const labEnv = createAcousticLabEnv();
  scene.add(labEnv.root);
  const bgBench = new THREE.Color('#D6E4D5');
  const bgLab = new THREE.Color('#DCEAE5');
  function setEnv(name) {
    benchEnv.root.visible = name === 'bench';
    labEnv.root.visible = name === 'lab';
    scene.background = name === 'lab' ? bgLab : bgBench;
  }

  // ---------------------------------------------------------------------------
  // Hero thermos: exterior (lathe) + true extruded CAD section with +45deg hatching
  // ---------------------------------------------------------------------------
  const steelMat = createMetallicToonMaterial('#BCC9D8', { specThreshold: 0.966, specStrength: 0.58 });
  const redMat = createMetallicToonMaterial('#E0483A', { specThreshold: 0.966, specStrength: 0.55 });

  const flask = new THREE.Group();
  scene.add(flask);

  // Exterior
  const exterior = new THREE.Group();
  const bodyPts = [
    [0.0, 0.0], [0.40, 0.0], [0.45, 0.04], [0.46, 0.12],
    [0.46, 1.30], [0.43, 1.37], [0.40, 1.40]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 48), steelMat);
  exterior.add(body);
  const capPts = [
    [0.0, 1.40], [0.44, 1.40], [0.47, 1.44], [0.47, 1.66], [0.42, 1.70], [0.0, 1.70]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 48), redMat);
  exterior.add(cap);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.466, 0.016, 10, 48),
    createToonMaterial('#F4C444')
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.36;
  exterior.add(band);
  flask.add(exterior);

  // Section (cutaway)
  const section = new THREE.Group();
  const hatchSteel = createCADHatchMaterial('steel');
  const hatchCopper = createCADHatchMaterial('copper');
  const hatchVac = createCADHatchMaterial('#E7DDFB', { stripeColor: '#D3C4F3', stripeWidth: 14, spacing: 48 });
  const coffeeFace = new THREE.MeshBasicMaterial({ color: '#8A5535', side: THREE.DoubleSide });
  const coffeeBody = createToonMaterial('#7A4A2E');
  const lilacBody = createToonMaterial('#D9CCF5');
  const capFace = new THREE.MeshBasicMaterial({ color: '#E0483A', side: THREE.DoubleSide });
  const capBody = createToonMaterial('#C8382D');

  function addPart(shape, bodyM, faceM, z) {
    const p = createExtrudedCADPart(shape, 0.07, bodyM, faceM, 1.65);
    p.group.position.z = z;
    section.add(p.group);
    return p;
  }
  addPart(uShape(0.42, 0.26, 0.04, 1.34, 0.16), lilacBody, hatchVac, 0.0);   // vacuum gap
  addPart(rectShape(-0.22, 0.24, 0.22, 0.92), coffeeBody, coffeeFace, 0.01); // coffee
  addPart(uShape(0.46, 0.42, 0.0, 1.34, 0.04), steelMat, hatchSteel, 0.02);  // outer wall
  addPart(uShape(0.26, 0.22, 0.20, 1.34, 0.04), steelMat, hatchSteel, 0.02); // inner wall
  addPart(rectShape(-0.46, 1.34, -0.22, 1.40), steelMat, hatchSteel, 0.03);  // rim L
  addPart(rectShape(0.22, 1.34, 0.46, 1.40), steelMat, hatchSteel, 0.03);    // rim R
  addPart(rectShape(-0.22, 1.16, 0.22, 1.40), steelMat, hatchCopper, 0.04);  // stopper
  const capShape = new THREE.Shape();
  capShape.moveTo(-0.47, 1.40);
  capShape.lineTo(0.47, 1.40);
  capShape.lineTo(0.47, 1.66);
  capShape.lineTo(0.42, 1.70);
  capShape.lineTo(-0.42, 1.70);
  capShape.lineTo(-0.47, 1.66);
  capShape.closePath();
  addPart(capShape, capBody, capFace, 0.05);                                   // red cup

  // Mirror-coating glints (inside faces of the vacuum gap)
  const mirrorMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const mirrors = [];
  [-0.414, -0.266, 0.266, 0.414].forEach((x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.014, 1.2, 0.02), mirrorMat);
    m.userData.noInk = true;
    m.position.set(x, 0.72, 0.12);
    section.add(m);
    mirrors.push(m);
  });
  flask.add(section);

  // Gold silhouette aura for the finale (silhouette source = lathe outline)
  const auraSrc = new THREE.Group();
  auraSrc.add(new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 40), steelMat));
  auraSrc.add(new THREE.Mesh(new THREE.LatheGeometry(capPts, 40), redMat));
  const aura = createSilhouetteAura(auraSrc, { minY: -0.05, maxY: 1.75 });
  aura.setReveal(0);
  exterior.add(aura.group);

  // Coffee mug (hook beat)
  const mug = new THREE.Group();
  const mugPts = [[0.0, 0.0], [0.19, 0.0], [0.21, 0.03], [0.21, 0.34], [0.19, 0.34], [0.19, 0.06], [0.0, 0.06]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const mugBody = new THREE.Mesh(
    new THREE.LatheGeometry(mugPts, 36),
    createToonMaterial('#F4C444', { side: THREE.DoubleSide })
  );
  mug.add(mugBody);
  const mugCoffee = new THREE.Mesh(new THREE.CircleGeometry(0.185, 32), new THREE.MeshBasicMaterial({ color: '#7A4A2E' }));
  mugCoffee.rotation.x = -Math.PI / 2;
  mugCoffee.position.y = 0.30;
  mug.add(mugCoffee);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.026, 10, 24, Math.PI), createToonMaterial('#F4C444'));
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.215, 0.19, 0);
  mug.add(handle);
  scene.add(mug);

  const steam = createRealSmoke({ preset: 'steam', position: [-0.66, 0.36, 0.05] });
  steam.scale.setScalar(0.55);
  scene.add(steam);

  const flaskShadow = createDynamicShadow({ radiusX: 0.62, radiusZ: 0.30 });
  scene.add(flaskShadow.mesh);
  const mugShadow = createDynamicShadow({ radiusX: 0.30, radiusZ: 0.18 });
  scene.add(mugShadow.mesh);

  // ---------------------------------------------------------------------------
  // 3D heat arrows (centered on origin, point +X)
  // ---------------------------------------------------------------------------
  const arrowMat = createToonMaterial('#FF6B2B');
  function makeArrow() {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.46, 10), arrowMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = -0.07;
    g.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 12), arrowMat);
    head.rotation.z = -Math.PI / 2;
    head.position.x = 0.26;
    g.add(head);
    g.visible = false;
    flask.add(g);
    return g;
  }
  const condArrows = [];
  for (let i = 0; i < 6; i++) condArrows.push(makeArrow());
  const reflArrows = [];
  for (let i = 0; i < 6; i++) reflArrows.push(makeArrow());
  const convArrows = [];
  for (let i = 0; i < 3; i++) convArrows.push(makeArrow());

  function putArrow(a, x, y, rotZ, flipX, s) {
    a.visible = s > 0.02;
    a.position.set(x, y, 0.14);
    a.rotation.set(0, flipX ? Math.PI : 0, rotZ);
    a.scale.setScalar(Math.max(0.0001, s));
  }

  // 3D callout plates
  const badgeVac = createCalloutPlate('VACUUM', { bg: '#8E6CF0', color: '#FFFFFF', width: 0.78, height: 0.23 });
  const badgeNoPath = createCalloutPlate('NO AIR, NO PATH', { bg: '#FF4B3A', color: '#FFFFFF', width: 1.02, height: 0.23 });
  const badgeMirror = createCalloutPlate('REFLECTS HEAT', { bg: '#29C7F2', color: '#FFFFFF', width: 1.0, height: 0.23 });
  const badgeLid = createCalloutPlate('NO ESCAPE', { bg: '#FFD43B', color: '#1E242C', width: 0.86, height: 0.23 });
  const badgeHot = createCalloutPlate('12 HRS HOT  ✓', { bg: '#49A668', color: '#FFFFFF', width: 1.0, height: 0.24 });
  const badges = [badgeVac, badgeNoPath, badgeMirror, badgeLid, badgeHot];
  badges.forEach((b) => scene.add(b));

  function hideAll() {
    exterior.visible = false;
    section.visible = false;
    flask.scale.setScalar(1);
    flask.rotation.set(0, 0, 0);
    aura.setReveal(0);
    mug.visible = false;
    steam.visible = false;
    steam.position.set(-0.66, 0.36, 0.05); // reset — finale beat moves it; seeks must not depend on order
    flaskShadow.mesh.visible = false;
    mugShadow.mesh.visible = false;
    mirrors.forEach((m) => (m.visible = false));
    condArrows.concat(reflArrows, convArrows).forEach((a) => (a.visible = false));
    badges.forEach((b) => (b.visible = false));
  }

  function setCam(px, py, pz, tx, ty, tz, fov = 34) {
    engine.camera.fov = fov;
    engine.camera.updateProjectionMatrix();
    engine.camera.position.set(px, py, pz);
    engine.camera.lookAt(tx, ty, tz);
  }

  // Section hero placement (floating in the lab)
  const SEC_Y = 0.1;
  const SEC_S = 1.1;
  function placeSection(scaleMul = 1) {
    flask.position.set(0, SEC_Y, 0);
    flask.scale.setScalar(SEC_S * scaleMul);
    section.visible = true;
  }

  // ===========================================================================
  // DETERMINISTIC UPDATE
  // ===========================================================================
  function update(t) {
    hideAll();

    // ---- BEAT 1 (0 - 4.2s): workbench hook ----
    if (t < 4.2) {
      setEnv('bench');
      exterior.visible = true;
      const pop = easeOutBack(smoothstep(0.0, 0.55, t));
      const out = 1 - smoothstep(3.7, 4.2, t);
      flask.position.set(0.38, 0, 0.0);
      flask.rotation.y = lerp(-0.5, 0.25, smoothstep(0, 4.0, t)) + smoothstep(3.7, 4.2, t) * 1.2;
      flask.scale.setScalar(Math.max(0.001, pop * out));
      flaskShadow.mesh.visible = true;
      flaskShadow.syncTo(0.38, 0, 0.0);

      mug.visible = true;
      mug.position.set(-0.66, 0, 0.05);
      mug.scale.setScalar(Math.max(0.001, easeOutBack(smoothstep(0.15, 0.7, t)) * out));
      mugShadow.mesh.visible = true;
      mugShadow.syncTo(-0.66, 0, 0.05);

      steam.visible = true;
      steam.update(t);

      const k = smoothstep(0, 4.2, t);
      setCam(lerp(0.30, 0.10, k), lerp(1.55, 1.40, k), lerp(6.7, 6.2, k), 0.0, 0.78, 0.0, 34);
      return;
    }

    // ---- BEAT 2 (4.2 - 8.6s): cutaway reveal + vacuum gap ----
    if (t < 8.6) {
      setEnv('lab');
      const lc = t - 4.2;
      placeSection(easeOutBack(smoothstep(0.0, 0.6, lc)));
      flask.rotation.y = (1 - smoothstep(0.0, 0.7, lc)) * 0.9;
      const k = smoothstep(0, 4.4, lc);
      setCam(lerp(0.4, 0.1, k), 1.25, lerp(6.9, 6.3, k), 0.0, 1.03, 0.0, 34);

      const pb = smoothstep(0.9, 1.3, lc);
      badgeVac.visible = pb > 0.01;
      badgeVac.scale.setScalar(easeOutBack(pb));
      badgeVac.position.set(0.0, 1.80, 0.6);
      return;
    }

    // ---- BEAT 3 (8.6 - 13.2s): conduction blocked ----
    if (t < 13.2) {
      setEnv('lab');
      const lc = t - 8.6;
      placeSection();
      const k = smoothstep(0, 4.6, lc);
      setCam(lerp(0.1, -0.2, k), 1.2, lerp(6.3, 5.9, k), 0.0, 1.0, 0.0, 34);

      const rows = [0.45, 0.62, 0.79];
      for (let i = 0; i < 3; i++) {
        for (let side = 0; side < 2; side++) {
          const a = condArrows[i * 2 + side];
          const dir = side === 0 ? 1 : -1;
          const p = ((lc * 0.72 + i * 0.31) % 1);
          const e = easeOut(clamp01(p / 0.62));
          let s = 0.36;
          const stuck = p > 0.62 ? (p - 0.62) / 0.38 : 0;
          s *= 1 - smoothstep(0.35, 1.0, stuck);
          const shake = stuck > 0 ? Math.sin(stuck * 38) * 0.008 * (1 - stuck) : 0;
          const cx = dir * (lerp(-0.05, 0.075, e)) + shake;
          putArrow(a, cx, rows[i], 0, dir < 0, s * smoothstep(0.0, 0.5, lc));
        }
      }

      const pb = smoothstep(1.4, 1.8, lc);
      badgeNoPath.visible = pb > 0.01;
      badgeNoPath.scale.setScalar(easeOutBack(pb));
      badgeNoPath.position.set(0.0, 1.80, 0.6);
      return;
    }

    // ---- BEAT 4 (13.2 - 17.6s): mirror walls ----
    if (t < 17.6) {
      setEnv('lab');
      const lc = t - 13.2;
      placeSection();
      const k = smoothstep(0, 4.4, lc);
      setCam(lerp(-0.2, 0.25, k), 1.18, lerp(5.9, 6.1, k), 0.0, 1.0, 0.0, 34);

      const rev = smoothstep(0.1, 0.9, lc);
      mirrors.forEach((m, i) => {
        m.visible = rev > 0.01;
        m.scale.y = Math.max(0.001, rev);
        m.position.y = 0.12 + 0.6 * rev;
      });

      const rows = [0.5, 0.78, 1.06];
      for (let i = 0; i < 3; i++) {
        for (let side = 0; side < 2; side++) {
          const a = reflArrows[i * 2 + side];
          const sgn = side === 0 ? 1 : -1;
          const p = ((lc * 0.62 + i * 0.27) % 1);
          let cx;
          let flip;
          if (p < 0.5) {
            cx = lerp(0.315, 0.36, easeOut(p / 0.5));
            flip = false;
          } else {
            cx = lerp(0.36, 0.315, easeOut((p - 0.5) / 0.5));
            flip = true;
          }
          putArrow(a, sgn * cx, rows[i], 0, sgn > 0 ? flip : !flip, 0.2 * smoothstep(0.3, 0.8, lc));
        }
      }

      const pb = smoothstep(1.2, 1.6, lc);
      badgeMirror.visible = pb > 0.01;
      badgeMirror.scale.setScalar(easeOutBack(pb));
      badgeMirror.position.set(0.0, 1.80, 0.6);
      return;
    }

    // ---- BEAT 5 (17.6 - 21.0s): sealed lid, no convection ----
    if (t < 21.0) {
      setEnv('lab');
      const lc = t - 17.6;
      placeSection();
      const k = smoothstep(0, 3.4, lc);
      setCam(lerp(0.25, 0.1, k), lerp(1.3, 1.6, k), lerp(6.1, 5.6, k), 0.0, lerp(1.0, 1.35, k), 0.0, 34);

      const xs = [-0.12, 0.0, 0.12];
      for (let i = 0; i < 3; i++) {
        const a = convArrows[i];
        const p = ((lc * 0.85 + i * 0.33) % 1);
        const up = p < 0.55;
        const y = up ? lerp(0.98, 1.06, easeOut(p / 0.55)) : lerp(1.06, 0.99, easeOut((p - 0.55) / 0.45));
        putArrow(a, xs[i], y, up ? Math.PI / 2 : -Math.PI / 2, false, 0.2 * smoothstep(0.2, 0.7, lc));
      }

      const pb = smoothstep(0.9, 1.3, lc);
      badgeLid.visible = pb > 0.01;
      badgeLid.scale.setScalar(easeOutBack(pb));
      badgeLid.position.set(0.0, 1.80, 0.6);
      return;
    }

    // ---- BEAT 6 (21.0 - 23.5s): finale hero ----
    setEnv('bench');
    const lc = t - 21.0;
    exterior.visible = true;
    const pop = easeOutBack(smoothstep(0.0, 0.5, lc));
    flask.position.set(0.0, 0, 0.0);
    flask.rotation.y = lerp(0.9, 0.15, easeOut(lc / 1.2));
    flask.scale.setScalar(Math.max(0.001, 1.12 * pop));
    flaskShadow.mesh.visible = true;
    flaskShadow.syncTo(0.0, 0, 0.0);
    aura.setReveal(smoothstep(0.3, 1.5, lc));

    mug.visible = true;
    mug.position.set(-0.78, 0, 0.18);
    mug.scale.setScalar(1.0);
    mugShadow.mesh.visible = true;
    mugShadow.syncTo(-0.78, 0, 0.18);
    steam.visible = true;
    steam.position.set(-0.78, 0.36, 0.18);
    steam.update(t);

    badgeHot.visible = true;
    const pb = smoothstep(0.7, 1.1, lc);
    badgeHot.scale.setScalar(Math.max(0.001, easeOutBack(pb)));
    badgeHot.visible = pb > 0.01;
    badgeHot.position.set(0.0, 0.95, 0.7);

    setCam(0.1, 1.5, lerp(6.4, 6.0, smoothstep(0, 2.5, lc)), 0.0, 0.92, 0.0, 34);
  }

  // ===========================================================================
  // OVERLAYS (9:16 safe)
  // ===========================================================================
  function getOverlay(t) {
    if (t < 4.2) {
      return {
        rich: true,
        kineticTitle: t >= 0.3 ? { text: '12 HOURS HOT', color: '#FFD43B', t, startTime: 0.3, yPct: 14, sizePx: 100 } : null,
        subtitle: t < 2.2 ? 'how does a flask stay hot all day' : 'three tricks keep the heat in',
        subtitleYPct: 77
      };
    }
    if (t < 8.6) {
      return {
        rich: true,
        kineticTitle: { text: 'VACUUM GAP', color: '#8E6CF0', t, startTime: 4.4, yPct: 14, sizePx: 104 },
        subtitle: t < 6.5 ? 'two walls with nothing between' : 'all the air is pumped out',
        subtitleYPct: 77
      };
    }
    if (t < 13.2) {
      return {
        rich: true,
        kineticTitle: { text: 'NO CONDUCTION', color: '#FF4B3A', t, startTime: 8.8, yPct: 14, sizePx: 88 },
        subtitle: t < 11.0 ? "heat can't hop across empty space" : 'no air means no path for heat',
        subtitleYPct: 77
      };
    }
    if (t < 17.6) {
      return {
        rich: true,
        kineticTitle: { text: 'MIRROR WALLS', color: '#29C7F2', t, startTime: 13.4, yPct: 14, sizePx: 98 },
        subtitle: t < 15.5 ? 'silver coating bounces heat back' : 'radiation heads straight back in',
        subtitleYPct: 77
      };
    }
    if (t < 21.0) {
      return {
        rich: true,
        kineticTitle: { text: 'SEALED LID', color: '#FFD43B', t, startTime: 17.8, yPct: 14, sizePx: 104 },
        subtitle: t < 19.4 ? 'the stopper traps rising heat' : 'warm air has nowhere to escape',
        subtitleYPct: 77
      };
    }
    return {
      rich: true,
      kineticTitle: { text: 'STAYS HOT', color: '#49A668', t, startTime: 21.1, yPct: 14, sizePx: 108 },
      subtitle: 'vacuum + mirror + lid = hot coffee',
      subtitleYPct: 77
    };
  }

  const qaShots = [
    { name: 'B01_Hook', frame: Math.round(1.6 * 30) },
    { name: 'B01_Tricks', frame: Math.round(3.4 * 30) },
    { name: 'B02_Reveal', frame: Math.round(5.0 * 30) },
    { name: 'B02_Vacuum', frame: Math.round(7.6 * 30) },
    { name: 'B03_Conduction', frame: Math.round(10.2 * 30) },
    { name: 'B03_NoPath', frame: Math.round(12.4 * 30) },
    { name: 'B04_Mirror', frame: Math.round(15.2 * 30) },
    { name: 'B04_Bounce', frame: Math.round(16.8 * 30) },
    { name: 'B05_Lid', frame: Math.round(19.2 * 30) },
    { name: 'B05_Trapped', frame: Math.round(20.6 * 30) },
    { name: 'B06_Finale', frame: Math.round(22.4 * 30) },
    { name: 'B06_Hold', frame: Math.round(23.3 * 30) }
  ];

  return { update, getOverlay, qaShots, qaCameras: [], readyPromise: Promise.resolve() };
}
