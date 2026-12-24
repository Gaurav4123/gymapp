import { useState } from 'react'
import { type Log, parse } from './protein'

const KEY = 'gymapp:protein:v1'

/** The protein log, kept on this phone only. */
export function useProteinLog() {
  const [log, setLog] = useState<Log>(() => {
    try {
      return parse(localStorage.getItem(KEY))
    } catch {
      return parse(null)
    }
  })
  const [failed, setFailed] = useState(false)
  const save = (next: Log) => {
    setLog(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
      setFailed(false)
      // Ask the browser not to clear the log when space runs low.
      void navigator.storage?.persist?.().catch(() => {})
    } catch (error) {
      console.error(error)
      setFailed(true)
    }
  }
  return { log, save, failed }
}
