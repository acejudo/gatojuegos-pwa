# Skill `juego-web-pwa` para Claude Code

Esta es la receta con la que están hechos los juegos de Gatojuegos. Con ella, Claude Code crea juegos web sencillos para el móvil:

- Todo el juego cabe en un solo `index.html`, sin dependencias.
- Se instala como app (PWA) y funciona sin conexión.
- Va protegido desde el principio con una Content-Security-Policy por hash.
- Trae un gato que reacciona a la partida y sonidos sintetizados.
- Se publica gratis en GitHub Pages.

La skill está escrita en español y Claude te hablará en español mientras la usa.

## Instalarla

Copia la carpeta `juego-web-pwa` en la carpeta de skills de Claude Code:

- **Para todos tus proyectos**: `~/.claude/skills/juego-web-pwa/` (en Windows, `C:\Users\<tu usuario>\.claude\skills\juego-web-pwa\`).
- **Solo para un proyecto**: `<proyecto>/.claude/skills/juego-web-pwa/`.

Por ejemplo, desde una terminal:

```bash
git clone --depth 1 https://github.com/acejudo/gatojuegos-pwa.git
mkdir -p ~/.claude/skills
cp -r gatojuegos-pwa/skill/juego-web-pwa ~/.claude/skills/
```

Abre Claude Code y pídele algo como "hazme un juego de memoria para el móvil". La skill se activa sola.

## Qué necesitas

- [Node.js](https://nodejs.org/) 22 o posterior, para los scripts de CSP, iconos y comprobación.
- Google Chrome, para generar los iconos y comprobar el juego en modo headless.
- Python, solo para el servidor local de pruebas (`python -m http.server`).
- Una cuenta de GitHub, para publicar.

## Qué hay dentro

| Ruta | Para qué |
|---|---|
| `SKILL.md` | Instrucciones para Claude: principios, flujo, seguridad, caché y comprobación |
| `assets/plantilla/` | Plantilla del juego: `index.html`, service worker, manifiesto y herramientas de CSP y publicación |
| `references/` | Guías de la mascota, el sonido, el despliegue y la instalación en iOS y Android |
| `scripts/iconos.mjs` | Genera `icon-192.png` e `icon-512.png` a partir de `icon.svg` |
| `scripts/cdp-check.mjs` | Abre la página en Chrome headless y devuelve la consola, las infracciones de CSP, las peticiones y una captura |

Los scripts solo trabajan en tu ordenador: leen y escriben archivos del proyecto y hablan con Chrome en `127.0.0.1`. No envían nada a ningún sitio.

## Licencia

MIT (ver `LICENSE`). Los juegos que hagas con ella son tuyos.
