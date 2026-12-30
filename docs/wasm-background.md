# Fondo WASM (`#wasm-bg`)

Contrato para enchufar una animación de fondo compilada a WASM sin
reestructurar el sitio generado.

## Qué incluye el generador

- Toda página emite `<canvas id="wasm-bg" aria-hidden="true"></canvas>`
  inmediatamente después del `<body>` (debajo de todo el contenido).
- `static/css/wasm-bg.css` lo fija a pantalla completa entre el fondo de
  página y el contenido: `position: fixed; inset: 0; z-index: 0;
  pointer-events: none`. Las capas, de abajo hacia arriba: fondo de `html`
  (raíz, siempre primero) → decorados `::before` en `z: -1` → canvas →
  contenido posicionado y texto. Por eso el fondo de página vive en `html`
  y no en `body`, y `.expertise-section` no lleva `isolation: isolate`
  (ver `static/css/portfolio.css` y `static/css/motion.css`).
- `static/js/wasm-bg.js` (siempre cargado, al final del `<body>`) intenta
  instanciar el módulo en dos pasos:
  1. Si existe `window.WasmBackground` con un método `init`, lo usa.
  2. Si no, hace `import("../wasm/wasm-background.mjs")` (ruta relativa a
     `/js/`, es decir `/wasm/wasm-background.mjs`) y usa su export `init`.
- Si neither existe, el `import` falla y el `catch` lo traga: la página
  funciona igual (degradación suave). No hay errores en consola salvo los
  que el propio módulo emita.
- El build (`blood run`) copia el directorio `wasm/` del proyecto a
  `out/wasm/` **sólo si existe**. Sin `wasm/`, el sitio se genera igual.

## Cómo agregar el módulo

1. Crear `wasm/wasm-background.mjs` en la raíz del proyecto Blood, con un
   export nombrado:

   ```js
   // wasm/wasm-background.mjs
   export async function init(canvas) {
     // canvas: el <canvas id="wasm-bg"> del DOM (2d/webgl/webgpu a elección).
     // Puede ser async: el loader espera la promise antes de reportar error.
     const { instance } = await WebAssembly.instantiateStreaming(
       fetch(new URL("./wasm-background.wasm", import.meta.url)),
       imports,
     );
     // ... iniciar la animación contra `canvas` ...
   }
   ```

2. Colocar los binarios `.wasm` (y cualquier asset del módulo) dentro de
   `wasm/`. El generador los copia tal cual a `out/wasm/`.

3. `blood run` y servir `out/`. El loader encuentra el módulo en
   `/wasm/wasm-background.mjs` porque los scripts se sirve desde `/js/`.

## Contrato de `init(canvas)`

| Punto | Regla |
|---|---|
| Entrada | Un `HTMLCanvasElement` (`#wasm-bg`), ya en el DOM. |
| Salida | `void` o `Promise<void>`; el loader no usa el valor devuelto. |
| Errores | Si `init` lanza (síncrono o async), el loader loguea el error y la página sigue funcionando sin fondo. |
| Dimensiones | El canvas NO trae width/height fijos: el módulo debe setearlos (p. ej. `canvas.width = innerWidth * devicePixelRatio`) y manejar `resize`. |
| Cleanup | No hay hook de cleanup (páginas estáticas, un load por navegación). Si el módulo registra listeners de `resize`/`visibilitychange`, es responsabilidad suya. |
| Contenido | `pointer-events: none` y `z-index: 0`: el fondo nunca intercepta clicks; queda sobre los paneles decorativos (`::before`) y bajo el contenido. |

## Alternativa sin módulo propio

También funciona definir un global antes de que cargue `wasm-bg.js`
(los scripts van con `defer`, en orden):

```html
<script>
  window.WasmBackground = {
    init(canvas) { /* ... */ },
  };
</script>
```

## Módulo actual: líquido con gravedad

`wasm/wasm-background.wasm` se compila desde `wasm-src/liquid-sim.ts`
(AssemblyScript) con `./scripts/build-wasm.sh` (`asc -O --runtime minimal`).
El pegamento `wasm/wasm-background.mjs` implementa `init(canvas)`:

- **Física**: partículas con gravedad constante (`GRAV`) que acumulan una
  poza en el borde inferior; repulsión + cohesión suave de radio corto
  (sólo fusión de superficie, evita grumos/"globos") + viscosidad XSPH.
  Sin resortes al "origen": el líquido descansa en el piso.
- **Scroll = piso que se mueve**: la velocidad de scroll empuja el líquido
  horizontalmente con fuerza neta (`SHOVE_K`, slosh/tilt) y el tamaño de la
  ola escala con la velocidad vía ganchos super-lineales: el empuje lleva el
  factor `(0.55 + 0.9*smag)` y la turbulencia de salpicaduras es
  `smag²*300` — scroll suave → ondas chicas; scroll rápido → olas altas y
  gotas que saltan (`VMAX` alto). El pegamento suaviza la velocidad de
  scroll con factor 0.5 (respuesta inmediata, sin sensación viscosa).
- **Vuelta a reposo**: arrastre selectivo por velocidad (`slope = 0.012`
  activo / `DRAG_REST = 0.04` en reposo: las gotas rápidas mueren ya, el
  flujo lento de nivelado pasa libre) + asistente de nivelado (`LEVEL_K`):
  con el scroll detenido un force suave hacia el centro re-extiende la poza
  que el slosh trasladó, y la superficie vuelve a la plana en ~2.5-3 s (el
  smoke test exige velocidad media baja, `comY` abajo y `spreadX` ≥ 75 % del
  ancho). El medidor de actividad (`act = smag/0.5`) apaga ripple, el
  nivelado y baja la base de arrastre cuando el scroll se detiene.
- **Render**: metaballs a resolución interna alta (`CELL = 1`, caps
  800×1000; el pegamento usa `SCALE = 2`: el CSS estira sólo 2x, sin el
  blur de antes), rampa de densidad (`DENS_REF ≈ 4.5`, calibrada con
  `densMean` del smoke) con paletas oscura/claras según
  `document.documentElement.dataset.theme` (un `MutationObserver` actualiza
  en vivo).
- **Degradación**: si `WebAssembly` falla o falta el archivo, el loader
  traga el error y la página sigue funcionando.

Ajustes de tuning viven como constantes al inicio de `liquid-sim.ts`
(`GRAV`, `SHOVE_K`, `RIPPLE`, `VMAX`, `REST`, `R_INT`, `R_REND`, `DENS_REF`)
y dentro de `step()` (`SHOVE_K` 900 con gancho `(0.55+0.9*smag)`,
`turb = smag²*300`, `VMAX` 380, `dampK = 0.15 + 2.6*(1-act)`,
`DRAG_SLOPE` 0.012 / `DRAG_REST` 0.04, `LEVEL_K` 45, cohesión 75, viscosidad
XSPH 0.004 — agua casi libre, no jarabe —, rebote del piso `-0.2 - 0.18*act`).
Métricas de tuning: `waveAmp()` (crestas) y `spreadX()`; harness de
tuning en `/tmp/opencode/tune-*.mjs`.

### Verificación

```sh
./scripts/build-wasm.sh        # recompila wasm/
node scripts/smoke-wasm.mjs    # poza abajo, scroll la mueve, tema claro pinta, estable
blood run                      # copia wasm/ a out/ y regenera el sitio
```

## Verificación rápida

```sh
blood run
python3 -m http.server 8000 --directory out
# abrir http://localhost:8000/ — con wasm/ el fondo anima; sin wasm/ la
# página es idéntica (el canvas queda vacío y transparente).
```