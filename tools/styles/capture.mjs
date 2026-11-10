// Planche de styles : capture d'images du film actuel (lab/histoire.html?t=…) dans Chrome sans tête.
// Usage : node tools/styles/capture.mjs <dossier> <dpr> <t1> <t2> ...     (un PNG par instant : f-<t>.png)
//   option --calque <mode> après le dossier : 'perso' masque les décors (garde le bougnat et les objets)
// Port 9431, profil jetable.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9431;
const args = process.argv.slice(2);
const out = path.resolve(args.shift());
let calque = null;
if (args[0] === '--calque') { args.shift(); calque = args.shift(); }
const dpr = +args.shift();
const times = args.map(Number);
fs.mkdirSync(out, { recursive: true });
const profile = path.join(out, '.chrome-profile');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 80 && !target; i++) { try { target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(250); } }
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await new Promise((r) => (ws.onopen = r));
await send('Page.enable'); await send('Runtime.enable');
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 700, deviceScaleFactor: dpr, mobile: false });
const url = pathToFileURL(path.join(ROOT, 'lab', 'histoire.html')).href + '?t=0&nogd';
await send('Page.navigate', { url });
await sleep(2500);
for (const t of times) {
  await ev(`(()=>{ const c=document.getElementById('cadre'); const p=document.getElementById('play'); if (p.textContent==='Pause') p.click();
    const s=document.getElementById('scrub'); s.value=${t}; s.dispatchEvent(new Event('input')); return 1; })()`);
  await sleep(500);
  if (calque === 'perso') {
    // le bougnat seul : le fond devient magenta pur pour une découpe propre
    await ev(`(()=>{ const c=document.getElementById('cadre'); c.style.background='#FF00FF'; c.querySelectorAll('canvas').forEach(x=>x.style.visibility='hidden'); return 1; })()`);
  }
  const r = await ev(`(()=>{ const b=document.getElementById('cadre').getBoundingClientRect(); return {x:b.x,y:b.y,w:b.width,h:b.height}; })()`);
  const s = await send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
  const name = path.join(out, `f-${t.toFixed(2)}.png`);
  fs.writeFileSync(name, Buffer.from(s.result.data, 'base64'));
  console.log(name);
}
ws.close(); proc.kill(); await sleep(500);
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(0);
