import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/jost/400.css'
import '@fontsource/jost/500.css'
import App from './App.jsx'
import { LangProvider } from './i18n.jsx'
import './styles.css'

// After an update, a page that was left open asks for files that no longer exist
// (such as the Croatian text) and would stay in English. Load the new version
// instead: at most once a minute, and never while a recipe is being edited.
window.addEventListener('vite:preloadError', () => {
  if (!navigator.onLine || /^#\/(edit|new)/.test(window.location.hash)) return
  try {
    if (Date.now() - Number(sessionStorage.getItem('reloaded-at') || 0) < 60000) return
    sessionStorage.setItem('reloaded-at', String(Date.now()))
  } catch {
    return
  }
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </StrictMode>,
)
