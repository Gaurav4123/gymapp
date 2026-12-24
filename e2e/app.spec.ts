import { expect, type Page, test } from '@playwright/test'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import plan from '../src/data/plan.json' with { type: 'json' }
import { serve } from './server'

let site: Awaited<ReturnType<typeof serve>>
let errors: string[]
/** A Monday in a back week. */
const monday = new Date(2026, 11, 28, 10)

test.beforeEach(async ({ page }) => {
  await page.clock.setSystemTime(monday)
  site = await serve()
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
})
test.afterEach(async () => {
  await site.stop()
  expect(errors).toEqual([])
})

const modelReady = (page: Page) => expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeEnabled()

test('every tap shows its page without a refresh', async ({ page }) => {
  await page.goto(site.url)
  for (const day of plan) {
    await page.locator('.week a').nth(day.day - 1).tap()
    await expect(page.locator('.lifts li')).toHaveCount(day.weeks[0].exercises.length)
  }
  await page.locator('.week a').nth(0).tap()
  await page.locator('.lifts a').first().tap()
  await modelReady(page)
  await page.locator('.dock .go').tap()
  await expect(page.getByLabel('Exercise 2 of')).toBeVisible()
  await modelReady(page)
  await page.goBack()
  await expect(page.getByLabel('Exercise 1 of')).toBeVisible()
  await page.locator('.bar a').tap()
  await page.getByRole('link', { name: 'Protein' }).tap()
  await expect(page.getByRole('heading', { name: 'Set your protein goal' })).toBeVisible()
  await page.getByRole('link', { name: 'Workout' }).tap()
  await expect(page.locator('.hero h1')).toBeVisible()
})

for (const day of plan) {
  for (const { focus, exercises } of day.weeks as { focus?: string; exercises: { id: string }[] }[]) {
    test(`${day.title}${focus ? `, ${focus} week` : ''}: every exercise and mistake plays`, async ({ page }) => {
      await page.goto(`${site.url}#/day/${day.day}`)
      if (focus) await page.getByRole('button', { name: `${focus} week` }).tap()
      await page.locator('.dock .go').tap()
      for (const [i, { id }] of exercises.entries()) {
        const { name, mistakes } = catalog.find((e) => e.id === id)!
        await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
        await modelReady(page)
        for (const { label } of mistakes) {
          await page.locator('.mistakes').getByText(label, { exact: true }).tap()
          await expect(page.locator('.verdict')).toHaveText(label)
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} fits`).toBe(true)
        if (i < exercises.length - 1) await page.locator('.dock .go').tap()
      }
    })
  }
}

test('changes from back week to biceps week by itself, or by hand', async ({ page }) => {
  await page.goto(`${site.url}#/day/1`)
  await expect(page.getByRole('button', { name: 'Back week' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('6 lifts, 19 sets')).toBeVisible()
  await expect(page.locator('.hero')).toContainText('28 December')
  await page.clock.setSystemTime(new Date(2027, 0, 4, 10))
  await page.reload()
  await expect(page.getByRole('button', { name: 'Biceps week' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.lifts')).toContainText('Preacher Curl')
  await page.getByRole('button', { name: 'Back week' }).tap()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Back week' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.lifts')).not.toContainText('Preacher Curl')
})

test('shows progress on a calendar and what was done on a date', async ({ page }) => {
  await page.goto(site.url)
  await page.evaluate(() => {
    const sets = [['2026-11-30', 50], ['2026-12-07', 55], ['2026-12-07', 55]].map(([day, weight], i) => ({ id: `k${i}`, day, exercise: 'lat-pulldown', weight, reps: 10 }))
    localStorage.setItem('gymapp:lifts:v1', JSON.stringify({ sets }))
  })
  await page.reload()
  await page.getByRole('link', { name: 'Progress' }).tap()
  await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible()
  await expect(page.getByText('1 workout, 2 sets')).toBeVisible()
  await expect(page.getByText('Nothing logged on this date.')).toBeVisible()
  await page.getByRole('button', { name: 'Monday 7 December, trained' }).tap()
  await expect(page.locator('.did')).toContainText('Lat Pulldown')
  await expect(page.locator('.did')).toContainText('55 kg × 10, 10')
  await expect(page.locator('.did')).toContainText('New best')
  await page.getByRole('button', { name: 'Previous month' }).tap()
  await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible()
  await expect(page.getByText('1 workout, 1 set', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next month' }).tap()
  await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled()
})

test('works with no internet after the first visit', async ({ page }) => {
  await page.goto(site.url)
  await expect(page.getByText('Saved. Works without internet.')).toBeVisible({ timeout: 25_000 })
  await site.stop()
  await page.reload()
  await page.locator('.week a').nth(4).tap()
  await page.locator('.lifts a').last().tap()
  await modelReady(page)
  await page.goto(`${site.url}#/day/1`)
  await page.locator('.lifts a').first().tap()
  await modelReady(page)
  await page.goto(`${site.url}#/protein`)
  await page.getByLabel('Your weight').fill('70')
  await page.getByText('Save goal').tap()
  await page.getByLabel('Add Eggs').tap()
  await page.reload()
  await expect(page.locator('.count b')).toHaveText('12')
})

test('logs sets for an exercise and keeps them with their date', async ({ page }) => {
  await page.goto(`${site.url}#/day/1/dumbbell-incline-curl`)
  const save = page.getByRole('button', { name: 'Save set 1' })
  await expect(save).toBeDisabled()
  await expect(save).toBeInViewport({ ratio: 1 })
  await page.getByLabel('Weight per dumbbell').fill('12,5')
  await page.getByLabel('Reps', { exact: true }).fill('10')
  await save.tap()
  await expect(page.getByRole('timer')).toContainText('1:1')
  await expect(page.getByRole('timer')).toBeInViewport()
  await page.getByRole('button', { name: 'More weight' }).tap()
  await page.getByRole('button', { name: 'Fewer reps' }).tap()
  await page.getByRole('button', { name: 'Save set 2' }).tap()
  await expect(page.getByRole('heading', { name: 'Today, 2 sets, 19 reps' })).toBeVisible()
  await page.reload()
  await expect(page.locator('.sessions').getByText('12.5 kg × 10 and 15 kg × 9')).toBeVisible()
  await expect(page.getByLabel('Weight per dumbbell')).toHaveValue('15')
  await page.getByRole('button', { name: 'Remove set 2' }).tap()
  await expect(page.getByRole('heading', { name: 'Today, 1 set, 10 reps' })).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).tap()
  await expect(page.getByRole('heading', { name: 'Today, 2 sets, 19 reps' })).toBeVisible()
  await page.locator('.bar a').tap()
  await expect(page.locator('.lifts li', { hasText: 'Incline Curl' })).toContainText('2 of 3 sets done')
})

test('shows earlier sessions and starts from the last weight', async ({ page }) => {
  await page.goto(site.url)
  await page.evaluate(() => localStorage.setItem('gymapp:lifts:v1', JSON.stringify({ sets: [10, 9, 8].map((reps, i) => ({ id: `a${i}`, day: '2026-01-05', exercise: 'barbell-squat', weight: 60, reps })) })))
  await page.goto(`${site.url}?x#/day/5/barbell-squat`)
  await expect(page.locator('.sessions').getByText('60 kg × 10, 9, 8')).toBeVisible()
  await expect(page.locator('.sessions').getByText('3 sets, 27 reps')).toBeVisible()
  await expect(page.getByText(/5 Jan/)).toBeVisible()
  await expect(page.getByLabel('Weight', { exact: true })).toHaveValue('60')
})

test('logs body weight exercises and cardio without a weight', async ({ page }) => {
  await page.goto(`${site.url}#/day/1/pull-ups`)
  await page.getByRole('button', { name: 'Save set 1' }).tap()
  await expect(page.getByRole('heading', { name: 'Today, 1 set, 5 reps' })).toBeVisible()
  await page.goto(`${site.url}#/day/2/incline-treadmill-walk`)
  await expect(page.getByLabel(/Weight/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Save cardio' }).tap()
  await expect(page.locator('.sessions').getByText('15 min', { exact: true })).toBeVisible()
})

test('brings everything back from a backup file', async ({ page, browser }) => {
  await page.goto(`${site.url}#/day/1/pull-ups`)
  await page.getByRole('button', { name: 'Save set 1' }).tap()
  await page.locator('.bar a').tap()
  // Without a share sheet the file is downloaded.
  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup' }).tap()])
  const file = await download.path()
  const other = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage()
  await other.clock.setSystemTime(monday)
  await other.goto(`${site.url}#/day/1`)
  await other.getByLabel('Restore a backup').setInputFiles(file)
  await expect(other.getByText('Backup restored.')).toBeVisible()
  await expect(other.locator('.lifts li', { hasText: 'Pull Ups' })).toContainText('1 of 4 sets done')
  await other.getByLabel('Restore a backup').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('nope') })
  await expect(other.getByText('That is not a GYMApp backup.')).toBeVisible()
})
