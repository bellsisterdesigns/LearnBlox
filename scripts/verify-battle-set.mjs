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

async function answer(page, wantCorrect) {
  await page.getByTestId('quick-solve').waitFor()
  const prompt = (await page.getByTestId('quick-prompt').innerText()).trim()
  const buttons = page.getByTestId('quick-choice')
  const count = await buttons.count()
  for (let i = 0; i < count; i++) {
    const text = (await buttons.nth(i).innerText()).trim()
    const correct = isLikelyCorrect(prompt, text)
    if (wantCorrect ? correct : !correct && text) {
      await buttons.nth(i).click()
      return prompt
    }
  }
  await buttons.first().click()
  return prompt
}

async function punch(page) {
  await page.getByTestId('action-btn').waitFor({ timeout: 8000 })
  await page.waitForTimeout(700)
  const pad = await page.evaluate(() => window.__lb3d?.pedestal)
  if (pad) await page.evaluate((spot) => window.__lb3d.warp(spot.x, 0, spot.z + 2.2), pad)
  await page.getByTestId('action-btn').click()
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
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
  if (await page.getByTestId('profile-picker').count()) {
    await page.getByTestId('profile-continue').click()
  }

  await page.getByTestId('play-math-brawl').click()
  await page.getByTestId('launch-math-brawl').click()
  await page.getByTestId('start-brawl').click()
  await page.getByTestId('world3d-canvas').waitFor()
  await page.waitForFunction(() => (window.__lbBattle?.prompts?.length ?? 0) >= 4)

  await page.evaluate(() => window.__lb3d.warp(0, 0, -13.2))
  await page.waitForFunction(() => window.__lb3d?.inChamber === true, null, { timeout: 4000 })
  await page.waitForTimeout(600)
  await page.screenshot({ path: '/opt/cursor/artifacts/boss_room_strobe.png' })
  await page.evaluate(() => window.__lb3d.warp(0, 0, 73.8))
  await page.waitForFunction(() => window.__lb3d?.inChamber === false, null, { timeout: 4000 })

  const firstSet = await page.evaluate(() => window.__lbBattle.prompts)
  if (firstSet.length < 4 || firstSet.length > 5) throw new Error(`Battle set size ${firstSet.length}`)
  if (new Set(firstSet).size !== firstSet.length) throw new Error(`Battle set had duplicates: ${firstSet}`)

  const seen = []
  for (let i = 0; i < 6; i++) {
    if (!(await page.getByTestId('quick-solve').count())) await punch(page)
    const prompt = await answer(page, i % 2 === 1)
    seen.push(prompt)
    if (!firstSet.includes(prompt)) throw new Error(`Prompt left the battle set: ${prompt} not in ${firstSet}`)
    await page.waitForTimeout(1500)
  }
  if (new Set(seen).size > firstSet.length) throw new Error('Saw more unique prompts than the battle set')

  await page.evaluate(() => window.__lb3d.warp(0, 0, -13.2))
  await page.waitForFunction(() => window.__lb3d?.inChamber === true, null, { timeout: 4000 })
  await page.waitForTimeout(500)
  const chamber = await page.evaluate(() => window.__lb3d)
  if (!chamber?.inChamber) throw new Error(`Portal did not warp into boss chamber: ${JSON.stringify(chamber)}`)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(700)
  await page.keyboard.up('KeyW')
  await page.screenshot({ path: '/opt/cursor/artifacts/boss_room_corridor.png' })

  await page.evaluate(() => window.__lb3d.warp(-8, 0, 86))
  await page.waitForTimeout(400)
  const around = await page.evaluate(() => window.__lb3d)
  if (!around?.inChamber) throw new Error('Could not walk a chamber corner')
  if ((around.cameraY ?? 0) < 1) throw new Error(`Camera dropped into a wall: ${JSON.stringify(around)}`)

  await page.evaluate(() => window.__lb3d.warp(0, 0, 73.8))
  await page.waitForFunction(() => window.__lb3d?.inChamber === false, null, { timeout: 4000 })
  const back = await page.evaluate(() => window.__lb3d)
  if (back?.inChamber) throw new Error('Return portal did not leave the chamber')
  if (Math.hypot((back?.x ?? 9) - 0, (back?.z ?? 0) + 10.5) > 2.4) {
    throw new Error(`Return warp missed the sunny arena: ${JSON.stringify(back)}`)
  }

  await page.getByTestId('world-hub').click()
  await page.getByRole('navigation', { name: 'LearnBlox sections' }).getByRole('button', { name: 'Avatar & Pet' }).click()
  await page.getByTestId('shop-tab-vault').click()
  await page.getByTestId('shop-item-mythic-galaxy-crown').waitFor()
  await page.getByTestId('shop-item-obsidian-fire-dragon').waitFor()
  await page.getByTestId('shop-item-golden-cyber-wolf').waitFor()
  await page.getByTestId('shop-item-mythic-galaxy-crown').click()
  await page.getByTestId('shop-previewing').waitFor()
  const vaultPrice = await page.getByTestId('shop-buy-golden-cyber-wolf').innerText()
  if (!vaultPrice.includes('4000')) throw new Error(`Vault price missing: ${vaultPrice}`)
  await page.screenshot({ path: '/opt/cursor/artifacts/bloxshop_exclusive_vault.png' })

  if (consoleErrors.length) throw new Error(`Console errors:\n${consoleErrors.join('\n')}`)
  console.log(JSON.stringify({ ok: true, firstSet, seen }, null, 2))
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
