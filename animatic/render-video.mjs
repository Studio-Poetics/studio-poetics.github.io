// Export the 20x10 wall animation to a 16:9 MP4 (2:1 wall, white bars): node render-video.mjs [width=1920] [fps=30]
// Needs ffmpeg and a Chrome binary (set CHROME=/path to override).
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const W = +(process.argv[2] || 1920), H = W / 2, VH = Math.round(W * 9 / 16 / 2) * 2, FPS = +(process.argv[3] || 30);
const base = join(homedir(), '.agent-browser/browsers');
const CHROME = process.env.CHROME || join(base, readdirSync(base).find((d) => d.startsWith('chrome-')),
  'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
mkdirSync(join(here, '../renders'), { recursive: true });
const out = join(here, `../renders/sand-to-mirror-wall-20x10-${W}x${VH}.mp4`);
const profile = mkdtempSync(join(tmpdir(), 'sm-render-'));

const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`,
  '--no-first-run', '--use-mock-keychain', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
chrome.on('exit', (c) => { if (!done) { console.error('Chrome exited', c); process.exit(1); } });

let done = false, id = 0, buf = '';
const pending = new Map();
chrome.stdio[4].setEncoding('utf8');
chrome.stdio[4].on('data', (d) => {
  buf += d;
  for (let i; (i = buf.indexOf('\0')) >= 0; buf = buf.slice(i + 1)) {
    const m = JSON.parse(buf.slice(0, i)), p = pending.get(m.id);
    if (!p) continue;
    pending.delete(m.id);
    m.error ? p.no(new Error(m.error.message)) : p.ok(m.result);
  }
});
const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
  pending.set(++id, { ok, no });
  chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
});

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const cdp = (m, p) => send(m, p, sessionId);
const run = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: pathToFileURL(join(here, 'render.html')).href });
for (let i = 0; !(await run('typeof window.frame === "function"')); i++) {
  if (i > 100) throw new Error('render.html did not load');
  await new Promise((r) => setTimeout(r, 100));
}
const DURATION = await run('window.WALLFX.DURATION');
const N = Math.round(DURATION * FPS);

const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-vf', `pad=${W}:${VH}:0:(oh-ih)/2:white`,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const ffDone = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok())));

const t0 = Date.now();
for (let k = 0; k < N; k++) {
  await run(`frame(${k / FPS}); new Promise(r => requestAnimationFrame(() => r(1)))`);
  const { data } = await cdp('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
  if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
  if (k % 150 === 0) console.log(`${k}/${N} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
ff.stdin.end();
await ffDone;
done = true;
chrome.kill();
await new Promise((r) => chrome.once('exit', r));
rmSync(profile, { recursive: true, force: true });
console.log(`wrote ${out} (${N} frames, ${DURATION.toFixed(2)} s)`);
