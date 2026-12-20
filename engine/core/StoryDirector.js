import { SEMANTIC_POSES, blendPoses } from '../rigs/MixamoComicActor.js';

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/**
 * StoryDirector — Ultra-clean declarative beat sequencer for AI-authored 3D Shorts.
 *
 * Each beat:
 * {
 *   start: 0.0,
 *   end: 2.0,
 *   pose: 'wave',            // OR action: 'walk'
 *   expression: 'happy',     // 'neutral' | 'happy' | 'angry' | 'shocked' | 'sad' | 'smug'
 *   camera: 'medium',        // CameraDirector preset name or custom function(cam, t, localT)
 *   caption: 'hello',        // 1-word stroked caption (or array of timed words)
 *   mood: 'daylight',        // Optional setSceneMood trigger
 *   speedLines: 0,           // Optional manga speed lines intensity (0..1)
 *   shake: 0,                // Optional impact shake intensity at beat start
 *   sfx: 'whoosh'            // Optional SFX event emitted to window.__SFX_EVENTS__
 * }
 */
export class StoryDirector {
  constructor(beats = [], opts = {}) {
    this.beats = beats;
    this.blendSec = opts.blendSec ?? 0.22;
    this.sfxEvents = beats
      .filter((b) => b.sfx)
      .map((b) => ({ t: b.start, sfx: b.sfx }));
    if (typeof window !== 'undefined') {
      window.__SFX_EVENTS__ = this.sfxEvents;
    }
  }

  getBeatIndex(t) {
    for (let i = 0; i < this.beats.length; i++) {
      if (t >= this.beats[i].start && t < this.beats[i].end) return i;
    }
    return Math.max(0, this.beats.length - 1);
  }

  update(t, { engine, cam, hero, screenFX, setMoodFn } = {}) {
    if (!this.beats.length) return { word: '', labels: [] };
    const idx = this.getBeatIndex(t);
    const beat = this.beats[idx];
    const prev = idx > 0 ? this.beats[idx - 1] : null;
    const localT = Math.max(0, t - beat.start);

    // 1. Actor Pose / Action with automatic smooth crossfade between pose beats
    if (hero) {
      if (beat.action) {
        hero.animate(beat.action, t, beat.speed ?? 1.0);
      } else if (beat.pose) {
        const targetPose = typeof beat.pose === 'string'
          ? (SEMANTIC_POSES[beat.pose] || SEMANTIC_POSES.idle)
          : beat.pose;
        if (prev && prev.pose && !prev.action && localT < this.blendSec) {
          const prevPose = typeof prev.pose === 'string'
            ? (SEMANTIC_POSES[prev.pose] || SEMANTIC_POSES.idle)
            : prev.pose;
          const alpha = clamp01(localT / this.blendSec);
          hero.setPose(blendPoses(prevPose, targetPose, alpha));
        } else {
          hero.setPose(targetPose);
        }
      }

      // Auto-blink every 3.4s + beat facial expression
      const blinkCycle = t % 3.4;
      const autoBlink = blinkCycle > 3.24 ? Math.sin(((blinkCycle - 3.24) / 0.16) * Math.PI) : 0;
      const talkMouth = beat.talk ? (0.35 + Math.abs(Math.sin(t * 14.0)) * 0.65) : (beat.mouth ?? 0);
      if (typeof hero.setExpression === 'function') {
        hero.setExpression(beat.expression || 'neutral', { blink: autoBlink, mouth: talkMouth });
      }
    }

    // 2. Camera choreography + optional beat-start impact shake
    if (cam && beat.camera) {
      if (typeof beat.camera === 'function') {
        beat.camera(cam, t, localT);
      } else if (typeof beat.camera === 'string') {
        cam.cut(beat.camera, hero);
      }
      if (beat.shake) cam.applyShake(t, beat.start, beat.shake, beat.shakeDuration ?? 0.4);
      if (beat.breathe) cam.applyBreathe(t, beat.breathe);
    }

    // 3. Mood & Manga Screen FX
    if (beat.mood && setMoodFn && engine) setMoodFn(engine, beat.mood);
    if (screenFX) {
      screenFX.update({
        speedLines: beat.speedLines || 0,
        impactFlash: Boolean(beat.impactFlash && localT < 0.09),
        t
      });
    }

    // 4. Word-by-word caption
    let word = '';
    if (Array.isArray(beat.caption)) {
      const dur = Math.max(0.01, beat.end - beat.start);
      const wi = Math.min(beat.caption.length - 1, Math.floor((localT / dur) * beat.caption.length));
      word = beat.caption[wi] || '';
    } else {
      word = beat.caption || '';
    }
    return { word, labels: beat.labels ? beat.labels(engine, hero, t) : [] };
  }
}
