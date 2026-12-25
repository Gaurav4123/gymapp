/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Asset, readClip, type RigHeader } from './asset'
import { Skin } from './skin'

const data = new URL('../../public/data/', import.meta.url)
const buffer = (path: string) => new Uint8Array(readFileSync(new URL(path, data))).buffer
const load = (id: string) => {
  const clip = readClip(buffer(`clips/${id}-male.bin`))
  const header = JSON.parse(readFileSync(new URL(`rigs/${clip.header.rig}.json`, data), 'utf8')) as RigHeader
  return new Skin(clip, new Asset(header, buffer(`rigs/${clip.header.rig}.bin`)))
}
const lowest = (skin: Skin) => skin.points.reduce((low, v, i) => (i % 3 === 1 ? Math.min(low, v) : low), 9)

/** Of the skin in a pose: the point furthest up along the legs, and how far the shoulders have moved. */
function sweep(skin: Skin, mode: string) {
  skin.pose(0, { [mode]: 1 })
  const start = skin.points.slice()
  let foot = 0
  let shoulder = -1
  for (let i = 0; i < start.length; i += 3) {
    if (start[i + 1] > start[foot + 1]) foot = i
    if (Math.abs(start[i]) < 0.2 && start[i + 2] < -0.35 && start[i + 2] > -0.42 && (shoulder < 0 || start[i] < start[shoulder])) shoulder = i
  }
  expect(shoulder).toBeGreaterThan(0)
  const side: number[] = []
  let moved = 0
  let floor = 9
  for (let f = 0; f < skin.frames; f++) {
    skin.pose(f, { [mode]: 1 })
    side.push(skin.points[foot])
    moved = Math.max(moved, Math.abs(skin.points[shoulder + 1] - start[shoulder + 1]))
    floor = Math.min(floor, lowest(skin))
  }
  return { left: Math.min(...side), right: Math.max(...side), moved, floor }
}

test('windshield wipers swing the legs to both sides with the shoulders down', () => {
  const skin = load('windshield-wipers')
  const good = sweep(skin, 'good')
  expect(good.left).toBeLessThan(-0.6)
  expect(good.right).toBeGreaterThan(0.6)
  expect(good.moved).toBeLessThan(0.02)
  expect(sweep(skin, 'roll').moved).toBeGreaterThan(0.06)
  // The straight leg raise that it is made from shows how deep the body sinks into the mat.
  const raise = load('lying-straight-leg-raise')
  raise.pose(0)
  expect(good.floor).toBeGreaterThan(lowest(raise) - 0.015)
})
