import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import './styles/global.css'
import App from './App'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App lang={document.documentElement.lang === 'ar' ? 'ar' : 'en'} />
  </StrictMode>
)

// production pages are prerendered (scripts/prerender.mjs); the dev server starts empty
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
