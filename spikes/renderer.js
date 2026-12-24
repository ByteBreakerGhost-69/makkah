/** Membuat salah satu dari dua renderer dengan antarmuka ukur yang sama. */
export async function buatRenderer(jenis, opsi = {}) {
  const kanvas = document.createElement('canvas')
  document.body.append(kanvas)
  const umum = { canvas: kanvas, antialias: true, ...opsi }
  let renderer, tunggu, gpu
  if (jenis === 'webgpu-gl') {
    // Jalur cadangan WebGPURenderer di perangkat tanpa WebGPU.
    const { WebGPURenderer } = await import('three/webgpu')
    renderer = new WebGPURenderer({ ...umum, forceWebGL: true })
    await renderer.init()
    const { gl } = renderer.backend
    gpu = 'WebGPURenderer di atas WebGL 2'
    const piksel = new Uint8Array(4)
    tunggu = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, piksel)
  } else if (jenis === 'webgpu') {
    const { WebGPURenderer } = await import('three/webgpu')
    renderer = new WebGPURenderer(umum)
    await renderer.init()
    const { device } = renderer.backend
    if (!device) throw new Error('WebGPURenderer jatuh ke backend WebGL, hasil tidak sah')
    const info = device.adapterInfo
    gpu = `${info.vendor} ${info.architecture} ${info.description}`.trim()
    tunggu = () => device.queue.onSubmittedWorkDone()
  } else {
    const { WebGLRenderer } = await import('three')
    renderer = new WebGLRenderer(umum)
    const gl = renderer.getContext()
    gpu = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    const piksel = new Uint8Array(4)
    tunggu = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, piksel)
  }
  renderer.setPixelRatio(1)
  renderer.setSize(innerWidth, innerHeight)
  return { renderer, tunggu, gpu }
}

export const frame = () => new Promise(requestAnimationFrame)

export function ringkas(daftar) {
  const urut = daftar.toSorted((a, b) => a - b)
  const p = (q) => Number(urut[Math.min(urut.length - 1, Math.floor(q * urut.length))].toFixed(2))
  return { median: p(0.5), p95: p(0.95), jumlah: urut.length }
}

/** Piksel kanvas tepat setelah render, sebelum isi kanvas dibuang. */
export function baca(kanvas) {
  const k = new OffscreenCanvas(kanvas.width, kanvas.height).getContext('2d', { willReadFrequently: true })
  k.drawImage(kanvas, 0, 0)
  return k.getImageData(0, 0, kanvas.width, kanvas.height)
}
