import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ComicInkPass } from './ComicInkPass.js';

export class CoreEngine {
  constructor(container, options = {}) {
    this.container = container;
    this.width = options.width || 1080;
    this.height = options.height || 1920;
    this.fps = options.fps || 24;
    this.durationSec = options.durationSec || 12;
    this.totalFrames = Math.round(this.fps * this.durationSec);
    this.currentFrame = 0;
    this.playing = true;
    this.debugJoints = false;
    this.rigs = [];
    this.onUpdate = null;
    this.useComicInk = options.comicInk !== undefined ? options.comicInk : true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(options.bgColor || '#C8B8DB');

    this.camera = new THREE.PerspectiveCamera(42, this.width / this.height, 0.1, 100);
    this.camera.position.set(0, 2.3, 6.4);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.container.appendChild(this.renderer.domElement);

    this.inkPass = new ComicInkPass(this.renderer, this.width, this.height, options.inkOptions || {});

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 1.15, 0);

    this._setupLights();
    this._bindResize();
    this._exposeAutomationHook();
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#B7A9D4', 0.95);
    hemi.position.set(0, 10, 0);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFFDF7', 1.35);
    key.position.set(4.5, 8.5, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 28;
    const d = 7;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#B8E8E6', 0.55);
    rim.position.set(-4.5, 4.0, -5.0);
    this.scene.add(rim);
  }

  _bindResize() {
    const resize = () => {
      const rect = this.container.getBoundingClientRect();
      const targetAspect = this.width / this.height;
      let w = rect.width || window.innerWidth;
      let h = rect.height || window.innerHeight;
      if (w / h > targetAspect) {
        w = h * targetAspect;
      } else {
        h = w / targetAspect;
      }
      this.renderer.setSize(Math.floor(w), Math.floor(h), false);
      const dpr = this.renderer.getPixelRatio();
      this.inkPass.setSize(Math.floor(w * dpr), Math.floor(h * dpr));
      this.camera.aspect = targetAspect;
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', resize);
    resize();
  }

  setExactExportSize() {
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.width, this.height, false);
    this.inkPass.setSize(this.width, this.height);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  renderFrame() {
    if (this.useComicInk) {
      this.inkPass.render(this.scene, this.camera);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  projectToScreen(worldVec3) {
    const v = worldVec3.clone().project(this.camera);
    return {
      xPct: (v.x * 0.5 + 0.5) * 100,
      yPct: (-v.y * 0.5 + 0.5) * 100
    };
  }

  registerRig(rig) {
    this.rigs.push(rig);
    this.scene.add(rig.root);
    return rig;
  }

  setDebugJoints(enabled) {
    this.debugJoints = enabled;
    for (const rig of this.rigs) {
      rig.setDebug(enabled);
    }
  }

  seekFrame(frame) {
    const clamped = ((frame % this.totalFrames) + this.totalFrames) % this.totalFrames;
    this.currentFrame = clamped;
    const t = clamped / this.fps;
    if (this.onUpdate) {
      this.onUpdate(t, clamped, this);
    }
    this.renderFrame();
    return t;
  }

  startLoop(onTick) {
    let lastMs = performance.now();
    const frameMs = 1000 / this.fps;
    const tick = (now) => {
      requestAnimationFrame(tick);
      if (this.playing && now - lastMs >= frameMs) {
        lastMs = now;
        this.currentFrame = (this.currentFrame + 1) % this.totalFrames;
        const t = this.seekFrame(this.currentFrame);
        if (onTick) onTick(this.currentFrame, t);
      } else {
        this.controls.update();
        this.renderFrame();
      }
    };
    requestAnimationFrame(tick);
  }

  _exposeAutomationHook() {
    window.__ENGINE__ = {
      getMeta: () => ({
        width: this.width,
        height: this.height,
        fps: this.fps,
        durationSec: this.durationSec,
        totalFrames: this.totalFrames
      }),
      seekFrame: (f) => {
        this.playing = false;
        return this.seekFrame(f);
      },
      prepareExport: () => {
        this.playing = false;
        this.setExactExportSize();
      },
      setCameraPreset: (pos, target) => {
        this.camera.position.set(...pos);
        this.controls.target.set(...target);
        this.camera.lookAt(...target);
        this.renderFrame();
      },
      setDebugJoints: (flag) => {
        this.setDebugJoints(flag);
        this.seekFrame(this.currentFrame);
      }
    };
  }
}
