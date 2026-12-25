import { abs, float, Fn, fract, fwidth, length, max, min, smoothstep, vec2 } from 'three/tsl'
import type { Node } from 'three/webgpu'

type F = Node<'float'>
type V2 = Node<'vec2'>

/** Cakupan garis setebal `tebal` di x = 0, dihaluskan selebar piksel dan memudar bila lebih tipis dari piksel. */
export const garis = Fn(([x, tebal]: [F, F]) => {
  const w = fwidth(x).max(1e-5)
  const setengah = tebal.mul(0.5)
  const penuh = smoothstep(setengah.add(w), setengah.sub(w).max(0), abs(x))
  return penuh.mul(min(tebal.div(w), 1))
})

/** Garis berulang tiap `jarak`. */
export const garisUlang = Fn(([x, jarak, tebal]: [F, F, F]) => {
  const w = fwidth(x).max(1e-5)
  const d = abs(fract(x.div(jarak).add(0.5)).sub(0.5)).mul(jarak)
  const setengah = tebal.mul(0.5)
  const tajam = smoothstep(setengah.add(w), setengah.sub(w).max(0), d).mul(min(tebal.div(w), 1))
  // Bila jaraknya sendiri sudah di bawah dua piksel, pakai rata-rata supaya tidak berkerlip.
  const lebur = smoothstep(0.25, 0.6, w.div(jarak))
  return tajam.mul(float(1).sub(lebur)).add(tebal.div(jarak).mul(lebur))
})

/** Jarak bertanda ke kotak bersudut bulat. */
export const kotakBulat = Fn(([p, setengah, r]: [V2, V2, F]) => {
  const q = abs(p).sub(setengah).add(r)
  return length(max(q, vec2(0))).add(min(max(q.x, q.y), 0)).sub(r)
})

/** Bidang terisi dari jarak bertanda. */
export const isi = Fn(([d]: [F]) => {
  const w = fwidth(d).max(1e-5)
  return smoothstep(w, w.negate(), d)
})
