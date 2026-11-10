// Mesure tools/styles/bench.html dans Chrome sans tête, CPU ralenti (×4 ≈ téléphone moyen de gamme). Port 9433.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const prof = path.join(HERE, '_work', '.bench-profile');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9433', `--user-data-dir=${prof}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let t; for (let i = 0; i < 80 && !t; i++) { try { t = await (await fetch('http://127.0.0.1:9433/json/new?about:blank', { method: 'PUT' })).json(); } catch { await sleep(250); } }
const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await new Promise((r) => (ws.onopen = r));
await send('Runtime.enable');
for (const rate of [1, 4]) {
  await send('Emulation.setCPUThrottlingRate', { rate });
  await send('Page.navigate', { url: pathToFileURL(path.join(HERE, 'bench.html')).href + '?n=24' });
  let r = null; for (let i = 0; i < 200 && !r; i++) { await sleep(150); r = (await send('Runtime.evaluate', { expression: 'window.__res', returnByValue: true })).result?.result?.value; }
  console.log('CPU x' + rate, JSON.stringify(r));
}
ws.close(); proc.kill(); await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
process.exit(0);
