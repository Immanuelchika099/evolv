import { useEffect } from 'react'
import { supabase } from '../lib/supabase'

const ATTEMPT_KEY = 'evolv-notification-permission-attempted'
const ENABLED_KEY = 'evolv-notifications-enabled'
const PREFERENCES_KEY = 'evolv-notification-times'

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

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  return Uint8Array.from([...raw].map(char => char.charCodeAt(0)))
}

async function enablePushForSignedInUser() {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.user || Notification.permission !== 'granted') return false

  let vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY
  if (!vapidPublicKey) {
    const { data, error } = await supabase.functions.invoke('save-push-subscription', {
      body: { action: 'config' }
    })
    if (error) throw error
    vapidPublicKey = data?.vapidPublicKey
  }
  if (!vapidPublicKey) throw new Error('EVOLV push notifications are not configured.')

  const registration = await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
    })
  }

  let preferences = {}
  try {
    preferences = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}')
  } catch {
    preferences = {}
  }

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Lagos'
  const { error } = await supabase.functions.invoke('save-push-subscription', {
    body: {
      subscription: subscription.toJSON(),
      timezone,
      preferences,
      reflectionTime: preferences.reflectionTime,
      enabled: true
    }
  })
  if (error) throw error

  localStorage.setItem(ENABLED_KEY, 'true')
  window.dispatchEvent(new Event('evolv-notifications-enabled'))
  return true
}

/**
 * Use the browser's native permission UI on the first meaningful interaction.
 * Once permission is granted, create and save the actual Web Push subscription.
 * If permission is granted before sign-in, finish subscription automatically
 * when Supabase reports that the user has signed in.
 */
export default function NotificationPermissionPrompt() {
  useEffect(() => {
    if (!('Notification' in window) || typeof Notification.requestPermission !== 'function') return
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
    if (isIOSDevice() && !isInstalledApp()) return

    let active = true
    let syncing = false

    const syncIfPossible = async () => {
      if (!active || syncing || Notification.permission !== 'granted') return
      syncing = true
      try {
        await enablePushForSignedInUser()
      } catch (error) {
        console.error('EVOLV automatic push setup failed:', error)
      } finally {
        syncing = false
      }
    }

    // A returning user who already granted permission should not need to
    // toggle notifications manually again after an app update or sign-in.
    void syncIfPossible()

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && Notification.permission === 'granted') {
        // Avoid awaiting Supabase calls inside its auth-state callback.
        window.setTimeout(() => void syncIfPossible(), 0)
      }
    })

    const requestPermission = () => {
      if (!active || Notification.permission !== 'default') return
      document.removeEventListener('pointerdown', requestPermission)
      document.removeEventListener('keydown', requestPermission)

      // Call immediately inside the trusted interaction; the browser/OS owns
      // the native permission dialog and its appearance.
      void Notification.requestPermission().then(permission => {
        if (permission === 'default') return
        try {
          localStorage.setItem(ATTEMPT_KEY, '1')
        } catch {}
        if (permission === 'granted') void syncIfPossible()
      }).catch(error => {
        console.error('EVOLV notification permission request failed:', error)
      })
    }

    let permissionListenerAttached = false
    const attachPermissionListener = () => {
      if (!active || permissionListenerAttached || Notification.permission !== 'default') return
      permissionListenerAttached = true
      document.addEventListener('pointerdown', requestPermission, { once: true, passive: true })
      document.addEventListener('keydown', requestPermission, { once: true })
    }

    try {
      if (localStorage.getItem(ATTEMPT_KEY) !== '1') attachPermissionListener()
    } catch {
      attachPermissionListener()
    }

    return () => {
      active = false
      document.removeEventListener('pointerdown', requestPermission)
      document.removeEventListener('keydown', requestPermission)
      authListener?.subscription?.unsubscribe()
    }
  }, [])

  return null
}
