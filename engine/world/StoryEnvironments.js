import * as THREE from 'three';
import { createToonMaterial } from '../core/ToonStyle.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Warm Honey-Oak Planked Wooden Tabletop Texture (Starlight Casebook aesthetic)
 */
export function createPlankedWoodTexture(seed = 101) {
  const size = 1024;
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#DCA674';
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const pw = size / planks;
  for (let i = 0; i < planks; i++) {
    const delta = Math.round((rand() - 0.5) * 14);
    const r = Math.min(255, Math.max(0, 220 + delta));
    const g = Math.min(255, Math.max(0, 166 + delta));
    const b = Math.min(255, Math.max(0, 116 + delta));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(i * pw, 0, pw, size);

    // Delicate wood grain lines along each plank
    for (let gLine = 0; gLine < 18; gLine++) {
      const gx = i * pw + rand() * pw;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(148, 96, 52, 0.10)' : 'rgba(255, 226, 192, 0.11)';
      ctx.lineWidth = 1.5 + rand() * 2.5;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(
        gx + (rand() - 0.5) * 12, size * 0.33,
        gx + (rand() - 0.5) * 12, size * 0.66,
        gx + (rand() - 0.5) * 8, size
      );
      ctx.stroke();
    }

    // Crisp plank seam line
    ctx.strokeStyle = 'rgba(92, 58, 30, 0.52)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(Math.round(i * pw) + 0.5, 0);
    ctx.lineTo(Math.round(i * pw) + 0.5, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.repeat.set(1.8, 1.2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft Sage-Mint Plastered Wall Texture (Starlight Casebook iconic pastel wall)
 */
export function createSagePlasterTexture(baseHex = '#CBE0C9', seed = 202) {
  const size = 1024;
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic plaster mottling
  for (let i = 0; i < 36; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 50 + rand() * 140;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    const light = rand() > 0.45;
    grad.addColorStop(0, light ? 'rgba(255,255,255,0.065)' : 'rgba(96,128,104,0.055)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean Concrete Sidewalk / Garage Floor Texture
 */
export function createConcreteSlabTexture(options = {}) {
  const size = 1024;
  const rand = mulberry32(options.seed || 303);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = options.baseHex || '#DDD7CC';
  ctx.fillRect(0, 0, size, size);

  // Subtle concrete aggregate variation
  for (let i = 0; i < 28; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 40 + rand() * 110;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(110,104,95,0.055)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp sidewalk / garage expansion joints
  const grid = options.grid || 4;
  const step = size / grid;
  ctx.strokeStyle = 'rgba(115, 108, 98, 0.42)';
  ctx.lineWidth = 3.0;
  for (let i = 0; i <= grid; i++) {
    const p = Math.round(i * step) + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Optional painted garage yellow safety stripe
  if (options.safetyStripe) {
    ctx.fillStyle = '#F4C444';
    ctx.fillRect(0, size * 0.72, size, size * 0.045);
    ctx.strokeStyle = 'rgba(40,40,40,0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, size * 0.72, size, size * 0.045);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.repeat.set(options.repeatX || 2.5, options.repeatY || 2.0);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft Drafting Cutaway Mat Texture (for Beat 4 macro CAD close-up)
 */
function createDraftingMatTexture() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#EAF0EA';
  ctx.fillRect(0, 0, w, h);

  // Subtle technical grid
  ctx.strokeStyle = 'rgba(122, 148, 134, 0.28)';
  ctx.lineWidth = 1.5;
  for (let x = 32; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x, h - 16);
    ctx.stroke();
  }
  for (let y = 32; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(w - 16, y);
    ctx.stroke();
  }

  // Crisp outer border
  ctx.strokeStyle = '#536A5F';
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * ENVIRONMENT 1: Cozy Cel-Shaded Engineering Workbench Room (Starlight Casebook vibe)
 * - Honey-oak planked wooden table (top y = 0.0)
 * - Soft sage-mint plastered back wall + crisp white baseboard
 * - Framed window with sky-blue glass panes & sunlit sill (upper-left)
 * - Subtle acoustic wall tile + small tucked-back desk caliper/mat
 */
export function createWorkbenchEnv() {
  const root = new THREE.Group();

  const woodTex = createPlankedWoodTexture(101);
  const wallTex = createSagePlasterTexture('#CBE0C9', 202);

  const woodMat = createToonMaterial('#FFFFFF', {
    map: woodTex,
    shadowColor: '#C58E5B',
    specStrength: 0.06,
    threshold: 0.16
  });
  const woodEdgeMat = createToonMaterial('#C58B58', { shadowColor: '#9E6A3E', specStrength: 0.05 });
  const wallMat = createToonMaterial('#FFFFFF', {
    map: wallTex,
    shadowColor: '#B4CCB2',
    specStrength: 0.0,
    threshold: 0.08
  });
  const trimMat = createToonMaterial('#F4F1EA', { shadowColor: '#D6D0C5', specStrength: 0.08 });
  const skyGlassMat = createToonMaterial('#A7DAF6', { shadowColor: '#8BC5E8', specStrength: 0.25 });
  const acousticMat = createToonMaterial('#6B7C88', { shadowColor: '#52616B', specStrength: 0.05 });
  const brassMat = createToonMaterial('#F4C444', { shadowColor: '#C89828', specStrength: 0.45 });

  // 1. Honey-oak wooden workbench top (top surface EXACTLY at y = 0.0!)
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 3.6), woodMat);
  tableTop.position.set(0, -0.09, 0.15);
  tableTop.receiveShadow = true;
  root.add(tableTop);

  // Wooden drawer apron below front edge + 2 beveled drawers with brass cup-pulls!
  const tableApron = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.35, 3.2), woodEdgeMat);
  tableApron.position.set(0, -0.855, 0.08);
  root.add(tableApron);

  const drawerFaceMat = createToonMaterial('#D29A67', { shadowColor: '#B37D4C', specStrength: 0.06 });
  for (const dx of [-0.92, 0.92]) {
    const dFace = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 0.06), drawerFaceMat);
    dFace.position.set(dx, -0.46, 1.71);
    root.add(dFace);
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.07), brassMat);
    pull.position.set(dx, -0.44, 1.76);
    root.add(pull);
  }

  // 2. Sage-mint plastered back wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 9.0), wallMat);
  backWall.position.set(0, 3.2, -1.65);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Subtle wall baseboard / desk backsplash strip
  const backsplash = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 0.06), trimMat);
  backsplash.position.set(0, 0.08, -1.62);
  root.add(backsplash);

  // 3. Framed Window (upper-left, classic Starlight Casebook architectural anchor!)
  const winGroup = new THREE.Group();
  winGroup.position.set(-0.98, 2.72, -1.60);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 0.04), skyGlassMat);
  winGroup.add(glass);

  // Crisp white window frame rails
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.08, 0.09), trimMat);
  fTop.position.y = 0.46;
  winGroup.add(fTop);

  const fBot = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.10, 0.15), trimMat);
  fBot.position.set(0, -0.47, 0.03);
  winGroup.add(fBot);

  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.09), trimMat);
  fLeft.position.x = -0.61;
  winGroup.add(fLeft);

  const fRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.09), trimMat);
  fRight.position.x = 0.61;
  winGroup.add(fRight);

  // Window mullions (crossbars)
  const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.88, 0.06), trimMat);
  winGroup.add(mulV);
  const mulH = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.055, 0.06), trimMat);
  winGroup.add(mulH);

  // Diagonal sunlit sky reflection streak across glass
  const streakMat = new THREE.MeshBasicMaterial({ color: '#E3F4FD', transparent: true, opacity: 0.65 });
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.78), streakMat);
  streak.position.set(-0.22, 0.02, 0.025);
  streak.rotation.z = -0.42;
  streak.userData.noInk = true;
  winGroup.add(streak);

  // Cute potted succulent plant sitting on the window sill!
  const potMat = createToonMaterial('#D96B43', { shadowColor: '#B0502D', specStrength: 0.1 });
  const leafMat = createToonMaterial('#6CA664', { shadowColor: '#4D7D47', specStrength: 0.12 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.12, 12), potMat);
  pot.position.set(0.36, -0.36, 0.07);
  winGroup.add(pot);
  for (const [lx, ly, lr] of [[0, 0.08, 0.055], [-0.045, 0.06, 0.045], [0.045, 0.06, 0.045]]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(lr, 10, 8), leafMat);
    leaf.position.set(0.36 + lx, -0.34 + ly, 0.07);
    winGroup.add(leaf);
  }

  root.add(winGroup);

  // 4. Wall-mounted Acoustic Foam Panel (upper-right — thematic acoustic testing cue!)
  const acGroup = new THREE.Group();
  acGroup.position.set(1.12, 2.58, -1.60);
  const acFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.72, 0.05), trimMat);
  acGroup.add(acFrame);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.07), acousticMat);
      tile.position.set(-0.29 + col * 0.29, 0.15 - row * 0.30, 0.02);
      acGroup.add(tile);
    }
  }
  root.add(acGroup);

  // 5. Small desk pencil/caliper cup tucked far back-right (out of hero & caption zones!)
  const cupGroup = new THREE.Group();
  cupGroup.position.set(1.38, 0.0, -1.24);
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.10, 0.26, 16),
    createToonMaterial('#536A78', { shadowColor: '#3A4D59', specStrength: 0.2 })
  );
  cup.position.y = 0.13;
  cupGroup.add(cup);
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), brassMat);
  pencil.position.set(-0.02, 0.22, 0.0);
  pencil.rotation.z = 0.16;
  cupGroup.add(pencil);
  const penBlue = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.31, 8),
    createToonMaterial('#4DA6FF', { shadowColor: '#2E7AC4', specStrength: 0.2 })
  );
  penBlue.position.set(0.035, 0.21, 0.02);
  penBlue.rotation.z = -0.18;
  cupGroup.add(penBlue);
  root.add(cupGroup);

  // 3 standing brass 9mm dummy casings lined up neatly beside the pencil cup
  for (let c = 0; c < 3; c++) {
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.025, 0.11, 12), brassMat);
    casing.position.set(1.14 - c * 0.065, 0.055, -1.16 + c * 0.02);
    root.add(casing);
  }

  // Red hearing-protection earmuff headset resting neatly in far back-left corner of bench
  const muffGroup = new THREE.Group();
  muffGroup.position.set(-1.18, 0.0, -1.12);
  muffGroup.rotation.y = 0.45;
  const redMuffMat = createToonMaterial('#E04F3A', { shadowColor: '#B03625', specStrength: 0.25 });
  const padMat = createToonMaterial('#343B44', { shadowColor: '#22272E', specStrength: 0.1 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 22, Math.PI), padMat);
  band.position.y = 0.08;
  band.rotation.x = Math.PI / 2;
  muffGroup.add(band);
  for (const mx of [-0.15, 0.15]) {
    const cupShell = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), redMuffMat);
    cupShell.scale.set(0.65, 1.0, 1.15);
    cupShell.position.set(mx, 0.075, 0.02);
    muffGroup.add(cupShell);
  }
  root.add(muffGroup);

  // 6. Optional Technical Drafting Mat (lies flat at y = 0.004 for Beat 4 macro CAD cutaway)
  const matTex = createDraftingMatTexture();
  const matGeo = new THREE.BoxGeometry(2.55, 0.012, 1.30);
  const matMesh = new THREE.Mesh(
    matGeo,
    createToonMaterial('#FFFFFF', { map: matTex, shadowColor: '#D6E0D6', specStrength: 0.0 })
  );
  matMesh.position.set(0, 0.006, 0.0);
  matMesh.visible = false;
  root.add(matMesh);

  return { root, draftingMat: matMesh };
}

/**
 * ENVIRONMENT 2: Bright Cel-Shaded Auto Garage Bay (Beat 5 — Car Muffler Analogy)
 * - Clean concrete garage floor with painted yellow safety stripe
 * - Warm cream-sage garage wall + slatted garage door panel + red tool chest
 * - Two blue steel jack stands supporting the exhaust bay visually
 */
export function createGarageBayEnv() {
  const root = new THREE.Group();

  const floorTex = createConcreteSlabTexture({
    baseHex: '#DBD8D1',
    grid: 4,
    safetyStripe: true,
    repeatX: 2.2,
    repeatY: 1.8,
    seed: 505
  });
  const wallTex = createSagePlasterTexture('#D6E2D3', 606);

  const floorMat = createToonMaterial('#FFFFFF', {
    map: floorTex,
    shadowColor: '#C1BDB4',
    specStrength: 0.04,
    threshold: 0.16
  });
  const wallMat = createToonMaterial('#FFFFFF', {
    map: wallTex,
    shadowColor: '#BAC9B7',
    specStrength: 0.0,
    threshold: 0.08
  });
  const doorMat = createToonMaterial('#E8E4DC', { shadowColor: '#CEC8BE', specStrength: 0.08 });
  const redChestMat = createToonMaterial('#E0533C', { shadowColor: '#B53B28', specStrength: 0.25 });
  const steelMat = createToonMaterial('#B8C6D6', { shadowColor: '#8B9AA8', specStrength: 0.35 });
  const standBlueMat = createToonMaterial('#4DA6FF', { shadowColor: '#3278C4', specStrength: 0.28 });

  // Concrete garage floor (y = 0.0)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.5);
  floor.receiveShadow = true;
  root.add(floor);

  // Garage back wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), wallMat);
  backWall.position.set(0, 3.2, -1.85);
  root.add(backWall);

  // Slatted roll-up garage door panel (upper-right background)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(0.85, 1.55, -1.80);
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 0.05), doorMat);
    slat.position.y = -0.75 + i * 0.37;
    doorGroup.add(slat);
  }
  root.add(doorGroup);

  // Red mechanic's rolling tool chest tucked cleanly on far back-left
  const chest = new THREE.Group();
  chest.position.set(-1.18, 0.0, -1.32);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.42), redChestMat);
  body.position.y = 0.45;
  chest.add(body);
  for (let d = 0; d < 3; d++) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.032, 0.04), steelMat);
    handle.position.set(0, 0.24 + d * 0.20, 0.22);
    chest.add(handle);
  }
  // Caster wheels + chrome push handle on rolling tool chest
  const wheelMat = createToonMaterial('#313740', { shadowColor: '#1E2228', specStrength: 0.1 });
  for (const wx of [-0.26, 0.26]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.055, 0.12);
    chest.add(w);
  }
  const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 10), steelMat);
  pushBar.rotation.x = Math.PI / 2;
  pushBar.position.set(0.39, 0.78, 0);
  chest.add(pushBar);
  root.add(chest);

  // Subtle yellow/charcoal hazard stripe along lower garage wall
  const hazBar = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 0.12, 0.02),
    createToonMaterial('#F4C444', { shadowColor: '#D4A52E', specStrength: 0.04 })
  );
  hazBar.position.set(0, 0.92, -1.83);
  hazBar.userData.noInk = true;
  root.add(hazBar);

  // Wall-mounted steel wrench rack on left garage wall
  const rack = new THREE.Group();
  rack.position.set(-1.12, 1.56, -1.80);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.03), wheelMat);
  rack.add(rail);
  for (let wi = 0; wi < 4; wi++) {
    const wh = 0.34 - wi * 0.05;
    const wrench = new THREE.Mesh(new THREE.BoxGeometry(0.042, wh, 0.02), steelMat);
    wrench.position.set(-0.21 + wi * 0.14, -wh * 0.5 + 0.02, 0.02);
    rack.add(wrench);
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 12, Math.PI * 1.4), steelMat);
    jaw.position.set(-0.21 + wi * 0.14, 0.04, 0.02);
    rack.add(jaw);
  }
  root.add(rack);

  // Stacked black rubber car tire with silver hubcap tucked in far back-right corner
  const tireGroup = new THREE.Group();
  tireGroup.position.set(1.22, 0.0, -1.24);
  for (const ty of [0.11, 0.32]) {
    const rubber = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.105, 12, 24), wheelMat);
    rubber.rotation.x = Math.PI / 2;
    rubber.position.y = ty;
    tireGroup.add(rubber);
  }
  const hubcap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 18), steelMat);
  hubcap.position.y = 0.39;
  tireGroup.add(hubcap);
  root.add(tireGroup);

  // Two compact blue steel jack stands on the floor framing the muffler below
  for (const sx of [-0.62, 0.62]) {
    const stand = new THREE.Group();
    stand.position.set(sx, 0.0, 0.02);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 0.24, 4), standBlueMat);
    base.rotation.y = Math.PI / 4;
    base.position.y = 0.12;
    stand.add(base);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.045), steelMat);
    post.position.y = 0.28;
    stand.add(post);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.07), steelMat);
    saddle.position.y = 0.34;
    stand.add(saddle);
    root.add(stand);
  }

  return { root };
}

/**
 * ENVIRONMENT 3: Sunny Outdoor Sidewalk & Construction Zone (Beat 6 — 130 dB Jackhammer Finale)
 * - Concrete sidewalk slabs (y = 0.0) + beveled curbstone + charcoal asphalt road with yellow dashes
 * - Pastel sunlit sky backdrop + stylized clouds + soft distant city building silhouettes
 * - Cel-shaded orange/white traffic cone & yellow/black construction sawhorse barrier
 */
export function createStreetConstructionEnv() {
  const root = new THREE.Group();

  const sidewalkTex = createConcreteSlabTexture({
    baseHex: '#DFD9CE',
    grid: 4,
    safetyStripe: false,
    repeatX: 2.6,
    repeatY: 1.6,
    seed: 707
  });

  const sidewalkMat = createToonMaterial('#FFFFFF', {
    map: sidewalkTex,
    shadowColor: '#C5BEB2',
    specStrength: 0.04,
    threshold: 0.16
  });
  const curbMat = createToonMaterial('#CBC4B8', { shadowColor: '#ACA599', specStrength: 0.04 });
  const asphaltMat = createToonMaterial('#6B7480', { shadowColor: '#545C66', specStrength: 0.04 });
  const yellowPaintMat = createToonMaterial('#F4C444', { shadowColor: '#D4A52E', specStrength: 0.06 });
  const coneOrangeMat = createToonMaterial('#FF6B2B', { shadowColor: '#D44D18', specStrength: 0.22 });
  const whiteMat = createToonMaterial('#F7F8FA', { shadowColor: '#DCE2E8', specStrength: 0.12 });
  const charcoalMat = createToonMaterial('#3B424B', { shadowColor: '#252A30', specStrength: 0.15 });
  const bldgMatA = createToonMaterial('#D9E5EC', { shadowColor: '#C2D1DC', specStrength: 0.0 });
  const bldgMatB = createToonMaterial('#E4DFD3', { shadowColor: '#CCC6B9', specStrength: 0.0 });
  const winBlueMat = createToonMaterial('#9FCBE6', { shadowColor: '#86B4D1', specStrength: 0.1 });

  // 1. Concrete sidewalk foreground (y = 0.0, z from -1.05 to +3.2)
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.18, 4.25), sidewalkMat);
  sidewalk.position.set(0, -0.09, 1.075);
  sidewalk.receiveShadow = true;
  root.add(sidewalk);

  // Beveled curbstone at back edge of sidewalk (z = -1.08)
  const curb = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.20, 0.16), curbMat);
  curb.position.set(0, -0.10, -1.08);
  root.add(curb);

  // 2. Asphalt street behind the curb (y = -0.14)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 5.2), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.14, -3.7);
  root.add(road);

  // Crisp dashed yellow road markings
  for (let i = -2; i <= 2; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.015, 0.11), yellowPaintMat);
    dash.position.set(i * 1.15, -0.13, -2.15);
    root.add(dash);
  }

  // 3. Distant pastel city skyline along the horizon (z = -4.2, clean & low-contrast)
  const buildings = [
    { x: -1.75, w: 1.05, h: 2.35, mat: bldgMatA },
    { x: -0.62, w: 0.95, h: 1.75, mat: bldgMatB },
    { x: 0.55, w: 1.12, h: 2.15, mat: bldgMatA },
    { x: 1.72, w: 1.00, h: 1.90, mat: bldgMatB }
  ];
  for (const b of buildings) {
    const bm = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, 0.45), b.mat);
    bm.position.set(b.x, b.h * 0.5 - 0.14, -4.35);
    root.add(bm);

    // Subtle soft window grid on distant buildings
    const cols = 3;
    const rows = Math.floor(b.h / 0.48);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.03), winBlueMat);
        wPane.userData.noInk = true;
        wPane.position.set(
          b.x - 0.24 + c * 0.24,
          0.32 + r * 0.42,
          -4.11
        );
        root.add(wPane);
      }
    }
  }

  // 4. Stylized cel-shaded puffy clouds high in the sky (clear of title safe band)
  const cloudPositions = [
    [-1.45, 2.75, -4.6, 0.55],
    [1.35, 2.95, -4.6, 0.62]
  ];
  for (const [cx, cy, cz, cs] of cloudPositions) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(cs);
    for (const [ox, oy, rad] of [[-0.42, 0, 0.34], [0, 0.14, 0.44], [0.46, 0.02, 0.32]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(rad, 14, 12), whiteMat);
      puff.position.set(ox, oy, 0);
      puff.scale.set(1.2, 0.85, 0.5);
      cg.add(puff);
    }
    root.add(cg);
  }

  // 5. Crisp Cel-Shaded Orange & White Traffic Cone (tucked cleanly at back-right of sidewalk)
  const coneGroup = new THREE.Group();
  coneGroup.position.set(0.84, 0.0, -0.68);
  const coneBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), coneOrangeMat);
  coneBase.position.y = 0.02;
  coneGroup.add(coneBase);
  const coneBody = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.125, 0.44, 16), coneOrangeMat);
  coneBody.position.y = 0.25;
  coneGroup.add(coneBody);
  const coneStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 0.11, 16), whiteMat);
  coneStripe.position.y = 0.28;
  coneGroup.add(coneStripe);
  root.add(coneGroup);

  // 6. Yellow/Black Striped Construction Barrier (tucked cleanly at back-left of sidewalk)
  const barrier = new THREE.Group();
  barrier.position.set(-0.98, 0.0, -0.78);
  barrier.rotation.y = 0.22;
  for (const lx of [-0.30, 0.30]) {
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.045), charcoalMat);
    legA.position.set(lx, 0.25, 0.06);
    legA.rotation.x = -0.18;
    barrier.add(legA);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.045), charcoalMat);
    legB.position.set(lx, 0.25, -0.06);
    legB.rotation.x = 0.18;
    barrier.add(legB);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.045), yellowPaintMat);
  board.position.y = 0.42;
  barrier.add(board);
  for (let s = -1; s <= 1; s++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.165, 0.052), charcoalMat);
    stripe.position.set(s * 0.22, 0.42, 0);
    stripe.rotation.z = -0.35;
    barrier.add(stripe);
  }
  // Amber warning beacon lamp on top of sawhorse barrier
  const beaconBase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.06), charcoalMat);
  beaconBase.position.set(0.24, 0.525, 0);
  barrier.add(beaconBase);
  const beaconLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14),
    createToonMaterial('#FF9F1C', { shadowColor: '#D97B0E', specStrength: 0.45 })
  );
  beaconLens.rotation.x = Math.PI / 2;
  beaconLens.position.set(0.24, 0.585, 0);
  barrier.add(beaconLens);
  root.add(barrier);

  // Radial cracked concrete fracture lines right under the jackhammer chisel tip!
  const crackCanvas = document.createElement('canvas');
  crackCanvas.width = 256;
  crackCanvas.height = 256;
  const cCtx = crackCanvas.getContext('2d');
  cCtx.strokeStyle = '#33302B';
  cCtx.lineWidth = 4.5;
  cCtx.lineCap = 'round';
  const rays = [
    [[128, 128], [96, 104], [58, 92], [32, 68]],
    [[128, 128], [164, 108], [202, 86], [228, 96]],
    [[128, 128], [150, 158], [188, 194], [218, 212]],
    [[128, 128], [98, 156], [68, 188], [44, 208]],
    [[128, 128], [126, 82], [116, 42]],
    [[128, 128], [134, 174], [148, 224]]
  ];
  for (const ray of rays) {
    cCtx.beginPath();
    cCtx.moveTo(ray[0][0], ray[0][1]);
    for (let i = 1; i < ray.length; i++) cCtx.lineTo(ray[i][0], ray[i][1]);
    cCtx.stroke();
  }
  const crackTex = new THREE.CanvasTexture(crackCanvas);
  const crackDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.62),
    new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false })
  );
  crackDecal.rotation.x = -Math.PI / 2;
  crackDecal.position.set(-0.36, 0.006, 0.02);
  crackDecal.userData.noInk = true;
  root.add(crackDecal);

  // Lush cel-shaded street shrub peeking behind the sidewalk curb on far left
  const shrubMat = createToonMaterial('#69A85F', { shadowColor: '#4B8242', specStrength: 0.08 });
  const shrubGroup = new THREE.Group();
  shrubGroup.position.set(-1.32, 0.05, -1.45);
  for (const [sx, sy, sr] of [[0, 0.24, 0.28], [-0.22, 0.16, 0.22], [0.22, 0.18, 0.21]]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(sr, 12, 10), shrubMat);
    leaf.position.set(sx, sy, 0);
    shrubGroup.add(leaf);
  }
  root.add(shrubGroup);

  // Sleek slate-steel streetlamp post rising on far right behind curb
  const poleGroup = new THREE.Group();
  poleGroup.position.set(1.24, -0.05, -1.28);
  const poleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.28, 12), charcoalMat);
  poleBase.position.y = 0.14;
  poleGroup.add(poleBase);
  const poleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 2.65, 12), charcoalMat);
  poleShaft.position.y = 1.48;
  poleGroup.add(poleShaft);
  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.042, 0.042), charcoalMat);
  lampArm.position.set(-0.18, 2.78, 0);
  poleGroup.add(lampArm);
  const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.12), whiteMat);
  lampHead.position.set(-0.34, 2.74, 0);
  poleGroup.add(lampHead);
  root.add(poleGroup);

  return { root };
}
