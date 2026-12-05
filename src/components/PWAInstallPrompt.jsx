import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Share, Smartphone } from 'lucide-react'
import './PWAInstallPrompt.css'

function isIOS() {
  return /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isStandalone() {
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  )
}

function isAndroid() {
  return /Android/i.test(navigator.userAgent)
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
    if (localStorage.getItem(seenKey) || window.__evolvInstallPromptShownThisSession) {
      localStorage.removeItem('evolv-install-after-signup')
      return
    }

    window.__evolvInstallPromptShownThisSession = true
    localStorage.setItem(seenKey, 'true')
    localStorage.removeItem('evolv-install-after-signup')

    if (window.__evolvDeferredInstallPrompt) {
      setInstallEvent(window.__evolvDeferredInstallPrompt)
    }
    setVisible(true)

    const handleInstallAvailable = () => {
      if (window.__evolvDeferredInstallPrompt) {
        setInstallEvent(window.__evolvDeferredInstallPrompt)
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
    // Calling prompt() directly from this button click preserves the browser's
    // required user gesture. Supported Android browsers open their native flow.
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
        // If the browser rejects the native prompt, show its manual install path.
      } finally {
        setBusy(false)
      }
    }

    setShowInstructions(true)
  }

  const ios = isIOS()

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
                <span className="pwa-install-step-content">Open your browser menu.</span>
              </div>
              <div className="pwa-install-step">
                <span className="pwa-install-step-number">2</span>
                <span className="pwa-install-step-content">Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
              </div>
              <p className="pwa-install-hint">This browser does not provide a one-tap install prompt, so use its menu to finish adding EVOLV.</p>
            </div>
          ) : (
            <div className="pwa-install-benefit">
              <span className="pwa-install-benefit-mark"><Share size={17} strokeWidth={2} /></span>
              <span>{installEvent ? 'Continue to confirm installation in your browser.' : 'Tap Continue to check for your browser’s install option.'}</span>
            </div>
          )}

          <button className="pwa-install-button" type="button" onClick={showInstructions ? dismiss : continueInstall} disabled={busy}>
            {busy ? 'Opening install…' : showInstructions ? 'Got it' : 'Continue'}
          </button>
        </div>
      </section>
    </div>,
    document.body
  )
}
