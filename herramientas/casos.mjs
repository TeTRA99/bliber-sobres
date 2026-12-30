// Suma sobres a pruebas/casos.json hasta que cada dibujo, papel, color y
// material de numeros.json salga en alguno. Los que ya están no se tocan: son
// los links congelados que la página y la app tienen que leer para siempre.
//     node herramientas/casos.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const aqui = new URL('..', import.meta.url), leer = f => JSON.parse(fs.readFileSync(new URL(f, aqui)));
const I = leer('numeros.json'), { encode } = createRequire(import.meta.url)('../codigo.js')(I);
const ruta = new URL('pruebas/casos.json', aqui);
const casos = fs.existsSync(ruta) ? JSON.parse(fs.readFileSync(ruta)) : { bien: [], mal: [] };

const visto = new Set(casos.bien.flatMap(x => x.sobre.c.flatMap(([d, p, z]) => ['d' + d, 'p' + p, ...z.map(q => 'q' + q)])));
const faltan = (l, marca) => l.filter(x => !visto.has(marca + x));
const dibujos = faltan(I.d, 'd'), papeles = faltan(I.p, 'p'), pinturas = faltan([...I.c, ...I.m], 'q');
const nombres = ['', 'Sofi', 'Ñandú 9', 'Zoë', '李小龙', 'João Pedro', 'ЖЖЖЖЖЖЖЖЖЖЖЖ'], todas = [...I.c, ...I.m];
let vuelta = casos.bien.length;
while (dibujos.length || papeles.length || pinturas.length) {
  const cuantas = [5, 1, 3, 2, 4][vuelta % 5], c = [];
  for (let q = 0; q < cuantas; q++) {
    const d = dibujos.shift() ?? I.d[(vuelta * 7 + q) % I.d.length], p = papeles.shift() ?? I.p[(vuelta * 5 + q) % I.p.length];
    // Una de cada cinco sin pintar.
    const z = Array.from({ length: I.z[I.d.indexOf(d)] }, (_, i) => i % 5 == 4 ? null : pinturas.shift() ?? todas[(vuelta * 31 + q * 17 + i * 13) % todas.length]);
    c.push([d, p, z, q == vuelta % cuantas ? 1 : 0]);
  }
  const sobre = { n: nombres[vuelta % nombres.length], k: vuelta % 5, c };
  casos.bien.push({ link: encode(sobre), sobre });
  vuelta++;
}
if (!casos.mal.length) {
  const l = casos.bien[1].link;
  casos.mal.push('', 'a', 'a0', l.slice(0, -1), l.slice(0, -4), l + 'z', l.slice(0, 9) + (l[9] == 'x' ? 'y' : 'x') + l.slice(10), 'b' + l.slice(1), l.slice(1), l.slice(0, 5) + '-' + l.slice(6), 'a' + 'z'.repeat(1000));
}
fs.writeFileSync(ruta, '{"bien": [\n' + casos.bien.map(x => JSON.stringify(x)).join(',\n') + '\n],\n"mal": [\n' + casos.mal.map(x => JSON.stringify(x)).join(',\n') + '\n]}\n');
console.log(casos.bien.length, 'sobres,', casos.mal.length, 'links rotos');
