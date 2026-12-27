import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
})
const server = await preview({ preview: { host: '127.0.0.1', port: 4194 } })
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  timezoneId: 'Asia/Kolkata',
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const button = (name) => page.getByRole('button', { name }).first().click()
const editor = page.getByLabel('Solution', { exact: true })
const day = 132 * 156
const date = (n) => new Date((day + n) * 86400000 + 3600000)
try {
  await page.clock.setFixedTime(date(0))
  await page.route('https://fonts.**', (r) => r.abort())
  await page.goto(server.resolvedUrls.local[0] + '#today')
  await button('Start challenge')
  await editor.fill('def solve(x):\n    return 0')
  await button('Check answer')
  await page.locator('.error').first().waitFor()
  await button('Today’s practice')
  await page.getByText(/You missed problems in Numbers/).waitFor()
  await button('Resume challenge')
  await editor.fill('def solve(x):\n    return 2*x')
  await button('Check answer')
  await button('Back to today')
  await page.reload()
  await page.getByText(/Daily challenge\s+· Complete/i).waitFor()
  await page.getByText('20 XP', { exact: true }).waitFor()
  await page.clock.setFixedTime(date(1))
  await page.reload()
  await button(/Double the balance/)
  await page.getByText('Reveal worked example').waitFor()
  assert.equal(await page.locator('details pre').first().isVisible(), false)
  assert.equal((await editor.inputValue()).trim(), 'def solve(x):')
  await editor.fill('def solve(x):\n    return x+x')
  await button('Check answer')
  await button('Back to today')
  await page.getByText('20 XP', { exact: true }).waitFor()
  await page.getByText('Upcoming reviews · 1').waitFor()
  await page.clock.setFixedTime(date(3))
  await page.reload()
  await page.getByText('Upcoming reviews · 1').waitFor()
  await page.clock.setFixedTime(date(4))
  await page.reload()
  await page.getByRole('button', { name: /Double the balance/ }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Daily completion, missed-topic suggestion, refresh, next-day recall and three-day spacing passed in Chrome',
  )
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-800))
  throw e
} finally {
  await browser.close()
  await server.close()
}
