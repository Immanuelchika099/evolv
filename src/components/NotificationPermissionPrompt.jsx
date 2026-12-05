import { useEffect } from 'react'

const ATTEMPT_KEY = 'evolv-notification-permission-attempted'

function isInstalledApp() {
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true
  )
}

function isIOSDevice() {
  return /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

/**
 * Ask through the browser/OS permission UI, never a custom imitation.
 * Most browsers require this call to happen directly inside a user gesture.
 * iOS/iPadOS only supports web push for installed Home Screen web apps.
 */
export default function NotificationPermissionPrompt() {
  useEffect(() => {
    if (!('Notification' in window) || typeof Notification.requestPermission !== 'function') return
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return

    // iOS/iPadOS web push is only available to Home Screen web apps.
    // Leave the attempt unconsumed in Safari/other browser tabs so the first
    // launch from the installed EVOLV icon can still request permission.
    if (isIOSDevice() && !isInstalledApp()) return
    if (Notification.permission !== 'default') return

    try {
      if (localStorage.getItem(ATTEMPT_KEY) === '1') return
    } catch {
      // Continue if storage is unavailable; the browser permission still applies.
    }

    let handled = false

    const requestPermission = () => {
      if (handled || Notification.permission !== 'default') return
      handled = true
      document.removeEventListener('pointerdown', requestPermission)
      document.removeEventListener('keydown', requestPermission)

      try {
        localStorage.setItem(ATTEMPT_KEY, '1')
      } catch {
        // Permission state is still enforced by the browser.
      }

      try {
        // Keep this call directly inside the trusted interaction handler.
        // The browser/OS owns the native permission dialog and its appearance.
        void Notification.requestPermission().catch(() => {})
      } catch {
        // Unsupported/blocked environments should not interrupt app startup.
      }
    }

    document.addEventListener('pointerdown', requestPermission, { once: true, passive: true })
    document.addEventListener('keydown', requestPermission, { once: true })

    return () => {
      document.removeEventListener('pointerdown', requestPermission)
      document.removeEventListener('keydown', requestPermission)
    }
  }, [])

  return null
}
