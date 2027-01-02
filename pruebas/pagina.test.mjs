// node --test pruebas/pagina.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const aqui = new URL('..', import.meta.url), R = f => new URL(f, aqui), leer = f => JSON.parse(fs.readFileSync(R(f)));
const I = leer('numeros.json'), casos = leer('pruebas/casos.json'), { encode, decode } = createRequire(import.meta.url)('../codigo.js')(I);
const huella = f => createHash('sha256').update(fs.readFileSync(R(f))).digest('hex').slice(0, 16);

test('los links congelados se leen y se escriben igual', () => {
  for (const { link, sobre } of casos.bien) {
    assert.deepEqual(decode(link), sobre);
    assert.equal(encode(sobre), link);
    assert.match(link, /^[0-9A-Za-z]+$/);
  }
});
test('los links de antes del álbum son los mismos, uno por uno', () => {
  // La huella de los 24 primeros. Se rehicieron el 1-1-2027, con 17 dibujos
  // convertidos de nuevo: todavía no había sobres mandados fuera de casa.
  const antes = casos.bien.slice(0, 24);
  assert.ok(antes.every(x => x.link[0] == 'a'));
  assert.equal(createHash('sha256').update(JSON.stringify(antes)).digest('hex').slice(0, 16), '99632b1b2f8175b5');
});
test('un sobre no mezcla los dos formatos', () => {
  const z = Array(10).fill(null), c = s => ['animals_lion', 'sky', z, s];
  assert.equal(encode({ n: '', k: 0, c: [c(0), c(1)] })[0], 'a');
  assert.equal(encode({ n: '', k: 0, c: [c(0), c('gold')] })[0], 'b');
  assert.throws(() => encode({ n: '', k: 0, c: [c(1), c('gold')] }));
  assert.throws(() => encode({ n: '', k: 0, c: [c('plata')] }));
});
test('cada número está en algún link congelado', () => {
  // Si falla después de sumar algo: node herramientas/casos.mjs
  const v = new Set(casos.bien.flatMap(x => x.sobre.c.flatMap(([d, p, z]) => ['d' + d, 'p' + p, ...z.map(q => 'q' + q)])));
  for (const x of casos.bien.flatMap(x => x.sobre.c)) v.add('b' + x[3]);
  for (const [m, l] of [['d', I.d], ['p', I.p], ['q', [...I.c, ...I.m]], ['b', I.b]]) for (const x of l) assert.ok(v.has(m + x), x);
});
test('las listas no repiten ni se pasan', () => {
  for (const k of 'dpcmb') assert.equal(new Set(I[k]).size, I[k].length);
  assert.ok(I.c.length <= 127 && I.m.length <= 128 && I.p.length <= 255 && I.d.length <= 255 && I.b.length <= 255);
  assert.ok(I.z.length == I.d.length && I.mapa.length == I.d.length && Math.max(...I.z) <= 84);
});
test('un link roto no abre otra cosa', () => {
  for (const l of casos.mal) assert.throws(() => decode(l), l);
  let pasan = 0, n = 0;
  for (const { link } of casos.bien) for (let i = 1; i < link.length; i += 3) {
    n++; try { decode(link.slice(0, i) + (link[i] == 'x' ? 'y' : 'x') + link.slice(i + 1)); pasan++; } catch {}
  }
  assert.ok(pasan <= 2, `${pasan} de ${n}`);
});
test('están todas las láminas, con las zonas que se numeraron', () => {
  const mapas = leer('pruebas/zonas.json');
  I.d.forEach((d, i) => {
    const x = leer(`dibujos/${d}/datos.json`);
    assert.equal(x.area.length, I.z[i], d);
    assert.equal(x.span.length, I.z[i], d);
    for (const l of ['es', 'en', 'pt']) assert.ok(x.name[l] && x.pack[l], d + l);
    for (const f of ['linea.webp', 'sticker.webp']) assert.ok(fs.existsSync(R(`dibujos/${d}/${f}`)), d + f);
    assert.equal(huella(`dibujos/${d}/zonas.png`), mapas[d], `${d}: cambió zonas.png`);
  });
  for (const m of I.m) if (!/^(metal|holo)_/.test(m)) assert.ok(fs.existsSync(R(`pinturas/${m}.webp`)), m);
  const lisos = leer('papeles/lisos.json');
  for (const p of I.p) assert.ok(lisos[p] || p == 'grid' || fs.existsSync(R(`papeles/${p}.webp`)), p);
});
test('las tres páginas: textos completos, tarjeta propia y nada de afuera', () => {
  const t = leer('herramientas/textos.json'), claves = Object.keys(t.es).sort();
  for (const [l, f] of [['es', 'index.html'], ['en', 'en/index.html'], ['pt', 'pt/index.html']]) {
    assert.deepEqual(Object.keys(t[l]).sort(), claves);
    const p = fs.readFileSync(R(f), 'utf8');
    assert.ok(!p.includes('{{') && p.includes(`<html lang="${l}">`) && p.includes(`og:title" content="${t[l].title}"`));
    const og = p.match(/og:image" content="https:\/\/sobres\.bliber\.com\/([^"]+)"/)[1];
    assert.equal(og, l == 'es' ? 'tarjeta.jpg' : `tarjeta-${l}.jpg`);
    assert.ok(fs.statSync(R(og)).size < 300e3, og);
    for (const [, r, v] of p.matchAll(/(?:href|src)="(?:\.\.\/)?([\w.-]+)\?v=(\w+)"/g)) assert.equal(huella(r).slice(0, 8), v, `${r}: falta correr armar.py --paginas`);
  }
  for (const f of ['sobre.css', 'sobre.js', 'codigo.js']) assert.ok(!/https?:\/\//.test(fs.readFileSync(R(f), 'utf8')), f);
  assert.equal(fs.readFileSync(R('CNAME'), 'utf8').trim(), 'sobres.bliber.com');
});
