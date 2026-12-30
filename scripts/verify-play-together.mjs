import { chromium } from 'playwright'

const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/'

async function boot(page) {
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(String(err)))
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle' })
  if (await page.getByTestId('profile-picker').count()) {
    await page.getByTestId('profile-continue').click()
  }
  return errors
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-fake-ui-for-media-stream', '--disable-features=WebRtcHideLocalIpsWithMdns'],
  })
  const host = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const guest = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const hostErrors = await boot(host)
  const guestErrors = await boot(guest)

  await host.getByTestId('play-together-btn').click()
  await host.getByTestId('host-room').click()
  await host.getByTestId('room-code').waitFor({ timeout: 15000 })
  const code = (await host.getByTestId('room-code').innerText()).trim()
  if (!/^[A-HJ-NP-Z2-9]{4}$/.test(code)) throw new Error(`Bad room code ${code}`)

  await guest.getByTestId('play-together-btn').click()
  await guest.getByTestId('join-code-input').fill(code)
  await guest.getByTestId('join-room').click()
  await guest.getByTestId('room-code').waitFor({ timeout: 15000 })
  await host.getByTestId('room-roster').waitFor()
  const hostRoster = await host.getByTestId('room-roster').innerText()
  if (!hostRoster.includes('BloxKid')) throw new Error(`Host roster missing teammate: ${hostRoster}`)

  await host.getByTestId('close-play-together').click({ force: true })
  await guest.getByTestId('close-play-together').click({ force: true })
  await host.getByTestId('play-math-brawl').click()
  await host.getByTestId('launch-math-brawl').click()
  await host.getByTestId('start-brawl').click()
  await guest.getByTestId('join-host-world').waitFor({ timeout: 10000 })
  await guest.getByTestId('join-host-world').click()
  await guest.getByTestId('start-brawl').click()
  await guest.getByTestId('world3d-math').waitFor()
  await host.waitForTimeout(800)
  const remotes = await host.evaluate(() => window.__lb3d?.remotes ?? 0)
  if (remotes < 1) throw new Error(`Host did not see guest avatar, remotes=${remotes}`)

  await guest.getByTestId('emote-btn').click()
  await guest.getByTestId('emote-dance').click()
  await guest.getByTestId('emote-caption').waitFor()
  await host.waitForTimeout(400)

  const errors = [...hostErrors, ...guestErrors].filter(
    (text) => !/Failed to load resource|net::ERR_|websocket/i.test(text),
  )
  if (errors.length) throw new Error(`Console errors:\n${errors.join('\n')}`)
  console.log(JSON.stringify({ ok: true, code, remotes }, null, 2))
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
