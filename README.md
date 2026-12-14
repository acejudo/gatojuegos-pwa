# Gatojuegos

Recopilación de juegos sencillos para el móvil, sin anuncios, con un gato que juega contigo. Cada juego se instala como app (PWA) y funciona sin conexión.

Entra en: https://acejudo.github.io/gatojuegos-pwa/

## Qué hay

Una página con todos los juegos: al tocar uno se ve de qué va, una captura y el botón para jugar o compartirlo. Abajo, cómo instalar los juegos (y la propia recopilación) en iPhone, iPad y Android.

Los juegos viven cada uno en su repositorio y en su dirección (`https://acejudo.github.io/<repo>/`); esta página solo los enlaza.

## Añadir un juego

1. Una entrada más en la lista `GAMES` al principio del script de `index.html`.
2. Su icono en `iconos/<id>.svg` (copia del `icon.svg` del juego) y una captura de 390×780 a doble resolución en `capturas/<id>.webp` (780×390 si se juega en horizontal).
3. Las dos rutas en `FILES` de `sw.js`.
4. `node herramientas/preparar-publicacion.mjs`, commit y push.

## Hazte tus propios juegos

En [`skill/`](skill/) está la skill de Claude Code con la que están hechos estos juegos. Allí se explica cómo instalarla.

## Detalles

- No hay anuncios, analítica ni peticiones a terceros.
- Fuente: [Baloo 2](https://github.com/EkType/Baloo2), bajo licencia SIL Open Font License 1.1 (ver `OFL-Baloo2.txt`).
