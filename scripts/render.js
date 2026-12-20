#!/usr/bin/env node
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright-core');

const rootDir = path.resolve(__dirname, '..');
const engineDir = path.join(rootDir, 'engine');
const outDir = path.join(rootDir, 'out');
fs.mkdirSync(outDir, { recursive: true });

const args = process.argv.slice(2);
const getArg = (flag, def) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : def;
};
const audioPath = getArg('--audio', null);
const workers = Math.max(1, parseInt(getArg('--workers', '4'), 10));
const finalOut = path.resolve(rootDir, getArg('--out', 'out/final_short.mp4'));

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.fbx': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const filePath = cleanUrl.startsWith('/node_modules')
        ? path.join(rootDir, cleanUrl)
        : path.join(engineDir, cleanUrl === '/' ? 'index.html' : cleanUrl);
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/home/spark/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome'
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

async function renderChunk(port, chromePath, idx, startFrame, endFrame, fps) {
  const chunkPath = path.join(outDir, `chunk_${idx}.mp4`);
  const browser = await chromium.launch({
    executablePath: chromePath,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
  });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => {
    if (window.__READY__) await window.__READY__;
    if (window.__ENGINE__ && window.__ENGINE__.prepareExport) window.__ENGINE__.prepareExport();
  });

  const ff = spawn('ffmpeg', [
    '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', chunkPath
  ], { stdio: ['pipe', 'ignore', 'ignore'] });

  for (let f = startFrame; f < endFrame; f++) {
    await page.evaluate((frame) => window.__ENGINE__.seekFrame(frame), f);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg chunk ${idx} exit ${code}`)))));
  await browser.close();
  console.log(`Chunk ${idx} done (${startFrame}..${endFrame - 1})`);
  return chunkPath;
}

(async () => {
  const chromePath = findChrome();
  const { server, port } = await startServer();

  const probeBrowser = await chromium.launch({
    executablePath: chromePath,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
  });
  const pPage = await probeBrowser.newPage({ viewport: { width: 1080, height: 1920 } });
  await pPage.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
  const meta = await pPage.evaluate(async () => {
    if (window.__READY__) await window.__READY__;
    return {
      fps: window.__ENGINE__.fps,
      totalFrames: window.__ENGINE__.totalFrames,
      sfxEvents: window.__SFX_EVENTS__ || []
    };
  });
  await probeBrowser.close();

  if (meta.sfxEvents.length) {
    fs.writeFileSync(path.join(outDir, 'sfx_events.json'), JSON.stringify(meta.sfxEvents, null, 2));
  }

  const perWorker = Math.ceil(meta.totalFrames / workers);
  const jobs = [];
  for (let i = 0; i < workers; i++) {
    const s = i * perWorker;
    const e = Math.min(meta.totalFrames, s + perWorker);
    if (s < e) jobs.push(renderChunk(port, chromePath, i, s, e, meta.fps));
  }
  const chunks = await Promise.all(jobs);
  server.close();

  const listFile = path.join(outDir, 'chunks.txt');
  fs.writeFileSync(listFile, chunks.map((c) => `file '${c}'`).join('\n'));

  const ffArgs = ['-y', '-f', 'concat', '-safe', '0', '-i', listFile];
  if (audioPath && fs.existsSync(audioPath)) {
    ffArgs.push('-i', audioPath, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', finalOut);
  } else {
    ffArgs.push('-c:v', 'copy', finalOut);
  }

  await new Promise((res, rej) => {
    const ff = spawn('ffmpeg', ffArgs, { stdio: 'inherit' });
    ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`concat exit ${code}`))));
  });
  console.log(`Final video rendered: ${finalOut}`);
})();
