// Rend les calques de la scène source (tools/styles/compose.html) en PNG à fond transparent, dans Chrome sans tête.
// Usage : node tools/styles/render.mjs <dossier> <dpr> <scene> <calques,séparés,par,virgules> [phase1 phase2 …]
//   ex. node tools/styles/render.mjs tools/styles/_work/src 2 chute all,ciel,lointain,puys,plaine,nuages,perso
//       node tools/styles/render.mjs tools/styles/_work/src 2 marche all,perso 0 0.25 0.5 0.75
// Sortie : <scene>[-p<phase>]-<calque>.png. Port 9432, profil jetable.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9432;
const [outDir, dprS, scene, layersS, ...phases] = process.argv.slice(2);
const out = path.resolve(outDir), dpr = +dprS, layers = layersS.split(',');
fs.mkdirSync(out, { recursive: true });
const profile = path.join(out, '.chrome-profile');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 80 && !target; i++) { try { target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(250); } }
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0; const pending = new Map(); const logs = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await new Promise((r) => (ws.onopen = r));
await send('Page.enable'); await send('Runtime.enable');
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
const H = scene === 'marche' ? 540 : 1350;
await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: H, deviceScaleFactor: dpr, mobile: false });
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
for (const ph of (phases.length ? phases : [null])) {
  for (const layer of layers) {
    const flat = layer.endsWith('+plat'); const ly = layer.replace('+plat', '');
    const url = pathToFileURL(path.join(ROOT, 'tools', 'styles', 'compose.html')).href + `?scene=${scene}&layer=${ly}` + (ph !== null ? `&phase=${ph}` : '') + (flat ? '&plat=1' : '');
    await send('Page.navigate', { url });
    for (let i = 0; i < 60; i++) { if (await ev('!!window.__ready')) break; await sleep(100); }
    await sleep(200);
    const s = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1080, height: H, scale: 1 } });
    const name = path.join(out, `${scene}${ph !== null ? '-p' + ph : ''}-${layer.replace('+', '_')}.png`);
    fs.writeFileSync(name, Buffer.from(s.result.data, 'base64'));
    console.log(name);
  }
}
if (logs.length) console.log('--- erreurs ---\n' + logs.join('\n'));
ws.close(); proc.kill(); await sleep(500);
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(0);
