import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async';
import './index.css'
import './styles/mobile.css'
import './i18n';
import App from './App.jsx'
import { initWebMcp } from './utils/webmcpInit.js'
import { ThemeProvider } from './providers/ThemeProvider'
import { Web3Provider } from './providers/Web3Provider'
import { registerSW } from 'virtual:pwa-register'

initWebMcp()

// Register service worker
if ('serviceWorker' in navigator) {
  const updateSW = registerSW({
    onNeedRefresh() {
      if (confirm('New content available. Reload?')) {
        updateSW(true)
      }
    },
    onOfflineReady() {
      console.log('App ready to work offline')
    }
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <ThemeProvider>
        <Web3Provider>
          <App />
        </Web3Provider>
      </ThemeProvider>
    </HelmetProvider>
  </StrictMode>,
)
