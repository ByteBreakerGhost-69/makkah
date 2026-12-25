import type { Kendali } from './kamera/kendali.ts'

const TOMBOL = new Map([
  ['KeyW', 'maju'], ['ArrowUp', 'maju'], ['KeyS', 'mundur'], ['ArrowDown', 'mundur'],
  ['KeyA', 'kiri'], ['KeyD', 'kanan'], ['KeyQ', 'turun'], ['KeyE', 'naik'],
  ['ArrowLeft', 'tolehKiri'], ['ArrowRight', 'tolehKanan'],
  ['PageUp', 'dongak'], ['PageDown', 'tunduk'],
  ['ShiftLeft', 'cepat'], ['ShiftRight', 'cepat'],
])
/** Derajat per detik saat menoleh dengan papan ketik. */
const TOLEH = 75
const KETUK_MS = 320
const KETUK_PIKSEL = 9

/** Menerjemahkan mouse, sentuhan, dan papan ketik menjadi gerak kamera. */
export class PendengarMasukan {
  readonly #kanvas: HTMLElement
  readonly #kendali: Kendali
  readonly #ditekan = new Set<string>()
  readonly #jari = new Map<number, { x: number; y: number }>()
  readonly #batal = new AbortController()
  #ketuk: { x: number; y: number; waktu: number } | undefined
  #cubit = 0
  /** Joystick layar, ditambahkan ke papan ketik. */
  layar = { maju: 0, samping: 0 }
  derajatPerPiksel = 0.12
  onKetuk: (x: number, y: number) => void = () => {}
  onSentuh: () => void = () => {}

  constructor(kanvas: HTMLElement, kendali: Kendali) {
    this.#kanvas = kanvas
    this.#kendali = kendali
    const { signal } = this.#batal
    kanvas.addEventListener('pointerdown', this.#turun, { signal })
    kanvas.addEventListener('pointermove', this.#gerak, { signal })
    kanvas.addEventListener('pointerup', this.#lepas, { signal })
    kanvas.addEventListener('pointercancel', this.#lepas, { signal })
    kanvas.addEventListener('wheel', this.#roda, { signal, passive: false })
    kanvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })
    window.addEventListener('keydown', this.#tombolTurun, { signal })
    window.addEventListener('keyup', (e) => this.#ditekan.delete(e.code), { signal })
    window.addEventListener('blur', () => this.#ditekan.clear(), { signal })
  }

  #turun = (e: PointerEvent) => {
    this.onSentuh()
    this.#kanvas.setPointerCapture(e.pointerId)
    this.#jari.set(e.pointerId, { x: e.clientX, y: e.clientY })
    this.#ketuk = this.#jari.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, waktu: e.timeStamp } : undefined
    this.#cubit = this.#jarakJari()
  }

  #jarakJari() {
    const [a, b] = [...this.#jari.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }

  #gerak = (e: PointerEvent) => {
    const lalu = this.#jari.get(e.pointerId)
    if (!lalu) return
    const [dx, dy] = [e.clientX - lalu.x, e.clientY - lalu.y]
    this.#jari.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (this.#ketuk && Math.hypot(e.clientX - this.#ketuk.x, e.clientY - this.#ketuk.y) > KETUK_PIKSEL) this.#ketuk = undefined
    if (this.#jari.size === 2) {
      const kini = this.#jarakJari()
      if (this.#cubit > 0 && kini > 0) this.#kendali.zum(this.#cubit / kini)
      this.#cubit = kini
      return
    }
    // Sentuhan menyeret dunia; mouse menggerakkan pandangan. Orbit selalu menyeret objek.
    const arah = e.pointerType === 'mouse' && this.#kendali.pose.mode !== 'orbit' ? 1 : -1
    this.#kendali.tolehkan(dx * this.derajatPerPiksel * arah, -dy * this.derajatPerPiksel * arah)
  }

  #lepas = (e: PointerEvent) => {
    this.#jari.delete(e.pointerId)
    this.#cubit = 0
    const k = this.#ketuk
    this.#ketuk = undefined
    if (k && e.type === 'pointerup' && e.timeStamp - k.waktu < KETUK_MS) this.onKetuk(k.x, k.y)
  }

  #roda = (e: WheelEvent) => {
    e.preventDefault()
    this.onSentuh()
    this.#kendali.zum(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0022))
  }

  #tombolTurun = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    // Jangan mencuri papan ketik dari kolom isian, penggeser, dan tombol.
    const t = e.target
    if (t instanceof HTMLElement && t.closest('input, textarea, select, button, a, [role="slider"], [role="dialog"], [contenteditable]')) return
    if (!TOMBOL.has(e.code)) return
    e.preventDefault()
    this.onSentuh()
    this.#ditekan.add(e.code)
  }

  /** Dipanggil tiap frame. Mengembalikan true bila ada tombol yang sedang ditekan. */
  terapkan(dt: number): boolean {
    const aksi = new Set([...this.#ditekan].map((k) => TOMBOL.get(k)))
    const ya = (a: string) => (aksi.has(a) ? 1 : 0)
    const m = this.#kendali.masukan
    m.maju = ya('maju') - ya('mundur') + this.layar.maju
    m.samping = ya('kanan') - ya('kiri') + this.layar.samping
    m.naik = ya('naik') - ya('turun')
    m.cepat = aksi.has('cepat')
    const [toleh, dongak] = [ya('tolehKanan') - ya('tolehKiri'), ya('dongak') - ya('tunduk')]
    if (toleh || dongak) this.#kendali.tolehkan(toleh * TOLEH * dt, dongak * TOLEH * dt)
    return aksi.size > 0 || m.maju !== 0 || m.samping !== 0
  }

  dispose() {
    this.#batal.abort()
  }
}
