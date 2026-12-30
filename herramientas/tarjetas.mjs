// Dibuja la tarjeta que muestran los chats, una por idioma, con el mismo sobre
// de la página.   node herramientas/tarjetas.mjs
import fs from 'node:fs';
import { abrir, servir } from './chrome.mjs';
const textos = JSON.parse(fs.readFileSync(new URL('textos.json', import.meta.url)));
const s = await servir((f, b) => {
  if (f != 'sobre.js') return b;
  const t = b.toString(), a = t.replace(/packArt\(skin,recipe\.length,.*?\);\n/, "packArt(0,0,T('open'));\n");
  if (a == t) throw Error('cambió wrap() en sobre.js');
  return a;
});
await Promise.all(Object.keys(textos).map(async l => {
  const c = await abrir({ idioma: l });
  await c.ir(s.url); await c.lista();
  const url = await c.E(`(()=>{const c=document.createElement('canvas');c.width=1200;c.height=630;const g=c.getContext('2d');
    g.fillStyle='#ffc933';g.fillRect(0,0,1200,630);g.fillStyle='#ffd75c';for(let i=0;i<20;i++){g.beginPath();g.moveTo(600,315);g.arc(600,315,900,(i*18-90)*Math.PI/180,(i*18-81)*Math.PI/180);g.fill()}
    g.translate(600,315);g.rotate(-.06);g.shadowColor='#7a4a0080';g.shadowBlur=30;g.shadowOffsetY=14;g.imageSmoothingQuality='high';g.drawImage(document.getElementById('pack').top,-202,-290,404,580);return c.toDataURL('image/jpeg',.86)})()`);
  fs.writeFileSync(new URL(l == 'es' ? '../tarjeta.jpg' : `../tarjeta-${l}.jpg`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
  if (c.errores.length) console.log(l, c.errores);
  await c.cerrar();
}));
s.cerrar();
