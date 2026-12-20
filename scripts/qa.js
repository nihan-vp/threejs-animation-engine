import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright';

const ENGINE_DIR = path.resolve('engine');
const NODE_MODULES_DIR = path.resolve('node_modules');
const OUT_DIR = path.resolve('out');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json'
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const filePath = urlPath.startsWith('/node_modules/')
    ? path.join(NODE_MODULES_DIR, urlPath.slice('/node_modules/'.length))
    : path.join(ENGINE_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle' });

await page.evaluate(() => {
  document.getElementById('hud').style.display = 'none';
  document.getElementById('viewport-wrap').style.padding = '0';
  window.__ENGINE__.prepareExport();
  window.__ENGINE__.seekFrame(36);
});

const cams = await page.evaluate(() => (await window.__READY__, window.__QA_CAMERAS__));
const shotPaths = [];
for (let i = 0; i < cams.length; i++) {
  await page.evaluate((cam) => {
    window.__ENGINE__.setCameraPreset(cam.pos, cam.target);
  }, cams[i]);
  const outShot = path.join(OUT_DIR, `qa_panel_${i + 1}.png`);
  await page.screenshot({ path: outShot });
  shotPaths.push(outShot);
  console.log('Captured:', outShot);
}

await browser.close();
server.close();
console.log('QA panels saved in ./out/');
