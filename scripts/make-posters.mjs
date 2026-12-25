// Takes a picture of each exercise that has none yet, into public/posters.
//   npm run posters   (needs cwebp)
import { execFile } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { webkit } from '@playwright/test'
import { createServer } from 'vite'

const root = resolve(import.meta.dirname, '..')
const file = (id) => join(root, `public/posters/${id}.webp`)
const jobs = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8')).filter((e) => !existsSync(file(e.id)))
const server = await (await createServer({ root, server: { port: 5199 } })).listen()
const browser = await webkit.launch()
const temp = mkdtempSync(join(tmpdir(), 'posters-'))

async function work() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  // Any exercise will do: it only has to start the player.
  await page.goto(`${server.resolvedUrls.local[0]}#/2026-12-25/barbell-squat`)
  await page.waitForSelector('.round:not([disabled])')
  await page.evaluate(async () => {
    window.player.pause()
    window.player.canvas.style.cssText = 'width:240px;height:240px;position:fixed;top:0;left:0'
    await new Promise((done) => setTimeout(done, 300))
  })
  for (let e = jobs.pop(); e; e = jobs.pop()) {
    const url = await page.evaluate(async ({ id, muscles }) => {
      const { player } = window
      await player.load(id, 'male', muscles.map((m) => m.share))
      player.seek(Math.round(player.frames * 0.3))
      player.look(player.home)
      player.renderer.render(player.scene, player.camera)
      return player.canvas.toDataURL('image/png')
    }, e)
    const png = join(temp, `${e.id}.png`)
    writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'))
    await promisify(execFile)('cwebp', ['-quiet', '-q', '85', '-resize', '228', '228', png, '-o', file(e.id)])
  }
}
const count = jobs.length
await Promise.all(Array.from({ length: Math.min(4, count) }, work))
console.log(`${count} pictures made`)
await browser.close()
await server.close()
