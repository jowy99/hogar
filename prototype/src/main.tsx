import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'
import App from './App.tsx'
import { initPwa } from './pwa'
import { initStore } from './state/store'
import './state/look'
import './themes/temas.css'
import './themes/estilos.css'

initPwa()
void initStore()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
