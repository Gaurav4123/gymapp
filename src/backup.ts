import { merge, parse as parseLifts } from './lifts/lifts'
import { liftStore } from './lifts/store'
import { parsePlan } from './plan/plan'
import { planStore } from './plan/store'
import { dayKey, parse as parseProtein } from './protein/protein'
import { proteinStore } from './protein/store'

/** Opens the share sheet of the phone, or downloads the file where there is none. */
export async function saveBackup() {
  const text = JSON.stringify({ app: 'gymapp', lifts: liftStore.get(), protein: proteinStore.get(), plan: planStore.get() })
  const file = new File([text], `gymapp-backup-${dayKey()}.json`, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
    } catch (error) {
      // Closing the share sheet is not a problem.
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
    }
    return
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

/** Adds what the backup has to what is here, so that nothing gets lost. */
export async function restoreBackup(file: File) {
  const saved = JSON.parse(await file.text())
  if (saved?.app !== 'gymapp') throw new Error('Not a backup')
  const lifts = parseLifts(JSON.stringify(saved.lifts))
  const protein = parseProtein(JSON.stringify(saved.protein))
  liftStore.set(merge(liftStore.get(), lifts))
  if (!planStore.get()) planStore.set(parsePlan(JSON.stringify(saved.plan ?? null)))
  const mine = proteinStore.get()
  const have = new Set(mine.entries.map((e) => e.id))
  proteinStore.set({
    ...mine,
    goal: mine.goal ?? protein.goal,
    weight: mine.weight ?? protein.weight,
    entries: [...protein.entries.filter((e) => !have.has(e.id)), ...mine.entries],
  })
}
