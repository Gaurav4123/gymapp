import catalog from './catalog.json'
import guides from './guides.json'

export interface Exercise {
  id: string
  name: string
  muscles: { name: string; share: number }[]
  mistakes: { id: string; label: string; region: string }[]
  frames: number
  /** One of `equipment`. */
  gear: string
  /** Written for the exercises of the starting plan only. */
  setup: string[]
  cues: string[]
}

const texts = guides as Record<string, { setup: string[]; cues: string[] } | undefined>

/** All exercises that have a 3D model, by name. */
export const library: Exercise[] = catalog
  .map((e) => ({ ...e, setup: texts[e.id]?.setup ?? [], cues: texts[e.id]?.cues ?? [] }))
  .sort((a, b) => a.name.localeCompare(b.name))

const byId = new Map(library.map((e) => [e.id, e]))
export const exercise = (id: string) => byId.get(id)

/** The main muscles that you can choose from. */
export const muscles = [...new Set(library.map((e) => e.muscles[0].name))].sort()

export const equipment = ['Body weight', 'Dumbbell', 'Barbell', 'Kettlebell', 'Cable', 'Machine', 'Band', 'Suspension', 'Other']

export const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
