# Gatojuegos: contexto del proyecto

Página que reúne todos los juegos PWA del usuario (los de `c:\Proyectos\juegos-pwa\*-pwa`, salvo esta misma carpeta, `gatojuegos-pwa`, que no es un juego) para pasar un solo enlace a amigos y familia. Se publica en el repositorio `acejudo/gatojuegos-pwa`, dirección `https://acejudo.github.io/gatojuegos-pwa/`. Los juegos siguen en sus repositorios y direcciones (`/<repo>/`). (Se pensó para la raíz, repositorio `acejudo.github.io`; el código usa rutas relativas y vale en los dos sitios.)

## Principios (no romperlos)

- Como los juegos: un único `index.html` sin dependencias, CSP por hash (`herramientas/actualizar-csp.mjs` tras cada cambio en el `<script>` o el `<style>`), nada de HTML como texto (`createElement` + `textContent`), LF siempre, sin anuncios ni peticiones a terceros, textos en español.
- Imágenes propias (copias en `iconos/` y `capturas/`): la página funciona sola y sin conexión aunque cambien los juegos.

## Vive por encima de los juegos: aislamiento

Todo `acejudo.github.io` es un mismo origen y esta página lo comparte con todos los juegos (y, si algún día pasa a la raíz, quedaría por encima de ellos). Por eso:

- **Service worker con ámbito `./index.html`** (`register('sw.js',{scope:'./index.html'})`), no `/`: así nunca controla las páginas de los juegos. Además, su `fetch` solo responde a los archivos de `FILES`; cualquier otra petición sigue sin tocarla. Al activarse borra solo las cachés `gatojuegos-`. Comprobado en local con 9 juegos: guardaba los 25 archivos (ahora son 27), controla `/index.html` y no controla `/parejas-pwa/`. La raíz `/` no queda controlada (sin conexión hay que entrar por la app instalada, que arranca en `/index.html`).
- **Manifiesto con `scope` y `start_url` `./index.html`**: los juegos quedan fuera del ámbito de la app instalada, así que se abren en una vista del navegador con botón de cerrar (en iPhone, si estuvieran dentro, no habría forma de volver). Chrome no da errores de instalación ni entrando por `/`.
- No guarda nada en `localStorage`.

## Estructura de `index.html`

- **juegos**: la lista `GAMES` (`id`, `repo`, `name`, `line`, `tags`, `desc`, `horiz` si se juega en horizontal, `cat`: dos frases con las que el gato propone ese juego; cortas, que quepan en una línea a 360 px). Orden: de lo más sencillo para peques a lo más largo.
- **portada**: cuadrícula de `.tile` con icono, nombre y frase. Es flex (no grid) para que la última fila, si queda incompleta, salga centrada; columnas con `--n`: 2 en móvil, 4 desde 560 px y 5 desde 820 px (con 10 juegos: 5 + 5, 4 + 4 + 2; con 3 columnas quedaría uno solo). Si cambia el número de juegos, revisa que la última fila no quede con una sola tarjeta en pantalla ancha.
- **cabecera**: título a la izquierda y gato a la derecha; `.top` deja un hueco de 42 px para que el bocadillo del gato no tape los botones.
- **ficha**: se abre con `#id` en la dirección (`hashchange`): el Atrás del móvil la cierra y se puede enlazar directamente (`acejudo.github.io/gatojuegos-pwa/#parejas`). Captura, etiquetas, ¡Jugar! (enlace a `/<repo>/`) y compartir. En móvil la captura se limita a `34vh` para que ¡Jugar! se vea sin desplazar.
- **compartir**: `navigator.share` y, si no hay, copia el enlace.
- **instalar**: pestañas iPhone/iPad y Android (se elige sola según el sistema); botón "Instalar Gatojuegos" con `beforeinstallprompt` en Chrome; "¿Problemas?" con los casos conocidos (progreso aparte en la app, iPhone en silencio, Android antiguo con "Unable to get provider").
- **haz los tuyos** (`#crea`): tras "Instalar", una caja que presenta la skill y enlaza a `github.com/acejudo/gatojuegos-pwa/tree/main/skill` (pestaña nueva). Es solo marcado: no toca el script ni el CSS.
- **gato**: la misma mascota y reacciones que en los juegos (saluda, se alegra al elegir, se duerme, se enfada si lo tocas 4 veces seguidas), con maullido y bufido sintetizados.
- **charla del gato** (`chat()`/`talk()`): cuando el bocadillo se oculta, a los 3–5 s propone un juego con una frase de `cat`; tocar el bocadillo abre su ficha. No repite ninguno de los últimos 4 juegos. Calla con la ficha abierta, con la pestaña oculta o si el gato no se ve (IntersectionObserver), y no interrumpe otra reacción. Tras 8 propuestas sin que lo toquen se duerme; al tocarlo despierta y vuelve a hablar.

## Capturas

Se sacan con Chrome headless como un móvil (390×780, `deviceScaleFactor` 2, WebP calidad 78; 780×390 para los juegos en horizontal), con el juego ya en marcha: cerrar la ayuda de primera visita (Zarpitas, Encaja), la ventana de nueva partida (Conquista) o hacer unas jugadas (Parejas). Pesan 15–90 KB.

## Probar

Local: hace falta servir Gatojuegos en la raíz y los juegos debajo, como en GitHub (copia en el scratchpad con los archivos de `git ls-files` de cada juego). Comprobar portada a 390 y 1000 px, una ficha vertical y la de Arquero (horizontal), Atrás, compartir, ¡Jugar! y `Page.getInstallabilityErrors`.

## Skill pública (`skill/`)

`skill/juego-web-pwa/` es una copia para descargar de la skill `~/.claude/skills/juego-web-pwa`, sin datos personales:
- el paso de añadir el juego a Gatojuegos es genérico;
- trae `scripts/cdp-check.mjs` (copiado de `endurecer-web-github`) para no depender de otra skill;
- no tiene frases sobre lo que pidió el usuario.

`_config.yml` la excluye de GitHub Pages: la plantilla no se publica como web en el mismo origen que los juegos. `preparar-publicacion.mjs` no cuenta `skill/` ni `_config.yml` como cambios publicados.

Para actualizarla, vuelve a copiar la skill y repite esos cambios. Después, `grep -rniE "acejudo|Proyectos|gmail|endurecer" skill/` no debe encontrar nada fuera de `skill/README.md` y `skill/LICENSE`.

## Decisiones tomadas

- Un solo enlace para todo; los enlaces que ya se habían pasado de cada juego siguen valiendo.
- En cada ficha se recuerda que el juego se instala por separado: cada uno es su propia app.

## Ideas pendientes

- Código QR para pasar la página en persona.
- Marcar los juegos nuevos con una etiqueta "Nuevo".
