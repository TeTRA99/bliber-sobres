// Anota la huella de zonas.png de los dibujos nuevos; las que ya están no se tocan.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const R = f => new URL('../' + f, import.meta.url), leer = f => JSON.parse(fs.readFileSync(R(f)));
const z = leer('pruebas/zonas.json');
for (const d of leer('numeros.json').d) z[d] ??= createHash('sha256').update(fs.readFileSync(R(`dibujos/${d}/zonas.png`))).digest('hex').slice(0, 16);
fs.writeFileSync(R('pruebas/zonas.json'), JSON.stringify(z).replace(/,/g, ',\n') + '\n');
