import { useEffect } from 'react'

/** Keeps the screen on while an exercise is open. Phones that cannot do this just dim as usual. */
export function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let left = false
    const ask = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const got = await navigator.wakeLock?.request('screen')
        if (left) void got?.release()
        else lock = got
      } catch {
        // Low battery mode can refuse it.
      }
    }
    void ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      left = true
      document.removeEventListener('visibilitychange', ask)
      void lock?.release()
    }
  }, [])
}
