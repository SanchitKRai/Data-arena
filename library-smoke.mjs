import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
})
const server = await preview({ preview: { host: '127.0.0.1', port: 4193 } })
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
page.setDefaultTimeout(65000)
const click = (name) => page.getByRole('button', { name }).first().click()
const editor = page.getByLabel('Solution', { exact: true })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  await page.route('https://fonts.**', (r) => r.abort())
  await page.goto(server.resolvedUrls.local[0] + '#library')
  await page.getByRole('heading', { name: 'Exercise library' }).waitFor()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('main:focus').count(), 1)
  assert.ok(page.url().endsWith('#library'))
  await click('Settings')
  await page.getByRole('dialog', { name: 'Platform Settings' }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  const search = page.getByLabel('Search exercises')
  await search.fill('double numbers')
  await page.getByText('1 of 108 Python exercises', { exact: true }).waitFor()
  await search.clear()
  await click(/Double the balance/)
  await editor.fill('def solve(x):\n    return 14')
  await editor.press('Control+Enter')
  await page.getByText('1 of 4 checks passed').waitFor()
  await page.locator('.error').first().waitFor()
  await click('All exercises')
  await page.getByLabel('Completion').selectOption('draft')
  assert.equal(await page.locator('.catalog button').count(), 1)
  await page.getByLabel('Completion').selectOption('')
  await click(/Double the balance/)
  assert.match(await editor.inputValue(), /return 14/)
  await editor.fill('def solve(x):\n    return x*2')
  await click('Check answer')
  await click('Next exercise')
  await page.getByRole('heading', { name: 'Square a distance' }).waitFor()
  await click('All exercises')
  await click(/^SQL/)
  await click(/High volume/)
  await editor.fill('SELECT item, units FROM dataset WHERE units >= 4')
  await click('Check answer')
  await click('Next exercise')
  await click('All exercises')
  await click(/^Pandas/)
  await click(/High volume/)
  await editor.fill(
    "def solve(df):\n    return df.loc[df.units>=4,['item','units']]",
  )
  await click('Check answer')
  await page.locator('.pass,.error').first().waitFor()
  assert.equal(await page.locator('.error').count(), 0)
  await page.getByText('60 XP', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('Library passed in Chrome including Python, SQL and Pandas')
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-650))
  throw e
} finally {
  await browser.close()
  await server.close()
}
