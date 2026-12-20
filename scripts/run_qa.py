#!/usr/bin/env python3
"""
Fast Playwright + Pillow QA Contact Sheet Runner for Three.js Biomechanical Rig Studio.
Usage:
  python3 scripts/run_qa.py --episode gate1_workshop_qa --out /path/to/sheet.jpg
"""
import argparse
import http.server
import os
import socketserver
import threading
import time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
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
    httpd = socketserver.TCPServer(("127.0.0.1", 0), EngineHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def stitch_sheet(panel_items, out_path, cols=3, cell_w=540, cell_h=960):
    rows = (len(panel_items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (18, 20, 26))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
    except Exception:
        font = ImageFont.load_default()

    for idx, (label, img_path) in enumerate(panel_items):
        im = Image.open(img_path).convert("RGB").resize((cell_w, cell_h), Image.LANCZOS)
        x = (idx % cols) * cell_w
        y = (idx // cols) * cell_h
        sheet.paste(im, (x, y))
        # Crisp label pill in top-left
        draw.rectangle([x + 12, y + 12, x + 12 + len(label) * 14 + 22, y + 48], fill=(18, 20, 26))
        draw.text((x + 22, y + 18), label, fill=(255, 224, 71), font=font)
        # Subtle divider border
        draw.rectangle([x, y, x + cell_w - 1, y + cell_h - 1], outline=(40, 44, 56), width=2)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    sheet.save(out_path, quality=92)
    print(f"Saved stitched QA sheet: {out_path} ({sheet.size[0]}x{sheet.size[1]})")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--cols", type=int, default=3)
    args = parser.parse_args()

    httpd, port = start_server()
    tmp_dir = Path("/tmp/threejs_qa_panels")
    tmp_dir.mkdir(parents=True, exist_ok=True)
    console_errors = []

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
        page = browser.new_page(viewport={"width": 1080, "height": 1920})
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: console_errors.append(str(err)))

        url = f"http://127.0.0.1:{port}/index.html?episode={args.episode}"
        page.goto(url, wait_until="networkidle")
        page.evaluate("async () => { await window.__READY__; window.__ENGINE__.prepareExport(); }")

        shots = page.evaluate("() => window.__QA_SHOTS__ || window.__QA_CAMERAS__.map((c, i) => ({ name: 'panel_' + (i+1), frame: 36, pos: c.pos, target: c.target }))")
        panels = []

        for i, s in enumerate(shots):
            page.evaluate(
                """(shot) => {
                    window.__ENGINE__.seekFrame(shot.frame || 0);
                    if (shot.pos && shot.target) {
                        window.__ENGINE__.setCameraPreset(shot.pos, shot.target);
                    }
                }""",
                s,
            )
            time.sleep(0.05)
            p_path = tmp_dir / f"{args.episode}_{i+1:02d}.png"
            page.screenshot(path=str(p_path))
            panels.append((s.get("name", f"panel_{i+1}"), str(p_path)))
            print(f"Captured [{i+1}/{len(shots)}] {s.get('name')} @ frame {s.get('frame', 0)}")

        browser.close()

    httpd.shutdown()

    if console_errors:
        print("CONSOLE ERRORS DETECTED:")
        for e in console_errors:
            print("  -", e)

    stitch_sheet(panels, args.out, cols=args.cols)


if __name__ == "__main__":
    main()
