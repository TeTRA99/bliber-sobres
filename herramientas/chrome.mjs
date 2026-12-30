// Un Chrome sin ventana y un servidor de esta carpeta, para probar la página.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const RAIZ = new URL('..', import.meta.url).pathname;
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', jpg: 'image/jpeg', woff2: 'font/woff2' };
export const pausa = ms => new Promise(r => setTimeout(r, ms));

export async function servir(cambiar = (f, b) => b) {
  const pedidos = [];
  const s = http.createServer(async (q, r) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
    pedidos.push(f.slice(1));
    try {
      const b = await cambiar(f.slice(1), fs.readFileSync(path.join(RAIZ, path.normalize(f))));
      r.writeHead(200, { 'content-type': TIPO[f.split('.').pop()] || 'application/octet-stream' }); r.end(b);
    } catch { r.writeHead(404); r.end(); }
  });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${s.address().port}/`, pedidos, cerrar: () => { s.closeAllConnections(); s.close(); } };
}

export async function abrir({ ancho = 390, alto = 844, tactil = true, idioma = 'es-AR', escala = 1, ua, lento = 1, antes = '' } = {}) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'sobres-'));
  const p = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, '--no-first-run', '--use-angle=metal', 'about:blank'], { stdio: 'ignore' });
  let puerto; for (let i = 0; i < 80 && !puerto; i++) { await pausa(100); try { puerto = fs.readFileSync(perfil + '/DevToolsActivePort', 'utf8').split('\n')[0]; } catch {} }
  const t = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(x => x.type == 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const espera = {}, errores = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) espera[d.id]?.(d.result || d); else if (d.method == 'Runtime.exceptionThrown') errores.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method == 'Log.entryAdded' && d.params.entry.level == 'error') errores.push(d.params.entry.text); };
  const C = (method, params = {}) => new Promise(r => { espera[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const E = async e => { const r = await C('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result?.value; };
  await C('Runtime.enable'); await C('Log.enable'); await C('Page.enable');
  await C('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: escala, mobile: tactil });
  await C('Emulation.setTouchEmulationEnabled', { enabled: tactil });
  await C('Emulation.setUserAgentOverride', { userAgent: ua || await E('navigator.userAgent'), acceptLanguage: idioma });
  if (lento > 1) await C('Emulation.setCPUThrottlingRate', { rate: lento });
  if (antes) await C('Page.addScriptToEvaluateOnNewDocument', { source: antes });
  const T = (type, x, y) => C('Input.dispatchTouchEvent', { type, touchPoints: type == 'touchEnd' ? [] : [{ x, y }] });
  const caja = q => E(`(r=>[r.left,r.top,r.width,r.height])((${q}).getBoundingClientRect())`);
  const yo = {
    C, E, errores, caja,
    lista: async (n = 200) => { for (let i = 0; i < n; i++) { if (await E('document.body?.dataset.ready')) return true; await pausa(50); } return false; },
    ir: async u => { await C('Page.navigate', { url: 'about:blank' }); await C('Page.navigate', { url: u }); await pausa(150); },
    foto: async f => fs.writeFileSync(f, Buffer.from((await C('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
    tocar: async q => { const [x, y, w, h] = await caja(q); await T('touchStart', x + w / 2, y + h / 2); await pausa(30); await T('touchEnd'); await pausa(80); },
    boton: t => `[...document.querySelectorAll('#nav button')].find(b=>b.textContent==${JSON.stringify(t)})`,
    botones: () => E(`[...document.querySelectorAll('#nav button')].map(b=>b.textContent)`),
    titulo: () => E(`document.getElementById('title').textContent`),
    rasgar: async () => { const [x, y, w, h] = await caja(`document.getElementById('pack')`); await T('touchStart', x + 10, y + h * .08); for (let k = 1; k <= 14; k++) { await T('touchMove', x + 10 + w * k / 14, y + h * .08 + k); await pausa(16); } await T('touchEnd'); },
    pasar: async lado => { const [x, y, w, h] = await caja(`document.getElementById('deck')`); await T('touchStart', x + w / 2, y + h / 2); for (let k = 1; k <= 8; k++) { await T('touchMove', x + w / 2 + lado * w * .06 * k, y + h / 2); await pausa(16); } await T('touchEnd'); await pausa(700); },
    cerrar: async () => { ws.close(); p.kill(); await new Promise(r => p.on('exit', r)); fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); },
  };
  return yo;
}
