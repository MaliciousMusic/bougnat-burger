// Captures du site réel (serveur de dev) dans Chrome sans tête, profil jetable : la bande de fidélité au repos
// et pendant la marche (une carte de test est créée dans le navigateur jetable, puis créditée).
// Usage : node tools/styles/site-shot.mjs <dossier> [http://localhost:5189]
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
const out = path.resolve(process.argv[2]); const base = process.argv[3] || 'http://localhost:5189';
fs.mkdirSync(out, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const prof = path.join(out, '.profil');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9435', `--user-data-dir=${prof}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let t; for (let i = 0; i < 80 && !t; i++) { try { t = await (await fetch('http://127.0.0.1:9435/json/new?about:blank', { method: 'PUT' })).json(); } catch { await sleep(250); } }
const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  else if (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type)) logs.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  else if (m.method === 'Log.entryAdded' && m.params.entry.level !== 'verbose') logs.push('LOG ' + m.params.entry.level + ' ' + m.params.entry.text); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
await new Promise((r) => (ws.onopen = r));
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await send('Page.addScriptToEvaluateOnNewDocument', { source: "try{sessionStorage.setItem('bb:intro','1')}catch(e){}" + (process.env.SANS_RISO ? ";window.BB={};Object.defineProperty(window.BB,'Riso',{value:undefined,writable:false})" : '') });
const PERF = !!process.env.PERF; let evs = [], done;
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.method === 'Tracing.dataCollected') evs.push(...m.params.value); else if (m.method === 'Tracing.tracingComplete') done(); });
const shot = async (sel, name) => {
  const r = await ev(`(()=>{ const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return {x:b.x,y:b.y,w:b.width,h:b.height}; })()`);
  const s = await send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
  fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(s.result.data, 'base64')); console.log(name);
};
await send('Page.navigate', { url: base + '/#accueil' });
await sleep(6000);
await shot('#film', 'accueil-film');
await send('Page.navigate', { url: base + '/#fidelite' });
await sleep(5000);
await ev(`BB.fidApi.creer({ prenom: 'Test', nom: 'Essai', tel: '0600000000', sms: false }).then(() => 1)`);
await send('Page.reload'); await sleep(5000);
await shot('#fid-carte', 'fid-repos');
await ev(`BB.fidApi.moi().then((c) => BB.fidApi.crediter(c.id, 3)).then(() => 1)`);
if (PERF) { await send('Emulation.setCPUThrottlingRate', { rate: 4 }); await send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,cc,viz,gpu', transferMode: 'ReportEvents' }); }
await ev(`document.querySelector('#fid-demo [data-scan]') ? (document.querySelector('#fid-demo [data-scan]').click(), 1) : 0`);
if (PERF) {
  await sleep(3000); const fin = new Promise((r) => (done = r)); await send('Tracing.end'); await fin;
  const sum = (re) => +(evs.filter((e) => e.dur && re.test(e.name)).reduce((a, e) => a + e.dur, 0) / 1000 / 3).toFixed(0);
  console.log(JSON.stringify({ sans_riso: !!process.env.SANS_RISO, marche_3s: { peinture_ms_s: sum(/^Paint$/), raster_ms_s: sum(/RasterTask/), gpu_ms_s: sum(/ExecuteDeferredRequest/), script_ms_s: sum(/^FunctionCall$/) } }));
  await send('Emulation.setCPUThrottlingRate', { rate: 1 });
}
for (let k = 0; k < 4; k++) { await sleep(260); await shot('#fid-carte', 'fid-marche-' + k); }
await sleep(4000);
await shot('#fid-carte', 'fid-arrive');
console.log('--- console ---\n' + logs.join('\n'));
ws.close(); proc.kill(); await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
process.exit(0);
