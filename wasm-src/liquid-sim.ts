// liquid-sim.ts — Simulador de líquidos para el fondo WASM de la página.
//
// Metáfora: la pantalla tiene gravedad. El líquido forma una poza en el
// borde inferior (gravedad + cohesión/superficie libre). Al scrollear, el
// "piso" se mueve: la inercia arrastra la poza (empuje horizontal según la
// dirección del scroll), la superficie se inclina, viajan olas y hay
// salpicaduras (turbulencia). Sin scroll, la poza queda casi quieta con un
// ripple ambiental mínimo.
//
// Física: partículas con repulsión de corto alcance + atracción de medio
// alcance (tensión superficial), viscosidad tipo XSPH, gravedad, paredes
// suaves y duras. Render: campo de densidad (splat poly2) → rampa de color
// con dos paletas (oscura/clara) → buffer RGBA de GW×GH píxeles que JS lee
// vía pixelsPtr()/pixelsLen() y estira con CSS.
//
// Build: scripts/build-wasm.sh → wasm/wasm-background.wasm
// Glue:  wasm/wasm-background.mjs (export init(canvas), scroll → step()).

const MAX_W: i32 = 800
const MAX_H: i32 = 1000
const CELL: i32 = 1 // píxeles internos por celda de densidad (render 1:1)
const MAX_GW: i32 = MAX_W / CELL + 2
const MAX_GH: i32 = MAX_H / CELL + 2
const MAX_N: i32 = 1024
const MAX_CELLS: i32 = 24000 // buckets de la grilla física (peor caso: REST mínimo)

// --- constantes de física ---
const GRAV: f64 = 1500.0 // gravedad (px/s²) hacia abajo
const SHOVE_K: f64 = 900.0 // empuje horizontal neto del piso: slosh/tilt
                           // (el tamaño de la ola escala con la velocidad del
                           // scroll vía el gancho super-lineal dentro de step)
const RIPPLE: f64 = 12.0 // ripple ambiental mínimo
const DRAG_SLOPE: f64 = 0.012 // arrastre cuadrático activo: agua, no jarabe
const DRAG_REST: f64 = 0.04 // en reposo: gotas rápidas mueren ya, el flujo
                           // lento (nivelado) pasa libre → plano rápido
const LEVEL_K: f64 = 45.0 // asistente de nivelado en reposo (1/s² por px)
const VMAX: f64 = 380.0 // gotas que salten alto con scroll rápido

// --- estado global ---
let W: i32 = 0
let H: i32 = 0
let N: i32 = 0
let GW: i32 = 0
let GH: i32 = 0
let TIME: f64 = 0.0
let DARK: i32 = 1

// derivados (setup)
let REST: f64 = 0.0 // distancia de reposo entre partículas
let R_INT: f64 = 0.0 // radio de interacción física
let R_REND: f64 = 0.0 // radio del metaball (px internos)
let cellSize: f64 = 0.0
let DENS_REF: f64 = 4.5 // densidad que mapea a t=1.0 (calibrada para la poza)

// partículas
let px = new StaticArray<f64>(MAX_N)
let py = new StaticArray<f64>(MAX_N)
let vx = new StaticArray<f64>(MAX_N)
let vy = new StaticArray<f64>(MAX_N)

// grilla de densidad + buffer de píxeles
let dens = new StaticArray<f64>(MAX_GW * MAX_GH)
let rgba = new StaticArray<u8>(MAX_GW * MAX_GH * 4)

// buckets de vecindad (celda = R_INT)
let bucketHead = new StaticArray<i32>(MAX_CELLS)
let bucketNext = new StaticArray<i32>(MAX_N)
let cellsX: i32 = 0
let cellsY: i32 = 0

// PRNG xorshift32 determinista
let seed: u32 = 0x9e3779b9

function rnd(): f64 {
  seed ^= seed << 13
  seed ^= seed >>> 17
  seed ^= seed << 5
  return <f64>seed / 4294967296.0
}

function clamp(v: f64, lo: f64, hi: f64): f64 {
  return v < lo ? lo : (v > hi ? hi : v)
}

function sstep(a: f64, b: f64, x: f64): f64 {
  let t = clamp((x - a) / (b - a), 0.0, 1.0)
  return t * t * (3.0 - 2.0 * t)
}

function putU8(x: f64): u8 {
  return x < 0.0 ? 0 : (x > 255.0 ? 255 : <u8>x)
}

// --- render: densidad → color → RGBA ---

function putPixel(idx: i32, d: f64): void {
  let o = idx * 4
  let t = d / DENS_REF
  if (t < 0.28) {
    rgba[o] = 0
    rgba[o + 1] = 0
    rgba[o + 2] = 0
    rgba[o + 3] = 0
    return
  }
  let s = sstep(0.28, 0.60, t)
  let r: f64
  let g: f64
  let b: f64
  let a: f64
  if (DARK == 1) {
    // azules profundos para fondo oscuro; el core se aclara (highlight)
    if (t < 1.0) {
      let k = sstep(0.60, 1.0, t)
      r = 96.0 + (40.0 - 96.0) * k
      g = 168.0 + (105.0 - 168.0) * k
      b = 228.0 + (178.0 - 228.0) * k
    } else {
      let k = sstep(1.0, 1.55, t)
      r = 40.0 + (22.0 - 40.0) * k
      g = 105.0 + (52.0 - 105.0) * k
      b = 178.0 + (112.0 - 178.0) * k
    }
    a = s * 0.80
    let hl = sstep(1.12, 1.50, t) * 0.40
    r += (235.0 - r) * hl
    g += (245.0 - g) * hl
    b += (255.0 - b) * hl
  } else {
    // tinta azul translúcida para fondo claro
    if (t < 1.0) {
      let k = sstep(0.60, 1.0, t)
      r = 88.0 + (44.0 - 88.0) * k
      g = 146.0 + (100.0 - 146.0) * k
      b = 205.0 + (168.0 - 205.0) * k
    } else {
      let k = sstep(1.0, 1.55, t)
      r = 44.0 + (30.0 - 44.0) * k
      g = 100.0 + (62.0 - 100.0) * k
      b = 168.0 + (134.0 - 168.0) * k
    }
    a = s * (0.42 + 0.30 * sstep(0.60, 1.40, t))
  }
  rgba[o] = putU8(r)
  rgba[o + 1] = putU8(g)
  rgba[o + 2] = putU8(b)
  rgba[o + 3] = putU8(a * 255.0)
}

function renderDensity(): void {
  let ng = GW * GH
  for (let c = 0; c < ng; c++) {
    dens[c] = 0.0
  }
  let RR = R_REND / <f64>CELL // radio en unidades de celda
  let RR2 = RR * RR
  let invCell = 1.0 / <f64>CELL
  for (let i = 0; i < N; i++) {
    let fx = px[i] * invCell
    let fy = py[i] * invCell
    let cx0 = <i32>(fx - RR)
    if (cx0 < 0) cx0 = 0
    let cx1 = <i32>(fx + RR) + 1
    if (cx1 > GW) cx1 = GW
    let cy0 = <i32>(fy - RR)
    if (cy0 < 0) cy0 = 0
    let cy1 = <i32>(fy + RR) + 1
    if (cy1 > GH) cy1 = GH
    for (let cy = cy0; cy < cy1; cy++) {
      let dy = <f64>cy + 0.5 - fy
      let row = cy * GW
      for (let cx = cx0; cx < cx1; cx++) {
        let dx = <f64>cx + 0.5 - fx
        let d2 = dx * dx + dy * dy
        if (d2 < RR2) {
          let q = 1.0 - d2 / RR2
          dens[row + cx] += q * q
        }
      }
    }
  }
  for (let c = 0; c < ng; c++) {
    putPixel(c, dens[c])
  }
}

// --- física ---

function buildBuckets(): void {
  cellsX = <i32>(W / cellSize) + 2
  cellsY = <i32>(H / cellSize) + 2
  let nc = cellsX * cellsY
  if (nc > MAX_CELLS) {
    // no debería ocurrir con los límites de MAX_W/MAX_H/REST; degradación segura
    cellsX = MAX_CELLS
    cellsY = 1
    nc = cellsX * cellsY
  }
  for (let c = 0; c < nc; c++) {
    bucketHead[c] = -1
  }
  for (let i = 0; i < N; i++) {
    let cx = <i32>(px[i] / cellSize)
    let cy = <i32>(py[i] / cellSize)
    if (cx < 0) cx = 0
    if (cx >= cellsX) cx = cellsX - 1
    if (cy < 0) cy = 0
    if (cy >= cellsY) cy = cellsY - 1
    let c = cy * cellsX + cx
    bucketNext[i] = bucketHead[c]
    bucketHead[c] = i
  }
}

export function step(sx: f64, sy: f64, dt: f64): void {
  if (N == 0 || dt <= 0.0) return
  TIME += dt

  // magnitud de scroll → turbulencia (salpicaduras, sutil)
  let smag = Math.abs(sx) + Math.abs(sy)
  if (smag > 1.6) smag = 1.6
  // salpicaduras super-lineales: el tamaño del chapoteo (y de la ola)
  // depende de la velocidad del scroll — suave → ondas chicas, rápido →
  // olas altas y gotas que saltan
  let turb = smag * smag * 300.0
  // medidor de actividad: con el scroll detenido la poza vuelve a reposo
  // (amortiguación fuerte, ripple mínimo); con scroll activo chapotea.
  let act = smag / 0.5
  if (act > 1.0) act = 1.0
  let rip = RIPPLE * (0.02 + 0.98 * act)
  // arrastre cuadrático por partícula: la base (dampK) se relaja con el scroll
  // detenido, y la pendiente (DRAG_SLOPE) amortiga fuerte las velocidades
  // altas (salpicaduras que se asientan en ~1 s) sin frenar el modo lento del
  // tilt (que necesita relajarse a su propio ritmo para volver a la plana)
  let dampK = 0.15 + 2.6 * (1.0 - act)
  // arrastre selectivo por velocidad: activo bajo (agua viva), en reposo
  // cuadrático fuerte sólo para velocidades altas
  let slope = DRAG_SLOPE * act + DRAG_REST * (1.0 - act)
  // nivelado en reposo: la poza fue trasladada al scrollear (se apila contra
  // una pared); un force suave hacia el centro la re-extiende y aplana en
  // ~1 s. Se desvanece en cuanto hay actividad de scroll (act > 0.25).
  let comX = 0.0
  let halfW = 0.5 * <f64>W
  for (let i = 0; i < N; i++) comX += px[i]
  comX = comX / <f64>N
  let lvl = 1.0 - act * 4.0
  if (lvl < 0.0) lvl = 0.0
  let offX = halfW - comX
  // banda muerta: centrado fino sin forzar (evita deriva asimótica que
  // mantiene velocidad residual cuando la poza ya está plana)
  if (offX > -5.0 && offX < 5.0) offX = 0.0
  let lvlF = lvl * LEVEL_K * offX

  // 1) fuerzas externas → velocidades
  //    El piso "se mueve" con el scroll: la inercia empuja la poza en
  //    horizontal (scroll abajo → empuje a la izquierda, como al arrancar
  //    un vehículo el agua se va hacia atrás).
  let shove = -sy * SHOVE_K * (0.55 + 0.9 * smag)
  for (let i = 0; i < N; i++) {
    let ax = shove + lvlF
    let ay = GRAV
    // ripple ambiental: vivo con scroll, casi plano en reposo
    ax += rip * Math.sin(py[i] * 0.05 + TIME * 0.7 + <f64>i * 0.618)
    ay += rip * 0.35 * Math.cos(px[i] * 0.06 - TIME * 0.6 + <f64>i * 0.377)
    // arrastre horizontal residual por scroll (el piso arrastra la capa base)
    ax += sx * 260.0
    // turbulencia de scroll (campo tipo curl) para salpicaduras; la
    // componente vertical va reducida para no colgar gotas en el aire
    if (turb > 0.0) {
      ax += turb * Math.sin(py[i] * 0.045 + TIME * 2.1 + <f64>i * 0.83) * Math.cos(px[i] * 0.031 - TIME * 1.4)
      ay += turb * 0.8 * Math.cos(px[i] * 0.052 - TIME * 1.7 + <f64>i * 0.51) * Math.sin(py[i] * 0.038 + TIME * 1.1)
    }
    // paredes suaves en X
    let M = 10.0
    if (px[i] < M) ax += (M - px[i]) * 140.0
    if (px[i] > <f64>W - M) ax -= (px[i] - (<f64>W - M)) * 140.0
    // pared suave superior (para salpicaduras altas)
    if (py[i] < M) ay += (M - py[i]) * 140.0

    let sp = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i])
    let damp = 1.0 / (1.0 + (dampK + slope * sp) * dt)
    let nvx = (vx[i] + ax * dt) * damp
    let nvy = (vy[i] + ay * dt) * damp
    // clamp de velocidad (estabilidad)
    let sp2 = nvx * nvx + nvy * nvy
    if (sp2 > VMAX * VMAX) {
      let k = VMAX / Math.sqrt(sp2)
      nvx *= k
      nvy *= k
    }
    vx[i] = nvx
    vy[i] = nvy
  }

  // 2) buckets de vecindad
  buildBuckets()

  // 3) pares: repulsión + atracción + viscosidad
  let RI2 = R_INT * R_INT
  let invRint = 1.0 / R_INT
  let viscScale = 0.004 * dt * 60.0 * 0.5 // agua casi libre: nada de jarabe
  for (let i = 0; i < N; i++) {
    let xi = px[i]
    let yi = py[i]
    let cx = <i32>(xi / cellSize)
    let cy = <i32>(yi / cellSize)
    if (cx < 0) cx = 0
    if (cx >= cellsX) cx = cellsX - 1
    if (cy < 0) cy = 0
    if (cy >= cellsY) cy = cellsY - 1
    for (let oy = -1; oy <= 1; oy++) {
      let yy = cy + oy
      if (yy < 0 || yy >= cellsY) continue
      for (let ox = -1; ox <= 1; ox++) {
        let xx = cx + ox
        if (xx < 0 || xx >= cellsX) continue
        let j = bucketHead[yy * cellsX + xx]
        while (j != -1) {
          if (j > i) {
            let dx = px[j] - xi
            let dy = py[j] - yi
            let d2 = dx * dx + dy * dy
            if (d2 < RI2 && d2 > 0.0001) {
              let d = Math.sqrt(d2)
              let ux = dx / d
              let uy = dy / d // de i hacia j
              let q = 1.0 - d * invRint
              // fuerza a lo largo del eje: >0 atrae, <0 repele
              let f: f64
              // cohesión suave y de corto alcance: sólo para fusión de
              // superficie, nunca para colgar grumos ("globos") en el aire
              if (d < REST) {
                f = -2600.0 * (1.0 - d / REST)
              } else {
                let k2 = (d - REST) / (R_INT - REST)
                f = 75.0 * Math.sin(Math.PI * k2) // mantiene la poza unida
                                                   // (sin esto quedan partículas
                                                   // sueltas que atrasan el plano)
              }
              vx[i] += ux * f * dt
              vy[i] += uy * f * dt
              vx[j] -= ux * f * dt
              vy[j] -= uy * f * dt
              // viscosidad: mezcla de velocidades del par
              let rvx = vx[j] - vx[i]
              let rvy = vy[j] - vy[i]
              vx[i] += rvx * q * viscScale
              vy[i] += rvy * q * viscScale
              vx[j] -= rvx * q * viscScale
              vy[j] -= rvy * q * viscScale
            }
          }
          j = bucketNext[j]
        }
      }
    }
  }

  // 4) integrar posiciones + paredes duras (el piso es el borde inferior)
  for (let i = 0; i < N; i++) {
    px[i] += vx[i] * dt
    py[i] += vy[i] * dt
    if (px[i] < 2.0) {
      px[i] = 2.0
      vx[i] *= -0.35
    }
    if (px[i] > <f64>W - 2.0) {
      px[i] = <f64>W - 2.0
      vx[i] *= -0.35
    }
    if (py[i] < 2.0) {
      py[i] = 2.0
      vy[i] *= -0.35
    }
    if (py[i] > <f64>H - 2.0) {
      py[i] = <f64>H - 2.0
      // rebote del piso: salpicón con scroll activo, absorbente en reposo
      // (las salpicaduras que caen no re-excitan la superficie que aplana)
      vy[i] *= -0.2 - 0.18 * act
    }
  }

  // 5) render
  renderDensity()
}

// --- API ---

export function setup(w: i32, h: i32, n: i32, dark: i32): void {
  W = w < 60 ? 60 : (w > MAX_W ? MAX_W : w)
  H = h < 40 ? 40 : (h > MAX_H ? MAX_H : h)
  N = n < 60 ? 60 : (n > MAX_N ? MAX_N : n)
  DARK = dark
  GW = (W + CELL - 1) / CELL
  GH = (H + CELL - 1) / CELL
  TIME = 0.0
  seed = 0x9e3779b9

  // poza: profundidad objetivo ~18% del alto; REST según densidad empaquetada
  REST = clamp(Math.sqrt((<f64>W * 0.18 * <f64>H) / (<f64>N * 0.75)), 4.0, 14.0)
  R_INT = REST * 1.6
  R_REND = REST * 1.8 // radio suficientemente grande para fusión entre partículas
  cellSize = R_INT

  // sembrado: capa en el borde inferior (la poza ya existe al nacer)
  let depth = clamp((<f64>N * REST * REST * 0.75) / <f64>W, 6.0, <f64>H * 0.35)
  for (let i = 0; i < N; i++) {
    px[i] = 6.0 + rnd() * (<f64>W - 12.0)
    py[i] = <f64>H - 4.0 - rnd() * depth
    vx[i] = 0.0
    vy[i] = 0.0
  }
}

export function setTheme(dark: i32): void {
  DARK = dark
}

export function pixelsPtr(): usize {
  return changetype<usize>(rgba)
}

export function pixelsLen(): i32 {
  return GW * GH * 4
}

export function gridW(): i32 {
  return GW
}

export function gridH(): i32 {
  return GH
}

// --- debug (usados por el smoke test de Node) ---

export function sumSpeed(): f64 {
  let s = 0.0
  for (let i = 0; i < N; i++) {
    s += Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i])
  }
  return s
}

export function boundsOk(): i32 {
  for (let i = 0; i < N; i++) {
    if (px[i] < 0.0 || px[i] > <f64>W || py[i] < 0.0 || py[i] > <f64>H) return 0
    if (px[i] != px[i] || py[i] != py[i]) return 0 // NaN
  }
  return 1
}

export function poolCenter(): f64 {
  // centro de masa Y (para el smoke test: la poza vive abajo)
  let s = 0.0
  for (let i = 0; i < N; i++) s += py[i]
  return s / <f64>N
}

export function fastCount(): f64 {
  // partículas con |v| > 50 px/s (gotas/salpicaduras vivas)
  let c = 0
  for (let i = 0; i < N; i++) {
    let s2 = vx[i] * vx[i] + vy[i] * vy[i]
    if (s2 > 2500.0) c++
  }
  return <f64>c
}

export function bulkSpeed(): f64 {
  // velocidad media sólo de las lentas (flujo masivo)
  let s = 0.0
  let c = 0
  for (let i = 0; i < N; i++) {
    let v2 = vx[i] * vx[i] + vy[i] * vy[i]
    if (v2 <= 2500.0) {
      s += Math.sqrt(v2)
      c++
    }
  }
  return c > 0 ? s / <f64>c : 0.0
}

export function comXf(): f64 {
  // centro de masa X (diagnóstico del nivelado)
  let s = 0.0
  for (let i = 0; i < N; i++) s += px[i]
  return s / <f64>N
}

export function topB(b: i32): f64 {
  // altura de superficie (min py) del bucket de columna b (para diagnóstico)
  if (b < 0 || b >= 8 || N == 0) return 0.0
  let top = 1e9
  for (let i = 0; i < N; i++) {
    let bb = <i32>((px[i] / <f64>W) * <f64>8)
    if (bb < 0) bb = 0
    if (bb > 7) bb = 7
    if (bb == b && py[i] < top) top = py[i]
  }
  return top
}

export function waveAmp(): f64 {
  // amplitud de ola: rango de altura de superficie por buckets de columna
  // (superficie = min py por bucket); devuelve max-min entre buckets
  const B: i32 = 8
  let top = new Array<f64>(B)
  let cnt = new Array<i32>(B)
  for (let b = 0; b < B; b++) {
    top[b] = 1e9
    cnt[b] = 0
  }
  for (let i = 0; i < N; i++) {
    let b = <i32>((px[i] / <f64>W) * <f64>B)
    if (b < 0) b = 0
    if (b >= B) b = B - 1
    if (py[i] < top[b]) top[b] = py[i]
    cnt[b] += 1
  }
  let mn = 1e9
  let mx = -1e9
  for (let b = 0; b < B; b++) {
    if (cnt[b] == 0) continue
    if (top[b] < mn) mn = top[b]
    if (top[b] > mx) mx = top[b]
  }
  return mx - mn
}

export function spreadX(): f64 {
  // anchura horizontal ocupada (reposo correcto = poza extendida, no globos)
  let mn = 1e9
  let mx = -1e9
  for (let i = 0; i < N; i++) {
    if (px[i] < mn) mn = px[i]
    if (px[i] > mx) mx = px[i]
  }
  return mx - mn
}

export function densMax(): f64 {
  let mx = 0.0
  for (let i = 0; i < GW * GH; i++) if (dens[i] > mx) mx = dens[i]
  return mx
}

export function densMean(): f64 {
  let s = 0.0
  let c = 0
  for (let i = 0; i < GW * GH; i++) if (dens[i] > 0.0) { s += dens[i]; c++ }
  return c > 0 ? s / <f64>c : 0.0
}