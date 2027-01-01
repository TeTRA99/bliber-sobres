// Saca las cartas de unos links tal como las pinta la página, para ponerlas al
// lado de las de la app (test/shots/card_faces_shots.dart, allá).
//     node herramientas/cartas.mjs links.json carpeta [inclinadas]
// links.json es {nombre: link}. Deja carpeta/pagina_<nombre>_<n>_<dibujo>.png.
import fs from 'node:fs';
import { abrir, servir } from './chrome.mjs';
const [, , lista, salida, inclinadas] = process.argv;
const poses = [['', 0, 0, 0], ...inclinadas ? [['_izquierda', -.7, -.35, 1], ['_derecha', .7, .35, 2]] : []];
// La carta quieta en una pose y un momento, sin el reloj de la página.
const s = await servir((f, b) => f != 'sobre.js' ? b : b.toString().replace('let ready;', `let ready;window.sacar=(i,x,y,t)=>{clock=t*1000;draw(i,x,y);return glc.toDataURL()};window.orden=()=>[...recipe].sort((x,y)=>(x[3]?1:0)-(y[3]?1:0)).map(r=>r[0]);`));
fs.mkdirSync(salida, { recursive: true });
// De a cuatro navegadores, para no ahogar la Mac.
const cola = Object.entries(JSON.parse(fs.readFileSync(lista)));
const turno = async () => { for (let x; x = cola.shift();) await sacar(x); };
const sacar = async ([nombre, link]) => {
  const c = await abrir({ idioma: 'es' });
  await c.ir(s.url + '#' + link); await c.lista();
  const titulo = await c.titulo(), orden = await c.E('orden()');
  if (titulo != 'Rasga el sobre') throw Error(`${nombre}: ${titulo}`);
  for (const [i, d] of orden.entries()) for (const [pose, x, y, t] of poses)
    fs.writeFileSync(`${salida}/pagina_${nombre}_${i + 1}_${d}${pose}.png`, Buffer.from((await c.E(`sacar(${i},${x},${y},${t})`)).split(',')[1], 'base64'));
  if (c.errores.length) throw Error(nombre + ': ' + c.errores);
  await c.cerrar();
};
await Promise.all([turno(), turno(), turno(), turno()]);
s.cerrar();
