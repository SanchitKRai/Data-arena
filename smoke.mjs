import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
})
const server = await preview({ preview: { host: '127.0.0.1', port: 4189 } })
const page = await browser.newPage({ viewport: { width: 1366, height: 850 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(14000)
const button = (name) => page.getByRole('button', { name }).first().click()
const shot = async (name) => {
  if (process.env.SHOTS)
    await page.screenshot({
      path: process.env.SHOTS + '/' + name + '.png',
      fullPage: true,
    })
}
try {
  await page.route('https://fonts.**', (r) => r.abort())
  await page.goto(server.resolvedUrls.local[0])
  await page.getByText('Learn by writing Python.').waitFor()
  await shot('home')
  await button('Start learning')
  const editor = page.getByLabel('Python solution')
  await editor.fill('def passing(scores):\n    return scores')
  await page.reload()
  assert.match(await editor.inputValue(), /return scores/)
  await button('Check solution')
  await page.getByText('1 of 3 checks passed').waitFor()
  await shot('wrong')
  for (const answer of [
    '[s for s in scores if s>=60]',
    '[h*60 for h in hours]',
    'sum(x for x in orders if x>0)',
    '[s.strip().lower() for s in addresses]',
    '{x:choices.count(x) for x in choices}',
    'sorted(rows,key=lambda p:p[1],reverse=True)',
  ]) {
    await editor.fill(
      (await editor.inputValue()).split('\n')[0] + '\n    return ' + answer,
    )
    await button('Check solution')
    await page.getByText('3 of 3 checks passed').waitFor()
    if (answer.startsWith('[s for')) {
      await button('Check solution')
      await page.getByText('3 of 3 checks passed').waitFor()
      await page.getByText('40 XP', { exact: true }).waitFor()
    }
    await button(/Next ·|Path complete/)
  }
  await page.getByText('240 XP', { exact: true }).waitFor()
  await page.setViewportSize({ width: 375, height: 812 })
  await shot('mobile')
  await button('Quick revision')
  await page.locator('select').first().selectOption('Python')
  await button('Adv')
  await button('Begin session')
  await button('Submit Drill')
  await page.getByText(/Please select an option/).waitFor()
  await shot('quiz')
  await button(/uses O\(1\)/)
  await button('Submit Drill')
  await page.getByText('Verified', { exact: true }).waitFor()
  await button('Complete Session')
  await page.getByText(/1 of 1 correct/).waitFor()
  await button('Begin session')
  await button(/Both approaches/)
  await button('Submit Drill')
  await button('Review (1)')
  await button('Revise')
  await page.locator('textarea').fill('One expression streams each value')
  await button('Compare answer')
  await button('Mark as mastered')
  await page.getByText('280 XP',{exact:true}).waitFor()
  await page.setViewportSize({width:1366,height:850})
  await button('Home')
  await button('Data analyst')
  await page.getByRole('button',{name:'3',exact:true}).last().click()
  const sql=page.locator('textarea').last()
  assert.equal(await sql.inputValue(),'')
  await sql.fill('SELECT BloodGroup, ROUND(AVG(Glucose),1) AS averageValue FROM dataset WHERE Glucose IS NOT NULL AND BloodGroup IS NOT NULL GROUP BY BloodGroup ORDER BY averageValue DESC')
  await button('Verify Task Solution')
  await page.getByText('Verified',{exact:true}).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'PASS: persisted draft, wrong answer, all six lessons, repeat XP, mobile revision, summary, review and SQL',
  )
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-1200), errors)
  throw e
} finally {
  await browser.close()
  await server.close()
}
