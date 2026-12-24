import { expect, type Page, test } from '@playwright/test'
import catalog from '../src/data/catalog.json' with { type: 'json' }
import plan from '../src/data/plan.json' with { type: 'json' }
import { serve } from './server'

let site: Awaited<ReturnType<typeof serve>>
let errors: string[]
test.beforeEach(async ({ page }) => {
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
    await expect(page.locator('.lifts li')).toHaveCount(day.exercises.length)
  }
  await page.locator('.week a').nth(0).tap()
  await page.locator('.lifts a').first().tap()
  await modelReady(page)
  await page.locator('.go').tap()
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
  test(`${day.title}: every exercise and mistake plays`, async ({ page }) => {
    await page.goto(`${site.url}#/day/${day.day}`)
    await page.locator('.go').tap()
    for (const [i, { id }] of day.exercises.entries()) {
      const { name, mistakes } = catalog.find((e) => e.id === id)!
      await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
      await modelReady(page)
      for (const { label } of mistakes) {
        await page.locator('.mistakes').getByText(label, { exact: true }).tap()
        await expect(page.locator('.verdict')).toHaveText(label)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} fits`).toBe(true)
      if (i < day.exercises.length - 1) await page.locator('.go').tap()
    }
  })
}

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
