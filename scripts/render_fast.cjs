// Fast parallel frame renderer — drives the engine's deterministic seekFrame() hook
// and captures native 1080x1920 PNGs for FFmpeg encoding. Resumable: existing frames are skipped.
// Browser-free environments (CI/sandboxes without Chromium): needs one-time
//   npm i --no-save @sparticuz/chromium puppeteer-core @ffmpeg-installer/ffmpeg
// then LD_LIBRARY_PATH=<extracted al2023 libs> node scripts/render_fast.cjs 2 out/frames
// Usage: node scripts/render_fast.cjs [workers] [outDir]
const chromium = require('@sparticuz/chromium').default;
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const EPISODE = process.env.EPISODE || 'padlock_nihanvp';
const WORKERS = parseInt(process.argv[2] || '2', 10);
const OUT = process.argv[3] || 'out/frames';
const BASE = process.env.RENDER_BASE || 'http://127.0.0.1:4173';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    args: [...chromium.args, '--enable-unsafe-swiftshader', '--hide-scrollbars'],
    executablePath: await chromium.executablePath(),
    headless: 'shell',
    protocolTimeout: 600000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }
  });

  const page0 = await browser.newPage();
  await page0.goto(`${BASE}/engine/index.html?episode=${EPISODE}`, { waitUntil: 'networkidle0', timeout: 90000 });
  await page0.evaluate(() => window.__READY__);
  // index.html exposes the episode factory but not the meta — derive frame count from qaShots' max + meta import
  const TOTAL = parseInt(
    process.env.TOTAL_FRAMES ||
    String(await page0.evaluate(async () => {
      const m = await import(`./episodes/${new URLSearchParams(location.search).get('episode') || 'codebruh_showcase'}.js`);
      return Math.round(m.episodeMeta.durationSec * (m.episodeMeta.fps || 30));
    })),
    10
  );
  console.log(`render ${EPISODE}: ${TOTAL} frames, ${WORKERS} workers -> ${OUT}`);

  const pages = [page0];
  for (let i = 1; i < WORKERS; i++) {
    const p = await browser.newPage();
    await p.goto(`${BASE}/engine/index.html?episode=${EPISODE}`, { waitUntil: 'networkidle0', timeout: 90000 });
    await p.evaluate(() => window.__READY__);
    pages.push(p);
  }

  const t0 = Date.now();
  let done = 0;
  await Promise.all(pages.map(async (page, wi) => {
    for (let f = wi; f < TOTAL; f += WORKERS) {
      const file = path.join(OUT, `f_${String(f).padStart(5, '0')}.png`);
      if (fs.existsSync(file) && fs.statSync(file).size > 10000) { done++; continue; }
      await page.evaluate((frame) => window.__ENGINE__.seekFrame(frame), f);
      await page.screenshot({ path: file });
      done++;
      if (done % 50 === 0) {
        const el = (Date.now() - t0) / 1000;
        console.log(`progress ${done}/${TOTAL}  elapsed ${el.toFixed(0)}s  eta ${((el / done) * (TOTAL - done)).toFixed(0)}s`);
      }
    }
  }));
  await browser.close();
  console.log(`RENDER DONE in ${((Date.now() - t0) / 1000).toFixed(1)}s (${done} frames)`);
})().catch((e) => { console.error('RENDER FAIL:', e); process.exit(1); });
