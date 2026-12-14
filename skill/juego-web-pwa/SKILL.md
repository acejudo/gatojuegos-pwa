---
name: juego-web-pwa
description: Crea juegos web sencillos (puzles, casuales, de un toque) como un único index.html sin dependencias, instalables como PWA, seguros desde el principio (Content-Security-Policy por hash) y publicados en GitHub Pages para jugar en móvil y tableta. Incluye plantilla de proyecto, service worker, manifiesto, generación de iconos, comprobación en Chrome headless, despliegue e instrucciones de instalación en iOS/Android con sus problemas conocidos. Úsala siempre que el usuario quiera hacer, empezar, ampliar o publicar un juego o minijuego web para el móvil, convertir un juego HTML en app/PWA, o subir un juego a GitHub Pages, aunque no diga "PWA" ni "skill".
---

# Juego web PWA de un solo archivo

Receta para juegos web pequeños que se juegan en el móvil, se instalan como app y se publican gratis en GitHub Pages. Sale de un proyecto real (Trasvase, un "water sort") y recoge lo que costó descubrir allí, para que el siguiente juego empiece bien en lugar de arreglarse al final.

Habla con el usuario en español y escribe los textos de la interfaz en español, salvo que pida otra cosa.

## Principios

Son la razón de ser del formato; si una petición los rompe, dilo antes de hacerlo.

- **Un solo `index.html`** con estilos, marcado y lógica. Sin frameworks, npm ni bundler: el usuario lo mantiene con Claude y lo abre con doble clic. `index.html` debe funcionar aunque se abra solo; el resto de archivos solo añade PWA y fuente.
- **Táctil primero**: vertical, una pantalla sin scroll, áreas táctiles de 44 px como mínimo, `touch-action: manipulation` (evita el zoom por doble toque sin bloquear el zoom con dos dedos: no uses `user-scalable=no`).
- **Sin anuncios, analítica ni peticiones a terceros.** La fuente se aloja en el repositorio.
- **Respeta `prefers-reduced-motion`** y usa `color-scheme` coherente con el diseño.
- **Si hay niveles, que sean deterministas** (RNG con semilla, como `mulberry32`): el nivel N es el mismo en cualquier dispositivo. Si se generan, valida que tienen solución.
- **Nada de `alert()`/`confirm()`**: las acciones destructivas piden un segundo toque. Esto incluye **Reiniciar** cuando hay progreso: suele estar al lado de Deshacer y se pulsa sin querer. Patrón probado: primer toque pone el botón en rojo y muestra un aviso; segundo toque en 3 s confirma; cualquier otro toque (`pointerdown` en captura) o el tiempo lo cancela; sin progreso, actúa directamente.

## Flujo

1. **Entender el juego.** Mecánica, cómo se gana/pierde, ayudas (deshacer, pista…) y cuáles vienen activadas por defecto. Si el usuario tiene una idea vaga, propón una versión mínima jugable y ofrece ampliarla.
2. **Copiar la plantilla** de `assets/plantilla/` a la carpeta del proyecto (incluidos `.gitattributes` y `.gitignore`) y sustituir los `__MARCADORES__` (ver la tabla de abajo).
3. **Programar el juego** dentro de `index.html`, siguiendo las reglas de seguridad y de estado de más abajo. Sustituye todo lo marcado como `EJEMPLO` y engancha la mascota y los sonidos a los momentos del juego (secciones "Mascota" y "Sonido").
4. **Iconos y fuente**: `icon.svg` propio y PNG generados con `scripts/iconos.mjs`; fuente alojada (sección "Fuente").
5. **CSP**: `node herramientas/actualizar-csp.mjs` cada vez que cambie el `<script>` o el `<style>` mientras desarrollas.
6. **Comprobar** en Chrome headless (sección "Comprobación").
7. **Documentar** en el `CLAUDE.md` del proyecto: reglas, estructura del script, decisiones e ideas pendientes. Es lo que permite retomar el juego en otra sesión.
8. **Publicar**: `node herramientas/preparar-publicacion.mjs` (comprueba LF, recalcula la CSP, verifica `FILES` y sube `CACHE` solo si hace falta) y luego commit y push. GitHub Pages e instalación: `references/despliegue-e-instalacion.md`.
9. **Enlazarlo desde la recopilación**, si el usuario tiene una página que reúne sus juegos: pregúntale dónde está y sigue las instrucciones de su `README.md` o `CLAUDE.md`. Ofrécelo al terminar un juego nuevo.

No hagas commit ni push sin que el usuario lo pida; dale los comandos u ofrece ejecutarlos.

### Marcadores de la plantilla

| Marcador | Dónde | Qué poner |
|---|---|---|
| `__NOMBRE__` | index.html, manifest, README, CLAUDE.md | Nombre visible del juego ("Trasvase") |
| `__SLUG__` | sw.js, index.html (`KEY`), CLAUDE.md | Minúsculas sin espacios; prefijo de caché y de `localStorage` |
| `__REPO__`, `__USUARIO__` | README, CLAUDE.md | Repositorio y usuario de GitHub |
| `__DESCRIPCION__` | index.html, manifest, README | Una frase |
| `__COLOR_FONDO__`, `__COLOR_TEMA__` | index.html, manifest | Hex del fondo y de la barra del sistema |

## Seguridad desde el principio

Todas las páginas de proyecto de un usuario en GitHub Pages (`usuario.github.io/<repo>/`) **comparten origen**: un script inyectado en una puede leer el `localStorage` de todas las demás. Por eso cada juego se protege a sí mismo y protege a los otros.

- **CSP por hash.** `index.html` empieza con `<meta http-equiv="Content-Security-Policy">` justo después de `<meta charset>`. `herramientas/actualizar-csp.mjs` calcula el sha256 del único `<script>` y del único `<style>` en línea y reescribe la etiqueta. Así se conserva el archivo único sin `'unsafe-inline'`. Si alguien edita el script y olvida recalcular, el juego sale en blanco también en local: es ruidoso a propósito.
- **Solo un `<script>` y un `<style>` en línea.** El registro del service worker va al final del script principal.
- **Nada de HTML como texto.** Pinta con `createElement`/`replaceChildren` y `textContent`. Los estilos dinámicos van por CSSOM (`el.style.width = …`, `el.style.setProperty('--c', …)`), que la CSP permite; los atributos `style="…"` (en el marcado o dentro de `innerHTML`) y los `onclick=` quedan bloqueados.
- **Valida lo que cargas de `localStorage`** campo a campo y reconstruye el objeto (tipos, rangos, longitudes); si algo no encaja, empieza de cero. La plantilla trae el patrón `check()`.
- **`connect-src 'self'`**, no `'none'`: con `'none'` el panel Manifest de DevTools no puede cargar los iconos y muestra infracciones de CSP aunque la instalación real funcione.
- **Saltos de línea LF siempre** (`.gitattributes` incluido): los hashes dependen de cada byte y con CRLF lo publicado no coincidiría.
- Live Server inyecta un script de recarga que la CSP bloquea: el juego va, pero hay que recargar a mano. Avísalo.


## Estado, animaciones y guardado

- Un objeto de estado `S` serializable; guarda en `localStorage[KEY]` tras cada acción, con el historial de deshacer acotado (unos 300 estados).
- **Las animaciones asíncronas bloquean con `busy`.** Todo lo que cambie `S` (reiniciar, deshacer, pista, ajustes, cambiar de nivel) empieza con `if(busy)return;`. Si no, al acabar la animación se aplica un movimiento sobre otro estado y se guarda un estado corrupto.
- Los tiempos de animación pasan por un `wait(ms)` que se acorta con movimiento reducido.
- El diseño se recalcula con un `ResizeObserver` (rotación, teclado, tabletas).
- Las reglas del juego como funciones puras sobre el estado: fáciles de probar con Node extrayendo el script.
- **Reiniciar con doble toque** (ya en la plantilla): si hay progreso, el primer toque pone el botón en rojo (`.arm`) y avisa; un segundo toque en 3 s reinicia; cualquier otro toque o el tiempo lo cancela (`disarm()` desde un `pointerdown` en captura). Sin progreso, reinicia al primer toque.

## Mascota

La plantilla trae un **gato en SVG a la derecha del título** que reacciona a la partida con caras y un bocadillo: saluda al empezar, se alegra con los buenos movimientos, celebra al ganar, se preocupa cuando hay problemas, piensa con las pistas, se duerme si nadie juega y, si lo tocas 4 veces muy seguidas, bufa y se enfada unos segundos. Se desactiva en Ajustes. Inclúyela en cada juego salvo que el usuario diga lo contrario.

## Sonido

La plantilla trae **efectos sintetizados con Web Audio** (sin archivos de audio), activados por defecto con interruptor en Ajustes: un sonido por jugada, otro para los buenos movimientos, arpegio de victoria, golpecito en movimientos no válidos y maullido al tocar la mascota. Sustituye el sonido de jugada de ejemplo por uno propio del juego, mejor si depende del estado (en Trasvase, el tono de las burbujas sube al llenarse el bote). Lee `references/sonido.md` para las reglas (solo tras un toque), las recetas y cómo medirlo en headless.

La plantilla también trae una **tarjeta de victoria** (`#win`, función `win()`) con botón grande y explosión de gotas de los colores del juego; adapta su texto y el botón ("Siguiente nivel" si hay niveles).

Al hacer el juego, decide qué momentos merecen reacción y llama a `petSay(cara, frase, ms, color)` en ellos. Lee `references/mascota.md` para engancharla, ajustar la cabecera (`fit()`), probar las caras o cambiar el gato por otro animal.

## Service worker y caché

`sw.js` de la plantilla hace caché primero y descarga los archivos con `cache: 'reload'` al instalarse. GitHub Pages sirve con `max-age=600`; sin `reload`, una versión nueva puede guardar en su caché el `index.html` antiguo de la caché HTTP.

**Cada cambio publicado sube la versión de `CACHE`** (`slug-v1` → `slug-v2`); si no, los móviles con la app instalada siguen con la versión vieja. No lo hagas a mano: `herramientas/preparar-publicacion.mjs` la sube solo si hay cambios publicados desde el último commit y aún no se subió (editar la línea con `sed` llegó a borrarla). Cada archivo nuevo va también en `FILES`.

**Las cachés se comparten entre juegos.** Todas las páginas de `usuario.github.io` usan el mismo almacén de cachés, así que al activarse, `sw.js` borra solo las versiones antiguas de su propio prefijo (`slug-`), nunca todas las que no sean la suya: eso dejaría sin modo offline a los demás juegos del usuario. Por lo mismo, `__SLUG__` debe ser único entre sus juegos (también da nombre a la clave de `localStorage`). El service worker solo se registra en https, así que en local no hay modo sin conexión: es normal.

## Fuente

Para alojar una Google Font (sin enviar la IP del jugador a Google):

```bash
curl -s -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36" \
  "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&display=swap"
```

Del CSS, toma la URL `woff2` del bloque `/* latin */` (si es variable, una sola sirve para todos los pesos), descárgala al proyecto y copia su licencia (`https://raw.githubusercontent.com/google/fonts/main/ofl/<familia>/OFL.txt`; la OFL exige acompañarla). Declárala con `@font-face` al principio del `<style>` (`font-weight: 400 800` si es variable), añade `<link rel="preload" … as="font" crossorigin>`, inclúyela en `FILES` de `sw.js` y cítala en el README.

## Iconos

Diseña `icon.svg` (512×512, fondo opaco que llegue a los bordes para que valga como `maskable`) y genera los PNG con Chrome headless:

```bash
node <skill>/scripts/iconos.mjs icon.svg      # escribe icon-192.png e icon-512.png al lado
```

Necesita Chrome arrancado con `--remote-debugging-port=9333` (ver "Comprobación").

## Comprobación

Usa `scripts/cdp-check.mjs` de esta skill (necesita Node 22 o posterior): carga la página en Chrome headless, recoge consola, infracciones de CSP y peticiones, y hace una captura.

```bash
python -m http.server 8082 --bind 127.0.0.1 --directory <proyecto> &
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --remote-debugging-port=9333 \
  --user-data-dir="<scratchpad>/chrome-prof" --no-first-run --hide-scrollbars about:blank &
node <skill>/scripts/cdp-check.mjs http://127.0.0.1:8082/ movil.png 390 [acciones.js] 2500
```

La ruta de Chrome es la de Windows; en macOS es `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` y en Linux `google-chrome`.

Comprueba como mínimo:
- Ancho 390 (móvil) y 1000; mira las capturas, no solo el informe.
- **El caso más apretado** (el nivel con más elementos, textos largos): que quepa sin scroll. Para la cabecera: 360 px con todos los botones activados, que el título siga en una línea junto al gato.
- Una partida real con `acciones.js` (pulsar, esperar a la animación, leer el estado guardado).
- `cspViolations` vacío y consola limpia. El aviso de `navigator.vibrate` sin toque real es esperable en headless.
- Que la CSP bloquea de verdad: inyecta un `<script>` y un `<img onerror>` y comprueba que no se ejecutan; guarda un estado manipulado en `localStorage` y comprueba que se descarta.
- Si hay generador de niveles, mide en Node el tiempo de generación de muchos niveles (p. ej. 1–300) y que ninguno caiga en el caso de emergencia.

Guarda capturas, perfiles de Chrome y scripts de prueba en el scratchpad, nunca en la carpeta del proyecto (se colarían en el commit). Al terminar, para los servidores y Chrome.

## Despliegue e instalación

Lee `references/despliegue-e-instalacion.md` al publicar o cuando el usuario pregunte cómo instalarlo o le falle: GitHub Pages paso a paso, cómo comprobar lo publicado, instalación en iPhone/iPad y Android, y problemas conocidos (aviso de Node 20 en Actions, Android antiguo con "Unable to get provider", progreso separado entre navegador y app).
