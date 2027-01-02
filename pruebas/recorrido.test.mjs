// Abre sobres de verdad en Chrome.   node --test pruebas/recorrido.test.mjs
// Con FOTOS=/carpeta deja capturas.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { abrir, servir, pausa } from '../herramientas/chrome.mjs';
const casos = JSON.parse(fs.readFileSync(new URL('casos.json', import.meta.url))), T = JSON.parse(fs.readFileSync(new URL('../herramientas/textos.json', import.meta.url)));
const hasta = async (f, n = 160) => { for (let i = 0; i < n; i++) { if (await f()) return true; await pausa(50); } return false; };
const con = async (op, f, cambiar) => { const s = await servir(cambiar), c = await abrir(op); try { await f(c, s); } finally { await c.cerrar(); s.cerrar(); } };
const foto = (c, n) => process.env.FOTOS && c.foto(`${process.env.FOTOS}/${n}.png`);
const de = (n, k) => casos.bien.find(x => x.sobre.c.length == k && (!n || x.sobre.n == n)) || casos.bien.find(x => x.sobre.c.length == k);

describe('en Chrome', { concurrency: 4 }, () => {
for (const [l, idioma, ancho, alto] of [['es', 'es-AR', 390, 844], ['en', 'en-US', 844, 390], ['pt', 'pt-BR', 360, 640], ['es', 'es-MX', 820, 1180]])
  test(`${l}, ${ancho} × ${alto}: rasgar, pasar las cinco, abanico y volver`, () => con({ idioma, ancho, alto }, async (c, s) => {
    const x = de(null, 5), t = T[l], nombre = `${l}-${ancho}`;
    await c.ir(s.url + '#' + x.link); assert.ok(await c.lista());
    assert.equal(await c.titulo(), t.rip); await pausa(300); await foto(c, nombre + '-1');
    // Solo las láminas de este sobre.
    const pedidos = [...new Set(s.pedidos.filter(f => f.startsWith('dibujos/')).map(f => f.split('/')[1]))].sort();
    assert.deepEqual(pedidos, x.sobre.c.map(q => q[0]).sort());
    await c.rasgar();
    for (let i = 1; i <= 5; i++) { assert.ok(await hasta(async () => await c.titulo() == t.of.replace('{i}', i).replace('{n}', 5)), `carta ${i}: ${await c.titulo()}`); await pausa(800); if (i == 1 || i == 5) await foto(c, `${nombre}-${i + 1}`); await c.pasar(i % 2 ? -1 : 1); }
    assert.ok(await c.E(`!document.getElementById('grid').hidden`)); await pausa(900); await foto(c, nombre + '-7');
    const w = await c.E(`innerWidth`);
    for (let i = 0; i < 5; i++) { const [q, , z] = await c.caja(`document.querySelectorAll('#grid button')[${i}]`); assert.ok(q >= -w * .03 && q + z <= w * 1.03, `carta ${i} afuera`); }
    await c.tocar(c.boton(t.again)); assert.equal(await c.titulo(), t.rip);
    assert.deepEqual(c.errores, []);
  }));
test('un sobre del álbum: las comunes primero, cada brillo con su material y nada de más', () => con({}, async (c, s) => {
  const x = casos.bien.find(x => x.link[0] == 'b' && x.sobre.c.some(q => q[3] == 'galaxy') && x.sobre.c.some(q => !q[3])), n = x.sobre.c.length;
  await c.ir(s.url + '#' + x.link); assert.ok(await c.lista()); assert.equal(await c.titulo(), T.es.rip);
  const TILE = { rainbow: 'grano', gold: 'grano', mermaid: 'grano', galaxy: 'galaxia', diamond: 'diamante' };
  assert.deepEqual([...new Set(s.pedidos.filter(f => f.startsWith('brillos/')))].sort(), [...new Set(x.sobre.c.filter(q => q[3]).map(q => `brillos/${TILE[q[3]]}.webp`))].sort());
  const nombre = d => JSON.parse(fs.readFileSync(new URL(`../dibujos/${d}/datos.json`, import.meta.url))).name.es, orden = [...x.sobre.c].sort((p, q) => !!p[3] - !!q[3]).map(q => nombre(q[0]));
  await c.rasgar();
  for (let i = 1; i <= n; i++) {
    assert.ok(await hasta(async () => await c.titulo() == `${i} de ${n}`), await c.titulo()); assert.equal(await c.E(`document.getElementById('say').textContent`), orden[i - 1]);
    await pausa(800); await foto(c, `album-${i}`); await c.pasar(-1);
  }
  assert.ok(await c.E(`!document.getElementById('grid').hidden`)); await pausa(900); await foto(c, 'album-todas'); assert.deepEqual(c.errores, []);
}));
test('un sobre de una sola carta', () => con({}, async (c, s) => {
  await c.ir(s.url + '#' + de(null, 1).link + '.'); await c.lista(); await c.rasgar();
  assert.ok(await hasta(async () => await c.titulo() == '1 de 1')); assert.deepEqual((await c.botones()).slice(0, 2), ['Guardar', 'Todas']); assert.deepEqual(c.errores, []);
}));
test('link roto, otro formato y sin link', () => con({ idioma: 'fr-FR' }, async (c, s) => {
  for (const [r, l] of [['', 'es'], ['en/', 'en'], ['pt/', 'pt']]) for (const m of [de(null, 5).link.slice(0, -3), 'b123', '%20']) { await c.ir(s.url + r + '#' + m); await c.lista(); assert.equal(await c.titulo(), T[l].broken); }
  // Ni un botón, tampoco el del sensor, que sale un rato después.
  await pausa(1000); assert.deepEqual(await c.botones(), []);
  await c.ir(s.url + 'pt/'); assert.ok(await c.lista()); assert.equal(await c.titulo(), T.pt.rip); assert.deepEqual(c.errores, []);
}));
test('rasgarlo antes de que lleguen las láminas, y sin conexión', async () => {
  await con({}, async (c, s) => {
    await c.ir(s.url + '#' + de(null, 3).link); await hasta(() => c.E(`document.getElementById('pack').style.visibility==''&&document.getElementById('body').width==600`)); await c.rasgar();
    assert.equal(await c.titulo(), T.es.wait); assert.ok(await hasta(async () => await c.titulo() == '1 de 3')); assert.deepEqual(c.errores, []);
  }, async (f, b) => { if (f.startsWith('dibujos/')) await pausa(2500); return b; });
  await con({}, async (c, s) => {
    await c.ir(s.url + '#' + de(null, 3).link); assert.ok(await c.lista()); assert.equal(await c.titulo(), T.es.offline); await pausa(1000); assert.deepEqual(await c.botones(), [T.es.retry]);
  }, (f, b) => { if (f.endsWith('linea.webp')) throw 0; return b; });
});
test('si el teléfono suelta los gráficos, las cartas vuelven', () => con({ antes: `const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){const r=g.call(this,t,o);if(t=='webgl2'){window.suelta=r.getExtension('WEBGL_lose_context');suelta.loseContext()}return r}` }, async (c, s) => {
  const lleno = `[...document.querySelectorAll('#deck .card canvas')].map(k=>{const q=document.createElement('canvas');q.width=q.height=1;const g=q.getContext('2d');g.drawImage(k,400,300,1,1,0,0,1,1);return g.getImageData(0,0,1,1).data[3]})`;
  await c.ir(s.url + '#' + de(null, 5).link);
  assert.ok(await c.lista());
  assert.deepEqual(await c.E(lleno), [0, 0, 0, 0, 0]);
  await c.E(`suelta.restoreContext()`); assert.ok(await hasta(async () => (await c.E(lleno)).every(a => a == 255)));
  assert.deepEqual(c.errores.filter(e => !/CONTEXT_LOST/.test(e)), []);
}));
test('insignias: ninguna hasta que haya ficha, y a cada teléfono la suya', async () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1', droide = 'Mozilla/5.0 (Linux; Android 11; Mi A3) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36';
  const ver = async (ua, prender) => { let r; await con({ ua }, async (c, s) => { await c.ir(s.url); await c.lista(); r = await c.E(`[...document.querySelectorAll('.store')].map(a=>a.pathname)`); }, (f, b) => f == 'index.html' ? b.toString().replace(/("art":"\w+",)"play":[^,]*,"apple":[^,]*/, '$1' + (prender ? '"play":"/p","apple":"/a"' : '"play":null,"apple":null')) : b); return r; };
  assert.deepEqual(await Promise.all([ver(ios, 1), ver(droide, 1), ver(ios, 0)]), [['/a'], ['/p'], []]);
});
// «Guardar en el álbum»: a dónde va cada teléfono, y que nunca quede una pantalla de error.
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1', DROIDE = 'Mozilla/5.0 (Linux; Android 11; Mi A3) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36';
// En vez de irse, la página anota a dónde: `location` no se puede cambiar, así que se cambia el programa.
const anota = (f, b) => f == 'sobre.js' ? b.toString().replaceAll('location.href=', 'window.va=') : b;
test('guardar, en Android: la app o, si no está, esta misma página', () => con({ ua: DROIDE }, async (c, s) => {
  const x = de(null, 3).link;
  for (const [q, esquema, paquete] of [['', 'bliber-painttime', 'com.bliber.painttime'], ['?dev', 'bliber-painttime-dev', 'com.bliber.painttime.dev']]) {
    await c.ir(s.url + 'en/' + q + '#' + x + '.'); assert.ok(await c.lista()); await pausa(1000); await c.tocar(c.boton(T.es.keep));
    const va = await c.E('va'), vuelve = decodeURIComponent(va.match(/S\.browser_fallback_url=([^;]+);end$/)[1]);
    assert.ok(va.startsWith(`intent://sobre/${x}#Intent;scheme=${esquema};package=${paquete};S.`), va);
    assert.equal(vuelve, `${s.url}en/?sin${q && '&dev'}#${x}`);
    // Volvió: lo dice, y el sobre se abre igual.
    await c.ir(vuelve); assert.ok(await c.lista()); assert.equal(await c.E(`document.getElementById('keep').textContent`), T.es.noapp);
    // El de mover con el teléfono sale a los 700 ms si no hay sensor, como acá: puede estar o no.
    assert.deepEqual((await c.botones()).filter(b => b != T.es.lean), []);
    assert.equal(await c.E('location.href'), `${s.url}en/${q}#${x}`); await foto(c, 'guardar-sin-app');
  }
  await c.rasgar(); assert.ok(await hasta(async () => await c.titulo() == '1 de 3')); assert.deepEqual(c.errores, []);
}, anota));
test('guardar, en iPhone: pregunta antes', () => con({ ua: IOS }, async (c, s) => {
  const x = de(null, 1).link;
  await c.ir(s.url + '#' + x); assert.ok(await c.lista());
  // El botón del sensor sale un rato después y corre a los demás.
  await pausa(1000); await foto(c, 'guardar-1'); await c.tocar(c.boton(T.es.keep));
  assert.equal(await c.E(`window.va||''`), ''); await foto(c, 'guardar-2'); assert.deepEqual((await c.botones()).slice(0, 2), [T.es.yes, T.es.no]);
  await c.tocar(c.boton(T.es.yes)); assert.equal(await c.E('va'), 'bliber-painttime://sobre/' + x);
  await c.tocar(c.boton(T.es.no)); assert.equal(await c.E(`document.getElementById('keep').textContent`), T.es.noapp);
  await c.ir(s.url + '#' + x); assert.ok(await c.lista()); await c.rasgar(); assert.ok(await hasta(async () => await c.titulo() == '1 de 1')); await pausa(600); await c.tocar(c.boton(T.es.all)); await pausa(900);
  assert.ok((await c.botones()).includes(T.es.keep)); await foto(c, 'guardar-3'); assert.deepEqual(c.errores, []);
}, anota));
test('sin botón de guardar: en una computadora, sin link, adentro de otra app y si lo mandó la app', async () => {
  const x = de(null, 1).link, ver = (ua, q) => new Promise(async r => con({ ua }, async (c, s) => { await c.ir(s.url + q); await c.lista(); r(await c.E(`!!document.getElementById('keep')`)); }));
  assert.deepEqual(await Promise.all([ver(undefined, '#' + x), ver(IOS, ''), ver(DROIDE.replace('Mi A3)', 'Mi A3; wv)'), '#' + x), ver(DROIDE, '?ver#' + x), ver(IOS, '?ver#' + x), ver(IOS, '#' + x)]), [false, false, false, false, false, true]);
});
});
