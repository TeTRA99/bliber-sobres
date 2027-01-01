"""Arma la página: las láminas desde la app y un index.html por idioma.

    uv run --with pillow --with numpy --with scipy herramientas/armar.py [carpeta de la app]
    python3 herramientas/armar.py --paginas      (solo los tres index.html)
    uv run --with pillow herramientas/armar.py --brillos [carpeta de la app]
                                                 (solo los fondos de los brillos)

Los ajustes (dirección y fichas de las tiendas) están en ajustes.json. Una
insignia se ve recién cuando la dirección de su ficha está puesta ahí.
"""
import gzip, hashlib, json, re, struct, sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent.parent
sobra = [a for a in sys.argv[1:] if not a.startswith('--')]
APP = Path(sobra[0] if sobra else AQUI.parent / 'PaintTime') / 'assets'
ANCHO = 900
ids = json.loads((AQUI / 'numeros.json').read_text())
ajustes = json.loads((AQUI / 'herramientas/ajustes.json').read_text())
textos = json.loads((AQUI / 'herramientas/textos.json').read_text())


def guardar(im, ruta, **k):
    ruta = AQUI / ruta
    ruta.parent.mkdir(parents=True, exist_ok=True)
    im.save(ruta, **k)


def dibujo(d, zonas, mapa, paquete, x, sueltos):
    import numpy as np
    from PIL import Image
    from scipy import ndimage
    crudo = (APP / f'drawings/{d}/regions.bin').read_bytes()
    assert hashlib.sha256(crudo).hexdigest()[:16] == mapa, f'{d}: cambió su mapa de zonas'
    crudo = gzip.decompress(crudo)
    w, h, n = struct.unpack('<HHH', crudo[5:11])
    assert n == zonas == len(x['regions']) <= 84, d
    s = ANCHO / w
    alto = round(h * s)
    a = np.frombuffer(crudo[11:], np.uint8).reshape(h, w)
    lab = np.array(Image.fromarray(a).resize((ANCHO, alto), 0))
    # La figura blanca trae 14 puntos de margen (write_figure, en la app).
    fi = Image.open(APP / f'drawings/{d}/figure.webp').convert('RGBA')
    fig = np.array(fi.resize((ANCHO, alto), box=(14, 14, fi.width - 14, fi.height - 14)))[..., 3]
    linea = Image.open(APP / f'drawings/{d}/line.webp').convert('RGBA').resize((ANCHO, alto), Image.LANCZOS)
    lleno = ndimage.binary_fill_holes((lab > 0) | (np.array(linea)[..., 3] > 120))
    # Zona por 3 y 255 lo que es blanco sin ser zona. Con lugar entre un
    # número y el otro: hay navegadores que ensucian apenas lo que se lee.
    lab = np.where((lab == 0) & (fig > 200) & lleno, 85, lab)
    guardar(linea, f'dibujos/{d}/linea.webp', quality=86, alpha_quality=92, method=4)
    if not (AQUI / f'dibujos/{d}/zonas.png').exists():  # una vez hecho, no se toca
        guardar(Image.fromarray((lab * 3).astype(np.uint8)), f'dibujos/{d}/zonas.png', optimize=True)
    st = x['sticker']['shape'] + '_' + x['sticker']['paint']
    em = Image.open(APP / f'stickers/{st}.webp').convert('RGBA')
    em = em.crop(em.getbbox())
    em.thumbnail((240, 240))
    guardar(em, f'dibujos/{d}/sticker.webp', quality=88, method=6)
    datos = dict(
        # El ancho del dibujo entero: con él, el tornasol tiene las mismas franjas.
        w=ANCHO, h=alto, full=x['w'], color=paquete['color'], name=x['name'], pack=paquete['title'],
        area=[r[4] for r in x['regions']],
        # De arriba a abajo de cada zona, para los degradados.
        span=[[round(r[1] * s), round(r[3] * s)] for r in x['regions']],
        loose=[dict(c=[round(v * s) for v in e['c']],
                    s=[[round(u * s), round(v * s)] for u, v in zip(e['shape'][0][::2], e['shape'][0][1::2])])
               for e in sueltos])
    (AQUI / f'dibujos/{d}/datos.json').write_text(json.dumps(datos, ensure_ascii=False, separators=(',', ':')))


def brillos():
    from PIL import Image
    # Lo que va detrás del dibujo en cada brillo, al tamaño de la app: el
    # diamante tiene que caer justo sobre marca/destellos.webp.
    for n, f in (('grano', 'fx_grain'), ('galaxia', 'magic_galaxy'), ('diamante', 'diamond_blue')):
        guardar(Image.open(APP / f'materials/{f}.webp').convert('RGB'), f'brillos/{n}.webp', quality=88, method=6)


def laminas():
    from concurrent.futures import ProcessPoolExecutor
    from PIL import Image

    catalogo = json.loads((APP / 'catalog.json').read_text())
    info = {x['id']: (p, x) for p in catalogo['packs'] for x in p['drawings']}
    sueltos = json.loads((APP / 'moves.json').read_text())['drawings']
    with ProcessPoolExecutor(6) as varios:
        hechos = []
        for d, zonas, mapa in zip(ids['d'], ids['z'], ids['mapa']):
            if d in info:
                p, x = info[d]
                p = dict(color=p['color'], title=p['title'])
                hechos.append(varios.submit(dibujo, d, zonas, mapa, p, x, sueltos.get(d, {}).get('loose', [])))
            else:  # ya no está en la app: queda la lámina de antes
                assert (AQUI / f'dibujos/{d}/datos.json').exists(), d
        for f in hechos:
            f.result()

    for m in ids['m']:
        if not m.startswith(('metal_', 'holo_')):  # esos los pinta la página
            t = Image.open(APP / f'materials/{m}.webp').convert('RGBA')
            t = Image.alpha_composite(Image.new('RGBA', t.size, '#fff'), t)  # la crayola deja ver el papel
            guardar(t.convert('RGB').resize((256, 256), Image.LANCZOS), f'pinturas/{m}.webp', quality=88, method=6)
    dart = (APP.parent / 'lib/data/papers.dart').read_text()
    for p in ids['p']:
        if (APP / f'papers/{p}.jpg').exists():
            im = Image.open(APP / f'papers/{p}.jpg').convert('RGB')
            q = min(im.width / 800, im.height / 1000)  # recortado, no estirado
            u, v = (im.width - 800 * q) / 2, (im.height - 1000 * q) / 2
            guardar(im.resize((800, 1000), Image.LANCZOS, box=(u, v, im.width - u, im.height - v)),
                    f'papeles/{p}.webp', quality=80, method=6)
    lisos = {i: '#' + c.lower() for i, c in re.findall(r"Paper\.solid\('(\w+)', Color\(0xFF(\w{6})\)", dart)}
    (AQUI / 'papeles/lisos.json').write_text(json.dumps(lisos))
    for n, f, w in (('tucan', 'toucan', 560), ('nombre', 'name_stacked', 640), ('nombre-linea', 'name_line', 700)):
        i = Image.open(APP / f'brand/{f}.png').convert('RGBA')
        i.thumbnail((w, w))
        guardar(i, f'marca/{n}.webp', quality=90, method=6)
    guardar(Image.open(APP / 'materials/fx_flakes.webp').convert('RGB').resize((512, 512), 0),
            'marca/destellos.webp', lossless=True)
    brillos()


def paginas():
    molde = (AQUI / 'herramientas/molde.html').read_text()
    marca = lambda f: f + '?v=' + hashlib.sha256((AQUI / f).read_bytes()).hexdigest()[:8]
    base = ajustes['base']
    lisos = json.loads((AQUI / 'papeles/lisos.json').read_text())
    # La versión de las láminas: si cambia una, se piden de nuevo.
    h = hashlib.sha256()
    for c in ('dibujos', 'pinturas', 'papeles', 'marca', 'brillos'):
        for f in sorted((AQUI / c).rglob('*.*')):
            h.update(f.read_bytes())
    datos = dict(ids={k: ids[k] for k in 'dzpcmb'}, solid=lisos, text=textos, art=h.hexdigest()[:8],
                 play=ajustes['play'], apple=ajustes['apple'])
    for l, t in textos.items():
        raiz = '' if l == 'es' else '../'
        campos = dict(IDIOMA=l, TITULO=t['title'], BAJADA=t['about'], TARJETA=base + ('tarjeta.jpg' if l == 'es' else f'tarjeta-{l}.jpg'), RAIZ=raiz,
                      ESTILO=raiz + marca('sobre.css'), CODIGO=raiz + marca('codigo.js'), SOBRE=raiz + marca('sobre.js'),
                      RASGA=t['rip'], DATOS=json.dumps(dict(datos, lang=l, root=raiz), ensure_ascii=False,
                                                       separators=(',', ':')).replace('<', '\\u003c'))
        p = re.sub(r'\{\{(\w+)\}\}', lambda m: campos[m[1]], molde)
        f = AQUI / ('index.html' if l == 'es' else f'{l}/index.html')
        f.parent.mkdir(exist_ok=True)
        f.write_text(p)


if __name__ == '__main__':
    if '--brillos' in sys.argv:
        brillos()
    elif '--paginas' not in sys.argv:
        laminas()
    paginas()
