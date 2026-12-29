import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans/index.css'
import './index.css'
import App from './App.tsx'
import { Rescue } from './components/Rescue.tsx'

// iPhones only show the pressed look of buttons if the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Rescue>
      <App />
    </Rescue>
  </StrictMode>,
)
