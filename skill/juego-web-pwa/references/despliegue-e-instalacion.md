# Despliegue en GitHub Pages e instalación

## Publicar

1. **Crear el repositorio** en github.com (público: Pages gratis solo en públicos).
   - Descripción: una frase con qué es y que se instala como app.
   - **Sin** README, .gitignore ni licencia (ya están en local; si GitHub crea uno, el primer push choca).
   - Hash: SHA-1 (SHA-256 está en "preview" y no todas las herramientas lo admiten).
2. **Subir** (si `gh` no está instalado, con git):
   ```bash
   node herramientas/preparar-publicacion.mjs
   git init -b main
   git add -A
   git commit -m "Primera versión: juego, PWA y Content-Security-Policy por hash"
   git remote add origin https://github.com/<usuario>/<repo>.git
   git push -u origin main
   ```
   La primera vez Git puede abrir el navegador para iniciar sesión.
3. **Activar Pages**: `https://github.com/<usuario>/<repo>/settings/pages` → Source: **Deploy from a branch** → Branch: **main**, **/ (root)** → Save. Tarda 1–2 minutos (pestaña Actions, "pages build and deployment"). Sin este paso la URL da 404.
4. **URL**: `https://<usuario>.github.io/<repo>/`

## Comprobar lo publicado

```bash
curl -s "https://<usuario>.github.io/<repo>/?v=$RANDOM" | cmp - index.html && echo "publicado = local"
curl -s "https://<usuario>.github.io/<repo>/sw.js?v=$RANDOM" | grep "CACHE ="
```

Si `index.html` publicado no es idéntico byte a byte, los hashes de la CSP no valdrán (casi siempre por CRLF: revisa `git ls-files --eol index.html`, debe decir `i/lf`).

Pide al usuario que lo abra en el ordenador con DevTools:
- **Console** e **Issues**: sin infracciones de CSP.
- **Application → Service Workers**: `sw.js` "activated and is running"; **Cache storage** con la versión actual.
- **Application → Manifest**: iconos cargados.

Con Chrome headless también se puede comprobar en la URL real: `Page.getInstallabilityErrors` (vacío = instalable), `Page.getAppManifest` (sin errores), `navigator.serviceWorker.getRegistration()` y `caches.keys()`.

Si el usuario ve infracciones de CSP que en un Chrome limpio no aparecen, pídele que pruebe en incógnito: suelen ser extensiones que inyectan código.

## Actualizar

1. `node herramientas/preparar-publicacion.mjs`: recalcula la CSP y sube `CACHE` solo si hay cambios publicados y aún no se subió.
2. Commit y push a `main`; en 1–2 minutos está publicado. Los móviles reciben la versión nueva al abrir la app con conexión (a veces al segundo arranque).

## Instalar como app

### iPhone y iPad
1. Abrir la URL en **Safari** (desde iPadOS/iOS 16.4 también Chrome o Edge, pero Safari es lo más fiable).
2. Botón **Compartir** (cuadrado con flecha): en iPhone, barra inferior (en iOS 26 puede estar dentro de **⋯**); en iPad, arriba a la derecha.
3. **Añadir a pantalla de inicio** (si no aparece: "Editar acciones" al final de la lista). Si sale **Abrir como app web**, dejarlo activado.
4. **Añadir**.

### Android
1. Abrir la URL en **Chrome**.
2. Aviso **Instalar app** o menú **⋮ → Instalar app / Añadir a pantalla de inicio**.
3. **Instalar**.

Tras abrirla una vez con conexión, funciona en modo avión.

## Problemas conocidos

- **Aviso "Node.js 20 is deprecated… actions/upload-artifact@v4"** en Actions: viene del flujo que GitHub usa para publicar Pages, no del proyecto. No hay que hacer nada; sale en todos los repositorios con Pages desde rama hasta que GitHub lo actualice.
- **Progreso separado**: la app instalada tiene su propio almacenamiento, distinto del navegador (en iOS siempre). Si el juego tiene "Ir al nivel", que el usuario lo use para continuar. Cada dispositivo guarda su progreso.
- **Orientación**: `"orientation": "portrait"` en el manifiesto fija vertical en Android al instalar, también en tabletas; iPad lo ignora. Si el usuario quiere jugar en horizontal en tableta, quítalo (y comprueba el diseño apaisado).
- **Android antiguo: `java.lang.RuntimeException: Unable to get provider…`** al instalar o abrir: es un fallo de Android/Chrome, no del juego (una web no puede lanzar excepciones de Java). Pasos:
  1. Actualizar **Android System WebView** (la estable de Google LLC, *no* la "Dev"/"Beta"/"Canary") y **Chrome** desde Play Store. Si solo aparece "Desinstalar"/"Quitar actualizaciones", **no pulsarlo** (vuelve a la versión de fábrica): significa que no hay actualización.
  2. Reiniciar, borrar el icono roto y reinstalar desde Chrome; si Chrome está en la SD, moverlo a memoria interna o borrar su caché.
  3. Si WebView lleva años sin actualizarse (p. ej. "última actualización 2022"), la tableta ya no recibe soporte (Android 5–6 o similar) y la instalación como app no tiene arreglo: usar un **acceso directo** desde Chrome (se abre con barra del navegador, pero juego y guardado funcionan).
- **Navegadores antiguos**: CSS moderno como `color-mix()` (Chrome 111+, Safari 16.2+) no existe en dispositivos sin actualizar. Si el juego depende de él para algo esencial (p. ej. el color de las piezas), pon antes una declaración de respaldo simple (`background: var(--c);`).
