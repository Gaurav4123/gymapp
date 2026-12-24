// Copies the 3D files that the weekly plan needs out of a checkout of
// github.com/cihataykas/talktofit-3d-exercises into public/data.
//   npm run sync-data -- /path/to/talktofit-3d-exercises
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const repo = process.argv[2]
if (!repo) {
  console.error('Usage: npm run sync-data -- /path/to/talktofit-3d-exercises')
  process.exit(1)
}
const from = join(resolve(repo), 'data')
const root = resolve(import.meta.dirname, '..')
const to = join(root, 'public/data')

const plan = JSON.parse(readFileSync(join(root, 'src/data/plan.json'), 'utf8'))
const ids = [...new Set(plan.flatMap((day) => day.weeks.flatMap((w) => w.exercises.map((e) => e.id))))]
const catalog = JSON.parse(readFileSync(join(from, 'catalog.json'), 'utf8'))
const picked = ids.map((id) => {
  const found = catalog.find((e) => e.id === id)
  if (!found) throw new Error(`"${id}" is not in the 3D library`)
  const { name, muscles, mistakes, frames, fps } = found
  return { id, name, muscles, mistakes, frames, fps }
})

const files = new Set(['skins/male.jpg', 'equipment/gym3d-LICENSE.txt'])
for (const id of ids) {
  const clip = `clips/${id}-male.bin`
  files.add(clip)
  const bytes = readFileSync(join(from, clip))
  const header = JSON.parse(bytes.subarray(8, bytes.readUInt32LE(4)).toString('utf8'))
  for (const ext of ['json', 'bin']) {
    files.add(`rigs/${header.rig}.${ext}`)
    const gear = [header.prop, header.stationary, ...(header.pieces ?? []).map((p) => p[0]), ...(header.rigid ?? [])]
    for (const name of gear.filter(Boolean)) files.add(`equipment/${name}.${ext}`)
  }
}

rmSync(to, { recursive: true, force: true })
let size = 0
for (const file of files) {
  mkdirSync(join(to, file, '..'), { recursive: true })
  cpSync(join(from, file), join(to, file))
  size += readFileSync(join(to, file)).length
}
cpSync(join(resolve(repo), 'LICENSE'), join(to, 'LICENSE.txt'))
writeFileSync(join(root, 'src/data/catalog.json'), JSON.stringify(picked, null, 1) + '\n')
console.log(`${ids.length} exercises, ${files.size} files, ${(size / 1e6).toFixed(1)} MB`)
