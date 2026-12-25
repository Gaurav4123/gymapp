// Copies the 3D exercises (male body) out of a checkout of
// github.com/cihataykas/talktofit-3d-exercises into public/data.
//   npm run sync-data -- /path/to/talktofit-3d-exercises
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gearOf } from './equipment.mjs'
import { wipers } from './wipers.mjs'

const repo = process.argv[2]
if (!repo) {
  console.error('Usage: npm run sync-data -- /path/to/talktofit-3d-exercises')
  process.exit(1)
}
const from = join(resolve(repo), 'data')
const root = resolve(import.meta.dirname, '..')
const to = join(root, 'public/data')

const plan = JSON.parse(readFileSync(join(root, 'src/data/plan.json'), 'utf8'))
const planned = new Set(plan.flatMap((day) => day.weeks.flatMap((w) => w.exercises.map((e) => e.id))))
const own = wipers(from)
const catalog = [...JSON.parse(readFileSync(join(from, 'catalog.json'), 'utf8')), own.entry]
for (const id of planned) if (!catalog.some((e) => e.id === id)) throw new Error(`"${id}" is not in the 3D library`)

const gears = new Map()
const files = new Set(['skins/male.jpg', 'equipment/gym3d-LICENSE.txt'])
// The files of the starting plan. The app saves these for offline use at once, the others when they are picked.
const core = new Set(planned.size ? [...planned].map((id) => `posters/${id}.webp`) : [])
for (const { id } of catalog) {
  const bytes = id === own.entry.id ? own.bytes : readFileSync(join(from, `clips/${id}-male.bin`))
  const header = JSON.parse(bytes.subarray(8, bytes.readUInt32LE(4)).toString('utf8'))
  gears.set(id, gearOf(id, header))
  const gear = [header.prop, header.stationary, ...(header.pieces ?? []).map((p) => p[0]), ...(header.rigid ?? [])]
  const needs = [`clips/${id}-male.bin`]
  for (const name of [`rigs/${header.rig}`, ...gear.filter(Boolean).map((n) => `equipment/${n}`)]) needs.push(`${name}.json`, `${name}.bin`)
  for (const file of needs) {
    files.add(file)
    if (planned.has(id)) core.add(`data/${file}`)
  }
}

rmSync(to, { recursive: true, force: true })
let size = 0
for (const file of files) {
  mkdirSync(join(to, file, '..'), { recursive: true })
  if (file === `clips/${own.entry.id}-male.bin`) writeFileSync(join(to, file), own.bytes)
  else cpSync(join(from, file), join(to, file))
  size += readFileSync(join(to, file)).length
}
cpSync(join(resolve(repo), 'LICENSE'), join(to, 'LICENSE.txt'))
const list = catalog.map(({ id, name, muscles, mistakes, frames }) => ({ id, name, muscles, mistakes, frames, gear: gears.get(id) }))
writeFileSync(join(root, 'src/data/catalog.json'), JSON.stringify(list) + '\n')
writeFileSync(join(root, 'src/data/core.json'), JSON.stringify([...core].sort(), null, 1) + '\n')
console.log(`${list.length} exercises, ${files.size} files, ${(size / 1e6).toFixed(1)} MB, ${core.size} files for the starting plan`)
