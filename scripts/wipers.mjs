// Lying windshield wipers are not in the TalktoFit library, so this makes them from its files: the pose with
// the legs up from the straight leg raise, and the muscles from the Russian twist. Used by sync-data.mjs.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const STEPS = 97
const LEGS = 58 // degrees to each side
const HIPS = 32 // how much of that comes from the waist
const legs = /^(thigh|shin|foot)/
const arms = /^(upper|fore|grip)/

function open(from, id) {
  const bytes = readFileSync(join(from, `clips/${id}-male.bin`))
  const start = bytes.readUInt32LE(4)
  const header = JSON.parse(bytes.subarray(8, start).toString('utf8'))
  return {
    header,
    section(name) {
      const [offset, size] = header.layout[name]
      return bytes.subarray(start + offset, start + offset + size)
    },
    floats(name) {
      const part = Uint8Array.from(this.section(name))
      return new Float32Array(part.buffer)
    },
  }
}

/** Turns a 3 × 4 matrix about a line along `axis` ('y' is up, 'z' runs from head to feet). */
function turn(m, axis, degrees, [px, py, pz]) {
  const c = Math.cos((degrees * Math.PI) / 180)
  const s = Math.sin((degrees * Math.PI) / 180)
  const [a, b, pa, pb] = axis === 'z' ? [0, 1, px, py] : [2, 0, pz, px]
  const out = m.slice()
  for (let k = 0; k < 4; k++) {
    const u = m[4 * a + k] - (k === 3 ? pa : 0)
    const v = m[4 * b + k] - (k === 3 ? pb : 0)
    out[4 * a + k] = c * u - s * v + (k === 3 ? pa : 0)
    out[4 * b + k] = s * u + c * v + (k === 3 ? pb : 0)
  }
  return out
}
const shift = (m, x, y) => m.map((v, i) => (i === 3 ? v + x : i === 7 ? v + y : v))

export function wipers(from) {
  const raise = open(from, 'lying-straight-leg-raise')
  const twist = open(from, 'bodyweight-russian-twist')
  const flexion = open(from, 'supine-overhead-shoulder-flexion-test')
  const { joints } = JSON.parse(readFileSync(join(from, `rigs/${raise.header.rig}.json`), 'utf8'))
  if ([twist, flexion].some((c) => c.header.rigHash !== raise.header.rigHash)) throw new Error('The wipers need clips with one skeleton')

  const samples = raise.floats('good')
  const size = 12 * joints.length
  const thigh = 12 * joints.indexOf('thighL')
  // The legs point up most when the length of the thigh runs along the vertical axis.
  let top = 0
  for (let k = 0; k < samples.length; k += size) if (samples[k + thigh + 5] < samples[top + thigh + 5]) top = k
  const pose = joints.map((_, i) => [...samples.subarray(top + 12 * i, top + 12 * i + 12)])
  const chest = pose[joints.indexOf('chest')]
  const place = (m, [x, y, z]) => [0, 1, 2].map((r) => m[4 * r] * x + m[4 * r + 1] * y + m[4 * r + 2] * z + m[4 * r + 3])
  const H = 1.82
  const shoulder = { L: place(chest, [-0.106 * H, 0.782 * H, -0.029 * H]), R: place(chest, [0.106 * H, 0.782 * H, -0.029 * H]) }
  const hips = place(pose[joints.indexOf('pelvis')], [0, 0.53 * H, 0])

  function path(roll) {
    const out = []
    for (let step = 0; step < STEPS; step++) {
      const swing = Math.sin((2 * Math.PI * step) / (STEPS - 1))
      const angle = Math.abs((HIPS * swing * Math.PI) / 180)
      // The hip that turns down stays on the mat, so the pelvis comes up a little.
      const lift = 0.13 * Math.sin(angle)
      const turned = roll * swing
      // The shoulder on the far side comes off the floor, the other one stays.
      const edge = [turned > 0 ? shoulder.L[0] : shoulder.R[0], shoulder.L[1], 0]
      joints.forEach((name, i) => {
        let m = pose[i]
        if (arms.test(name)) {
          const side = name.endsWith('L') ? 'L' : 'R'
          const [x, y, z] = shoulder[side]
          m = turn(m, 'y', side === 'L' ? -62 : 62, [x, y, z])
          const now = turn([0, 0, 0, x, 0, 0, 0, y, 0, 0, 0, z], 'z', turned, edge)
          const up = now[7] - y
          m = shift(m, now[3] - x, up)
          // The hand stays on the floor.
          const down = (Math.asin(Math.min(1, Math.max(0, up) / 0.6)) * 180) / Math.PI
          m = turn(m, 'z', side === 'L' ? down : -down, [now[3], now[7], z])
        } else if (name === 'chest') {
          m = turn(m, 'z', turned, edge)
        } else if (name === 'pelvis' || legs.test(name)) {
          if (name !== 'pelvis') m = turn(m, 'z', (LEGS - HIPS) * swing, hips)
          m = shift(turn(m, 'z', HIPS * swing, hips), 0, lift)
        }
        out.push(...m)
      })
    }
    return Float32Array.from(out)
  }

  const frames = 144
  const sections = {
    depth: Float32Array.from({ length: frames }, (_, f) => f / frames),
    good: path(0),
    roll: path(26),
    faces: twist.section('faces'),
    torsoL: twist.section('torsoL'),
    torsoR: twist.section('torsoR'),
    shouldersL: flexion.section('shouldersL'),
    shouldersR: flexion.section('shouldersR'),
  }
  const layout = {}
  const body = []
  let at = 0
  for (const [name, data] of Object.entries(sections)) {
    const part = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    layout[name] = [at, part.length]
    const padded = Buffer.alloc(Math.ceil(part.length / 4) * 4)
    part.copy(padded)
    body.push(padded)
    at += padded.length
  }
  const { rig, rigHash, fps, steps, stationary } = raise.header
  const side = [0.4082, 0.4082, 0.8165]
  const guide = (z, radius) => ({ center: [0, 0.3, z], from: side, height: 1.15, width: 1.15, radius })
  // Soft shadow below everything that is close to the floor.
  const shadows = []
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 3; z++) {
    const trunk = Math.abs(x) <= 2 && z <= 2
    const arm = Math.abs(x) > 2 && z >= -4 && z <= -1
    if (trunk || arm) shadows.push([x * 0.12, z * 0.12, 0.16, 0.05])
  }
  const header = {
    rig, rigHash, fps, steps,
    paths: { good: 'good', roll: 'roll', tempo: 'good' },
    counts: twist.header.counts, colors: twist.header.colors,
    bounds: [[-0.95, 0, -0.875], [0.95, 1.2, 0.6]],
    shadows,
    camera: { center: [0, 0.5, -0.1], from: side, height: 1.5, width: 2.1 },
    guides: { roll: guide(-0.3, 0.12), tempo: guide(-0.1, 0.14) },
    stationary, layout,
  }
  let text = Buffer.from(JSON.stringify(header))
  const start = Math.ceil((8 + text.length) / 16) * 16
  text = Buffer.concat([text, Buffer.alloc(start - 8 - text.length, ' ')])
  const head = Buffer.alloc(8)
  head.write('TTF1', 'latin1')
  head.writeUInt32LE(start, 4)
  return {
    entry: {
      id: 'windshield-wipers',
      name: 'Windshield Wipers',
      muscles: [{ name: 'Obliques', share: 1 }, { name: 'Core', share: 0.9 }, { name: 'Hip Flexors', share: 0.5 }],
      mistakes: [{ id: 'roll', label: 'Shoulders lift off the floor', region: 'shoulders' }, { id: 'tempo', label: 'Rushing the reps', region: 'torso' }],
      frames,
    },
    bytes: Buffer.concat([head, text, ...body]),
  }
}
