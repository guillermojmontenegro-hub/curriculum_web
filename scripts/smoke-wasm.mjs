// Smoke test del wasm del fondo líquido (Node, sin browser):
// setup → asentar → verificar píxeles visibles → scroll mueve el líquido
// → 600 pasos con scroll oscilante siguen estables (sin NaN, dentro de bounds).
import fs from "node:fs"

const PATH = process.argv[2] ?? "/mnt/ssd_storage/ParaAgentes/PaginaCurriculumBlood/wasm/wasm-background.wasm"
const bytes = fs.readFileSync(PATH)
const { instance } = await WebAssembly.instantiate(bytes, {
  env: { abort: () => { throw new Error("wasm abort") } },
})
const ex = instance.exports
const view = () => new Uint8ClampedArray(ex.memory.buffer, ex.pixelsPtr(), ex.pixelsLen())

ex.setup(320, 180, 260, 1)
const GW = ex.gridW(), GH = ex.gridH()
console.log(`grid ${GW}x${GH} pixels=${ex.pixelsLen()} (esperado ${GW * GH * 4})`)
if (ex.pixelsLen() !== GW * GH * 4) { console.log("FAIL: tamaño de buffer"); process.exit(1) }

// asentar
for (let i = 0; i < 60; i++) ex.step(0, 0, 1 / 60)
let v0 = view().slice() // copia: las views comparten el ArrayBuffer
let nz = 0
for (let i = 3; i < v0.length; i += 4) if (v0[i] > 8) nz++
const comY = ex.poolCenter()
console.log(`píxeles con líquido: ${nz}/${GW * GH} comY=${comY.toFixed(1)}/${GH} speed=${ex.sumSpeed().toFixed(1)} spreadX=${ex.spreadX().toFixed(0)} densMax=${ex.densMax().toFixed(1)} densMean=${ex.densMean().toFixed(1)} boundsOk=${ex.boundsOk()}`)
if (nz < GW * GH * 0.03) { console.log("FAIL: el líquido no es visible"); process.exit(1) }
if (comY < GH * 0.6) { console.log("FAIL: la poza no vive en el borde inferior (gravedad)"); process.exit(1) }
if (ex.boundsOk() !== 1) { console.log("FAIL: bounds"); process.exit(1) }

// tema claro también renderiza (medido en reposo, antes del scroll)
ex.setTheme(0)
ex.step(0, 0, 1 / 60)
let v2 = view()
let nz2 = 0
for (let i = 3; i < v2.length; i += 4) if (v2[i] > 8) nz2++
console.log(`tema claro: píxeles con líquido ${nz2}`)
if (nz2 < GW * GH * 0.03) { console.log("FAIL: tema claro no renderiza"); process.exit(1) }
ex.setTheme(1)

// scroll hacia abajo → el líquido debe moverse
for (let i = 0; i < 30; i++) ex.step(0, 1.5, 1 / 60)
let v1 = view()
let diff = 0
for (let i = 0; i < v1.length; i++) if (v1[i] !== v0[i]) diff++
console.log(`bytes cambiados tras scroll: ${diff} speed=${ex.sumSpeed().toFixed(1)} boundsOk=${ex.boundsOk()}`)
if (diff === 0) { console.log("FAIL: el scroll no mueve el líquido"); process.exit(1) }

// 600 pasos con scroll oscilante (estabilidad)
for (let i = 0; i < 600; i++) ex.step(0, Math.sin(i / 30) * 1.2, 1 / 60)
console.log(`tras 600 pasos: speed=${ex.sumSpeed().toFixed(1)} boundsOk=${ex.boundsOk()}`)
if (ex.boundsOk() !== 1) { console.log("FAIL: inestable tras scroll prolongado"); process.exit(1) }

// el scroll se detiene → la poza debe volver al reposo: quieta, abajo y extendida
for (let i = 0; i < 900; i++) ex.step(0, 0, 1 / 60)
const restSpeed = ex.sumSpeed() / 260 // velocidad media por partícula
const restComY = ex.poolCenter()
const restSpread = ex.spreadX()
console.log(`reposo tras scroll: speedMed=${restSpeed.toFixed(2)} comY=${restComY.toFixed(1)}/${GH} spreadX=${restSpread.toFixed(0)}/320`)
if (restSpeed > 10) { console.log("FAIL: la poza no vuelve al reposo con el scroll detenido"); process.exit(1) }
if (restComY < GH * 0.7) { console.log("FAIL: la poza no vuelve abajo tras el scroll"); process.exit(1) }
if (restSpread < 320 * 0.75) { console.log("FAIL: la poza quedó en globos, no se extendió"); process.exit(1) }

console.log("SMOKE OK")