import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Share, Smartphone } from 'lucide-react'
import './PWAInstallPrompt.css'

function isStandalone() {
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  )
}

function isAndroid() {
  return /Android/i.test(navigator.userAgent)
}

function getManualInstallSteps() {
  const ua = navigator.userAgent

  if (/SamsungBrowser/i.test(ua)) {
    return {
      first: 'Open the Samsung Internet menu (☰).',
      second: <>Choose <strong>Add page to</strong>, then <strong>Home screen</strong>.</>,
    }
  }

  if (/EdgA\//i.test(ua)) {
    return {
      first: 'Open the Microsoft Edge menu (⋯).',
      second: <>Choose <strong>Apps</strong>, then <strong>Install this site as an app</strong> if available.</>,
    }
  }

  if (/Firefox\//i.test(ua)) {
    return {
      first: 'Open the Firefox menu (⋮).',
      second: <>Choose <strong>Install</strong> or <strong>Add to Home screen</strong> if shown.</>,
    }
  }

  if (/OPR\//i.test(ua)) {
    return {
      first: 'Open the Opera menu.',
      second: <>Choose <strong>Add to Home screen</strong> if available.</>,
    }
  }

  return {
    first: 'Open your browser menu (⋮).',
    second: <>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</>,
  }
}

export default function PWAInstallPrompt() {
  const [installEvent, setInstallEvent] = useState(() => window.__evolvDeferredInstallPrompt || null)
  const [visible, setVisible] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // This card is a first-signup moment for Android only, not a recurring
    // install advertisement for people who already use EVOLV.
    if (!isAndroid() || isStandalone()) return

    const newUserId = localStorage.getItem('evolv-install-after-signup')
    if (!newUserId) return

    const seenKey = `evolv-install-prompted:${newUserId}`
    if (localStorage.getItem(seenKey)) {
      localStorage.removeItem('evolv-install-after-signup')
      return
    }

    localStorage.setItem(seenKey, 'true')
    localStorage.removeItem('evolv-install-after-signup')

    if (window.__evolvDeferredInstallPrompt) {
      setInstallEvent(window.__evolvDeferredInstallPrompt)
    }
    setVisible(true)

    const handleInstallAvailable = () => {
      if (window.__evolvDeferredInstallPrompt) {
        setInstallEvent(window.__evolvDeferredInstallPrompt)
        // If the browser makes its native prompt available after this card
        // appears, switch back from the manual fallback to the one-tap action.
        setShowInstructions(false)
      }
    }
    const handleInstalled = () => {
      window.__evolvDeferredInstallPrompt = null
      setInstallEvent(null)
      setVisible(false)
    }

    window.addEventListener('evolv-install-available', handleInstallAvailable)
    window.addEventListener('appinstalled', handleInstalled)

    return () => {
      window.removeEventListener('evolv-install-available', handleInstallAvailable)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  useEffect(() => {
    if (!visible) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [visible])

  if (!visible) return null

  function dismiss() {
    setVisible(false)
    setShowInstructions(false)
  }

  async function continueInstall() {
    // prompt() must run directly from the user's click. Browsers that expose
    // beforeinstallprompt can open their native install confirmation here.
    if (installEvent) {
      const deferredPrompt = installEvent
      setBusy(true)
      try {
        await deferredPrompt.prompt()
        const result = await deferredPrompt.userChoice
        if (result?.outcome === 'accepted') {
          window.__evolvDeferredInstallPrompt = null
          setInstallEvent(null)
          setVisible(false)
          return
        }
      } catch {
        // Fall through to the browser's own install menu when native prompting
        // is unavailable or rejected.
      } finally {
        setBusy(false)
      }
    }

    setShowInstructions(true)
  }

  const manualSteps = getManualInstallSteps()

  return createPortal(
    <div className="pwa-install-wrap" role="dialog" aria-modal="true" aria-labelledby="pwa-install-title">
      <section className="pwa-install-card">
        <div className="pwa-install-icon" aria-hidden="true"><Smartphone size={25} strokeWidth={1.8} /></div>
        <div className="pwa-install-copy">
          <span className="pwa-install-eyebrow">YOUR SPACE, ONE TAP AWAY</span>
          <h1 id="pwa-install-title">Install EVOLV as an app</h1>
          <p>Get the full-screen experience. Keep EVOLV on your home screen and open it just like any other app.</p>

          {showInstructions ? (
            <div className="pwa-install-steps">
              <div className="pwa-install-step">
                <span className="pwa-install-step-number">1</span>
                <span className="pwa-install-step-content">{manualSteps.first}</span>
              </div>
              <div className="pwa-install-step">
                <span className="pwa-install-step-number">2</span>
                <span className="pwa-install-step-content">{manualSteps.second}</span>
              </div>
              <p className="pwa-install-hint">Your browser does not expose its native install prompt to websites. If an install option is not listed, this browser may only support adding a home-screen shortcut.</p>
            </div>
          ) : (
            <div className="pwa-install-benefit">
              <span className="pwa-install-benefit-mark"><Share size={17} strokeWidth={2} /></span>
              <span>{installEvent ? 'Continue to open your phone’s install confirmation.' : 'We’ll open your browser’s install option when it is supported.'}</span>
            </div>
          )}

          <button className="pwa-install-button" type="button" onClick={showInstructions ? dismiss : continueInstall} disabled={busy}>
            {busy ? 'Opening install…' : showInstructions ? 'Got it' : 'Continue Installation'}
          </button>
          {!showInstructions && <button className="pwa-install-later" type="button" onClick={dismiss}>Not now</button>}
        </div>
      </section>
    </div>,
    document.body
  )
}
