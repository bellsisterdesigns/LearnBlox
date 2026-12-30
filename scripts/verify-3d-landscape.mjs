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
  await page.evaluate(async () => {
    localStorage.clear()
    const regs = await navigator.serviceWorker?.getRegistrations?.()
    if (regs) await Promise.all(regs.map((reg) => reg.unregister()))
  })
  await page.reload({ waitUntil: 'networkidle' })
  if (await page.getByTestId('profile-picker').count()) {
    await page.getByTestId('profile-continue').click()
  }
  if (!(await page.getByText('LearnBlox').count())) throw new Error('Hub missing LearnBlox')
  await page.screenshot({ path: '/tmp/lb-hub-land.png' })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: '/tmp/lb-hub-port.png' })
  await page.setViewportSize({ width: 1100, height: 820 })

  await page.getByTestId('thumb-math-brawl').waitFor()
  await page.waitForFunction(() => {
    const img = document.querySelector('[data-testid="thumb-math-brawl"]')
    return img instanceof HTMLImageElement && Boolean(img.src?.startsWith('data:image/'))
  })
  const hubThumb = await page.getByTestId('thumb-math-brawl').getAttribute('src')
  if (!hubThumb?.startsWith('data:image/')) throw new Error('Discover hub missing 3D world thumbnail')
  await page.screenshot({ path: '/opt/cursor/artifacts/hub_dark_roblox.png' })
  await page.setViewportSize({ width: 844, height: 390 })
  await page.getByTestId('play-math-brawl').click()
  await page.getByTestId('launch-math-brawl').click()
  await page.getByTestId('start-brawl').click()
  await canvasOk(page, 'math')
  const mathCam = await page.evaluate(() => window.__lb3d)
  if (mathCam?.cameraMode !== 'third') throw new Error(`Math did not start in 3P: ${JSON.stringify(mathCam)}`)
  if ((await page.getByTestId('camera-toggle').innerText()).trim() !== '3P') throw new Error('Camera toggle should read 3P')
  await page.screenshot({ path: '/opt/cursor/artifacts/world1_math_brawl.png' })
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
  const stickBox = await page.getByTestId('thumbstick').boundingBox()
  const jumpBox = await page.getByTestId('jump-btn').boundingBox()
  if (!stickBox || !jumpBox) throw new Error('Missing stick or jump for multi-touch')
  await page.waitForTimeout(400)
  await page.evaluate(({ stickBox, jumpBox }) => {
    const stick = document.querySelector('[data-testid="thumbstick"]')
    const jump = document.querySelector('[data-testid="jump-btn"]')
    stick.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, clientX: stickBox.x + stickBox.width / 2, clientY: stickBox.y + 12, bubbles: true }))
    document.querySelector('[data-testid="jump-btn"]').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 22, clientX: jumpBox.x + 10, clientY: jumpBox.y + 10, bubbles: true, cancelable: true }))
  }, { stickBox, jumpBox })
  await page.waitForFunction(() => window.__lb3d?.jumping === true, null, { timeout: 2000 }).catch(() => undefined)
  const air = await page.evaluate(() => window.__lb3d)
  if (!air?.jumping) throw new Error(`Jump did not fire while stick was held: ${JSON.stringify(air)}`)
  await page.evaluate(() => {
    document.querySelector('[data-testid="thumbstick"]').dispatchEvent(new PointerEvent('pointerup', { pointerId: 11, bubbles: true }))
  })
  await page.waitForTimeout(500)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(700)
  await page.keyboard.up('KeyW')

  const pedestal = await page.evaluate(() => window.__lb3d?.pedestal)
  await page.evaluate(() => {
    const pad = window.__lb3d.pedestal
    window.__lb3d.warp(pad.x, 0, pad.z + 2.3)
  })
  await page.keyboard.down('KeyW')
  await page.getByTestId('jump-btn').dispatchEvent('pointerdown')
  await page.waitForTimeout(420)
  await page.keyboard.up('KeyW')
  await page.waitForTimeout(280)
  const landed = await page.evaluate(() => window.__lb3d)
  if (!landed || landed.y < (pedestal?.top ?? 1.2) - 0.1) {
    throw new Error(`Did not land on pedestal: ${JSON.stringify({ landed, pedestal })}`)
  }
  await page.getByTestId('action-btn').dispatchEvent('pointerdown')
  await page.getByTestId('quick-solve').waitFor()
  const prompt = (await page.getByTestId('quick-prompt').innerText()).trim()
  const buttons = page.getByTestId('quick-choice')
  const count = await buttons.count()
  for (let i = 0; i < count; i++) {
    const text = (await buttons.nth(i).innerText()).trim()
    if (isLikelyCorrect(prompt, text)) {
      await buttons.nth(i).click()
      break
    }
  }
  await page.getByTestId('action-btn').waitFor()
  await page.waitForTimeout(800)
  const before = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
  await solveQuick(page)
  await page.getByTestId('action-btn').waitFor()
  await page.waitForTimeout(800)
  const after = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
  if (after <= before) throw new Error('Math coins did not increase after a correct punch')

  for (let miss = 0; miss < 8; miss++) {
    if (await page.getByTestId('ko-overlay').count()) break
    if (!(await page.getByTestId('quick-solve').count())) {
      await page.getByTestId('action-btn').waitFor()
      await page.waitForTimeout(800)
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
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(400)
  await page.keyboard.up('KeyW')
  const coinsAtKo = Number((await page.getByTestId('world-coins').innerText()).replace(/\D/g, ''))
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
  await page.getByTestId('launch-history-quest').click()
  await canvasOk(page, 'history')
  const historyCam = await page.evaluate(() => window.__lb3d)
  if (historyCam?.cameraMode !== 'third') throw new Error('History did not start in 3P')
  await page.getByTestId('learn-card').waitFor({ timeout: 8000 })
  await page.waitForTimeout(2800)
  await page.screenshot({ path: '/opt/cursor/artifacts/world2_history.png' })
  await page.getByTestId('action-btn').dispatchEvent('pointerdown')
  await page.getByTestId('quick-solve').waitFor()
  if (await page.getByTestId('learn-card').count()) throw new Error('History intel banner spoiled the question')
  await page.getByTestId('world-hub').click()

  await page.getByTestId('play-rocket-sim').click()
  await page.getByTestId('launch-rocket-sim').click()
  await canvasOk(page, 'rocket')
  const rocketCam = await page.evaluate(() => window.__lb3d)
  if (rocketCam?.cameraMode !== 'third') throw new Error('Rocket did not start in 3P')
  await page.getByTestId('learn-card').waitFor({ timeout: 8000 })
  await page.waitForTimeout(2800)
  await page.screenshot({ path: '/opt/cursor/artifacts/world3_rocket.png' })
  await page.getByTestId('action-btn').dispatchEvent('pointerdown')
  await page.getByTestId('quick-solve').waitFor()
  if (await page.getByTestId('learn-card').count()) throw new Error('Rocket intel banner spoiled the question')
  await page.getByTestId('world-hub').click()

  await page.getByTestId('play-math-rivals').click()
  await page.getByTestId('launch-math-rivals').click()
  await page.getByTestId('start-duel').click()
  await canvasOk(page, 'rivals')
  const rivalsCam = await page.evaluate(() => window.__lb3d)
  if (rivalsCam?.cameraMode !== 'third') throw new Error('Rivals did not start in 3P')
  await page.screenshot({ path: '/opt/cursor/artifacts/world4_rivals.png' })
  await page.getByTestId('action-btn').dispatchEvent('pointerdown')
  await page.getByTestId('quick-solve').waitFor()
  await solveQuick(page)
  await page.getByTestId('world-hub').click()

  await page.getByTestId('play-science-battlegrounds').click()
  await page.getByTestId('launch-science-battlegrounds').click()
  await page.getByTestId('fighter-volt').click()
  await page.getByTestId('start-science-fight').click()
  await canvasOk(page, 'science')
  const scienceCam = await page.evaluate(() => window.__lb3d)
  if (scienceCam?.cameraMode !== 'third') throw new Error('Science did not start in 3P')
  await page.getByTestId('learn-card').waitFor({ timeout: 8000 })
  await page.waitForTimeout(2800)
  await page.screenshot({ path: '/opt/cursor/artifacts/world5_science.png' })
  await page.getByTestId('action-btn').dispatchEvent('pointerdown')
  await page.getByTestId('quick-solve').waitFor()
  if (await page.getByTestId('learn-card').count()) throw new Error('Science intel banner spoiled the question')
  await page.getByTestId('world-hub').click()
  await page.getByRole('navigation', { name: 'LearnBlox sections' }).getByRole('button', { name: 'Avatar & Pet' }).click()
  await page.getByTestId('shop-stage').waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByTestId('shop-item-gold-crown').click()
  await page.getByTestId('shop-previewing').waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  const thumb = page.locator('[data-testid="shop-item-gold-crown"] img.shop-thumb')
  await thumb.waitFor()
  const thumbSrc = await thumb.getAttribute('src')
  if (!thumbSrc?.startsWith('data:image/png')) throw new Error('Shop hat card missing rendered thumbnail')
  await page.screenshot({ path: '/opt/cursor/artifacts/bloxshop_tryon.png' })

  if (consoleErrors.length) throw new Error(`Console errors:\n${consoleErrors.join('\n')}`)
  if (failed.length) throw new Error(`Failed requests:\n${failed.join('\n')}`)
  console.log(JSON.stringify({ ok: true, coinsBefore: before, coinsAfter: after }, null, 2))
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
