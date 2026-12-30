import { chromium } from 'playwright'

const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/'

function isLikelyCorrect(prompt, choice) {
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

async function answerCorrect(page) {
  await page.getByTestId('quick-solve').waitFor()
  const prompt = (await page.getByTestId('quick-prompt').innerText()).trim()
  const buttons = page.getByTestId('quick-choice')
  const count = await buttons.count()
  for (let i = 0; i < count; i++) {
    const text = (await buttons.nth(i).innerText()).trim()
    if (isLikelyCorrect(prompt, text)) {
      await buttons.nth(i).click()
      return
    }
  }
  throw new Error(`Could not solve ${prompt}`)
}

async function launchWorld(page, id, startId) {
  await page.getByTestId(`play-${id}`).click()
  await page.getByTestId(`launch-${id}`).click()
  if (startId) await page.getByTestId(startId).click()
  await page.getByTestId('world3d-canvas').waitFor()
  const start = await page.evaluate(() => window.__lb3d)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(450)
  await page.keyboard.up('KeyW')
  await page.waitForTimeout(250)
  const moved = await page.evaluate(() => window.__lb3d)
  if (Math.hypot((moved?.x ?? 0) - (start?.x ?? 0), (moved?.z ?? 0) - (start?.z ?? 0)) < 0.35) {
    throw new Error(`${id} did not move with W: ${JSON.stringify({ start, moved })}`)
  }
  if ((moved?.speed ?? 1) > 0.35) throw new Error(`${id} kept moving after release: ${JSON.stringify(moved)}`)
  await page.getByTestId('world-hub').click()
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 1100, height: 820 } })
  const consoleErrors = []
  page.on('pageerror', (err) => consoleErrors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.evaluate(async () => {
    localStorage.clear()
    const regs = await navigator.serviceWorker?.getRegistrations?.()
    if (regs) await Promise.all(regs.map((reg) => reg.unregister()))
  })
  await page.reload({ waitUntil: 'networkidle' })
  if (await page.getByTestId('profile-picker').count()) await page.getByTestId('profile-continue').click()

  for (const id of ['math-brawl', 'math-rivals', 'history-quest', 'rocket-sim', 'science-battlegrounds']) {
    if (!(await page.getByTestId(`play-${id}`).count())) throw new Error(`${id} is not playable`)
    await page.waitForFunction((gameId) => {
      const img = document.querySelector(`[data-testid="thumb-${gameId}"]`)
      return img instanceof HTMLImageElement && Boolean(img.src?.startsWith('data:image/'))
    }, id)
  }
  if (!(await page.getByTestId('coming-soon-reading-dungeon').count())) throw new Error('Reading Dungeon should stay Coming Soon')
  await page.screenshot({ path: '/opt/cursor/artifacts/hub_five_worlds.png' })

  await page.setViewportSize({ width: 844, height: 390 })
  await launchWorld(page, 'history-quest')
  await launchWorld(page, 'rocket-sim')
  await launchWorld(page, 'science-battlegrounds', 'start-science-fight')

  await page.getByTestId('play-math-brawl').click()
  await page.getByTestId('launch-math-brawl').click()
  await page.getByTestId('start-brawl').click()
  await page.getByTestId('world3d-canvas').waitFor()
  await page.evaluate(() => window.__lb3d.warp(0, 0, -13.2))
  await page.waitForFunction(() => window.__lb3d?.inChamber === true, null, { timeout: 4000 })
  await page.waitForTimeout(400)

  const compass = await page.getByTestId('world-compass').innerText()
  if (!compass.includes('Boss')) throw new Error(`Compass did not point at the chamber boss: ${compass}`)
  const dist = Number((compass.match(/(\d+)m/) ?? [])[1] ?? 999)
  if (dist > 30) throw new Error(`Compass distance still points outside: ${compass}`)

  for (let i = 0; i < 12; i++) {
    const snap = await page.evaluate(() => window.__lb3d)
    if (snap?.bossBlocked) throw new Error(`Boss intersected a wall: ${JSON.stringify(snap)}`)
    await page.waitForTimeout(180)
  }

  await page.evaluate(() => window.__lb3d.warp(0, 0, 83))
  await page.waitForTimeout(300)
  const hidden = await page.evaluate(() => window.__lb3d)
  if (hidden?.bossLosBlocked && hidden?.bossBarVisible) {
    throw new Error(`Boss HP bar showed through a wall: ${JSON.stringify(hidden)}`)
  }
  await page.screenshot({ path: '/opt/cursor/artifacts/boss_room_occlusion.png' })

  const beforeHp = await page.evaluate(() => window.__lb3d?.bossHp ?? 0)
  const beforeCoins = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
  let damaged = false
  for (let hit = 0; hit < 16; hit++) {
    if (await page.getByTestId('world-compass').count()) {
      const pose = await page.evaluate(() => window.__lb3d)
      await page.evaluate((boss) => window.__lb3d.warp(boss.x, 0, boss.z + 2.1), { x: pose.bossX, z: pose.bossZ })
    }
    if (!(await page.getByTestId('quick-solve').count())) {
      await page.getByTestId('action-btn').click()
    }
    await answerCorrect(page)
    await page.waitForTimeout(900)
    const hp = await page.evaluate(() => window.__lb3d?.bossHp ?? 0)
    if (hp < beforeHp) damaged = true
    if (hp <= 0 || (await page.getByTestId('finisher-overlay').count()) || (await page.locator('.lb3d-finisher').count())) break
  }
  if (!damaged) throw new Error('Backrooms boss HP never dropped')
  await page.waitForTimeout(2200)
  const afterCoins = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
  if (afterCoins <= beforeCoins) throw new Error(`Boss KO did not award coins: ${beforeCoins} -> ${afterCoins}`)
  await page.screenshot({ path: '/opt/cursor/artifacts/boss_room_ko.png' })

  if (consoleErrors.length) throw new Error(`Console errors:\n${consoleErrors.join('\n')}`)
  console.log(JSON.stringify({ ok: true, compass, beforeHp, beforeCoins, afterCoins }, null, 2))
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
