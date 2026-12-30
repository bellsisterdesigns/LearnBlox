import { useEffect, useMemo, useRef, useState } from 'react'
import { GameViewport, playWorldHit } from '../../engine3d/GameViewport'
import type { EngineApi } from '../../engine3d/types'
import { BlockyAvatar } from '../../components/BlockyAvatar'
import { PetCompanion } from '../../components/PetCompanion'
import { SecretCoins } from '../../components/SecretCoins'
import { NeonArenaBackdrop } from '../../components/WorldScenes'
import { PERFECT_ROUND_REWARD } from '../../progress'
import { emptyDrill, nextDrillProblem, noteDrillMiss, openBattleDrill, publishBattleDebug, type BattleDrill } from '../math-brawl/battleSet'
import { generateProblem, type MathProblem } from '../math-brawl/mathGenerator'
import type { GamePlayContext } from '../types'
import { rankFor, RIVAL_BOTS } from './ranks'

type Mode = 'menu' | 'duel' | 'defense'
type TowerKind = 'laser' | 'freeze' | 'pulse'

interface Drone {
  id: number
  hp: number
  pos: number
  frozen: number
}

const TOWERS: { id: TowerKind; name: string; cost: number; dps: number }[] = [
  { id: 'laser', name: 'Laser Turret', cost: 4, dps: 1 },
  { id: 'freeze', name: 'Freeze Ray', cost: 5, dps: 0 },
  { id: 'pulse', name: 'Pulse Cannon', cost: 7, dps: 2 },
]

export function MathRivals({ ctx }: { ctx: GamePlayContext }) {
  const [mode, setMode] = useState<Mode>('menu')
  const rank = rankFor(ctx.rivals.rankPoints)
  const bot = RIVAL_BOTS[ctx.rivals.wins % RIVAL_BOTS.length]

  return (
    <div className="world-game math-rivals" data-testid="math-rivals">
      <div className="game-toolbar">
        <button className="chunk-btn ghost" type="button" onClick={ctx.onExitToHub}>
          Hub
        </button>
        <h1>Math Rivals</h1>
        <span className="rank-badge" data-testid="rival-rank">
          {rank.name}
        </span>
      </div>

      {mode === 'menu' ? (
        <section className="rivals-menu studs">
          <p>Neon laser-tag math. Tag shields, defend HQ, earn rank!</p>
          <button className="chunk-btn play huge" type="button" data-testid="start-duel" onClick={() => setMode('duel')}>
            1v1 Blaster Duel
          </button>
          <button className="chunk-btn gold" type="button" data-testid="start-defense" onClick={() => setMode('defense')}>
            Base Defense
          </button>
        </section>
      ) : null}

      {mode === 'duel' ? <DuelMode ctx={ctx} bot={bot} onBack={() => setMode('menu')} /> : null}
      {mode === 'defense' ? <DefenseMode ctx={ctx} onBack={() => setMode('menu')} /> : null}
    </div>
  )
}

function DuelMode({ ctx, bot, onBack }: { ctx: GamePlayContext; bot: string; onBack: () => void }) {
  const [problem, setProblem] = useState<MathProblem>(() => generateProblem('mix', 'all', undefined, 1))
  const [solveOpen, setSolveOpen] = useState(false)
  const [tip, setTip] = useState<string | null>(null)
  const engineRef = useRef<EngineApi | null>(null)
  const [playerShield, setPlayerShield] = useState(5)
  const [rivalShield, setRivalShield] = useState(5)
  const [playerRounds, setPlayerRounds] = useState(0)
  const [rivalRounds, setRivalRounds] = useState(0)
  const [hyper, setHyper] = useState(0)
  const [beam, setBeam] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [misses, setMisses] = useState(0)
  const [perfect, setPerfect] = useState(false)
  const [over, setOver] = useState<string | null>(null)
  const [chamber, setChamber] = useState(false)
  const drillRef = useRef<BattleDrill>(emptyDrill())
  const timer = useRef<number | null>(null)

  useEffect(() => {
    beginMatch([])
    // Start the duel on a locked 4–5 question drill.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (over || !solveOpen) return
    timer.current = window.setTimeout(() => rivalShot('Too slow! Rival tagged your shield.'), 12000)
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [problem, over, solveOpen])

  function dealProblem(drill = drillRef.current) {
    const drawn = nextDrillProblem(drill)
    drillRef.current = drawn.drill
    setProblem(drawn.problem)
    publishBattleDebug(drawn.drill, drawn.problem)
    setStartedAt(Date.now())
    setSolveOpen(false)
    setTip(null)
    setLocked(false)
  }

  function nextProblem() {
    dealProblem()
  }

  function beginMatch(carry = drillRef.current.missed) {
    drillRef.current = openBattleDrill('mix', 'all', ctx.mathDays, carry, true)
    dealProblem(drillRef.current)
  }

  function rivalShot(message: string) {
    ctx.playSfx('wrong')
    setMisses((n) => n + 1)
    setBeam(message)
    setPlayerShield((hp) => {
      const next = hp - 1
      if (next <= 0) ctx.playSfx('ko')
      return Math.max(0, next)
    })
    nextProblem()
  }

  function finishRound(playerWon: boolean) {
    if (playerWon) {
      const next = playerRounds + 1
      setPlayerRounds(next)
      if (misses === 0) {
        ctx.addCoins(PERFECT_ROUND_REWARD)
        setPerfect(true)
      }
      if (next >= 3) {
        ctx.addCoins(40)
        ctx.reportQuest('boss')
        ctx.updateRivals((prev) => ({
          ...prev,
          rankPoints: prev.rankPoints + 2 + Math.min(4, prev.winStreak),
          wins: prev.wins + 1,
          winStreak: prev.winStreak + 1,
        }))
        ctx.addCoins(10 * Math.min(5, ctx.rivals.winStreak + 1))
        ctx.playSfx('fanfare')
        setOver('You won the duel!')
        return
      }
    } else {
      const next = rivalRounds + 1
      setRivalRounds(next)
      if (next >= 3) {
        ctx.updateRivals((prev) => ({ ...prev, winStreak: 0 }))
        setOver('Rival took the match. Rematch?')
        return
      }
    }
    setPlayerShield(5)
    setRivalShield(5)
    setMisses(0)
    setPerfect(false)
    nextProblem()
  }

  function shoot(choice: string) {
    if (over) return
    if (timer.current) window.clearTimeout(timer.current)
    if (choice !== problem.answer) {
    ctx.recordMathAnswer(problem, false)
    drillRef.current = noteDrillMiss(drillRef.current, problem)
    setTip(problem.tip ?? `The answer is ${problem.answer}.`)
    rivalShot('Miss! Rival tagged back.')
      ctx.recordStat('wrong')
      return
    }
    ctx.recordMathAnswer(problem, true)
    playWorldHit(engineRef.current, hyper + 1 >= 3 ? 'finisher' : 'laser')
    setSolveOpen(false)
    const fast = Date.now() - startedAt < 4500
    const hyperReady = hyper + 1 >= 3
    const dmg = hyperReady ? 3 : fast ? 2 : 1
    ctx.playSfx(fast || hyperReady ? 'superPunch' : 'punch')
    ctx.addCoins((fast ? 14 : 10) * (chamber ? 2 : 1))
    ctx.recordStat('correct')
    ctx.reportQuest('punch')
    setLocked(true)
    setHyper(hyperReady ? 0 : hyper + 1)
    setBeam(hyperReady ? 'SUPER TAG!' : fast ? 'STREAK!' : 'LOCKED ON!')
    setRivalShield((hp) => {
      const next = Math.max(0, hp - dmg)
      if (next <= 0) {
        engineRef.current?.playFinisher('beam')
        window.setTimeout(() => finishRound(true), 1800)
      } else nextProblem()
      return next
    })
  }

  return (
    <>
      <section className="neon-arena" data-testid="duel-arena">
        <NeonArenaBackdrop />
        <SecretCoins
          world="rivals"
          collected={ctx.secrets.rivals}
          onCollect={(id) => {
            if (ctx.collectSecret('rivals', id)) ctx.playSfx('coin')
          }}
        />
        <div className="duel-hud">
          <span>
            You {playerRounds} · {bot} {rivalRounds}
          </span>
          <span>Best of 5</span>
        </div>
        <div className="shield-row">
          <ShieldBar label="You" value={playerShield} />
          <ShieldBar label={bot} value={rivalShield} />
        </div>
        <div className="scene-cast">
          <BlockyAvatar avatar={ctx.avatar} size={88} />
          {!ctx.petSleeping ? <PetCompanion stage={ctx.petStage} size={56} /> : null}
          <div className={`reticle ${locked ? 'locked' : ''}`} data-testid="lock-reticle" />
          <RivalBot name={bot} />
        </div>
        {beam ? <div className="laser-beam" data-testid="laser-beam">{beam}</div> : null}
        <div className="hyper-meter">Hyper Beam {hyper}/3</div>
      </section>
      {perfect ? <p className="perfect-banner" data-testid="perfect-round">PERFECT ROUND! +30 Coins</p> : null}
      {over ? (
        <section className="math-panel">
          <h2>{over}</h2>
          <button className="chunk-btn play" type="button" onClick={onBack}>
            Back to Modes
          </button>
        </section>
      ) : (
        <QuestionPad problem={problem} onPick={shoot} testId="duel" />
      )}
      <GameViewport
        worldId="rivals"
        avatar={ctx.avatar}
        petStage={ctx.petStage}
        petSleeping={ctx.petSleeping}
        coins={ctx.coins}
        soundEnabled={ctx.soundEnabled}
        collectedCoins={ctx.secrets.rivals}
        hudLeft={`${chamber ? 'BOSS 2x · ' : ''}${bot} · You ${playerShield} · Day ${ctx.mathDays}`}
        actionLabel="FIRE"
        extraActions={[{ id: 'lock', label: 'LOCK-ON' }]}
        combat={{ name: chamber ? 'Showdown Boss' : bot, hp: rivalShield, maxHp: 5, boss: chamber }}
        knockedOut={playerShield <= 0}
        onRespawn={() => {
          setPlayerShield(5)
          setSolveOpen(false)
          nextProblem()
        }}
        solve={solveOpen && !over && playerShield > 0 ? { prompt: problem.prompt, choices: problem.choices, tip } : null}
        onExit={ctx.onExitToHub}
        onToggleSound={() => undefined}
        onCollectCoin={(id) => {
          if (ctx.collectSecret('rivals', id)) ctx.playSfx('coin')
        }}
        onHurt={() => {
          if (over || solveOpen) return
          ctx.playSfx('hit')
          setBeam('Rival plasma tagged you!')
          setPlayerShield((hp) => {
            const next = hp - 1
            if (next <= 0) ctx.playSfx('ko')
            return Math.max(0, next)
          })
        }}
        onPickup={(kind) => {
          if (kind === 'crate' || kind === 'drone') ctx.addCoins(2)
          if (kind === 'shield') setPlayerShield((hp) => Math.min(5, hp + 1))
        }}
        onTag={() => {
          if (!over && playerShield > 0) setSolveOpen(true)
        }}
        onPortal={(id) => {
          setBeam(id === 'showdown' ? 'BOSS CHAMBER!' : 'BACK TO DUEL')
          if (id === 'showdown') {
            setChamber(true)
            ctx.addCoins(12)
            beginMatch()
            engineRef.current?.spawnChallenger({ name: 'Showdown Boss', hp: 5, maxHp: 5, boss: true, wave: 5 })
          }
          if (id === 'return') setChamber(false)
        }}
        onAction={(_target, extra) => {
          if (over || playerShield <= 0) return
          if (extra === 'lock') {
            engineRef.current?.playHit('laser')
            const nearLock = engineRef.current?.getNearbyTarget()
            if (nearLock?.kind === 'rival' || nearLock?.id === 'rival') setSolveOpen(true)
            return
          }
          engineRef.current?.strike()
          const near = engineRef.current?.getNearbyTarget()
          if (near?.kind === 'rival' || near?.id === 'rival') setSolveOpen(true)
        }}
        onSolve={shoot}
        engineRef={engineRef}
      />
    </>
  )
}

function DefenseMode({ ctx, onBack }: { ctx: GamePlayContext; onBack: () => void }) {
  const [problem, setProblem] = useState<MathProblem>(() => generateProblem('mix', 'all', undefined, 1))
  const [solveOpen, setSolveOpen] = useState(false)
  const [tip, setTip] = useState<string | null>(null)
  const engineRef = useRef<EngineApi | null>(null)
  const [wave, setWave] = useState(1)
  const [hq, setHq] = useState(5)
  const [credits, setCredits] = useState(6)
  const [pads, setPads] = useState<(TowerKind | null)[]>([null, null, null])
  const [drones, setDrones] = useState<Drone[]>(() => spawnWave(1))
  const [misses, setMisses] = useState(0)
  const [perfect, setPerfect] = useState(false)
  const [message, setMessage] = useState('Defend the neon HQ!')
  const drillRef = useRef<BattleDrill>(emptyDrill())

  const living = drones.filter((drone) => drone.hp > 0)

  function dealProblem(drill = drillRef.current) {
    const drawn = nextDrillProblem(drill)
    drillRef.current = drawn.drill
    setProblem(drawn.problem)
    publishBattleDebug(drawn.drill, drawn.problem)
  }

  useEffect(() => {
    drillRef.current = openBattleDrill('mix', 'all', ctx.mathDays, [], true)
    dealProblem(drillRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      setDrones((prev) => {
        let leaked = 0
        const next = prev
          .map((drone) => {
            if (drone.hp <= 0) return drone
            const frozen = Math.max(0, drone.frozen - 1)
            const pos = frozen > 0 ? drone.pos : drone.pos + 6
            if (pos >= 100) leaked += 1
            return { ...drone, frozen, pos }
          })
          .filter((drone) => drone.pos < 100)
        if (leaked) {
          setHq((hp) => Math.max(0, hp - leaked))
          setMisses((n) => n + leaked)
        }
        pads.forEach((tower) => {
          if (!tower) return
          const target = next.find((drone) => drone.hp > 0)
          if (!target) return
          if (tower === 'freeze') target.frozen = 2
          if (tower === 'laser') target.hp -= 1
          if (tower === 'pulse') target.hp -= 2
        })
        return next.map((drone) => ({ ...drone }))
      })
    }, 900)
    return () => window.clearInterval(id)
  }, [pads])

  useEffect(() => {
    if (hq <= 0) setMessage('HQ shields down!')
  }, [hq])

  useEffect(() => {
    if (living.length === 0 && hq > 0 && wave > 0) {
      if (misses === 0) {
        ctx.addCoins(PERFECT_ROUND_REWARD)
        setPerfect(true)
      }
      ctx.reportQuest('ko')
      ctx.updateRivals((prev) => ({ ...prev, tdBestWave: Math.max(prev.tdBestWave, wave) }))
      const nextWave = wave + 1
      setWave(nextWave)
      setDrones(spawnWave(nextWave))
      setCredits((n) => n + 3)
      setMisses(0)
      setMessage(`Wave ${wave} cleared! Build or upgrade towers.`)
      drillRef.current = openBattleDrill('mix', 'all', ctx.mathDays, drillRef.current.missed, true)
      dealProblem(drillRef.current)
    }
  }, [living.length, hq, wave])

  function spawnWave(level: number): Drone[] {
    return Array.from({ length: 2 + level }, (_, i) => ({
      id: level * 10 + i,
      hp: 2 + Math.floor(level / 2),
      pos: -i * 12,
      frozen: 0,
    }))
  }

  function shoot(choice: string) {
    if (hq <= 0) return
    if (choice !== problem.answer) {
      ctx.playSfx('wrong')
      ctx.recordMathAnswer(problem, false)
      drillRef.current = noteDrillMiss(drillRef.current, problem)
      setMisses((n) => n + 1)
      setTip(problem.tip ?? `The answer is ${problem.answer}.`)
      setMessage('Blaster missed!')
      dealProblem()
      return
    }
    ctx.recordMathAnswer(problem, true)
    playWorldHit(engineRef.current, 'laser')
    setSolveOpen(false)
    setTip(null)
    ctx.playSfx('punch')
    ctx.addCoins(8)
    ctx.reportQuest('punch')
    setCredits((n) => n + 2)
    setDrones((prev) => {
      const target = prev.find((drone) => drone.hp > 0)
      if (!target) return prev
      return prev.map((drone) => (drone.id === target.id ? { ...drone, hp: drone.hp - 2 } : drone))
    })
    setMessage('Main blaster hit a drone!')
    dealProblem()
  }

  function build(index: number, kind: TowerKind) {
    const tower = TOWERS.find((item) => item.id === kind)
    if (!tower || pads[index] || credits < tower.cost) return
    ctx.playSfx('buy')
    setCredits((n) => n - tower.cost)
    setPads((prev) => prev.map((pad, i) => (i === index ? kind : pad)))
  }

  const front = useMemo(() => living.sort((a, b) => b.pos - a.pos)[0], [living])

  return (
    <>
      <GameViewport
        worldId="rivals"
        avatar={ctx.avatar}
        petStage={ctx.petStage}
        petSleeping={ctx.petSleeping}
        coins={ctx.coins}
        soundEnabled={ctx.soundEnabled}
        collectedCoins={ctx.secrets.rivals}
        hudLeft={`Wave ${wave} · HQ ${hq} · Day ${ctx.mathDays}`}
        actionLabel="FIRE"
        knockedOut={hq <= 0}
        onRespawn={() => {
          setHq(5)
          setSolveOpen(false)
          setMessage('Defend the neon HQ!')
        }}
        extraActions={[
          { id: 'laser', label: 'TURRET' },
          { id: 'freeze', label: 'FREEZE' },
          { id: 'pulse', label: 'PULSE' },
        ]}
        solve={solveOpen ? { prompt: problem.prompt, choices: problem.choices, tip } : null}
        onExit={ctx.onExitToHub}
        onToggleSound={() => undefined}
        onCollectCoin={(id) => {
          if (ctx.collectSecret('rivals', id)) ctx.playSfx('coin')
        }}
        onAction={(_target, extra) => {
          if (extra === 'laser' || extra === 'freeze' || extra === 'pulse') {
            const empty = pads.findIndex((pad) => !pad)
            if (empty >= 0) build(empty, extra)
            return
          }
          setSolveOpen(true)
        }}
        onSolve={shoot}
        engineRef={engineRef}
      />
      <section className="neon-arena defense" data-testid="defense-arena" hidden>
        <NeonArenaBackdrop />
        <SecretCoins
          world="rivals"
          collected={ctx.secrets.rivals}
          onCollect={(id) => {
            if (ctx.collectSecret('rivals', id)) ctx.playSfx('coin')
          }}
        />
        <div className="duel-hud">
          <span data-testid="defense-wave">Wave {wave}</span>
          <span>HQ {hq}</span>
          <span data-testid="tech-credits">Tech {credits}</span>
        </div>
        <div className="td-track" data-testid="drone-track">
          {drones.map((drone) =>
            drone.hp > 0 ? (
              <span key={drone.id} className="drone" style={{ left: `${Math.max(0, drone.pos)}%` }}>
                <span className="drone-block" />
              </span>
            ) : null,
          )}
          <span className="hq-base">HQ</span>
        </div>
        <div className="tower-pads">
          {pads.map((pad, index) => (
            <div key={index} className="tower-pad" data-testid={`tower-pad-${index}`}>
              {pad ? (
                <strong>{TOWERS.find((item) => item.id === pad)?.name}</strong>
              ) : (
                TOWERS.map((tower) => (
                  <button key={tower.id} className="chunk-btn" type="button" data-testid={`build-${tower.id}-${index}`} onClick={() => build(index, tower.id)}>
                    {tower.name} ({tower.cost})
                  </button>
                ))
              )}
            </div>
          ))}
        </div>
        <div className="scene-cast">
          <BlockyAvatar avatar={ctx.avatar} size={72} />
          {!ctx.petSleeping ? <PetCompanion stage={ctx.petStage} size={52} /> : null}
        </div>
        <p>{message}</p>
        {front ? <small>Lead drone HP {front.hp}</small> : null}
      </section>
      {perfect ? <p className="perfect-banner">PERFECT ROUND! +30 Coins</p> : null}
      {hq <= 0 ? (
        <button className="chunk-btn play" type="button" onClick={onBack}>
          Back to Modes
        </button>
      ) : (
        <QuestionPad problem={problem} onPick={shoot} testId="defense" />
      )}
    </>
  )
}

function QuestionPad({
  problem,
  onPick,
  testId,
}: {
  problem: MathProblem
  onPick: (choice: string) => void
  testId: string
}) {
  return (
    <section className="math-panel">
      <p className="math-prompt" data-testid={`${testId}-prompt`}>
        {problem.prompt}
      </p>
      <div className="choice-grid">
        {problem.choices.map((choice) => (
          <button
            key={choice}
            className="chunk-btn choice"
            type="button"
            data-testid={`${testId}-choice`}
            data-answer={choice === problem.answer ? 'true' : 'false'}
            onClick={() => onPick(choice)}
          >
            {choice}
          </button>
        ))}
      </div>
    </section>
  )
}

function ShieldBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="shield-bar">
      <small>{label}</small>
      <div className="hp-bar">
        <span style={{ width: `${(value / 5) * 100}%` }} />
      </div>
    </div>
  )
}

function RivalBot({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 80 96" className="rival-bot" aria-label={name} data-testid="rival-bot">
      <rect x="22" y="16" width="36" height="30" rx="4" fill="#80deea" />
      <rect x="30" y="26" width="6" height="6" fill="#00e5ff" />
      <rect x="44" y="26" width="6" height="6" fill="#00e5ff" />
      <rect x="22" y="48" width="36" height="26" rx="3" fill="#7c4dff" />
      <rect x="24" y="74" width="12" height="16" fill="#311b92" />
      <rect x="44" y="74" width="12" height="16" fill="#311b92" />
    </svg>
  )
}
