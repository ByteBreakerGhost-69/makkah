import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three'

/** Kubus 1 m yang berdiri di y = 0. Bukti alur dan skala; diganti adegan nyata mulai PRD-13. */
export function buatKubusUji() {
  const geometri = new BoxGeometry(1, 1, 1)
  const material = new MeshStandardMaterial({ color: 0xc8743c, roughness: 0.7 })
  const mesh = new Mesh(geometri, material)
  mesh.position.y = 0.5
  return {
    mesh,
    dispose() {
      geometri.dispose()
      material.dispose()
    },
  }
}
