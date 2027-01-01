"""Suma a numeros.json lo que la app tenga de nuevo, siempre al final.

REGLA: en numeros.json nunca se reordena, se cambia ni se borra nada. Cada link
ya mandado guarda esos números; si uno cambia de dueño, el sobre muestra otra
cosa. Este script solo agrega, y se niega si un dibujo ya numerado cambió sus
zonas: en ese caso el dibujo nuevo tiene que llevar otro id en la app.

    python3 herramientas/numeros.py [carpeta de la app]

Después: herramientas/armar.py, herramientas/casos.mjs y las pruebas.
"""
import hashlib, json, re, sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent.parent
APP = Path(sys.argv[1] if len(sys.argv) > 1 else AQUI.parent / 'PaintTime')
ids = json.loads((AQUI / 'numeros.json').read_text())

catalogo = json.loads((APP / 'assets/catalog.json').read_text())
dibujos = {x['id']: len(x['regions']) for p in catalogo['packs'] for x in p['drawings']}
papeles = re.findall(r"Paper\.\w+\('(\w+)'", (APP / 'lib/data/papers.dart').read_text())
paleta = (APP / 'lib/data/palette.dart').read_text().split('];')[0]
colores = ['#' + c.lower() for c in re.findall(r'Color\(0xFF([0-9A-Fa-f]{6})\)', paleta)]
# Los brillos del álbum (CardShine). Una app de antes no los tiene.
cartas = APP / 'lib/data/cards.dart'
brillos = re.findall(r'^  (\w+)[,;]$', cartas.read_text().split('enum CardShine {')[1].split(';')[0] + ';', re.M) if cartas.exists() else []
materiales = re.findall(r"^    '([a-z0-9_]+)',$", (APP / 'lib/data/materials.dart').read_text(), re.M)


def mapa(d):
    return hashlib.sha256((APP / f'assets/drawings/{d}/regions.bin').read_bytes()).hexdigest()[:16]


mal = [d for d, z, m in zip(ids['d'], ids['z'], ids['mapa']) if d in dibujos and (dibujos[d] != z or mapa(d) != m)]
if mal:
    sys.exit(f'Cambiaron las zonas de dibujos ya numerados: {mal}. No se tocó nada.')

for lista, todos, tope in (('p', papeles, 255), ('c', colores, 127), ('m', materiales, 128), ('b', brillos, 255)):
    nuevos = [x for x in todos if x not in ids[lista]]
    ids[lista] += nuevos
    assert len(ids[lista]) <= tope, f'no entran más en «{lista}»'
    print(lista, 'nuevos:', nuevos)
for d, z in dibujos.items():
    if d not in ids['d']:
        assert z <= 84, f'{d}: el mapa de zonas de la página llega a 84'
        ids['d'].append(d)
        ids['z'].append(z)
        ids['mapa'].append(mapa(d))
        print('dibujo nuevo:', d)
assert len(ids['d']) <= 255
(AQUI / 'numeros.json').write_text(json.dumps(ids, indent=0) + '\n')
