// Coût du film imprimé : lab/histoire.html joué N secondes dans Chrome sans tête, téléphone 390 px (DPR 3), CPU ralenti.
// Usage : node tools/styles/perf.mjs "<requête>" [secondes] [ralentissement] [t départ]
//   ex. node tools/styles/perf.mjs "riso=0" 8 4 8.6     node tools/styles/perf.mjs "" 8 4 8.6
// Mesure : occupation du fil principal (ms/s), tâches de rastérisation (ms/s, tous fils), images produites par seconde.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const [qs = '', secs = '8', rate = '4', t0 = '8.6'] = process.argv.slice(2);
const prof = path.join(ROOT, 'tools', 'styles', '_work', '.perf-profile');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9434', `--user-data-dir=${prof}`, '--no-first-run', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
let t; for (let i = 0; i < 80 && !t; i++) { try { t = await (await fetch('http://127.0.0.1:9434/json/new?about:blank', { method: 'PUT' })).json(); } catch { await sleep(250); } }
const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const pend = new Map(); const evs = []; let done;
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  else if (m.method === 'Tracing.dataCollected') evs.push(...m.params.value); else if (m.method === 'Tracing.tracingComplete') done(); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
await new Promise((r) => (ws.onopen = r));
await send('Page.enable'); await send('Runtime.enable'); await send('Performance.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 900, deviceScaleFactor: 3, mobile: true });
await send('Page.navigate', { url: pathToFileURL(path.join(ROOT, 'lab', 'histoire.html')).href + `?t=${t0}&nogd&${qs}` });
for (let i = 0; i < 60; i++) { if (await ev('!!window.__ready')) break; await sleep(200); }
await sleep(3500);
await send('Emulation.setCPUThrottlingRate', { rate: +rate });
// compteur d'images réellement produites (frame() appelé)
await ev(`(()=>{ const h = window.__h; window.__n = 0; const f = h.frame.bind(h); h.frame = (x) => { window.__n++; return f(x); }; h.seek(${t0}); h.start(); return 1; })()`);
await sleep(500);
const get = async () => Object.fromEntries((await send('Performance.getMetrics')).result.metrics.map((m) => [m.name, m.value]));
await ev(`(()=>{ window.__iv = []; let p = performance.now(); const k = (n) => { window.__iv.push(n - p); p = n; if (window.__iv.length < 100000) requestAnimationFrame(k); }; requestAnimationFrame(k); return 1; })()`);
const m0 = await get(); const n0 = await ev('window.__n');
await send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,cc,viz,gpu,skia', transferMode: 'ReportEvents' });
await sleep(+secs * 1000);
const fin = new Promise((r) => (done = r)); await send('Tracing.end'); await fin;
const m1 = await get(); const n1 = await ev('window.__n');
const sum = (names) => evs.filter((e) => names.includes(e.name) && e.dur).reduce((a, e) => a + e.dur, 0) / 1000 / +secs;
const iv = (await ev('window.__iv')).slice(5).sort((a, b) => a - b);
const res = { raf_par_s: +(1000 / (iv.reduce((a, b) => a + b, 0) / iv.length)).toFixed(1), raf_p95_ms: +iv[Math.floor(iv.length * 0.95)].toFixed(1), raf_max_ms: +iv[iv.length - 1].toFixed(1), requete: qs || '(riso)', cpu: '×' + rate, depuis: +t0, secondes: +secs,
  images_par_s: +((n1 - n0) / +secs).toFixed(1),
  fil_principal_ms_par_s: +(((m1.TaskDuration - m0.TaskDuration) * 1000) / +secs).toFixed(0),
  script_ms_par_s: +(((m1.ScriptDuration - m0.ScriptDuration) * 1000) / +secs).toFixed(0),
  peinture_ms_par_s: +sum(['Paint', 'PaintImage']).toFixed(0),
  raster_ms_par_s: +sum(['RasterTask', 'RasterizerTaskImpl::RunOnWorkerThread']).toFixed(0),
  images_composees: evs.filter((e) => e.name === 'DrawFrame' || e.name === 'Graphics.Pipeline.DrawAndSwap').length / +secs };
// le processus graphique (où s'exécute le filtre) : durée des images côté GPU/viz
const gpu = evs.filter((e) => e.dur && /SkiaOutputSurfaceImplOnGpu::(SwapBuffers|FinishPaintCurrentFrame)|SkiaRenderer::DrawRenderPass|GpuChannel::ExecuteDeferredRequest|DisplayScheduler::DrawAndSwap|Display::DrawAndSwap/.test(e.name));
const par = {}; gpu.forEach((e) => { par[e.name] = (par[e.name] || 0) + e.dur / 1000 / +secs; });
res.gpu_ms_par_s = Object.fromEntries(Object.entries(par).map(([k, v]) => [k.split('::').pop(), +v.toFixed(0)]));
console.log(JSON.stringify(res));
ws.close(); proc.kill(); await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
process.exit(0);
