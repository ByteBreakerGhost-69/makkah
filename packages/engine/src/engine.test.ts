import { Box3, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import { Bus } from './bus.ts'
import { buatKubusUji } from './kubus-uji.ts'

test('kubus uji berukuran 1 meter dan berdiri di y = 0', () => {
  const kubus = buatKubusUji()
  kubus.mesh.updateMatrixWorld()
  const kotak = new Box3().setFromObject(kubus.mesh)
  expect(kotak.getSize(new Vector3()).toArray()).toEqual([1, 1, 1])
  expect(kotak.min.y).toBe(0)
})

test('dispose kubus uji membuang geometri dan material', () => {
  const kubus = buatKubusUji()
  const dibuang = vi.fn<() => void>()
  kubus.mesh.geometry.addEventListener('dispose', dibuang)
  kubus.mesh.material.addEventListener('dispose', dibuang)
  kubus.dispose()
  expect(dibuang).toHaveBeenCalledTimes(2)
})

test('bus berhenti mengirim setelah pendengar dilepas', () => {
  const bus = new Bus<number>()
  const pendengar = vi.fn<(nilai: number) => void>()
  const lepas = bus.pada(pendengar)
  bus.kirim(1)
  lepas()
  bus.kirim(2)
  expect(pendengar.mock.calls).toEqual([[1]])
})
