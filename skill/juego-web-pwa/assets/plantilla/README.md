# __NOMBRE__

__DESCRIPCION__ Sin anuncios. Se instala como app (PWA) y funciona sin conexión.

Juega en: https://__USUARIO__.github.io/__REPO__/

## Cómo se juega

(Explica la mecánica en dos o tres frases.)

## Instalar en el móvil

- **iPhone / iPad**: abre la página en Safari → Compartir → Añadir a pantalla de inicio.
- **Android**: abre la página en Chrome → ⋮ → Instalar app.

## Detalles

- El progreso se guarda en el navegador. No hay anuncios, analítica ni peticiones a terceros.

## Actualizar

Antes de cada publicación ejecuta `node herramientas/preparar-publicacion.mjs`: recalcula la Content-Security-Policy (que autoriza el script y el CSS de `index.html` por hash) y sube la versión de `CACHE` en `sw.js` para que los móviles descarguen la nueva versión. Mientras desarrollas, tras cambiar el script o el CSS basta con `node herramientas/actualizar-csp.mjs`.
