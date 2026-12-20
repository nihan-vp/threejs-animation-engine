import * as THREE from 'three';
import {
  createMetallicToonMaterial,
  createCADHatchMaterial,
  setPartHighlight,
  createSilhouetteAura
} from '../core/ToonStyle.js';
import { createWorkshopStudio, createDynamicShadow } from '../world/WorkshopStudio.js';
import { createImpactDust, createComicSpark3D } from '../core/ImpactDustFX.js';

export const episodeMeta = {
  id: 'gate1_workshop_qa',
  title: 'Gate 1 v3 — Hard-Edged Vector Cel Match to Reference Cutaway',
  fps: 30,
  durationSec: 6.0,
  inkOptions: {
    lineWidth: 1.75,
    depthThreshold: 0.18,
    normalThreshold: 0.36,
    inkColor: '#121317'
  }
};

/**
 * Helper: build a world-UV planar polygon in XY plane so +45-deg CAD hatch lines
 * stay uniform scale & angle across complex cutaway profiles (thin walls + thick base web!).
 */
function createHatchedProfileMesh(points2D, hatchMat, uvScale = 1.65) {
  const shape = new THREE.Shape();
  points2D.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * uvScale, pos.getY(i) * uvScale);
  }
  uv.needsUpdate = true;
  return new THREE.Mesh(geo, hatchMat);
}

/**
 * Engineering-accurate Half-Cutaway 9mm Cartridge matching image_a59d44.png:
 * - Thin upper brass walls tapering into thick solid brass case-head web
 * - Carved extractor groove at base
 * - Narrow central flash hole connecting powder cavity to primer pocket
 * - Multi-part cutaway primer assembly (copper cup + silver anvil + yellow priming compound)
 * - Seated flat-base copper FMJ bullet with hard-edged vector-cel highlight
 */
function createReferenceCutawayCartridge(mats) {
  const g = new THREE.Group();

  // Outer brass half-shell (back half: theta PI/2 to 3*PI/2 => -Z)
  const outerPts = [
    new THREE.Vector2(0.115, 0.0),    // base outside primer pocket
    new THREE.Vector2(0.245, 0.0),    // rim bottom
    new THREE.Vector2(0.258, 0.025),  // rim outer
    new THREE.Vector2(0.258, 0.060),
    new THREE.Vector2(0.210, 0.085),  // extractor groove
    new THREE.Vector2(0.210, 0.130),
    new THREE.Vector2(0.255, 0.165),  // case head ramp
    new THREE.Vector2(0.255, 0.96),   // straight/slightly tapered wall
    new THREE.Vector2(0.245, 0.98)    // mouth lip
  ];
  const outerGeo = new THREE.LatheGeometry(outerPts, 36, Math.PI / 2, Math.PI);
  g.add(new THREE.Mesh(outerGeo, mats.brassOuter));

  // Concave interior powder cavity + tapered floor + flash hole (back half)
  const innerPts = [
    new THREE.Vector2(0.036, 0.155),  // flash hole bottom
    new THREE.Vector2(0.036, 0.275),  // flash hole top
    new THREE.Vector2(0.145, 0.285),  // cavity floor
    new THREE.Vector2(0.215, 0.345),  // angled web taper
    new THREE.Vector2(0.215, 0.98)    // inner wall up to mouth
  ];
  const innerGeo = new THREE.LatheGeometry(innerPts, 32, Math.PI / 2, Math.PI);
  g.add(new THREE.Mesh(innerGeo, mats.brassInner));

  // Cutaway flat hatched brass wall (LEFT half)
  const leftProfile = [
    [-0.115, 0.0],
    [-0.245, 0.0],
    [-0.258, 0.025],
    [-0.258, 0.060],
    [-0.210, 0.085],
    [-0.210, 0.130],
    [-0.255, 0.165],
    [-0.255, 0.96],
    [-0.245, 0.98],
    [-0.215, 0.98],
    [-0.215, 0.345],
    [-0.145, 0.285],
    [-0.036, 0.275],
    [-0.036, 0.155],
    [-0.115, 0.155]
  ];
  const leftWall = createHatchedProfileMesh(leftProfile, mats.brassHatch, 2.3);
  leftWall.position.z = 0.001;
  g.add(leftWall);

  // Cutaway flat hatched brass wall (RIGHT half — mirrored)
  const rightProfile = leftProfile.map(([x, y]) => [-x, y]).reverse();
  const rightWall = createHatchedProfileMesh(rightProfile, mats.brassHatch, 2.3);
  rightWall.position.z = 0.001;
  g.add(rightWall);

  // Multi-part Cutaway Primer Assembly seated in primer pocket (y = 0.002 to 0.152)
  // 1. Copper-red U-shaped primer cup cutaway
  const cupOuter = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.004),
      new THREE.Vector2(0.110, 0.004),
      new THREE.Vector2(0.110, 0.148),
      new THREE.Vector2(0.090, 0.148),
      new THREE.Vector2(0.090, 0.024),
      new THREE.Vector2(0.001, 0.024)
    ],
    24, Math.PI / 2, Math.PI
  );
  g.add(new THREE.Mesh(cupOuter, mats.primerCup));

  const cupCutProfile = [
    [-0.110, 0.004], [0.110, 0.004], [0.110, 0.148], [0.090, 0.148],
    [0.090, 0.024], [-0.090, 0.024], [-0.090, 0.148], [-0.110, 0.148]
  ];
  const cupCut = createHatchedProfileMesh(cupCutProfile, mats.primerCupFlat, 1.0);
  cupCut.position.z = 0.003;
  g.add(cupCut);

  // 2. Yellow priming compound block at bottom of cup
  const compShape = new THREE.Shape();
  compShape.moveTo(-0.088, 0.026);
  compShape.lineTo(0.088, 0.026);
  compShape.lineTo(0.088, 0.072);
  compShape.lineTo(0.0, 0.092);
  compShape.lineTo(-0.088, 0.072);
  compShape.closePath();
  const compMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(compShape, { depth: 0.04, bevelEnabled: false }), mats.primerYellow);
  compMesh.position.z = -0.036;
  g.add(compMesh);

  // 3. Silver primer anvil arch above compound
  const anvilGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.092),
      new THREE.Vector2(0.086, 0.076),
      new THREE.Vector2(0.088, 0.142),
      new THREE.Vector2(0.045, 0.148),
      new THREE.Vector2(0.001, 0.148)
    ],
    20, Math.PI / 2, Math.PI
  );
  g.add(new THREE.Mesh(anvilGeo, mats.primerAnvil));

  // Seated Full-Metal-Jacket Copper Bullet (solid 3D bullet sitting inside the cutaway mouth!)
  const bulletPts = [
    new THREE.Vector2(0.001, 0.72),
    new THREE.Vector2(0.205, 0.72),
    new THREE.Vector2(0.214, 0.745),
    new THREE.Vector2(0.214, 1.12),
    new THREE.Vector2(0.198, 1.24),
    new THREE.Vector2(0.156, 1.36),
    new THREE.Vector2(0.095, 1.45),
    new THREE.Vector2(0.032, 1.495),
    new THREE.Vector2(0.001, 1.505)
  ];
  const bullet = new THREE.Mesh(new THREE.LatheGeometry(bulletPts, 36), mats.copper);
  g.add(bullet);

  return g;
}

/**
 * Solid Precision Beveled 9mm Cartridge (for drop/dust/HUD panels).
 */
function createSolidCartridge(mats) {
  const g = new THREE.Group();
  const brassPts = [
    new THREE.Vector2(0.001, -0.52),
    new THREE.Vector2(0.178, -0.52),
    new THREE.Vector2(0.196, -0.502),
    new THREE.Vector2(0.196, -0.462),
    new THREE.Vector2(0.158, -0.440),
    new THREE.Vector2(0.158, -0.398),
    new THREE.Vector2(0.192, -0.365),
    new THREE.Vector2(0.192, 0.31),
    new THREE.Vector2(0.182, 0.34),
    new THREE.Vector2(0.168, 0.34)
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(brassPts, 36), mats.brassOuter));

  const primer = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 24), mats.primerAnvil);
  primer.position.y = -0.518;
  g.add(primer);

  const bulletPts = [
    new THREE.Vector2(0.001, 0.32),
    new THREE.Vector2(0.172, 0.32),
    new THREE.Vector2(0.174, 0.43),
    new THREE.Vector2(0.164, 0.52),
    new THREE.Vector2(0.138, 0.60),
    new THREE.Vector2(0.098, 0.67),
    new THREE.Vector2(0.052, 0.72),
    new THREE.Vector2(0.001, 0.745)
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(bulletPts, 36), mats.copper));
  return g;
}

export function createEpisode(engine) {
  createWorkshopStudio(engine, {
    width: 18,
    depth: 12,
    height: 10,
    wallZ: -2.2,
    watermark: '@nihanvp'
  });

  // Hard-edged Vector-Cel Materials tuned directly to image_a59d44.png!
  const mats = {
    brassOuter: createMetallicToonMaterial('#F2C249', {
      shadowColor: '#CF962B',
      specColor: '#FFF7D4',
      shadowThreshold: 0.14,
      specThreshold: 0.965,
      specStrength: 0.55
    }),
    brassInner: createMetallicToonMaterial('#D99B2E', {
      shadowColor: '#B57B1C',
      specColor: '#F6CA64',
      shadowThreshold: 0.08,
      specThreshold: 0.96,
      specStrength: 0.35,
      side: THREE.BackSide
    }),
    brassHatch: createCADHatchMaterial('brass'),
    copper: createMetallicToonMaterial('#DF6A3E', {
      shadowColor: '#BA4D2A',
      specColor: '#FFD9C7',
      shadowThreshold: 0.12,
      specThreshold: 0.968,
      specStrength: 0.62
    }),
    primerCup: createMetallicToonMaterial('#E06D53', {
      shadowColor: '#B84C35',
      specColor: '#FFBFA8',
      side: THREE.DoubleSide
    }),
    primerCupFlat: new THREE.MeshBasicMaterial({ color: '#E06D53', side: THREE.DoubleSide }),
    primerYellow: new THREE.MeshBasicMaterial({ color: '#F7CE46' }),
    primerAnvil: createMetallicToonMaterial('#B6C1CC', {
      shadowColor: '#8B97A4',
      specColor: '#EEF5FA',
      side: THREE.DoubleSide
    })
  };

  // Hero A: Engineering-Accurate Cutaway 9mm (Direct Match to image_a59d44.png!)
  const cutawayHero = createReferenceCutawayCartridge(mats);
  cutawayHero.position.set(0, 0.0, 0);
  engine.scene.add(cutawayHero);

  const cutShadow = createDynamicShadow({ radiusX: 0.42, radiusZ: 0.28, maxOpacity: 0.30 });
  cutShadow.syncTo(0.14, 0, -0.04);
  engine.scene.add(cutShadow.mesh);

  // Hero B: Solid 9mm Cartridge for Drop Dust / Highlight / HUD / Rewind panels
  const solidHero = createSolidCartridge(mats);
  const heroAura = createSilhouetteAura(solidHero, {
    innerColor: '#FFE86E',
    outerColor: '#FFC938',
    innerOffset: 0.036,
    outerOffset: 0.11,
    minY: -0.52,
    maxY: 0.76
  });
  solidHero.add(heroAura.group);
  heroAura.setReveal(0);
  engine.scene.add(solidHero);

  const dropShadow = createDynamicShadow({ radiusX: 0.66, radiusZ: 0.23, maxOpacity: 0.34 });
  engine.scene.add(dropShadow.mesh);

  const dustBurst = createImpactDust({
    count: 16,
    color: '#D8D1C4',
    duration: 0.42,
    spread: 0.32,
    maxRadius: 0.045,
    seed: 31
  });
  engine.scene.add(dustBurst.group);

  const spark3D = createComicSpark3D({ outerR: 0.17, innerR: 0.058, color: '#FFE047' });
  spark3D.mesh.position.set(0.42, 0.40, 0.18);
  engine.scene.add(spark3D.mesh);

  const qaShots = [
    { name: '1_cutaway_full',         frame: 0,   pos: [0, 0.92, 3.35],  target: [0, 0.72, 0] },
    { name: '2_ref_match_macro',      frame: 30,  pos: [0, 0.62, 1.78],  target: [0, 0.56, 0] },
    { name: '3_drop_impact_dust',     frame: 66,  pos: [0.05, 1.15, 3.65], target: [0.05, 0.24, 0] },
    { name: '4_glow_aura_highlight',  frame: 95,  pos: [0.0, 1.05, 3.35],  target: [0.0, 0.62, 0] },
    { name: '5_kinetic_hud_counter',  frame: 132, pos: [0.0, 1.25, 4.75],  target: [0.0, 0.85, 0] },
    { name: '6_rewind_x_spark',       frame: 162, pos: [0.05, 1.15, 3.85], target: [0.05, 0.32, 0] }
  ];

  function update(t) {
    const showCutaway = t < 1.8;
    cutawayHero.visible = showCutaway;
    cutShadow.mesh.visible = showCutaway;
    solidHero.visible = !showCutaway;
    dropShadow.mesh.visible = !showCutaway;

    setPartHighlight(mats.brassOuter, 0.0);
    setPartHighlight(mats.copper, 0.0);
    heroAura.setReveal(0.0);
    const uBrass = mats.brassOuter.userData.metallicUniforms;
    if (uBrass) uBrass.uSweepStrength.value = 0.0;

    if (!showCutaway) {
      if (t < 2.8) {
        solidHero.position.set(0.0, 0.196, 0.0);
        solidHero.rotation.set(0, 0, -Math.PI / 2);
        dropShadow.syncTo(0.08, 0.0, 0.0);
        dustBurst.update(t - 2.06, [
          [-0.48, 0.0, 0.06],
          [0.56, 0.0, 0.06]
        ]);
        spark3D.update(-1);
      } else if (t < 3.8) {
        solidHero.position.set(0.0, 0.52, 0.0);
        solidHero.rotation.set(0, 0, 0);
        dropShadow.syncTo(0.08, 0.0, -0.02);
        dustBurst.update(-1);
        spark3D.update(-1);
        heroAura.setReveal(1.0);
      } else if (t < 4.9) {
        solidHero.position.set(0.0, 0.52, 0.0);
        solidHero.rotation.set(0, 0, 0);
        dropShadow.syncTo(0.0, 0.0, 0.0);
        dustBurst.update(-1);
        spark3D.update(-1);
      } else {
        solidHero.position.set(0.0, 0.196, 0.0);
        solidHero.rotation.set(0, 0, -Math.PI / 2);
        dropShadow.syncTo(0.08, 0.0, 0.0);
        dustBurst.update(-1);
        spark3D.update(t - 5.34, 0.24);
      }
    } else {
      dustBurst.update(-1);
      spark3D.update(-1);
    }
  }

  function getOverlay(t) {
    if (t >= 3.8 && t < 4.9) {
      return {
        rich: true,
        kineticTitle: {
          text: 'CARTRIDGE',
          color: '#FFD43B',
          t,
          startTime: 4.0,
          yPct: 16,
          sizePx: 122,
          staggerSec: 0.032
        },
        counter: {
          value: 34000,
          suffix: 'PSI',
          color: '#FF5A36',
          yPct: 29,
          sizePx: 120
        },
        subtitle: 'is just the tip',
        subtitleYPct: 77
      };
    }
    if (t >= 4.9) {
      return {
        rich: true,
        rewind: { active: true, yPct: 22 },
        badges: [
          { type: 'x', xPct: 30, yPct: 41, sizePx: 300, color: '#E63935' },
          { type: 'question', xPct: 73, yPct: 40, sizePx: 200, color: '#E63935' }
        ],
        subtitle: 'it just burns insanely fast',
        subtitleYPct: 77
      };
    }
    return { rich: true };
  }

  return {
    update,
    getOverlay,
    qaShots,
    qaCameras: qaShots.map((s) => ({ pos: s.pos, target: s.target })),
    readyPromise: Promise.resolve()
  };
}
