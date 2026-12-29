import { useSyncExternalStore } from 'react'
import core from './data/core.json'
import { readClip } from './player'

type State = 'none' | 'saving' | 'saved' | 'failed'
let state: State = 'none'
const listeners = new Set<() => void>()
const set = (next: State) => {
  state = next
  for (const tell of listeners) tell()
}
const possible = import.meta.env.PROD && 'serviceWorker' in navigator

let updated = false
let watching = false

/** After an update the open page is still the old one, until it is loaded again. */
function watchForUpdates(registration: ServiceWorkerRegistration) {
  let before = navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const now = navigator.serviceWorker.controller
    // On a first visit this can arrive late, for the version that is already known. That is not an update.
    if (before && now !== before) {
      updated = true
      for (const tell of listeners) tell()
    }
    before = now
  })
  // An app on the Home Screen can stay open for days, so look again when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration.update().catch(() => {})
  })
}

/** Done when the starting plan is saved and the service worker looks after this page. */
let ready: Promise<void> | undefined

/** Saves the app on the phone. Browsers allow this on https and localhost only. */
async function install() {
  const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
  if (!watching) watchForUpdates(registration)
  watching = true
  const worker = registration.installing ?? registration.waiting
  if (!registration.active && worker) {
    await new Promise<void>((done, fail) => {
      const check = () => {
        if (worker.state === 'activated') done()
        if (worker.state === 'redundant') fail(new Error('The app could not be saved'))
      }
      worker.addEventListener('statechange', check)
      check()
    })
  }
  if (!navigator.serviceWorker.controller) {
    await Promise.race([
      new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true })),
      new Promise((done) => setTimeout(done, 3000)),
    ])
  }
}

const saved = new Set(core.flatMap((file) => /^data\/clips\/(.*)-male\.bin$/.exec(file)?.[1] ?? []))

/** Reads every file of an exercise once. The service worker keeps what it sees. */
async function saveExercise(id: string) {
  const get = async (path: string) => {
    const response = await fetch(`./${path}`)
    if (!response.ok) throw new Error(`${response.status} for ${path}`)
    return response.arrayBuffer()
  }
  const { header } = readClip(await get(`data/clips/${id}-male.bin`))
  const gear = [header.prop, header.stationary, ...(header.pieces ?? []).map((p) => p[0]), ...(header.rigid ?? [])].filter((n) => n !== undefined)
  const files = [`rigs/${header.rig}`, ...new Set(gear.map((n) => `equipment/${n}`))].flatMap((n) => [`data/${n}.json`, `data/${n}.bin`])
  await Promise.all([...files, `posters/${id}.webp`].map(get))
  saved.add(id)
}

let latest = 0

/** Makes sure that these exercises work without internet. */
export async function keepOffline(ids: string[]) {
  if (!possible) return
  const mine = ++latest
  try {
    ready ??= install()
    if (state !== 'saved' || ids.some((id) => !saved.has(id))) set('saving')
    await ready
    for (const id of ids) if (!saved.has(id)) await saveExercise(id)
    if (mine === latest) set('saved')
  } catch (error) {
    console.error(error)
    ready = undefined
    if (mine === latest) set('failed')
  }
}

export const useUpdated = () =>
  useSyncExternalStore((tell) => {
    listeners.add(tell)
    return () => listeners.delete(tell)
  }, () => updated)

export const useOffline = () =>
  useSyncExternalStore((tell) => {
    listeners.add(tell)
    return () => listeners.delete(tell)
  }, () => state)
