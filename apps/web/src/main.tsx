import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app.tsx'
import './gaya.css'

const akar = document.querySelector('#akar')
if (!akar) throw new Error('Elemen #akar tidak ada di index.html')

const HALAMAN = {
  '/atribusi': lazy(() => import('./halaman/atribusi.tsx').then((m) => ({ default: m.Atribusi }))),
  '/akurasi': lazy(() => import('./halaman/akurasi.tsx').then((m) => ({ default: m.Akurasi }))),
}
const Halaman = HALAMAN[window.location.pathname.replace(/\/$/, '') as keyof typeof HALAMAN] ?? App

createRoot(akar).render(
  <StrictMode>
    <Suspense>
      <Halaman />
    </Suspense>
  </StrictMode>,
)
