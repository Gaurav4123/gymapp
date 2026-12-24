// Takes a picture of each exercise in the plan that has none yet, into public/posters.
//   npm run posters   (needs cwebp)
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { webkit } from '@playwright/test'
import { createServer } from 'vite'

const root = resolve(import.meta.dirname, '..')
const file = (id) => join(root, `public/posters/${id}.webp`)
const plan = JSON.parse(readFileSync(join(root, 'src/data/plan.json'), 'utf8'))
const all = plan.flatMap((d) => d.weeks.flatMap((w) => w.exercises.map((e) => [e.id, d.day])))
const jobs = [...new Map(all)].filter(([id]) => !existsSync(file(id)))
const server = await (await createServer({ root, server: { port: 5199 } })).listen()
const browser = await webkit.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
const temp = mkdtempSync(join(tmpdir(), 'posters-'))
for (const [id, day] of jobs) {
  await page.goto(`${server.resolvedUrls.local[0]}#/day/${day}/${id}`)
  await page.waitForSelector('.round:not([disabled])')
  const url = await page.evaluate(async () => {
    const { player } = window
    player.pause()
    player.canvas.style.cssText = 'width:240px;height:240px;position:fixed;top:0;left:0'
    await new Promise((done) => setTimeout(done, 250))
    player.seek(Math.round(player.frames * 0.3))
    player.look(player.home)
    player.renderer.render(player.scene, player.camera)
    const image = player.canvas.toDataURL('image/png')
    player.canvas.style.cssText = ''
    return image
  })
  writeFileSync(join(temp, 'p.png'), Buffer.from(url.split(',')[1], 'base64'))
  execFileSync('cwebp', ['-quiet', '-q', '85', '-resize', '228', '228', join(temp, 'p.png'), '-o', file(id)])
  console.log(id)
}
await browser.close()
await server.close()
