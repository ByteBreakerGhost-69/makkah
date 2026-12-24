import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app.tsx'
import './gaya.css'

const akar = document.querySelector('#akar')
if (!akar) throw new Error('Elemen #akar tidak ada di index.html')

createRoot(akar).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
