import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/500.css'
import '@fontsource/inter/700.css'
import '@fontsource/inter/800.css'
import App from './App'
import './index.css'
import { installAudioUnlock } from './audio'
import { MultiplayerProvider } from './multiplayer/MultiplayerContext'
import { AppStateProvider } from './state/AppState'

installAudioUnlock()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppStateProvider>
      <MultiplayerProvider>
        <App />
      </MultiplayerProvider>
    </AppStateProvider>
  </StrictMode>,
)

function appRootUrl(file: string): string {
  const url = new URL(window.location.href)
  let path = url.pathname
  if (!path.endsWith('/')) {
    const last = path.split('/').pop() ?? ''
    path = last.includes('.') ? path.replace(/\/[^/]*$/, '/') : `${path}/`
  }
  return `${url.origin}${path}${file}`
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(appRootUrl('sw.js')).catch(() => {
      // Offline install is best-effort; the hub still works without a worker.
    })
  })
}
