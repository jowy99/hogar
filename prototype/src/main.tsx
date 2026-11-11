import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/ios.css'
import App from './App.tsx'
import { initPwa } from './pwa'
import { initStore } from './state/store'

initPwa()
void initStore()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
