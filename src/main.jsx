import { StrictMode } from 'react'
import { Capacitor } from '@capacitor/core'
import { Keyboard } from '@capacitor/keyboard'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/app.css'
import './auth-overrides.css'
import './direct-signup.css'
import './components/styles/WelcomeOnboarding.css'
import App from './App.jsx'
import NotificationPermissionPrompt from './components/NotificationPermissionPrompt.jsx'
import './components/styles/Polish.css'
import AppErrorBoundary from './AppErrorBoundary.jsx'
import './theme.css'
import './styles/evolv-health-redesign.css'
import './styles/ios-health-summary.css'
import './styles/light-dashboard-visual-fixes.css'
import './styles/apple-health-final.css'
import './styles/apple-health-home-polish.css'
import './styles/ios-full-bleed-safe-area.css'
import './styles/device-gate.css'
import './styles/floating-page-headers.css'
import './styles/page-polish-overrides.css'
import { applyThemePreference, getThemePreference } from './lib/theme'

applyThemePreference(getThemePreference())

// Shared top aurora fades away as any authenticated page scrolls.
const syncSummaryScroll = () => {
  const progress = Math.min(1, Math.max(0, window.scrollY / 300))
  document.documentElement.style.setProperty('--hs-scroll-progress', String(progress))
  document.documentElement.dataset.summaryScrolled = window.scrollY > 150 ? 'true' : 'false'
}
syncSummaryScroll()
window.addEventListener('scroll', syncSummaryScroll, { passive: true })

if (Capacitor.getPlatform() === 'ios') {
  void Keyboard.setAccessoryBarVisible({ isVisible: false }).catch(() => {})
}

// Keep the installed web app at a fixed scale. These guards target browser
// zoom gestures only; normal one-finger scrolling and app controls remain usable.
const preventZoomGesture = (event) => event.preventDefault()
document.addEventListener('gesturestart', preventZoomGesture, { passive: false })
document.addEventListener('gesturechange', preventZoomGesture, { passive: false })
document.addEventListener('gestureend', preventZoomGesture, { passive: false })

// Capture Android's native PWA install event as soon as the app loads.
// The account flow can take several screens, so the dashboard install card
// needs access to an event that may have fired before it mounted.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    window.__evolvDeferredInstallPrompt = event
    window.dispatchEvent(new Event('evolv-install-available'))
  })
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
      <NotificationPermissionPrompt />
    </AppErrorBoundary>
  </StrictMode>,
)
