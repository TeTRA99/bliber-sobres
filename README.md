# Sobres de figuritas

La página donde se abren los sobres de Paint Time!, de Bliber: https://sobres.bliber.com

El contenido de cada sobre viaja en el link, después del `#`: no se guarda en
ningún servidor, y la página no pide nada a otros sitios.

- `/`, `/en/` y `/pt/`: la misma página con la tarjeta del chat en cada idioma.
  Al abrirla se ve en el idioma del teléfono, si es uno de los tres.
- `codigo.js`: el link, en sus dos formatos: «a», el de los sobres con sorteo, y
  «b», el de los del álbum, que dice el brillo de cada figurita. Los dos se leen
  siempre. `sobre.js` y `sobre.css`: la página.
- `numeros.json`: el número de cada dibujo, papel, color, material y brillo dentro
  del link. **Nunca se reordena ni se borra nada; lo nuevo va al final.**
  Única excepción, el 1-1-2027, antes de que la app con sobres saliera a la
  tienda y con permiso del dueño: 17 dibujos rehechos, y tres marcos más ese
  mismo día, conservaron su número.
- `pruebas/casos.json`: links congelados que tienen que leerse siempre igual. La
  app usa los mismos en su prueba.
- `brillos/`: lo que va detrás del dibujo en las figuritas con brillo. Sus colores
  son `LOOK` en `sobre.js`, iguales a `ShineLook` en `card_art.dart` de la app, y el
  programa que las pinta (`FS`), igual a `shaders/card.frag`. Los colores de las
  cartas claras son `CLEAR`. Para comparar las dos: `herramientas/cartas.mjs`.
- «Guardar en el álbum» sale solo en un teléfono o una tableta, y abre la app con
  `bliber-painttime://sobre/CODIGO`. En Android, si no está, el navegador vuelve a
  esta misma página (`?sin`), que lo dice; un iPhone pondría un cartel de error, así
  que ahí se pregunta antes. Un link con `?dev` abre la app que se instala a mano
  (`bliber-painttime-dev`), y uno con `?ver` es el que la app mandó a abrir acá
  porque trae algo que no conoce: no ofrece guardarlo.
- `herramientas/ajustes.json`: la dirección y las fichas de las tiendas. La
  insignia de cada tienda sale cuando su ficha está puesta ahí.

## Cuando la app suma dibujos o pinturas

```
python3 herramientas/numeros.py
uv run --with pillow --with numpy --with scipy herramientas/armar.py
node herramientas/casos.mjs
node herramientas/zonas.mjs
node --test pruebas/*.test.mjs
```

Publicar la página **antes** que la versión de la app que los trae. Después de
tocar textos, ajustes, `sobre.js` o `sobre.css`: `python3 herramientas/armar.py
--paginas`. Si cambia el sobre dibujado, también `node herramientas/tarjetas.mjs`.
