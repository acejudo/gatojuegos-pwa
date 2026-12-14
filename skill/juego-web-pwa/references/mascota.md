# Mascota que reacciona a la partida

La plantilla trae un gato en SVG a la derecha del título que reacciona a lo que pasa. Da personalidad sin meter ruido. Esta guía explica cómo está hecho, cómo engancharlo a un juego nuevo y cómo cambiar el animal.

## Por qué SVG y no un emoji

Los emojis se dibujan distinto en cada sistema y en Android antiguos salen anticuados o como un cuadrado. Un SVG propio se ve igual en todas partes, encaja con la paleta del juego y cambia de cara moviendo solo unas piezas.

## Cómo está hecho

- **Marcado fijo**: el SVG está en el HTML (`#pet` dentro de `#petw`), no se genera desde JS, así que la CSP no se ve afectada. Los atributos de presentación (`fill`, `stroke`, `font-size`) están permitidos; los `style="…"` no.
- **Caras con `data-f`**: cada pieza que cambia lleva la clase `v` (oculta por defecto) y una `c-…`. El CSS muestra las piezas de cada cara:

  | Cara | Piezas | Cuándo |
  |---|---|---|
  | `idle` | `c-eo` (ojos abiertos, parpadean) + `c-mw` (boca "w") | Reposo |
  | `hello` | `c-eh` (ojos ^^) + `c-mo` (boca abierta); la cabeza se inclina | Al abrir el juego, nivel nuevo, reinicio |
  | `happy` | `c-eh` + `c-mo`; da un saltito (`.hop`) | Buen movimiento (cerrar un bote, completar una fila…) |
  | `party` | `c-eh` + `c-mo` + `c-st` (estrellas); salta | Victoria |
  | `worried` | `c-eo` + `c-br` (cejas) + `c-mf` (boca triste) + `c-sw` (gota de sudor) | Atascado, pista sin solución, Reiniciar armado |
  | `think` | `c-el` (ojos mirando arriba) + `c-mr` (boca "o") | Al dar una pista |
  | `sleep` | `c-ec` (ojos cerrados) + `c-mw` + `c-z` ("z" que sube) | Tras 40 s sin tocar nada |
  | `angry` | `c-an` (ojos entornados, cejas en V, boca con colmillos y `c-ag`, marca de enfado roja que late); orejas aplastadas y tiembla | Al tocar el gato 4 veces en menos de 1,5 s |

- **Cejas de preocupación**: el extremo interior más alto que el exterior (`M17.5 30.5l7.5-3`). Al revés parece enfadado.
- **Bocadillo `#say` fuera de `#pet`**: es hermano del gato dentro de `#petw`; si estuviera dentro, se inclinaría y saltaría con él. Texto con `textContent`; el borde puede tomar un color con `style.setProperty('--say', color)` (por ejemplo, el del bote que se acaba de cerrar).
- **Movimiento reducido**: `.pet, .pet * {animation:none!important}`; solo cambia de cara.

## API

```js
petSay(cara, frase = '', ms = 1800, color)  // cambia la cara y muestra la frase; vuelve a 'idle' tras ms
```

- **El bocadillo dura el doble que la cara** (`ms*2`): la cara vuelve a `idle` tras `ms`, pero la frase se queda `ms*2` para que dé tiempo a leerla. Con menos tiempo el texto desaparece antes de poder leerlo; no lo acortes. Pasa a `petSay` el tiempo pensado para la cara.

- Frases al azar de `PH` con `Math.random`. Si el juego usa un RNG con semilla para los niveles, **no** lo uses aquí: cada llamada movería la secuencia y los niveles dejarían de ser deterministas.
- `petSay` no toca el estado del juego, así que no necesita `if(busy)return;`.
- Si `S.opts.pet` está desactivado, no hace nada.
- `nap()` reinicia la cuenta para dormirse; cualquier `pointerdown` lo despierta ("¡Ay! Me había dormido").
- Tocar el gato: "¡Miau!", "¡Prrr!".
- **Enfado al tocarlo mucho** (ya en la plantilla): 4 toques en menos de 1,5 s → `petSay('angry', pick(PH.angry), 3500)` y bufido (`sndHiss`: ruido por un paso banda de 3,2–4,8 kHz más un gruñido grave muy flojo, 0,75 s). Durante esos 3,5 s ignora los toques (`angryT`); al acabar vuelve a `idle` y se quita su bocadillo (sin esperar al `ms*2`, solo si sigue siendo la frase del enfado). Se aplica igual en juegos que ya existían: el SVG de `c-an` usa solo `#2a1f5c`, blanco y rojo, así que encaja en las dos paletas.
- **Si el gato es el protagonista y el bocadillo lleva el diálogo de la partida** (como en Zarpitas/adivina-pwa: `say` deja la frase hasta la siguiente y `sayTmp` pone una pasajera y luego devuelve el diálogo), lo que dura el doble son las frases pasajeras (`ms*3` en vez de `ms*1.5`), y el enfado pone su frase como pasajera durante 3,5 s y después devuelve el diálogo. Con cuerpo visible, la cola también se eriza (`.tail{stroke-width:24px}`) y tiembla la `.head`, no todo el SVG.

## Engancharlo a un juego nuevo

Piensa qué momentos del juego merecen reacción y llama a `petSay` en ellos; con 4–6 enganches basta:

1. Arranque: `setTimeout(()=>petSay('hello','¡Hola!',2200),500)` (ya en la plantilla). Si al cargar la partida ya estaba ganada, no saludes: celebra.
2. Nivel nuevo / reinicio con progreso: `hello`.
3. **Buen movimiento** del juego (el equivalente a cerrar un bote): `happy`, mejor con el color de la pieza. No en cada movimiento normal: perdería la gracia.
4. Victoria: `party` (antes de mostrar la tarjeta de victoria).
5. Atasco / error / acción destructiva armada: `worried` sin frase si ya hay un aviso (toast) con el texto.
6. Pista: `think`.

7. **Ánimo cada pocos pasos** (ya en la plantilla): en niveles largos los buenos movimientos tardan en llegar y el gato se queda mudo. `quiet` cuenta los movimientos desde la última frase (se pone a 0 en `petSay` con frase); al llegar a `quietMax` (5–8 al azar) dice algo de `PH.cheer` ("¡Sigue así!", "¡Vas bien!"…).
8. **"Ya casi"**: cuando una jugada deja algo a un paso de completarse (en Trasvase, un bote con 3 de 4 del mismo color y nada más), `PH.almost`. Solo si el gato no habló en la jugada anterior (`quiet>1`), para que no repita "¡Ya casi!" seguido.
9. **Hitos de progreso** al completar algo: "¡Ya vas por la mitad!" (en niveles con bastantes piezas) y "¡Solo queda uno!".

Si en una misma jugada pasan varias cosas, prioriza: victoria > atasco > buen movimiento/hito > casi > ánimo. Comprueba el ritmo jugando un nivel largo entero (calcula la solución en Node si el juego tiene solucionador) y registrando qué dice en cada movimiento: que no pase mucho sin hablar al principio ni hable en cada jugada al final.

Añade el interruptor "Mascota" en Ajustes (ya en la plantilla), `pet` en `opts` con `true` por defecto y en `check()` como `o.pet!==false`, para que partidas guardadas sin el campo lo tengan activado.

## Espacio en la cabecera

El gato va a la derecha del título: `.lvl{flex:0 1 auto}` y `.btns{margin-left:auto}`. Con todos los botones a la vista en un móvil estrecho no cabe todo, así que:

- `fit()` (al final de `render()` y en `document.fonts.ready`) reduce la letra del título (mín. 20 px) y de la línea de debajo (mín. 10 px) hasta que caben en una línea; título y subtítulo llevan `white-space:nowrap;overflow:hidden;text-overflow:ellipsis`.
- **Alineado con el título**: por defecto el flex lo centra con el bloque título + subtítulo y queda bajo. `fit()` lo desplaza con `transform: translateY(…)` en `#petw` para que su centro coincida con el de la línea del título (no lo pongas en `#pet`, que ya usa `transform` en sus animaciones).
- Por debajo de 375 px el gato mide 34 px en vez de 42.
- `header{position:relative;z-index:6}` para que el bocadillo quede por encima del tablero.

Compruébalo a 360, 390 y 1000 px con todos los botones activados y el texto más largo (nivel alto, muchos movimientos).

## Probar las caras

Script para `cdp-check.mjs` que dibuja las ocho caras en grande (evaluado desde DevTools, la CSP no lo bloquea):

```js
(async()=>{document.getAnimations().forEach(a=>a.cancel());
const o=document.createElement('div');Object.assign(o.style,{position:'fixed',inset:'0',zIndex:99,background:'#120c33',display:'flex',flexWrap:'wrap',gap:'18px',padding:'18px',alignContent:'flex-start'});
for(const f of ['idle','hello','happy','party','worried','think','sleep','angry']){const w=document.createElement('div');Object.assign(w.style,{color:'#fff',font:'14px sans-serif',textAlign:'center'});
const c=document.getElementById('pet').cloneNode(true);c.removeAttribute('id');c.dataset.f=f;c.style.width=c.style.height='150px';c.style.animation='none';c.querySelectorAll('*').forEach(x=>x.style.animation='none');
w.append(c,document.createTextNode(f));o.append(w)}
document.body.append(o);return 'ok'})()
```

Y una partida real: simula toques con `pointerdown` + `click` y registra `#pet.dataset.f` y el texto de `#say` tras cada jugada.

## Otro animal u otro estilo

Si el usuario quiere otra mascota (perro, búho, gota de agua, robot…), conserva el mecanismo y cambia solo el dibujo:

- Mismo `viewBox="0 0 64 64"`, cabeza centrada hacia `(32,37)`, ojos hacia `y≈35` y boca hacia `y≈45`, para que las piezas intercambiables encajen.
- Mantén las clases `c-…` y la tabla de caras; cambia solo los `path`.
- Colores claros sobre fondo oscuro (o al revés) con buen contraste a 42 px; revisa las caras en grande antes de darlo por bueno.
- Las frases pueden adaptarse al animal ("¡Guau!", "¡Uuh!") y al juego.
