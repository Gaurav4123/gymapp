import { useSyncExternalStore } from 'react'

type State = 'none' | 'saving' | 'saved' | 'failed'
let state: State = 'none'
const listeners = new Set<() => void>()
const set = (next: State) => {
  state = next
  for (const tell of listeners) tell()
}

/** Saves the whole app on the phone. Browsers allow this on https and localhost only. */
export async function saveForOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  try {
    set('saving')
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    if (registration.active) return set('saved')
    const worker = registration.installing ?? registration.waiting
    const check = () => {
      if (worker?.state === 'activated') set('saved')
      if (worker?.state === 'redundant') set('failed')
    }
    worker?.addEventListener('statechange', check)
    check()
  } catch (error) {
    console.error(error)
    set(navigator.serviceWorker.controller ? 'saved' : 'failed')
  }
}

export const useOffline = () =>
  useSyncExternalStore((tell) => {
    listeners.add(tell)
    return () => listeners.delete(tell)
  }, () => state)
