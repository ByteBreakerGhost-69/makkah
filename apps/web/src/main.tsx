import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app.tsx'
import { Atribusi } from './halaman/atribusi.tsx'
import './gaya.css'

const akar = document.querySelector('#akar')
if (!akar) throw new Error('Elemen #akar tidak ada di index.html')

// Cukup untuk dua halaman. PRD-38 menentukan navigasi sebenarnya.
const halamanAtribusi = /^\/atribusi\/?$/.test(window.location.pathname)

createRoot(akar).render(
  <StrictMode>
    {halamanAtribusi ? <Atribusi /> : <App />}
  </StrictMode>,
)
