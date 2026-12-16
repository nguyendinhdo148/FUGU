import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { trackContactClicks } from './lib/analytics'

const root = document.getElementById('root')
// The built home page already shows the hero (src/static/home.html): don't play its entrance again.
if (root.hasChildNodes()) document.documentElement.classList.add('had-shell')
trackContactClicks()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
