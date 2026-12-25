import { useState } from 'react'
import { restoreBackup, saveBackup } from '../backup'
import { longDate } from '../dates'
import { reminderStore } from '../reminderStore'

export function Backup() {
  const [message, setMessage] = useState('')
  const { saved } = reminderStore.useValue()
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
            setMessage('That is not an Ironbook backup.')
          }
          input.value = ''
        }} />
      </label>
      <p role="status">{message}</p>
      {saved && <p>Last backup: {longDate(saved)}</p>}
    </div>
  )
}
