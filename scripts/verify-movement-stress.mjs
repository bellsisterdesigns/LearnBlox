import { chromium } from 'playwright'

const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/'

function likely(prompt, choice) {
  const p = prompt.replace(/\s+/g, ' ')
  let m = p.match(/^(\d+)\s*\+\s*(\d+)\s*=\s*\?$/)
  if (m) return choice === String(Number(m[1]) + Number(m[2]))
  m = p.match(/^(\d+)\s*[−-]\s*(\d+)\s*=\s*\?$/)
  if (m) return choice === String(Number(m[1]) - Number(m[2]))
  m = p.match(/^(\d+)\s*×\s*(\d+)\s*=\s*\?$/)
  if (m) return choice === String(Number(m[1]) * Number(m[2]))
  m = p.match(/^(\d+)\s*÷\s*(\d+)\s*=\s*\?$/)
  if (m) return choice === String(Number(m[1]) / Number(m[2]))
  return false
}

async function answerOpen(page) {
  await page.getByTestId('quick-solve').waitFor({ timeout: 5000 })
  const prompt = (await page.getByTestId('quick-prompt').innerText()).trim()
  const buttons = page.getByTestId('quick-choice')
  const count = await buttons.count()
  for (let i = 0; i < count; i++) {
    const text = (await buttons.nth(i).innerText()).trim()
    if (likely(prompt, text)) {
      await buttons.nth(i).click()
      return
    }
  }
  await buttons.first().click()
}

async function pose(page) {
  return page.evaluate(() => window.__lb3d)
}

async function holdKey(page, code, ms) {
  await page.keyboard.down(code)
  await page.waitForTimeout(ms)
  await page.keyboard.up(code)
}

async function assertStopped(page, label) {
  await page.waitForTimeout(200)
  const first = await pose(page)
  await page.waitForTimeout(180)
  const second = await pose(page)
  const drift = Math.hypot((second?.x ?? 0) - (first?.x ?? 0), (second?.z ?? 0) - (first?.z ?? 0))
  const speed = Math.hypot(second?.velX ?? 0, second?.velZ ?? 0)
  if (speed > 0.05 || drift > 0.08) {
    throw new Error(`${label} kept moving: ${JSON.stringify({ first, second, drift, speed })}`)
  }
}

async function boot(page) {
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.evaluate(async () => {
    localStorage.clear()
    const regs = await navigator.serviceWorker?.getRegistrations?.()
    if (regs) await Promise.all(regs.map((reg) => reg.unregister()))
  })
  await page.reload({ waitUntil: 'networkidle' })
  if (await page.getByTestId('profile-picker').count()) await page.getByTestId('profile-continue').click()
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  await boot(page)
  await page.getByTestId('play-math-brawl').click()
  await page.getByTestId('launch-math-brawl').click()
  await page.getByTestId('start-brawl').click()
  await page.getByTestId('world3d-canvas').waitFor()
  await page.waitForTimeout(400)

  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) {
    await holdKey(page, code, 280)
    await assertStopped(page, `brawl ${code}`)
  }
  await page.keyboard.down('KeyW')
  await page.keyboard.down('KeyD')
  await page.waitForTimeout(280)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('KeyD')
  await assertStopped(page, 'brawl diagonal')

  await page.evaluate(() => {
    const pad = window.__lb3d.pedestal
    window.__lb3d.warp(pad.x, pad.top ?? 1.2, pad.z + 1.7)
  })
  await page.getByTestId('action-btn').dispatchEvent('pointerdown')
  await answerOpen(page)
  await page.waitForTimeout(400)
  await assertStopped(page, 'brawl after punch modal')

  for (let i = 0; i < 8; i++) {
    if (await page.getByTestId('finisher-overlay').count()) break
    if (await page.getByTestId('quick-solve').count()) {
      await answerOpen(page)
      await page.waitForTimeout(500)
      continue
    }
    await page.evaluate(() => {
      const pad = window.__lb3d.pedestal
      window.__lb3d.warp(pad.x, pad.top ?? 1.2, pad.z + 1.6)
    })
    await page.getByTestId('action-btn').dispatchEvent('pointerdown')
    await page.waitForTimeout(200)
  }
  await page.getByTestId('finisher-overlay').waitFor({ timeout: 5000 })
  await page.waitForTimeout(1900)
  await assertStopped(page, 'brawl after finisher')

  await page.evaluate(() => window.__lb3d.warp(0, 0, -12.2))
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(500)
  await page.keyboard.up('KeyW')
  await page.waitForTimeout(300)
  const afterPortal = await pose(page)
  if ((afterPortal?.z ?? 0) < 16) throw new Error(`Arena portal did not warp to champs ring: ${JSON.stringify(afterPortal)}`)
  await assertStopped(page, 'brawl after portal')

  await page.getByTestId('world-hub').click()
  if (await page.getByTestId('pet-evolved').count()) await page.getByTestId('pet-evolved').getByRole('button').click()

  await page.getByTestId('play-math-rivals').click()
  await page.getByTestId('launch-math-rivals').click()
  await page.getByTestId('start-duel').click()
  await page.getByTestId('world3d-canvas').waitFor()
  await page.waitForTimeout(400)

  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) {
    await holdKey(page, code, 260)
    await assertStopped(page, `rivals ${code}`)
  }

  const stick = await page.getByTestId('thumbstick').boundingBox()
  if (!stick) throw new Error('Rivals thumbstick missing')
  await page.evaluate(({ stick }) => {
    const node = document.querySelector('[data-testid="thumbstick"]')
    node.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 21, clientX: stick.x + stick.width / 2, clientY: stick.y + 10, bubbles: true }))
  }, { stick })
  await page.waitForTimeout(180)
  await page.getByTestId('extra-lock').dispatchEvent('pointerdown')
  await page.getByTestId('quick-solve').waitFor()
  await page.evaluate(() => {
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 21, bubbles: true }))
  })
  await answerOpen(page)
  await page.waitForTimeout(500)
  await assertStopped(page, 'rivals after lock-on modal')

  await page.keyboard.down('KeyW')
  await page.getByTestId('jump-btn').dispatchEvent('pointerdown')
  await page.getByTestId('action-btn').dispatchEvent('pointerdown')
  await page.mouse.move(620, 160)
  await page.mouse.down()
  await page.mouse.move(680, 180)
  await page.mouse.up()
  await page.waitForTimeout(250)
  await page.keyboard.up('KeyW')
  await assertStopped(page, 'rivals multi-touch release')

  await page.evaluate(() => window.__lb3d.warp(-8, 0, 1.2))
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(420)
  await page.keyboard.up('KeyW')
  await page.getByTestId('jump-btn').dispatchEvent('pointerdown')
  await page.waitForTimeout(500)
  await assertStopped(page, 'rivals after ramp and jump')

  await page.evaluate(() => window.__lb3d.warp(0, 0, -12.4))
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(450)
  await page.keyboard.up('KeyW')
  await page.waitForTimeout(250)
  const rivalsPortal = await pose(page)
  if ((rivalsPortal?.z ?? 0) < 12) throw new Error(`Rivals portal did not warp: ${JSON.stringify(rivalsPortal)}`)
  await assertStopped(page, 'rivals after portal')

  for (let round = 0; round < 3; round++) {
    if (await page.getByTestId('finisher-overlay').count()) await page.waitForTimeout(1900)
    if (await page.getByTestId('quick-solve').count()) await answerOpen(page)
    await page.getByTestId('extra-lock').waitFor({ timeout: 4000 })
    await page.getByTestId('extra-lock').dispatchEvent('pointerdown')
    await page.getByTestId('quick-solve').waitFor({ timeout: 4000 })
    await answerOpen(page)
    await page.waitForTimeout(500)
    if (await page.getByTestId('finisher-overlay').count()) await page.waitForTimeout(1900)
    await assertStopped(page, `rivals round ${round + 1}`)
  }

  if (errors.length) throw new Error(`Console errors:\n${errors.join('\n')}`)
  console.log(JSON.stringify({ ok: true, rounds: 3 }, null, 2))
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
