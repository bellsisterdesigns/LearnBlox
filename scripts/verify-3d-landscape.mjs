import { chromium } from 'playwright'

const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/'

async function canvasOk(page, label) {
  const canvas = page.getByTestId('world3d-canvas')
  await canvas.waitFor()
  const info = await canvas.evaluate((node) => {
    const el = node
    const gl = el.getContext('webgl2') || el.getContext('webgl')
    return { w: el.width, h: el.height, cw: el.clientWidth, ch: el.clientHeight, webgl: Boolean(gl) }
  })
  if (!info.webgl || info.cw < 700 || info.ch < 300) {
    throw new Error(`${label} canvas not full-bleed WebGL: ${JSON.stringify(info)}`)
  }
}

async function solveQuick(page) {
  await page.getByTestId('action-btn').click()
  await page.getByTestId('quick-solve').waitFor()
  const prompt = (await page.getByTestId('quick-prompt').innerText()).trim()
  const buttons = page.getByTestId('quick-choice')
  const count = await buttons.count()
  // Prefer a data-less choice by solving simple math when possible, else click first then retry others if tip shows.
  for (let i = 0; i < count; i++) {
    const text = (await buttons.nth(i).innerText()).trim()
    if (isLikelyCorrect(prompt, text)) {
      await buttons.nth(i).click()
      return
    }
  }
  await buttons.first().click()
}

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

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const consoleErrors = []
  const failed = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => consoleErrors.push(String(err)))
  page.on('requestfailed', (req) => failed.push(`${req.failure()?.errorText ?? 'failed'} ${req.url()}`))
  page.on('response', (res) => {
    if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`)
  })

  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle' })
  if (await page.getByTestId('profile-picker').count()) {
    await page.getByTestId('profile-continue').click()
  }
  if (!(await page.getByText('LearnBlox').count())) throw new Error('Hub missing LearnBlox')
  await page.screenshot({ path: '/tmp/lb-hub-land.png' })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: '/tmp/lb-hub-port.png' })
  await page.setViewportSize({ width: 844, height: 390 })

  await page.getByTestId('play-math-brawl').click()
  await page.getByTestId('start-brawl').click()
  await canvasOk(page, 'math')
  await page.getByTestId('thumbstick').waitFor()
  await page.getByTestId('emote-btn').click()
  await page.getByTestId('emote-wave').click()
  await page.getByTestId('emote-caption').waitFor()
  await page.waitForTimeout(1700)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(500)
  await page.keyboard.up('KeyW')
  if (await page.getByTestId('respawn-btn').count()) {
    throw new Error('Respawn should stay hidden while the player is alive')
  }
  await page.getByTestId('jump-btn').click()
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(700)
  await page.keyboard.up('KeyW')
  const before = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
  await solveQuick(page)
  await page.getByTestId('action-btn').waitFor()
  const after = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
  if (after <= before) throw new Error('Math coins did not increase after a correct punch')
  await page.screenshot({ path: '/tmp/lb-math-3d.png' })

  for (let miss = 0; miss < 8; miss++) {
    if (await page.getByTestId('ko-overlay').count()) break
    if (!(await page.getByTestId('quick-solve').count())) {
      await page.getByTestId('action-btn').waitFor()
      await page.getByTestId('action-btn').click()
    }
    await page.getByTestId('quick-solve').waitFor()
    const prompt = (await page.getByTestId('quick-prompt').innerText()).trim()
    const buttons = page.getByTestId('quick-choice')
    const count = await buttons.count()
    let clicked = false
    for (let i = 0; i < count; i++) {
      const text = (await buttons.nth(i).innerText()).trim()
      if (!isLikelyCorrect(prompt, text)) {
        await buttons.nth(i).click()
        clicked = true
        break
      }
    }
    if (!clicked) await buttons.first().click()
    await page.waitForTimeout(1300)
  }
  await page.getByTestId('ko-overlay').waitFor({ timeout: 8000 })
  const coinsAtKo = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(400)
  await page.keyboard.up('KeyW')
  await page.getByTestId('respawn-btn').click()
  await page.waitForTimeout(250)
  const spawned = await page.evaluate(() => window.__lb3d)
  if (!spawned || Math.hypot(spawned.x - 0, spawned.z - 8) > 1.2) {
    throw new Error(`Respawn missed spawn pad: ${JSON.stringify(spawned)}`)
  }
  const coinsAfterRespawn = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
  if (coinsAfterRespawn !== coinsAtKo) throw new Error('Respawn changed earned coins')
  if (await page.getByTestId('respawn-btn').count()) throw new Error('Respawn stayed visible after revive')
  const hud = await page.getByTestId('world-hud').innerText()
  if (!hud.includes('♥ 5')) throw new Error(`Respawn did not restore hearts: ${hud}`)

  await page.getByTestId('world-hub').click()

  await page.getByTestId('play-history-quest').click()
  await canvasOk(page, 'history')
  await page.getByTestId('action-btn').click()
  await page.getByTestId('quick-solve').waitFor()
  await page.screenshot({ path: '/tmp/lb-history-3d.png' })
  await page.getByTestId('world-hub').click()

  await page.getByTestId('play-rocket-sim').click()
  await canvasOk(page, 'rocket')
  await page.getByTestId('action-btn').click()
  await page.getByTestId('quick-solve').waitFor()
  await page.screenshot({ path: '/tmp/lb-rocket-3d.png' })
  await page.getByTestId('world-hub').click()

  await page.getByTestId('play-math-rivals').click()
  await page.getByTestId('start-duel').click()
  await canvasOk(page, 'rivals')
  await page.getByTestId('action-btn').click()
  await page.getByTestId('quick-solve').waitFor()
  await solveQuick(page)
  await page.screenshot({ path: '/tmp/lb-rivals-3d.png' })
  await page.getByTestId('world-hub').click()

  await page.getByTestId('play-science-battlegrounds').click()
  await page.getByTestId('fighter-volt').click()
  await page.getByTestId('start-science-fight').click()
  await canvasOk(page, 'science')
  await page.getByTestId('action-btn').click()
  await page.getByTestId('quick-solve').waitFor()
  await page.screenshot({ path: '/tmp/lb-science-3d.png' })

  if (consoleErrors.length) throw new Error(`Console errors:\n${consoleErrors.join('\n')}`)
  if (failed.length) throw new Error(`Failed requests:\n${failed.join('\n')}`)
  console.log(JSON.stringify({ ok: true, coinsBefore: before, coinsAfter: after }, null, 2))
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
