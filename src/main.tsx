import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans/index.css'
import './index.css'
import App from './App.tsx'
import { Rescue } from './components/Rescue.tsx'
import './looks/fonts.css'
import './looks/styles.css' // last, so a style can change every part

// iPhones only show the pressed look of buttons if the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Rescue>
      <App />
    </Rescue>
  </StrictMode>,
)
