import { chromium } from 'playwright'

const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/'

function solve(prompt) {
  const p = prompt.replace(/\s+/g, ' ').trim()
  let m = p.match(/^(\d+)\s*×\s*(\d+)\s*=\s*\?$/)
  if (m) return String(Number(m[1]) * Number(m[2]))
  m = p.match(/^(\d+)\s*÷\s*(\d+)\s*=\s*\?$/)
  if (m) return String(Number(m[1]) / Number(m[2]))
  m = p.match(/^(\d+)\s*\+\s*(\d+)\s*=\s*\?$/)
  if (m) return String(Number(m[1]) + Number(m[2]))
  m = p.match(/^(\d+)\s*[−-]\s*(\d+)\s*=\s*\?$/)
  if (m) return String(Number(m[1]) - Number(m[2]))
  m = p.match(/^\?\s*×\s*(\d+)\s*=\s*(\d+)$/)
  if (m) return String(Number(m[2]) / Number(m[1]))
  m = p.match(/^(\d+)\s*×\s*\?\s*=\s*(\d+)$/)
  if (m) return String(Number(m[2]) / Number(m[1]))
  m = p.match(/^(\d+)\s*\+\s*\?\s*=\s*(\d+)$/)
  if (m) return String(Number(m[2]) - Number(m[1]))
  m = p.match(/^\?\s*\+\s*(\d+)\s*=\s*(\d+)$/)
  if (m) return String(Number(m[2]) - Number(m[1]))
  m = p.match(/^(\d+)\s*[−-]\s*\?\s*=\s*(\d+)$/)
  if (m) return String(Number(m[1]) - Number(m[2]))
  m = p.match(/^(\d+)\/(\d+)\s*\+\s*(\d+)\/(\d+)\s*=\s*\?$/)
  if (m) return `${Number(m[1]) + Number(m[3])}/${m[2]}`
  m = p.match(/A rectangle is (\d+) cm by (\d+) cm\. What is the area/)
  if (m) return String(Number(m[1]) * Number(m[2]))
  m = p.match(/A rectangle is (\d+) cm by (\d+) cm\. What is the perimeter/)
  if (m) return String(2 * (Number(m[1]) + Number(m[2])))
  m = p.match(/has (\d+) bags with (\d+) marbles/)
  if (m) return String(Number(m[1]) * Number(m[2]))
  m = p.match(/^(\d+) stickers are shared equally among (\d+)/)
  if (m) return String(Number(m[1]) / Number(m[2]))
  m = p.match(/read (\d+) pages on Monday and (\d+) pages/)
  if (m) return String(Number(m[1]) + Number(m[2]))
  m = p.match(/had (\d+) coins and spent (\d+)/)
  if (m) return String(Number(m[1]) - Number(m[2]))
  throw new Error(`Could not solve prompt: ${prompt}`)
}

async function dismissEvo(page) {
  const modal = page.getByTestId('pet-evolved')
  if (await modal.count()) {
    await page.getByRole('button', { name: 'Awesome!' }).click()
    await modal.waitFor({ state: 'detached' })
  }
}

async function clickCorrect(page, testId) {
  await dismissEvo(page)
  const btn = page.locator(`[data-testid="${testId}"][data-answer="true"]`).first()
  await btn.click()
}

async function answerMath(page, promptId, choiceId) {
  await dismissEvo(page)
  const prompt = (await page.getByTestId(promptId).innerText()).trim()
  const answer = solve(prompt)
  const btn = page.getByTestId(choiceId).filter({ hasText: new RegExp(`^${answer.replace('/', '\\/')}$`) })
  if (!(await btn.count())) throw new Error(`No choice ${answer} for ${prompt}`)
  await btn.first().click()
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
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

  const hubText = await page.locator('body').innerText()
  if (!hubText.includes('LearnBlox')) throw new Error('Missing LearnBlox branding')
  if (!(await page.getByTestId('bloxcoins').count())) throw new Error('Missing BloxCoins')
  if (!(await page.getByTestId('play-math-brawl').count())) throw new Error('Missing Math Brawl PLAY')
  for (const id of ['history-quest', 'rocket-sim', 'math-rivals', 'science-battlegrounds']) {
    if (!(await page.getByTestId(`play-${id}`).count())) throw new Error(`Missing PLAY for ${id}`)
  }
  if (!(await page.getByTestId('coming-soon-reading-dungeon').count())) throw new Error('Missing Reading Dungeon teaser')
  if (!(await page.getByTestId('daily-quests').count())) throw new Error('Missing daily quests')
  if (!(await page.getByTestId('daily-streak').count())) throw new Error('Missing streak')
  if (!(await page.getByTestId('pet-home').count())) throw new Error('Missing pet home')
  if (!(await page.getByTestId('weekend-banner').count()) && !(await page.getByTestId('weekend-teaser').count())) {
    throw new Error('Missing weekend event UI')
  }

  await page.screenshot({ path: '/tmp/learnblox-hub.png', fullPage: true })

  const coinsStart = Number((await page.getByTestId('bloxcoins').innerText()).replace(/\D/g, ''))
  await page.getByTestId('claim-streak').click()
  await page.waitForTimeout(200)
  const coinsAfterStreak = Number((await page.getByTestId('bloxcoins').innerText()).replace(/\D/g, ''))
  if (coinsAfterStreak <= coinsStart) throw new Error('Streak claim did not add coins')

  await page.getByTestId('sleep-pet').click()
  await page.getByTestId('wake-pet').waitFor()
  await page.getByTestId('wake-pet').click()

  await page.getByTestId('play-math-brawl').scrollIntoViewIfNeeded()
  await page.getByTestId('play-math-brawl').click()
  await page.getByTestId('start-brawl').click()
  await page.getByTestId('battle-hero').waitFor()
  if (!(await page.getByTestId('arena-pet').count())) throw new Error('Pet missing in Math Brawl')
  const hpBefore = Number(await page.getByTestId('enemy-hp').getAttribute('data-hp'))
  await answerMath(page, 'math-prompt', 'answer-choice')
  await page.waitForTimeout(800)
  const hpAfter = Number(await page.getByTestId('enemy-hp').getAttribute('data-hp'))
  const coinsAfterPunch = Number((await page.getByTestId('bloxcoins').innerText()).replace(/\D/g, ''))
  if (coinsAfterPunch <= coinsAfterStreak) throw new Error('Punch did not add coins')
  if (hpAfter >= hpBefore && hpBefore <= 1) {
    // KO can reset HP
  } else if (hpAfter >= hpBefore) {
    throw new Error(`Enemy HP did not drop: ${hpBefore} -> ${hpAfter}`)
  }
  await page.getByTestId('secret-math-coin-1').click({ force: true })
  await page.waitForTimeout(200)
  await page.screenshot({ path: '/tmp/learnblox-brawl.png' })

  for (let i = 0; i < 10; i++) {
    const coinsNow = Number((await page.getByTestId('bloxcoins').innerText()).replace(/\D/g, ''))
    if (coinsNow >= 40) break
    if (await page.getByTestId('battle-complete').count()) break
    await page.getByTestId('math-prompt').waitFor()
    await answerMath(page, 'math-prompt', 'answer-choice')
    await page.waitForTimeout(800)
  }

  await dismissEvo(page)
  await page.getByRole('button', { name: 'Hub' }).click()
  await page.locator('.bottom-nav').getByRole('button', { name: 'Avatar/Pet' }).click()
  await page.getByTestId('bloxshop').waitFor()
  await page.getByRole('button', { name: 'Outfits' }).click()
  const coinsShop = Number((await page.getByTestId('bloxcoins').innerText()).replace(/\D/g, ''))
  if (coinsShop < 40) throw new Error(`Not enough coins to buy outfit: ${coinsShop}`)
  await page.getByTestId('shop-buy-electric-green').click()
  const previewOutfit = await page.locator('.shop-preview .blocky-avatar').getAttribute('data-outfit')
  if (previewOutfit !== 'electric-green') throw new Error(`Shop preview outfit is ${previewOutfit}`)
  await page.screenshot({ path: '/tmp/learnblox-shop.png', fullPage: true })

  await page.locator('.bottom-nav').getByRole('button', { name: 'Games' }).click()
  await page.getByTestId('play-history-quest').scrollIntoViewIfNeeded()
  await page.getByTestId('play-history-quest').click()
  await page.getByTestId('history-quest').waitFor()
  await page.getByTestId('secret-history-coin-1').click({ force: true })
  await clickCorrect(page, 'history-choice')
  await page.getByTestId('history-detective-tab').click()
  await clickCorrect(page, 'detective-choice')
  await page.screenshot({ path: '/tmp/learnblox-history.png' })
  await dismissEvo(page)
  await page.getByRole('button', { name: 'Hub' }).click()

  await page.getByTestId('play-rocket-sim').scrollIntoViewIfNeeded()
  await page.getByTestId('play-rocket-sim').click()
  await page.getByTestId('rocket-sim').waitFor()
  for (let i = 0; i < 6; i++) {
    const fuel = Number(await page.getByTestId('fuel-gauge').getAttribute('data-fuel'))
    if (fuel >= 100) break
    await clickCorrect(page, 'space-choice')
    await page.waitForTimeout(150)
  }
  await page.getByTestId('launch-rocket').click()
  await page.waitForTimeout(1100)
  await page.getByTestId('mine-fuel').click()
  const fuelBefore = Number(await page.getByTestId('fuel-gauge').getAttribute('data-fuel'))
  await clickCorrect(page, 'mine-choice')
  await page.waitForTimeout(200)
  const fuelAfter = Number(await page.getByTestId('fuel-gauge').getAttribute('data-fuel'))
  if (fuelAfter <= fuelBefore) throw new Error(`Mining did not fill fuel: ${fuelBefore} -> ${fuelAfter}`)
  await page.getByTestId('secret-rocket-coin-1').click({ force: true })
  await page.screenshot({ path: '/tmp/learnblox-rocket.png' })
  await dismissEvo(page)
  await page.getByRole('button', { name: 'Hub' }).click()

  await page.getByTestId('play-math-rivals').scrollIntoViewIfNeeded()
  await page.getByTestId('play-math-rivals').click()
  await page.getByTestId('start-duel').click()
  await page.getByTestId('duel-arena').waitFor()
  await page.getByTestId('lock-reticle').waitFor()
  await answerMath(page, 'duel-prompt', 'duel-choice')
  await page.waitForTimeout(200)
  if (!(await page.getByTestId('laser-beam').count())) throw new Error('Duel laser did not fire')
  await dismissEvo(page)
  await page.getByRole('button', { name: 'Hub' }).click()
  await page.getByTestId('play-math-rivals').click()
  await page.getByTestId('start-defense').click()
  await page.getByTestId('defense-arena').waitFor()
  await answerMath(page, 'defense-prompt', 'defense-choice')
  await page.getByTestId('secret-rivals-coin-1').click({ force: true })
  await page.screenshot({ path: '/tmp/learnblox-rivals.png' })
  await dismissEvo(page)
  await page.getByRole('button', { name: 'Hub' }).click()

  await page.getByTestId('play-science-battlegrounds').scrollIntoViewIfNeeded()
  await page.getByTestId('play-science-battlegrounds').click()
  await page.getByTestId('science-battlegrounds').waitFor()
  await page.getByTestId('fighter-volt').click()
  await page.getByTestId('start-science-fight').click()
  await page.getByTestId('move-strike').click()
  await clickCorrect(page, 'science-fight-choice')
  await page.getByTestId('cinematic-overlay').waitFor()
  await page.screenshot({ path: '/tmp/learnblox-science.png' })
  await page.waitForTimeout(1400)

  if (consoleErrors.length) throw new Error(`Console errors:\n${consoleErrors.join('\n')}`)
  if (failed.length) throw new Error(`Failed requests:\n${failed.join('\n')}`)

  console.log(JSON.stringify({ ok: true, coinsAfterPunch, hpBefore, hpAfter, fuelBefore, fuelAfter, previewOutfit }, null, 2))
  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
