import { useState } from 'react'
import { restoreBackup, saveBackup } from '../backup'

export function Backup() {
  const [message, setMessage] = useState('')
  return (
    <div className="backup">
      <button onClick={() => saveBackup().catch(() => setMessage('The backup could not be saved.'))}>Save a backup</button>
      <label>
        Restore a backup
        <input type="file" accept=".json,application/json" onChange={async (event) => {
          const input = event.currentTarget
          const file = input.files?.[0]
          if (!file) return
          try {
            await restoreBackup(file)
            setMessage('Backup restored.')
          } catch {
            setMessage('That is not a GYMApp backup.')
          }
          input.value = ''
        }} />
      </label>
      <p role="status">{message}</p>
    </div>
  )
}
