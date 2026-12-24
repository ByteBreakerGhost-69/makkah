import { expect, test } from 'vitest'
import { app } from './app.ts'

test('GET /health menjawab ok', async () => {
  const jawaban = await app.request('/health')
  expect(jawaban.status).toBe(200)
  expect(await jawaban.json()).toEqual({ status: 'ok' })
})
