/* Fondo líquido WASM — glue del simulador (contrato: docs/wasm-background.md).
 *
 * El loader estático/js/wasm-bg.js llama init(canvas) con este módulo.
 * init() NUNCA lanza: si algo falla, loguea y deja la página sin fondo
 * (degradación suave).
 *
 * Pipeline por frame:
 *   1. Track de scroll → velocidad suavizada y normalizada (~[-2, 2]).
 *   2. Pasos de física de tamaño fijo (1/60 s, máx. 3 por frame) vía step().
 *   3. Copia del buffer RGBA de wasm (GW×GH) a un ImageData y putImageData;
 *      el CSS estira el canvas a pantalla completa (look líquido suave).
 */

const WASM_URL = new URL("./wasm-background.wasm", import.meta.url)
const SCALE = 2 // px CSS por px de simulación (render 1:1 interno, CSS estira 2x)
const MAX_W = 800 // debe coincidir con liquid-sim.ts
const MAX_H = 1000
const FIXED_DT = 1 / 60
const MAX_SUBSTEPS = 3

export async function init(canvas) {
  try {
    const resp = await fetch(WASM_URL)
    if (!resp.ok) throw new Error("wasm fetch " + resp.status)
    const bytes = await resp.arrayBuffer()
    const { instance } = await WebAssembly.instantiate(bytes, {
      env: {
        abort: (msg, file, line, col) => {
          throw new Error("wasm abort: " + msg + " @" + line + ":" + col)
        },
      },
    })
    const ex = instance.exports

    const reduceMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let ctx = null
    let img = null

    function isDark() {
      return document.documentElement.dataset.theme === "dark"
    }

    function resize() {
      const cw = Math.max(1, window.innerWidth || 1)
      const ch = Math.max(1, window.innerHeight || 1)
      // escala uniforme (sin deformar la aspect) hasta caber en los caps
      const s = Math.min(1, (MAX_W * SCALE) / cw, (MAX_H * SCALE) / ch)
      const w = Math.max(60, Math.round((cw * s) / SCALE))
      const h = Math.max(40, Math.round((ch * s) / SCALE))
      const n = Math.min(900, Math.max(200, Math.round((w * h) / 300)))
      ex.setup(w, h, n, isDark() ? 1 : 0)
      canvas.width = ex.gridW()
      canvas.height = ex.gridH()
      ctx = canvas.getContext("2d")
      img = ctx.createImageData(ex.gridW(), ex.gridH())
    }

    // --- track de scroll ---
    let lastY = window.scrollY
    let lastX = window.scrollX
    let pendY = 0
    let pendX = 0
    window.addEventListener(
      "scroll",
      () => {
        pendY += window.scrollY - lastY
        pendX += window.scrollX - lastX
        lastY = window.scrollY
        lastX = window.scrollX
      },
      { passive: true }
    )

    let velY = 0
    let velX = 0
    function scrollForces(dt) {
      const h = Math.max(dt, 1e-3)
      const iy = pendY / h // px/s
      const ix = pendX / h
      pendY = 0
      pendX = 0
      velY += (iy - velY) * 0.5 // suavizado breve: respuesta inmediata al
      velX += (ix - velX) * 0.5 // scroll rápido, sin sensación viscosa
      const ny = Math.max(-2, Math.min(2, velY / Math.max(1, window.innerHeight)))
      const nx = Math.max(-2, Math.min(2, velX / Math.max(1, window.innerWidth)))
      return [nx, ny]
    }

    function draw() {
      const src = new Uint8ClampedArray(ex.memory.buffer, ex.pixelsPtr(), ex.pixelsLen())
      img.data.set(src)
      ctx.putImageData(img, 0, 0)
    }

    resize()
    window.addEventListener("resize", () => {
      resize()
      if (reduceMotion) {
        ex.step(0, 0, FIXED_DT)
        draw()
      }
    })

    // cambio de tema claro/oscuro → paleta
    const mo = new MutationObserver(() => {
      ex.setTheme(isDark() ? 1 : 0)
      if (reduceMotion) {
        ex.step(0, 0, FIXED_DT)
        draw()
      }
    })
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    })

    if (reduceMotion) {
      // líquido estático: asentar y dibujar un frame, sin animación.
      for (let i = 0; i < 40; i++) ex.step(0, 0, FIXED_DT)
      draw()
      return
    }

    let acc = 0
    let prev = performance.now()
    function frame(now) {
      let dt = (now - prev) / 1000
      prev = now
      if (dt > 0.1) dt = 0.1
      const forces = scrollForces(dt)
      acc += dt
      let it = 0
      while (acc >= FIXED_DT && it < MAX_SUBSTEPS) {
        ex.step(forces[0], forces[1], FIXED_DT)
        acc -= FIXED_DT
        it++
      }
      draw()
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  } catch (error) {
    console.warn("wasm liquid background disabled:", error)
  }
}