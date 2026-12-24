/* oxlint-disable no-underscore-dangle -- plugin tidak punya pintu resmi untuk mengganti shader */
// Pudar LOD untuk WebGPURenderer. Logika waktunya tetap milik TilesFadePlugin; hanya shader GLSL-nya diganti TSL.
import { TilesFadePlugin } from '3d-tiles-renderer/three/plugins'
import { float, mod, screenCoordinate, uniform } from 'three/tsl'

const dua = (v) => mod(v.y.mul(3).add(v.x.mul(2)), 4)

/** Pola Bayer 4x4, sama dengan wrapFadeMaterial.js, bernilai 1/32 sampai 31/32. */
function bayer() {
  const p = screenCoordinate.xy.floor()
  return dua(mod(p, 2)).mul(4).add(dua(mod(p, 4).mul(0.5).floor())).add(0.5).div(16)
}

export class PudarTsl extends TilesFadePlugin {
  constructor(opsi) {
    super(opsi)
    const pengelola = this._fadeMaterialManager
    pengelola.prepareMaterial = (material) => {
      if (pengelola._fadeParams.has(material)) return
      const [fadeIn, fadeOut] = [uniform(0), uniform(0)]
      material.defines = { ...material.defines, FEATURE_FADE: 0 }
      const topeng = bayer().lessThan(float(fadeIn)).and(bayer().greaterThanEqual(float(fadeOut)))
      pengelola._fadeParams.set(material, { fadeIn, fadeOut, topeng })
    }
    const setFade = pengelola.setFade.bind(pengelola)
    pengelola.setFade = (scene, masuk, keluar) => {
      setFade(scene, masuk, keluar)
      // Di luar masa pudar topeng dilepas, seperti #if FEATURE_FADE pada versi GLSL.
      scene?.traverse(({ material }) => {
        const nilai = material && pengelola._fadeParams.get(material)
        if (nilai) material.maskNode = material.defines.FEATURE_FADE ? nilai.topeng : null
      })
    }
  }
}
