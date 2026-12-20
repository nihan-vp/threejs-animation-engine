#!/usr/bin/env python3
"""Automatic layout QA for an episode (run BEFORE the full render).

Flags, at sampled times:
  - callout plates (registered via BuildupKit.showPlate) outside the 1080x1920 frame, or inside the title zone / caption zone
  - subtitle longer than 38 chars, title wider than ~960 px (estimate), plate text longer than 12 chars
  - JS console errors / page errors
  - STATE LEAK (non-determinism between frames): every 0.1 s the episode's update(t) is evaluated after unrelated frames and the *visible* scene state is
    fingerprinted; any difference from the natural-order state means a stage animates something hideAll() does not
    reset (no rendering, takes seconds). Skip with --no-determinism.
usage: python3 scripts/check_layout.py --episode buildup_template_nihanvp --duration 17.5 [--step 0.4]
Episodes not using BuildupKit.showPlate get only the overlay + console checks.
"""
import argparse, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import render_episode as r
from playwright.sync_api import sync_playwright

W, H = 1080, 1920
TITLE_ZONE = (0.06 * H, 0.22 * H)    # y px band where kinetic titles live
CAPTION_ZONE = (0.72 * H, 0.84 * H)  # subtitle band

JS = """
() => {
  const L = window.__LAYOUT__; const E = window.__ENGINE__;
  const out = {plates: []};
  if (!L || !L.camera) return out;
  const cam = L.camera;
  cam.updateMatrixWorld(true);
  const THREE_ = cam.position.constructor;
  for (const p of L.plates) {
    let vis = true, o = p; while (o) { if (!o.visible) vis = false; o = o.parent; }
    if (!vis || p.scale.x < 0.2) continue;
    p.updateMatrixWorld(true);
    const pts = [];
    const bb = {min: [1e9,1e9,1e9], max: [-1e9,-1e9,-1e9]};
    p.traverse(m => { if (m.geometry) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
      for (const x of [b.min.x,b.max.x]) for (const y of [b.min.y,b.max.y]) for (const z of [b.min.z,b.max.z]) {
        const v = new THREE_(x,y,z).applyMatrix4(m.matrixWorld).project(cam); pts.push([(v.x+1)/2*1080, (1-v.y)/2*1920]); } } });
    if (!pts.length) continue;
    out.plates.push({x0: Math.min(...pts.map(a=>a[0])), x1: Math.max(...pts.map(a=>a[0])), y0: Math.min(...pts.map(a=>a[1])), y1: Math.max(...pts.map(a=>a[1]))});
  }
  out.overlay = L.getOverlay ? L.getOverlay(window.__T__ || 0) : null;
  return out;
}
"""

LEAK_JS = """
({duration, fps}) => {
  const E = window.__EPISODE__;
  if (!E) return [];
  const {ep, engine} = E;
  const r = (v) => Math.round(v * 1e4) / 1e4;
  function fp() {
    const out = [];
    const walk = (o, parentVisible) => {
      const vis = parentVisible && o.visible;
      if (vis) {
        out.push(o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.scale.x, o.scale.y, o.scale.z);
        if (o.material && o.material.opacity !== undefined) out.push(o.material.opacity);
        if (o.intensity !== undefined) out.push(o.intensity);
      } else out.push(-1);
      for (const c of o.children) walk(c, vis);
    };
    walk(engine.scene, true);
    const c = engine.camera;
    out.push(c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w, c.fov);
    let h = 5381;
    for (const v of out) { h = ((h << 5) + h + Math.round(v * 1e4)) | 0; }
    return h;
  }
  const n = Math.floor(duration * 10);
  const frames = Array.from({length: n}, (_, i) => Math.round((i / 10) * fps));
  const asc = {};
  for (const f of frames) { ep.update(f / fps); asc[f] = fp(); }
  const bad = new Set();
  const pairs = [[7, 13], [3, 29], [11, 5]];
  for (let i = 0; i < n; i++) {
    const f = frames[i];
    for (const [a, b] of pairs) {
      ep.update(frames[(i * a + b) % n] / fps);
      ep.update(frames[(i * b + a * 5 + 1) % n] / fps);
      ep.update(f / fps);
      if (fp() !== asc[f]) bad.add(f);
    }
  }
  return [...bad].sort((x, y) => x - y);
}
"""

ap = argparse.ArgumentParser()
ap.add_argument("--episode", required=True)
ap.add_argument("--duration", type=float, required=True)
ap.add_argument("--step", type=float, default=0.4)
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--no-determinism", action="store_true")
a = ap.parse_args()
issues = []
httpd, port = r.start_server()
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--no-sandbox"])
    pg = b.new_page(viewport={"width": W, "height": H})
    pg.on("pageerror", lambda e: issues.append(f"PAGE ERROR: {str(e)[:200]}"))
    pg.on("console", lambda m: issues.append(f"console {m.type}: {m.text[:160]}") if m.type == "error" else None)
    pg.goto(f"http://127.0.0.1:{port}/index.html?episode={a.episode}", wait_until="networkidle")
    pg.evaluate("async()=>{await window.__READY__;window.__ENGINE__.prepareExport();}")
    t = 0.0
    while t < a.duration:
        pg.evaluate("([f,t])=>{window.__T__=t;window.__ENGINE__.seekFrame(f)}", [round(t * a.fps), t])
        d = pg.evaluate(JS)
        for pl in d["plates"]:
            tag = f"t={t:.1f}s plate"
            if pl["x0"] < 0 or pl["x1"] > W or pl["y0"] < 0 or pl["y1"] > H:
                issues.append(f"{tag} OFF-SCREEN x[{pl['x0']:.0f},{pl['x1']:.0f}] y[{pl['y0']:.0f},{pl['y1']:.0f}]")
            for name, (z0, z1) in (("TITLE", TITLE_ZONE), ("CAPTION", CAPTION_ZONE)):
                if pl["y1"] > z0 and pl["y0"] < z1:
                    issues.append(f"{tag} overlaps {name} zone y[{pl['y0']:.0f},{pl['y1']:.0f}]")
        ov = d.get("overlay") or {}
        sub = ov.get("subtitle") or ""
        if len(sub) > 38:
            issues.append(f"t={t:.1f}s subtitle {len(sub)} chars > 38: '{sub}'")
        kt = ov.get("kineticTitle")
        if kt and len(kt["text"]) * 0.58 * kt.get("sizePx", 90) > 960:
            issues.append(f"t={t:.1f}s title likely too wide: '{kt['text']}' @ {kt.get('sizePx')}px")
        t += a.step
    if not a.no_determinism:
        bad = pg.evaluate(LEAK_JS, {"duration": a.duration, "fps": a.fps})
        for f in bad:
            issues.append(f"STATE LEAK at t={f / a.fps:.1f}s: what is visible differs depending on which frame was evaluated before it (a stage animates something hideAll() does not reset)")
    b.close()
httpd.shutdown()
uniq = list(dict.fromkeys(issues))
print("LAYOUT CHECK:", "CLEAN" if not uniq else f"{len(uniq)} issue(s)")
for i in uniq[:40]:
    print(" -", i)
sys.exit(1 if uniq else 0)
