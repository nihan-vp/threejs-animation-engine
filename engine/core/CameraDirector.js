import * as THREE from 'three';

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/**
 * CameraDirector v2 — Deterministic 9:16 cinematography engine.
 * Supports smooth glides, orbits, 1-line shot presets (cut), actor tracking (follow),
 * damped impact shakes, handheld breathing, whip-pans, and Vertigo dolly-zooms.
 */
export class CameraDirector {
  constructor(camera, controls = null) {
    this.camera = camera;
    this.controls = controls;
    this.baseFov = camera.fov || 38;
    this._tmpPos = new THREE.Vector3();
    this._tmpTarget = new THREE.Vector3();
    this._vA = new THREE.Vector3();
    this._vB = new THREE.Vector3();
  }

  easeInOutCubic(x) {
    const t = clamp01(x);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  easeOutCubic(x) {
    return 1 - Math.pow(1 - clamp01(x), 3);
  }

  _apply(pos, target, fov = this.baseFov) {
    this.camera.position.copy(pos);
    if (this.controls) this.controls.target.copy(target);
    this.camera.lookAt(target);
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }

  /** Instant cut to explicit position & target. */
  set(pos, target, fov = this.baseFov) {
    this._tmpPos.set(...pos);
    this._tmpTarget.set(...target);
    this._apply(this._tmpPos, this._tmpTarget, fov);
  }

  /** Smooth cubic-eased glide between two shots. */
  glide(fromPos, toPos, fromTarget, toTarget, progress, fov = this.baseFov) {
    const p = this.easeInOutCubic(progress);
    this._tmpPos.set(...fromPos).lerp(this._vA.set(...toPos), p);
    this._tmpTarget.set(...fromTarget).lerp(this._vB.set(...toTarget), p);
    this._apply(this._tmpPos, this._tmpTarget, fov);
  }

  /** Fast cubic-out whip-pan transition between two shots (typically 0.18s-0.25s). */
  whipPan(t, t0, t1, fromPos, fromTarget, toPos, toTarget) {
    const p = this.easeOutCubic((t - t0) / Math.max(1e-4, t1 - t0));
    this._tmpPos.set(...fromPos).lerp(this._vA.set(...toPos), p);
    this._tmpTarget.set(...fromTarget).lerp(this._vB.set(...toTarget), p);
    this._apply(this._tmpPos, this._tmpTarget, this.baseFov);
  }

  /** Smooth circular orbit around a world center. */
  orbit(center, radius, height, startAngle, endAngle, progress) {
    const p = this.easeInOutCubic(progress);
    const angle = startAngle + (endAngle - startAngle) * p;
    this._tmpPos.set(
      center[0] + Math.sin(angle) * radius,
      center[1] + height,
      center[2] + Math.cos(angle) * radius
    );
    this._tmpTarget.set(...center);
    this._apply(this._tmpPos, this._tmpTarget, this.baseFov);
  }

  /**
   * 1-line semantic camera shot presets anchored to an actor (MixamoComicActor or Object3D).
   * Presets: 'wide' | 'medium' | 'closeup' | 'lowAngle' | 'highAngle' | 'overShoulder'
   */
  cut(preset, actorOrObj, opts = {}) {
    const obj = actorOrObj?.group || actorOrObj;
    const base = new THREE.Vector3();
    if (obj) obj.getWorldPosition(base);
    const h = actorOrObj?.height || 1.72;
    const side = opts.side ?? 1;

    const presets = {
      wide:         { pos: [base.x + 0.15 * side, base.y + h * 0.92, base.z + 4.8],  target: [base.x, base.y + h * 0.55, base.z], fov: 38 },
      medium:       { pos: [base.x + 0.40 * side, base.y + h * 0.72, base.z + 3.0],  target: [base.x, base.y + h * 0.58, base.z], fov: 38 },
      closeup:      { pos: [base.x + 0.22 * side, base.y + h * 0.88, base.z + 1.45], target: [base.x, base.y + h * 0.84, base.z], fov: 36 },
      lowAngle:     { pos: [base.x + 0.55 * side, base.y + h * 0.28, base.z + 2.45], target: [base.x, base.y + h * 0.72, base.z], fov: 44 },
      highAngle:    { pos: [base.x + 0.35 * side, base.y + h * 1.65, base.z + 3.2],  target: [base.x, base.y + h * 0.55, base.z], fov: 38 },
      overShoulder: { pos: [base.x - 0.55 * side, base.y + h * 0.90, base.z - 1.15], target: [base.x + 0.2 * side, base.y + h * 0.72, base.z + 1.8], fov: 40 }
    };
    const cfg = presets[preset] || presets.medium;
    this.set(cfg.pos, cfg.target, opts.fov ?? cfg.fov);
  }

  /** Follow a moving actor/object smoothly in world space. */
  follow(actorOrObj, offset = [0.5, 1.35, 3.2], lookOffset = [0, 1.05, 0]) {
    const obj = actorOrObj?.group || actorOrObj;
    const base = new THREE.Vector3();
    if (obj) obj.getWorldPosition(base);
    this._tmpPos.set(base.x + offset[0], base.y + offset[1], base.z + offset[2]);
    this._tmpTarget.set(base.x + lookOffset[0], base.y + lookOffset[1], base.z + lookOffset[2]);
    this._apply(this._tmpPos, this._tmpTarget, this.baseFov);
  }

  /** Vertigo dolly-zoom (changes FOV while counter-shifting distance to keep subject size locked). */
  dollyZoom(target, baseDist, t, t0, t1, fovStart = 36, fovEnd = 58) {
    const p = this.easeOutCubic((t - t0) / Math.max(1e-4, t1 - t0));
    const fov = fovStart + (fovEnd - fovStart) * p;
    const scale = Math.tan((fovStart * Math.PI) / 360) / Math.tan((fov * Math.PI) / 360);
    const dist = baseDist * scale;
    this._tmpTarget.set(...target);
    this._tmpPos.set(target[0], target[1] + 0.08, target[2] + dist);
    this._apply(this._tmpPos, this._tmpTarget, fov);
  }

  /**
   * Deterministic damped camera impact shake (add AFTER cut/glide/follow).
   * Zero randomness -> 100% identical across parallel render workers.
   */
  applyShake(t, tStart, intensity = 0.08, duration = 0.45) {
    const dt = t - tStart;
    if (dt < 0 || dt > duration) return;
    const decay = Math.pow(1 - dt / duration, 2);
    const dx = Math.sin(dt * 68.0) * intensity * decay;
    const dy = Math.cos(dt * 53.0) * intensity * 0.85 * decay;
    this.camera.position.x += dx;
    this.camera.position.y += dy;
    this.camera.lookAt(this.controls ? this.controls.target : this._tmpTarget);
  }

  /** Subtle handheld micro-breathing (add AFTER cut/follow on calm dialogue shots). */
  applyBreathe(t, amp = 0.015) {
    this.camera.position.x += Math.sin(t * 1.4) * amp;
    this.camera.position.y += Math.cos(t * 1.9) * amp * 0.65;
    this.camera.lookAt(this.controls ? this.controls.target : this._tmpTarget);
  }
}
