import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import './styles/glass.css'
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
