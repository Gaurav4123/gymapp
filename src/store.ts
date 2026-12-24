import { useSyncExternalStore } from 'react'

/** Keeps one kind of data on this phone, and tells the screen when it changes. */
export function createStore<T>(key: string, parse: (text: string | null) => T) {
  let failed = false
  const read = () => {
    try {
      return parse(localStorage.getItem(key))
    } catch {
      return parse(null)
    }
  }
  let value = read()
  const listeners = new Set<() => void>()
  const tell = () => listeners.forEach((l) => l())
  addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return
    value = read()
    tell()
  })
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }
  return {
    get: () => value,
    set(next: T) {
      value = next
      try {
        localStorage.setItem(key, JSON.stringify(next))
        failed = false
        // Ask the browser not to clear the data when space runs low.
        void navigator.storage?.persist?.().catch(() => {})
      } catch (error) {
        console.error(error)
        failed = true
      }
      tell()
    },
    useValue: () => useSyncExternalStore(subscribe, () => value),
    useFailed: () => useSyncExternalStore(subscribe, () => failed),
  }
}
