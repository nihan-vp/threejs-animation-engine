#!/usr/bin/env python3
"""Gate 1/2 QA: render key frames at native 1080x1920 and tile them into one contact sheet.

usage: python3 scripts/qa_sheet.py --episode thermos_nihanvp --times 1.0,2.8,5.0 [--cols 5] [--out /tmp/qa_sheet.jpg]
Prints console warnings/errors from the page (shader/import failures show up here).
"""
import argparse, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import render_episode as r
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--episode", required=True)
ap.add_argument("--times", required=True, help="comma-separated seconds")
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--cols", type=int, default=5)
ap.add_argument("--out", default="/tmp/qa_sheet.jpg")
a = ap.parse_args()
times = [float(x) for x in a.times.split(",")]
httpd, port = r.start_server()
paths = []
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--no-sandbox"])
    pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.on("console", lambda m: print("console:", m.text[:200]) if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: print("PAGE ERROR:", str(e)[:400]))
    pg.goto(f"http://127.0.0.1:{port}/index.html?episode={a.episode}", wait_until="networkidle")
    pg.evaluate("async()=>{await window.__READY__;window.__ENGINE__.prepareExport();}")
    for i, t in enumerate(times):
        pg.evaluate("f=>window.__ENGINE__.seekFrame(f)", round(t * a.fps))
        f = f"/tmp/_qa_{i:02d}.jpg"
        pg.screenshot(path=f, type="jpeg", quality=90)
        paths.append(f)
    b.close()
httpd.shutdown()
rows = (len(paths) + a.cols - 1) // a.cols
subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "1", "-i", "/tmp/_qa_%02d.jpg", "-vf", f"scale=300:-1,tile={a.cols}x{rows}", "-frames:v", "1", a.out], check=True)
print("wrote", a.out)
