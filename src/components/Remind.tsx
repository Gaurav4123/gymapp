import { useState } from 'react'
import { saveBackup } from '../backup'
import { liftStore } from '../lifts/store'
import { planStore } from '../plan/store'
import { proteinStore } from '../protein/store'
import { due } from '../reminder'
import { reminderStore } from '../reminderStore'

/** Asks for a backup every weekend. */
export function Remind({ today }: { today: string }) {
  const state = reminderStore.useValue()
  const lifts = liftStore.useValue()
  const protein = proteinStore.useValue()
  const plan = planStore.useValue()
  const [failed, setFailed] = useState(false)
  if (!due(today, state, lifts.sets.length > 0 || protein.entries.length > 0 || plan !== null)) return null
  return (
    <section className="remind">
      <h2>Time for your weekend backup</h2>
      <p>{failed ? 'The backup could not be saved. Try again.' : 'Your data is only on this phone. Save a copy to Files or send it to yourself.'}</p>
      <button className="go" onClick={() => saveBackup().catch(() => setFailed(true))}>Save a backup</button>
      <button className="link" onClick={() => reminderStore.set({ ...state, skipped: today })}>Not now</button>
    </section>
  )
}
