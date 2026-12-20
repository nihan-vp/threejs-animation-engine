#!/usr/bin/env python3
"""
Resumable Parallel Playwright Frame Renderer + FFmpeg H.264 MP4 Exporter
"""
import argparse
import http.server
import multiprocessing as mp
import os
import shutil
import socketserver
import subprocess
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

SKILL_DIR = Path(__file__).resolve().parent.parent
ENGINE_DIR = SKILL_DIR / "engine"
# three.js lookup order: $THREE_ROOT, repo-root node_modules (run `npm install` at the repo root)
THREE_ROOT = Path(os.environ.get("THREE_ROOT", str(SKILL_DIR / "node_modules")))


class EngineHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        clean = path.split("?", 1)[0]
        if clean.startswith("/node_modules/"):
            rel = clean[len("/node_modules/"):]
            return str(THREE_ROOT / rel)
        if clean == "/":
            clean = "/index.html"
        return str(ENGINE_DIR / clean.lstrip("/"))

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, format, *args):
        pass


def start_server():
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), EngineHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def worker_render(args):
    worker_id, port, episode, frame_list, out_dir, width, height = args
    t0 = time.time()
    count = len(frame_list)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--no-sandbox",
            ],
        )
        page = browser.new_page(viewport={"width": width, "height": height})
        url = f"http://127.0.0.1:{port}/index.html?episode={episode}"
        page.goto(url, wait_until="networkidle")
        page.evaluate(
            """async ([w, h]) => {
                await window.__READY__;
                window.__ENGINE__.prepareExport();
                const wrap = document.getElementById('viewport-wrap');
                wrap.style.width = w + 'px';
                wrap.style.height = h + 'px';
            }""",
            [width, height],
        )

        for idx, f in enumerate(frame_list):
            page.evaluate("(frame) => window.__ENGINE__.seekFrame(frame)", f)
            out_path = os.path.join(out_dir, f"frame_{f:05d}.jpg")
            page.screenshot(path=out_path, type="jpeg", quality=94)
            if (idx + 1) % 100 == 0 or (idx + 1) == count:
                dt = time.time() - t0
                fps_rate = (idx + 1) / max(dt, 0.01)
                print(
                    f"[Worker {worker_id}] {idx+1}/{count} frames ({fps_rate:.1f} f/s)",
                    flush=True,
                )

        browser.close()
    return count


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", required=True)
    parser.add_argument("--audio", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--duration", type=float, default=77.6)
    parser.add_argument("--width", type=int, default=1080)
    parser.add_argument("--height", type=int, default=1920)
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--frame-dir", default=None, help="default: /tmp/<episode>_frames")
    args = parser.parse_args()

    total_frames = int(round(args.duration * args.fps))
    frame_dir = Path(args.frame_dir or f"/tmp/{args.episode}_frames")
    if not args.resume and frame_dir.exists():
        shutil.rmtree(frame_dir)
    frame_dir.mkdir(parents=True, exist_ok=True)

    todo = [
        f for f in range(total_frames)
        if not ((frame_dir / f"frame_{f:05d}.jpg").exists() and (frame_dir / f"frame_{f:05d}.jpg").stat().st_size > 1000)
    ]
    print(f"Total frames: {total_frames} | Already done: {total_frames - len(todo)} | Remaining: {len(todo)}", flush=True)

    if todo:
        httpd, port = start_server()
        t_start = time.time()
        chunks = []
        per = (len(todo) + args.workers - 1) // args.workers
        for w in range(args.workers):
            sub = todo[w * per : (w + 1) * per]
            if sub:
                chunks.append((w + 1, port, args.episode, sub, str(frame_dir), args.width, args.height))

        with mp.Pool(processes=len(chunks)) as pool:
            pool.map(worker_render, chunks)

        httpd.shutdown()
        render_sec = time.time() - t_start
        print(f"Rendered {len(todo)} remaining frames in {render_sec:.1f}s ({len(todo)/max(render_sec,0.1):.1f} f/s)", flush=True)

    missing = [f for f in range(total_frames) if not (frame_dir / f"frame_{f:05d}.jpg").exists()]
    if missing:
        raise RuntimeError(f"Missing {len(missing)} frames! First missing: {missing[:5]}")

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-framerate", str(args.fps),
        "-i", str(frame_dir / "frame_%05d.jpg"),
        "-i", args.audio,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-shortest",
        args.out,
    ]
    subprocess.run(ffmpeg_cmd, check=True)
    print(f"SUCCESS: Exported final MP4 -> {args.out}", flush=True)


if __name__ == "__main__":
    main()
