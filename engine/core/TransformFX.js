import * as THREE from 'three';

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/**
 * TransformFX — Deterministic cartoon animation transformations & physics.
 * Every function is a pure function of clock `t` so parallel workers render identically.
 */

/** Volume-preserving Disney squash & stretch (amount > 0 stretches tall, < 0 squashes flat). */
export function squashStretch(obj, amount = 0, baseScale = 1) {
  const sy = Math.max(0.25, 1 + amount);
  const sxz = 1 / Math.sqrt(sy);
  obj.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);
}

/** Elastic comic pop-in with overshoot (hides object before tStart). */
export function popIn(obj, t, tStart, duration = 0.35, targetScale = 1) {
  const dt = t - tStart;
  if (dt < 0) {
    obj.visible = false;
    obj.scale.setScalar(0.0001);
    return false;
  }
  obj.visible = true;
  const p = clamp01(dt / Math.max(1e-4, duration));
  // Back-out elastic overshoot curve
  const c1 = 2.4;
  const c3 = c1 + 1;
  const s = p >= 1 ? 1 : 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  obj.scale.setScalar(Math.max(0.0001, s * targetScale));
  return true;
}

/** Snappy comic pop-out shrink (hides object once finished). */
export function popOut(obj, t, tStart, duration = 0.25, baseScale = 1) {
  const dt = t - tStart;
  if (dt <= 0) return true;
  const p = clamp01(dt / Math.max(1e-4, duration));
  if (p >= 1) {
    obj.visible = false;
    obj.scale.setScalar(0.0001);
    return false;
  }
  const s = (1 - p * p) * (1 + Math.sin(p * Math.PI) * 0.2);
  obj.scale.setScalar(Math.max(0.0001, s * baseScale));
  return true;
}

/** Elastic scale transformation (e.g. shrink to tiny or grow to giant!). */
export function scaleMorph(obj, fromScale, toScale, t, t0, t1) {
  const p = clamp01((t - t0) / Math.max(1e-4, t1 - t0));
  const eased = p >= 1 ? 1 : 1 - Math.pow(2, -9 * p) * Math.cos(p * Math.PI * 3.0);
  const s = fromScale + (toScale - fromScale) * eased;
  obj.scale.setScalar(Math.max(0.0001, s));
}

/**
 * Parabolic throw trajectory with spin and damped landing bounce.
 */
export function throwArc(obj, fromPos, toPos, arcHeight, t, t0, t1, spinTurns = 2) {
  const dur = Math.max(1e-4, t1 - t0);
  const dt = t - t0;
  if (dt < 0) {
    obj.position.set(...fromPos);
    return;
  }
  if (dt <= dur) {
    const p = dt / dur;
    const x = fromPos[0] + (toPos[0] - fromPos[0]) * p;
    const z = fromPos[2] + (toPos[2] - fromPos[2]) * p;
    const baseY = fromPos[1] + (toPos[1] - fromPos[1]) * p;
    const arc = 4 * arcHeight * p * (1 - p);
    obj.position.set(x, baseY + arc, z);
    obj.rotation.x = p * Math.PI * 2 * spinTurns;
    obj.rotation.z = p * Math.PI * spinTurns * 0.6;
  } else {
    // Damped landing bounce for 0.35s after landing
    const post = dt - dur;
    const bounce = post < 0.35 ? Math.abs(Math.sin(post * Math.PI * 6)) * arcHeight * 0.18 * (1 - post / 0.35) : 0;
    obj.position.set(toPos[0], toPos[1] + bounce, toPos[2]);
    obj.rotation.x = Math.PI * 2 * spinTurns;
    obj.rotation.z = Math.PI * spinTurns * 0.6;
  }
}

/** Analytical damped spring impulse (returns scalar displacement for recoil/bob/wobble). */
export function springImpulse(t, tStart, amplitude = 1, freq = 14, damping = 5.5) {
  const dt = t - tStart;
  if (dt < 0) return 0;
  return amplitude * Math.exp(-damping * dt) * Math.sin(freq * dt);
}

/**
 * Deterministic waypoint locomotion for MixamoComicActor.
 * waypoints: [{ t: 0, x: -1, z: 0 }, { t: 2.5, x: 1, z: 0.4, action: 'walk' }]
 */
export function walkPath(actor, waypoints, t) {
  if (!actor || !waypoints || waypoints.length === 0) return;
  if (t <= waypoints[0].t) {
    actor.group.position.x = waypoints[0].x;
    actor.group.position.z = waypoints[0].z;
    actor.animate('idle', t);
    return;
  }
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (t >= a.t && t <= b.t) {
      const p = clamp01((t - a.t) / Math.max(1e-4, b.t - a.t));
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      actor.group.position.x = a.x + dx * p;
      actor.group.position.z = a.z + dz * p;
      if (dist > 0.02) {
        actor.group.rotation.y = Math.atan2(dx, dz);
        actor.animate(b.action || 'walk', t, b.speed || 1.0);
      } else {
        actor.animate('idle', t);
      }
      return;
    }
  }
  const last = waypoints[waypoints.length - 1];
  actor.group.position.x = last.x;
  actor.group.position.z = last.z;
  actor.animate('idle', t);
}
