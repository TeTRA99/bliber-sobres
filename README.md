# Sobres de figuritas

La página donde se abren los sobres de Paint Time!, de Bliber: https://sobres.bliber.com

El contenido de cada sobre viaja en el link, después del `#`: no se guarda en
ningún servidor, y la página no pide nada a otros sitios.

- `/`, `/en/` y `/pt/`: la misma página con la tarjeta del chat en cada idioma.
  Al abrirla se ve en el idioma del teléfono, si es uno de los tres.
- `codigo.js`: el link. `sobre.js` y `sobre.css`: la página.
- `numeros.json`: el número de cada dibujo, papel, color y material dentro del
  link. **Nunca se reordena ni se borra nada; lo nuevo va al final.**
- `pruebas/casos.json`: links congelados que tienen que leerse siempre igual. La
  app usa los mismos en su prueba.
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
