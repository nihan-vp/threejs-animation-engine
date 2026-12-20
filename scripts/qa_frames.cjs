// Capture specific timestamps as a QA contact sheet (Gate 1/2 visual sign-off).
// Usage: node scripts/qa_frames.cjs "1.5,5.2,6.6" out/qa.jpg [cols]
const chromium = require('@sparticuz/chromium').default;
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const EPISODE = process.env.EPISODE || 'padlock_nihanvp';
const times = (process.argv[2] || '1.5,5.2,6.6,8.4,10.15,12.1,15.6,17.8,19.5').split(',').map(Number);
const out = process.argv[3] || 'out/qa_sheet.jpg';
const cols = parseInt(process.argv[4] || '3', 10);
const BASE = process.env.RENDER_BASE || 'http://127.0.0.1:4173';

(async () => {
  const dir = '/tmp/qa_frames';
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const browser = await puppeteer.launch({
    args: [...chromium.args, '--enable-unsafe-swiftshader', '--hide-scrollbars'],
    executablePath: await chromium.executablePath(),
    headless: 'shell',
    protocolTimeout: 600000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }
  });
  const page = await browser.newPage();
  await page.goto(`${BASE}/engine/index.html?episode=${EPISODE}`, { waitUntil: 'networkidle0', timeout: 90000 });
  await page.evaluate(() => window.__READY__);
  const fps = await page.evaluate(async () => {
    const m = await import(`./episodes/${new URLSearchParams(location.search).get('episode')}.js`);
    return m.episodeMeta.fps || 30;
  });
  for (let i = 0; i < times.length; i++) {
    await page.evaluate((f) => window.__ENGINE__.seekFrame(f), Math.round(times[i] * fps));
    await page.screenshot({ path: path.join(dir, `q_${String(i).padStart(2, '0')}.png`) });
    console.log(`captured t=${times[i]}s`);
  }
  await browser.close();
  const FF = require('@ffmpeg-installer/ffmpeg').path;
  execFileSync(FF, [
    '-y', '-v', 'error',
    '-start_number', '0', '-i', `${dir}/q_%02d.png`,
    '-vf', `scale=360:640,tile=${cols}x${Math.ceil(times.length / cols)}`,
    '-frames:v', '1', '-q:v', '2', out
  ], { stdio: 'inherit' });
  console.log('sheet:', out);
})().catch((e) => { console.error('QA FAIL:', e); process.exit(1); });
