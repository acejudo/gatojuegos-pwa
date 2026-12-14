# Sonido sintetizado

La plantilla trae efectos de sonido generados con la Web Audio API. No hay archivos de audio: el juego sigue en un solo `index.html`, funciona sin conexión, no descarga nada y la CSP no cambia (Web Audio no depende de `media-src`).

Viene **activado por defecto** con interruptor "Sonido" en Ajustes (`opts.sound`, en `check()` como `o.sound!==false`). Al activarlo suena una muestra.

## Reglas

- **Solo tras un toque.** Los móviles no dejan sonar una web hasta que el usuario toca. `audio(true)` crea el `AudioContext` dentro de un `pointerdown` en captura; cualquier otra llamada usa `audio()` sin argumento, que devuelve `null` si aún no existe. Si se creara fuera de un toque (por ejemplo al mostrar la victoria al arrancar), Chrome muestra un aviso de autoplay en la consola.
- **Una salida común** `OUT` (ganancia .9) para todo. Mide el pico (ver "Probar") y mantenlo por debajo de ~0,5: varios sonidos pueden solaparse.
- **Sonidos cortos y suaves**: 50–500 ms, envolvente con ataque rápido y caída exponencial (`tone()` ya lo hace). Nada de música de fondo salvo que el usuario la pida.
- **Que el sonido cuente lo que pasa.** Lo mejor es que dependa del estado: en Trasvase, las burbujas del vertido suben de tono a medida que se llena el bote destino, como al llenar una botella de verdad.
- En iPhone, el modo silencio puede silenciar Web Audio: es del sistema. Avísalo si el usuario dice que no oye nada.

## Recetas

`tone(f, {f2, t, d, type, v})` es la pieza básica: frecuencia `f` (con barrido opcional hasta `f2`), empieza en `t` segundos, dura `d`, tipo de onda y volumen.

| Efecto | Receta | Uso |
|---|---|---|
| Blip de jugada | `tone(f,{f2:f*1.5,d:.08,v:.2})` | Cada movimiento (si no hay uno más propio) |
| "Plop" + nota (`sndGood`) | barrido 700→140 Hz en 80 ms + triángulo 1568 Hz (y 2349 Hz más bajo) a los 90 ms | Buen movimiento: cerrar un bote, completar una fila |
| Arpegio (`sndWin`) | triángulos 523, 659, 784, 1047, 1319 Hz cada 90 ms | Victoria |
| Golpecito (`sndBad`) | barrido 150→90 Hz, 130 ms | Movimiento no válido, junto al temblor |
| Maullido (`sndMeow`) | sierra 520→820→560 Hz por un filtro paso banda (Q 5) que va 1700→2300→900 Hz, ~0,5 s | Tocar la mascota |

### Ejemplo de sonido que depende del estado: el vertido de Trasvase

```js
// Burbujas cuyo tono sube del nivel 'from' al 'from+k' del bote destino, sobre un siseo de agua.
// NOISE: un AudioBuffer de 1 s de ruido blanco creado junto al contexto.
function sndPour(from,k){
  const a=audio();if(!a)return;
  const dur=.42,t0=a.currentTime,n=3+k*3;
  const src=a.createBufferSource(),bp=a.createBiquadFilter(),g=a.createGain();
  src.buffer=NOISE;bp.type='bandpass';bp.frequency.value=900;bp.Q.value=.8;
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.07,t0+.05);g.gain.linearRampToValueAtTime(0,t0+dur);
  src.connect(bp);bp.connect(g);g.connect(OUT);src.start(t0);src.stop(t0+dur+.05);
  for(let i=0;i<n;i++){
    const p=i/(n-1),fill=(from+k*p)/CAP,f=260*Math.pow(2,fill*1.6)*(1+(Math.random()-.5)*.12);
    tone(f,{f2:f*1.7,t:p*(dur-.06)+Math.random()*.02,d:.06,v:.2});
  }
}
```

Lánzalo cuando empieza la animación correspondiente y hazlo durar lo mismo que ella.

## Probar

No se puede escuchar desde Chrome headless, pero sí medir. Arranca Chrome con `--autoplay-policy=no-user-gesture-required` y, en el script de `cdp-check.mjs`, sustituye `window.AudioContext` por una subclase antes del primer toque: cuenta los osciladores creados y conecta un `AnalyserNode` al primer `createGain()` (la salida `OUT`) para medir el pico.

```js
let an=null,osc=0,peak=0;const O=window.AudioContext;
window.AudioContext=class extends O{constructor(){super();let first=true;const cg=this.createGain.bind(this),co=this.createOscillator.bind(this);
 this.createGain=()=>{const g=cg();if(first){first=false;an=this.createAnalyser();an.fftSize=1024;g.connect(an)}return g};
 this.createOscillator=()=>{osc++;return co()}}};
const buf=new Float32Array(1024);setInterval(()=>{if(!an)return;an.getFloatTimeDomainData(buf);for(const x of buf)peak=Math.max(peak,Math.abs(x))},15);
```

Comprueba: cada acción crea osciladores, el pico queda bajo 0,5, no hay errores ni avisos en consola, y con el sonido desactivado no se crea ninguno. Después **pide al usuario que lo escuche en su móvil**: el resultado lo juzga el oído, y es fácil ajustar tonos, volumen o duración según lo que diga.
