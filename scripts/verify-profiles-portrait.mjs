import { chromium } from 'playwright'

const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/'

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const consoleErrors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => consoleErrors.push(String(err)))

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByTestId('profile-picker').waitFor()
  await page.getByTestId('add-player').click()
  await page.getByTestId('new-player-name').fill('Nephew')
  await page.getByTestId('starter-magma-red').click()
  await page.getByTestId('create-player').click()
  await page.getByTestId('player-profile-pill').waitFor()
  const nick = await page.getByTestId('player-profile-pill').innerText()
  if (!nick.includes('Nephew')) throw new Error(`Expected Nephew profile, got ${nick}`)

  await page.getByTestId('player-profile-pill').click()
  await page.getByTestId('profile-profile-1').click()
  const back = await page.getByTestId('player-profile-pill').innerText()
  if (!back.includes('BloxKid')) throw new Error(`Expected Profile 1 BloxKid, got ${back}`)

  await page.getByRole('button', { name: 'Avatar/Pet' }).click().catch(async () => {
    await page.locator('.bottom-nav button').nth(1).click()
  })
  await page.getByTestId('bloxshop').waitFor()
  await page.getByRole('button', { name: 'Emotes' }).click()
  await page.getByTestId('shop-item-backflip').waitFor()

  await page.screenshot({ path: '/tmp/lb-hub-port-profiles.png' })
  if (consoleErrors.length) throw new Error(`Console errors:\n${consoleErrors.join('\n')}`)
  console.log(JSON.stringify({ ok: true, nick, back }, null, 2))
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
