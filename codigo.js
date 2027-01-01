// El link corto. Lleva solo letras y números, porque los chats cortan o cambian
// los otros signos. La primera letra dice el formato:
//
// «a», el de los sobres con sorteo: color y cantidad, cuál es la especial, el
// nombre y, por carta, dibujo, papel y una pintura por zona (0 sin pintar, 1 a
// 127 colores, 128 a 255 materiales).
// «b», el de los sobres del álbum: color y cantidad, el nombre y, por carta,
// dibujo, papel, brillo (0 la común, 1 a 255 los de la lista «b») y las pinturas.
//
// Cierra con un control: si el link llegó cortado, se nota y no abre otra cosa.
// El de «b» cuenta también la letra, para que uno no se lea como el otro.
//
// La app escribe lo mismo en Dart. Las dos se prueban con pruebas/casos.json. Si
// algo de acá tiene que cambiar, va con otra primera letra y «a» y «b» se siguen
// leyendo.
//
// Un sobre es {n: nombre, k: color del sobre, c: [[dibujo, papel, [pintura o
// null por zona], brillo], …]}. El brillo es 0 en la común, 1 en la especial de un
// sobre «a», que va sobre su papel, y en uno «b» el nombre del brillo.
function sobreCodec(I) {
  const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const sum = b => { let h = 2166136261; for (const x of b) h = Math.imul(h ^ x, 16777619) >>> 0; return [h >>> 24, h >>> 16 & 255]; };
  // Un 1 adelante, para no perder los ceros del principio.
  const pack62 = b => {
    let n = BigInt(1), s = '';
    for (const x of b) n = n * BigInt(256) + BigInt(x);
    while (n) { s = ABC[Number(n % BigInt(62))] + s; n /= BigInt(62); }
    return s;
  };
  const open62 = s => {
    let n = BigInt(0);
    for (const c of s) { const k = ABC.indexOf(c); if (k < 0) throw Error('letra'); n = n * BigInt(62) + BigInt(k); }
    const b = [];
    while (n > BigInt(1)) { b.push(Number(n % BigInt(256))); n /= BigInt(256); }
    if (n != BigInt(1)) throw Error('control');
    return b.reverse();
  };
  const encode = ({ n, c, k }) => {
    const at = (l, v) => { const i = l.indexOf(v); if (i < 0) throw Error('sin número: ' + v); return i; };
    if (c.length < 1 || c.length > 5) throw Error('de 1 a 5 cartas');
    const name = [...new TextEncoder().encode(n || '')];
    // Con una especial del sorteo es de los de antes; los demás van en «b».
    const old = c.some(x => x[3] === 1);
    const b = [(k | 0) << 3 | c.length, ...old ? [c.findIndex(x => x[3]) + 1] : [], name.length, ...name];
    for (const [d, p, z, s] of c) {
      if (old && s && s !== 1) throw Error('dos formatos');
      if (z.length != I.z[at(I.d, d)]) throw Error('zonas de ' + d);
      b.push(at(I.d, d), at(I.p, p), ...old ? [] : [s ? 1 + at(I.b, s) : 0], ...z.map(q => !q ? 0 : q[0] == '#' ? 1 + at(I.c, q) : 128 + at(I.m, q)));
    }
    return old ? 'a' + pack62([...b, ...sum(b)]) : 'b' + pack62([...b, ...sum([98, ...b])]);
  };
  const decode = s => {
    const old = s[0] == 'a';
    if (!old && s[0] != 'b' || s.length > 900) throw Error('formato');
    const b = open62(s.slice(1)), end = b.splice(-2), ok = sum(old ? b : [98, ...b]);
    if (ok[0] != end[0] || ok[1] != end[1]) throw Error('control');
    let i = 0;
    const h = b[i++], rare = old ? b[i++] : 0, l = b[i++], n = new TextDecoder().decode(Uint8Array.from(b.slice(i, i += l))), c = [];
    for (let q = 0; q < (h & 7); q++) {
      const d = b[i++], p = I.p[b[i++]], s = old ? +(q == rare - 1) : b[i++] && I.b[b[i - 1] - 1], z = b.slice(i, i += I.z[d]).map(v => v > 127 ? I.m[v - 128] : v ? I.c[v - 1] : null);
      if (!I.d[d] || !p || s === undefined || z.length != I.z[d] || z.includes(undefined)) throw Error('carta');
      c.push([I.d[d], p, z, s]);
    }
    if (!c.length || i != b.length) throw Error('largo');
    return { n, c, k: h >> 3 };
  };
  return { encode, decode };
}
if (typeof module != 'undefined') module.exports = sobreCodec;
