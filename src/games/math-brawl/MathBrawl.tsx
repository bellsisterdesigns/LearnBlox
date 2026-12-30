import { useEffect, useMemo, useRef, useState } from 'react'
import { GameViewport, playWorldHit } from '../../engine3d/GameViewport'
import type { EngineApi } from '../../engine3d/types'
import { createAdaptive, recordAdaptive, type AdaptiveState } from '../../learn/adaptive'
import { PERFECT_ROUND_REWARD } from '../../progress'
import type { GamePlayContext } from '../types'
import { BattleArena, type EnemyPose, type HeroPose } from './BattleArena'
import { enemyForWave } from './enemies'
import { emptyDrill, nextDrillProblem, noteDrillMiss, openBattleDrill, publishBattleDebug, type BattleDrill } from './battleSet'
import { answersMatch, generateProblem, type GradeMode, type MathProblem, type TopicFilter } from './mathGenerator'

const IMPACTS = ['POW!', 'BAM!', 'WHACK!', 'KAPOW!']
const SUPER_IMPACTS: Record<string, string> = {
  'classic-pow': 'SUPER CRIT!',
  'fire-burst': 'FIRE SMASH!',
  'lightning-zap': 'ZAP CRIT!',
  'rainbow-smash': 'RAINBOW KO!',
  'supernova-aura': 'SUPERNOVA!',
  'golden-lightning-trail': 'GOLD ZAP!',
}

type Phase = 'start' | 'play' | 'busy' | 'pause' | 'ko' | 'complete' | 'mission'

const BRAWL_MISSIONS = [
  { id: 'chest', label: 'Bounce the obby and smash the Golden Chest', x: 10, y: 3.4, z: -14 },
  { id: 'rings', label: 'Sprint through 4 glowing Speed Rings', x: -16, y: 1.2, z: 12 },
  { id: 'rain', label: 'Collect the Coin Rain', x: 0, y: 1.2, z: -2 },
]

export function MathBrawl({ ctx }: { ctx: GamePlayContext }) {
  const [grade, setGrade] = useState<GradeMode>('mix')
  const [topic, setTopic] = useState<TopicFilter>('all')
  const [phase, setPhase] = useState<Phase>('start')
  const [wave, setWave] = useState(1)
  const [hearts, setHearts] = useState(5)
  const [combo, setCombo] = useState(0)
  const [enemyHp, setEnemyHp] = useState(() => enemyForWave(1).maxHp)
  const [problem, setProblem] = useState<MathProblem>(() => generateProblem('mix', 'all', undefined, 1))
  const [adaptive, setAdaptive] = useState<AdaptiveState>(() => createAdaptive())
  const [solveOpen, setSolveOpen] = useState(false)
  const [tip, setTip] = useState<string | null>(null)
  const engineRef = useRef<EngineApi | null>(null)
  const tierRef = useRef(1)
  tierRef.current = adaptive.tier
  const [heroPose, setHeroPose] = useState<HeroPose>('idle')
  const [enemyPose, setEnemyPose] = useState<EnemyPose>('idle')
  const [impact, setImpact] = useState<string | null>(null)
  const [damage, setDamage] = useState<number | null>(null)
  const [coinsFly, setCoinsFly] = useState<number | null>(null)
  const [shaking, setShaking] = useState(false)
  const [flashAnswer, setFlashAnswer] = useState<string | null>(null)
  const [useKeypad, setUseKeypad] = useState(false)
  const [typed, setTyped] = useState('')
  const [earned, setEarned] = useState(0)
  const [punches, setPunches] = useState(0)
  const [hitStreak, setHitStreak] = useState(0)
  const [waveMisses, setWaveMisses] = useState(0)
  const [perfect, setPerfect] = useState(false)
  const [petCheer, setPetCheer] = useState(false)
  const [doubleCoins, setDoubleCoins] = useState(false)
  const [shield, setShield] = useState(false)
  const [megaCrit, setMegaCrit] = useState(false)
  const [powerBanner, setPowerBanner] = useState<string | null>(null)
  const [firstKoDrop, setFirstKoDrop] = useState(true)
  const [mission, setMission] = useState<(typeof BRAWL_MISSIONS)[number] | null>(null)
  const [champs, setChamps] = useState(false)
  const drillRef = useRef<BattleDrill>(emptyDrill())
  const timers = useRef<number[]>([])

  const enemy = useMemo(() => enemyForWave(wave), [wave])

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  function later(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
  }

  function dealProblem(drill = drillRef.current) {
    const drawn = nextDrillProblem(drill)
    drillRef.current = drawn.drill
    setProblem(drawn.problem)
    publishBattleDebug(drawn.drill, drawn.problem)
    setTyped('')
    setFlashAnswer(null)
    setTip(null)
  }

  function nextProblem() {
    dealProblem()
  }

  function beginEncounter(carry = drillRef.current.missed) {
    drillRef.current = openBattleDrill(grade, topic, ctx.mathDays, carry)
    dealProblem(drillRef.current)
  }

  function startBattle() {
    ctx.playSfx('click')
    const first = enemyForWave(1)
    setWave(1)
    setHearts(5)
    setCombo(0)
    setEnemyHp(first.maxHp)
    setEarned(0)
    setPunches(0)
    setHitStreak(0)
    setWaveMisses(0)
    setPerfect(false)
    setDoubleCoins(false)
    setShield(false)
    setMegaCrit(false)
    setPowerBanner(null)
    setFirstKoDrop(true)
    setMission(null)
    setHeroPose('idle')
    setEnemyPose('idle')
    setAdaptive(createAdaptive())
    beginEncounter([])
    setSolveOpen(false)
    setPhase('play')
    ctx.recordStat('gamesPlayed')
  }

  function award(amount: number) {
    const total = (doubleCoins ? amount * 2 : amount) * (champs ? 2 : 1)
    ctx.addCoins(total)
    setEarned((n) => n + total)
  }

  function dropPowerUp(force = false) {
    if (!force && Math.random() > 0.45) return
    const drops = [
      { id: 'double', label: '2x Double Coins!' },
      { id: 'shield', label: 'Shield ready!' },
      { id: 'mega', label: 'Mega Crit armed!' },
      { id: 'heart', label: 'Heart Refill!' },
    ] as const
    const drop = drops[Math.floor(Math.random() * drops.length)]
    ctx.playSfx('powerup')
    setPowerBanner(`POWER-UP! ${drop.label}`)
    later(() => setPowerBanner(null), 1400)
    if (drop.id === 'double') setDoubleCoins(true)
    if (drop.id === 'shield') setShield(true)
    if (drop.id === 'mega') setMegaCrit(true)
    if (drop.id === 'heart') setHearts((h) => Math.min(5, h + 1))
  }

  function submitAnswer(raw: string) {
    if (phase !== 'play') return
    const correct = answersMatch(raw, problem.answer)
    setPhase('busy')

    ctx.recordMathAnswer(problem, correct)
    setAdaptive((prev) => recordAdaptive(prev, correct))
    if (correct) {
      playWorldHit(engineRef.current, 'punch')
      setSolveOpen(false)
      const nextCombo = combo + 1
      const nextStreak = hitStreak + 1
      const superReady = nextCombo >= 3
      const baseDmg = superReady ? 2 : 1
      const dmg = megaCrit ? baseDmg * 3 : baseDmg
      const comboBonus = nextCombo >= 2 ? 5 : 0
      const superBonus = superReady ? 10 : 0
      const coins = 10 + comboBonus + superBonus
      const remaining = Math.max(0, enemyHp - dmg)

      setCombo(superReady ? 0 : nextCombo)
      setHitStreak(nextStreak)
      setMegaCrit(false)
      setPetCheer(true)
      setHeroPose('punch')
      setEnemyPose('hit')
      setShaking(true)
      setDamage(dmg)
      setCoinsFly(doubleCoins ? coins * 2 : coins)
      setImpact(megaCrit ? 'MEGA CRIT!' : superReady ? SUPER_IMPACTS[ctx.avatar.effect] ?? 'SUPER CRIT!' : IMPACTS[punches % IMPACTS.length])
      ctx.playSfx(superReady || megaCrit ? 'superPunch' : 'punch')
      later(() => ctx.playSfx('coin'), 120)
      ctx.recordStat('correct')
      ctx.recordStat('punches')
      ctx.reportQuest('punch')
      ctx.reportQuest('combo', nextStreak)
      if (superReady) ctx.recordStat('superPunches')
      if (nextCombo === 2) ctx.playSfx('charge')
      if (superReady) dropPowerUp()
      award(coins)
      setPunches((n) => n + 1)
      setEnemyHp(remaining)

      later(() => {
        setHeroPose('idle')
        setPetCheer(false)
        setShaking(false)
        setDamage(null)
        setCoinsFly(null)
        setImpact(null)
        if (remaining <= 0) {
          setEnemyPose('ko')
          engineRef.current?.playFinisher('punch')
          ctx.playSfx('finisher')
          const boss = champs || wave % 5 === 0
          if (boss) {
            award(champs ? 90 : 55)
            ctx.recordStat('bossesDefeated')
            ctx.reportQuest('boss')
            ctx.playSfx('fanfare')
          } else {
            ctx.reportQuest('ko')
          }
          if (wave % 5 === 0 || wave % 10 === 0) {
            award(20 + wave)
          }
          if (waveMisses === 0) {
            ctx.addCoins(PERFECT_ROUND_REWARD)
            setPerfect(true)
          }
          dropPowerUp(firstKoDrop)
          setFirstKoDrop(false)
          setDoubleCoins(false)
          setWaveMisses(0)
          ctx.recordStat('bestWave', wave)
          later(() => {
            setMission(BRAWL_MISSIONS[(wave - 1) % BRAWL_MISSIONS.length])
            setPerfect(false)
            setPhase('mission')
          }, 1900)
        } else {
          setEnemyPose('idle')
          nextProblem()
          setPhase('play')
        }
      }, 620)
      return
    }

    const blocked = shield
    const nextHearts = blocked ? hearts : hearts - 1
    setCombo(0)
    setHitStreak(0)
    setWaveMisses((n) => n + 1)
    drillRef.current = noteDrillMiss(drillRef.current, problem)
    if (blocked) setShield(false)
    setHearts(nextHearts)
    setHeroPose('hurt')
    setFlashAnswer(blocked ? `Shield blocked the bonk! Answer: ${problem.answer}` : problem.answer)
    setTip(problem.tip ?? `The answer is ${problem.answer}.`)
    setShaking(true)
    ctx.playSfx(blocked ? 'powerup' : 'wrong')
    ctx.recordStat('wrong')

    later(() => {
      setHeroPose('idle')
      setShaking(false)
      if (nextHearts <= 0) {
        ctx.recordStat('bestWave', Math.max(0, wave - 1) || wave)
        ctx.playSfx('ko')
        setPhase('ko')
      } else {
        nextProblem()
        setPhase('play')
      }
    }, 1100)
  }

  function onKey(digit: string) {
    if (phase !== 'play') return
    ctx.playSfx('click')
    if (digit === 'back') {
      setTyped((v) => v.slice(0, -1))
      return
    }
    if (digit === 'go') {
      if (typed) submitAnswer(typed)
      return
    }
    setTyped((v) => (v.length < 8 ? v + digit : v))
  }

  return (
    <div className="math-brawl play-3d" data-testid="math-brawl">
      {phase === 'play' || phase === 'busy' || phase === 'ko' || phase === 'mission' ? (
        <GameViewport
          worldId="math"
          avatar={ctx.avatar}
          petStage={ctx.petStage}
          petSleeping={ctx.petSleeping}
          coins={ctx.coins}
          soundEnabled={ctx.soundEnabled}
          collectedCoins={ctx.secrets.math}
          hudLeft={phase === 'mission' && mission ? mission.label : `${champs ? 'BOSS 2x · ' : ''}Wave ${wave} · ♥ ${hearts} · Day ${ctx.mathDays}`}
          actionLabel="PUNCH"
          combat={{ name: champs ? 'Backrooms Boss' : enemy.name, hp: enemyHp, maxHp: enemy.maxHp, boss: champs || wave % 5 === 0, wave }}
          mission={mission}
          missionLocked={phase === 'mission'}
          onMission={() => {
            award(8)
            const nextWave = wave + 1
            const spawned = enemyForWave(nextWave)
            setMission(null)
            setWave(nextWave)
            setEnemyHp(spawned.maxHp)
            setEnemyPose('idle')
            beginEncounter()
            setPhase('play')
          }}
          knockedOut={phase === 'ko' || hearts <= 0}
          onRespawn={() => {
            setHearts(5)
            setCombo(0)
            setSolveOpen(false)
            setMission(null)
            beginEncounter()
            setPhase('play')
          }}
          solve={solveOpen && phase === 'play' ? { prompt: problem.prompt, choices: problem.choices, tip } : null}
          onExit={ctx.onExitToHub}
          onToggleSound={() => undefined}
          onCollectCoin={(id) => {
            if (ctx.collectSecret('math', id)) ctx.playSfx('coin')
          }}
          onHurt={() => {
            if (phase !== 'play' || solveOpen) return
            if (shield) {
              setShield(false)
              setPowerBanner('Shield blocked the slam!')
              later(() => setPowerBanner(null), 900)
              return
            }
            setHearts((h) => {
              const next = Math.max(0, h - 1)
              if (next <= 0) setPhase('ko')
              return next
            })
          }}
          onPickup={(kind) => {
            if (kind === 'crate' || kind === 'crown') award(kind === 'crown' ? 6 : 2)
            if (kind === 'magnet') {
              setDoubleCoins(true)
              setPowerBanner('POWER-UP! Coin Magnet!')
            }
            if (kind === 'speed') {
              setPowerBanner('POWER-UP! Speed Boost!')
              engineRef.current?.dash()
            }
            if (kind === 'shield') {
              setShield(true)
              setPowerBanner('POWER-UP! Shield!')
            }
            later(() => setPowerBanner(null), 1200)
          }}
          onAction={() => {
            if (phase !== 'play') return
            const result = engineRef.current?.strike()
            if (result === 'enemy') setSolveOpen(true)
          }}
          onSolve={(choice) => submitAnswer(choice)}
          onPortal={(id) => {
            if (id === 'champs') {
              setChamps(true)
              setMission(null)
              setPhase('play')
              setSolveOpen(false)
              engineRef.current?.setMission(null)
              setPowerBanner('BOSS CHAMBER! 2x BloxCoins')
              later(() => setPowerBanner(null), 1400)
              const boss = enemyForWave(Math.max(5, wave))
              setEnemyHp(Math.max(enemyHp, boss.maxHp + 2))
              beginEncounter()
              engineRef.current?.spawnChallenger({ name: 'Backrooms Boss', hp: boss.maxHp + 2, maxHp: boss.maxHp + 2, boss: true, wave })
            }
            if (id === 'return') setChamps(false)
          }}
          engineRef={engineRef}
        />
      ) : null}
      <div className="game-toolbar" hidden={phase === 'play' || phase === 'busy' || phase === 'ko' || phase === 'mission'}>
        <button className="chunk-btn ghost" type="button" onClick={ctx.onExitToHub}>
          Hub
        </button>
        <h1>Math Brawl Arena</h1>
        <button
          className="chunk-btn ghost"
          type="button"
          onClick={() => {
            if (phase === 'play') setPhase('pause')
          }}
        >
          Pause
        </button>
      </div>

      {phase === 'play' || phase === 'busy' || phase === 'ko' || phase === 'mission' ? null : (
      <BattleArena
        avatar={ctx.avatar}
        enemy={enemy}
        enemyHp={enemyHp}
        wave={wave}
        hearts={hearts}
        combo={combo}
        heroPose={heroPose}
        enemyPose={enemyPose}
        impact={impact}
        damage={damage}
        coinsFly={coinsFly}
        shaking={shaking}
        effect={ctx.avatar.effect}
        petStage={ctx.petStage}
        petSleeping={ctx.petSleeping}
        petCheer={petCheer}
        secrets={ctx.secrets.math}
        onSecret={(id) => {
          if (ctx.collectSecret('math', id)) ctx.playSfx('coin')
        }}
        powerBadges={[
          doubleCoins ? '2x Coins' : '',
          shield ? 'Shield' : '',
          megaCrit ? 'Mega Crit' : '',
        ].filter(Boolean)}
        powerBanner={powerBanner}
      />
      )}
      {perfect ? <p className="perfect-banner" data-testid="perfect-round">PERFECT ROUND! +30 Coins</p> : null}

      {phase === 'play' || phase === 'busy' || phase === 'ko' || phase === 'mission' ? null : (
      <section className="math-panel">
        <div className="math-panel-head">
          <span>Solve to Punch!</span>
          <button
            className={`toggle-chip ${useKeypad ? 'on' : ''}`}
            type="button"
            onClick={() => setUseKeypad((v) => !v)}
          >
            {useKeypad ? 'Choices' : 'Keypad'}
          </button>
        </div>
        <p className="math-prompt" data-testid="math-prompt">
          {problem.prompt}
        </p>
        {flashAnswer ? (
          <p className="answer-flash" data-testid="answer-flash">
            Correct answer: {flashAnswer}
          </p>
        ) : null}

        {useKeypad ? (
          <div className="keypad" data-testid="keypad">
            <div className="typed-answer">{typed || ' '}</div>
            <div className="keypad-grid">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '/', '0', 'back'].map((key) => (
                <button key={key} className="chunk-btn key" type="button" onClick={() => onKey(key)}>
                  {key === 'back' ? '⌫' : key}
                </button>
              ))}
            </div>
            <button className="chunk-btn play" type="button" onClick={() => onKey('go')}>
              PUNCH!
            </button>
          </div>
        ) : (
          <div className="choice-grid">
            {problem.choices.map((choice) => (
              <button
                key={choice}
                className="chunk-btn choice"
                type="button"
                data-testid="answer-choice"
                disabled={false}
                onClick={() => submitAnswer(choice)}
              >
                {choice}
              </button>
            ))}
          </div>
        )}
      </section>
      )}

      {phase === 'start' || phase === 'pause' ? (
        <div className="overlay" data-testid="brawl-overlay">
          <div className="overlay-card studs">
            <h2>{phase === 'pause' ? 'Paused' : 'Math Brawl Arena'}</h2>
            <p>Pick a grade and topic, then punch with correct answers!</p>
            <GradeTopicPicker grade={grade} topic={topic} onGrade={setGrade} onTopic={setTopic} />
            <button className="chunk-btn play huge" type="button" data-testid="start-brawl" onClick={startBattle}>
              {phase === 'pause' ? 'Restart Battle' : 'Enter Arena'}
            </button>
            {phase === 'pause' ? (
              <button className="chunk-btn" type="button" onClick={() => setPhase('play')}>
                Keep Fighting
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {phase === 'complete' ? (
        <div className="overlay" data-testid="battle-complete">
          <div className="overlay-card studs">
            <h2>Battle Complete!</h2>
            <p>You keep every BloxCoin you earned.</p>
            <ul className="summary-list">
              <li>Wave reached: {wave}</li>
              <li>Punches landed: {punches}</li>
              <li>Coins earned: {earned}</li>
            </ul>
            <button className="chunk-btn play huge" type="button" onClick={startBattle}>
              Play Again
            </button>
            <button className="chunk-btn gold" type="button" onClick={ctx.onVisitShop}>
              Visit BloxShop
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function GradeTopicPicker({
  grade,
  topic,
  onGrade,
  onTopic,
}: {
  grade: GradeMode
  topic: TopicFilter
  onGrade: (grade: GradeMode) => void
  onTopic: (topic: TopicFilter) => void
}) {
  return (
    <div className="picker">
      <div className="chip-row" role="group" aria-label="Grade">
        {(
          [
            ['3', '3rd Grade'],
            ['4', '4th Grade'],
            ['mix', 'Mix (3rd & 4th)'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} className={`toggle-chip ${grade === id ? 'on' : ''}`} type="button" onClick={() => onGrade(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="chip-row" role="group" aria-label="Topic">
        {(
          [
            ['all', 'All'],
            ['muldiv', '× & ÷'],
            ['addsub', '+ & −'],
            ['word', 'Word & Missing #'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} className={`toggle-chip ${topic === id ? 'on' : ''}`} type="button" onClick={() => onTopic(id)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
