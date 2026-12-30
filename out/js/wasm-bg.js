/* Cargador del fondo WASM (contrato completo en docs/wasm-background.md).
   La página siempre incluye <canvas id="wasm-bg">. Si existe el módulo
   ../wasm/wasm-background.mjs (con export `init(canvas)`) o un global
   window.WasmBackground con `init`, se instancia; si no, la página funciona
   igual (degradación suave). El build copia `wasm/` del proyecto a `out/wasm/`
   sólo si el directorio existe. */
(() => {
  const canvas = document.getElementById("wasm-bg");
  if (!canvas) {
    return;
  }

  function start(module) {
    if (module && typeof module.init === "function") {
      try {
        module.init(canvas);
      } catch (error) {
        console.error("wasm background failed to start", error);
      }
    }
  }

  if (window.WasmBackground) {
    start(window.WasmBackground);
    return;
  }

  import("../wasm/wasm-background.mjs")
    .then(start)
    .catch(() => {});
})();