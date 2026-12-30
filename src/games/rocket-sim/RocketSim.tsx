import { useMemo, useRef, useState } from 'react'
import { GameViewport, playWorldHit } from '../../engine3d/GameViewport'
import type { EngineApi } from '../../engine3d/types'
import { createAdaptive, pickByTier, recordAdaptive, type AdaptiveState } from '../../learn/adaptive'
import { BlockyAvatar } from '../../components/BlockyAvatar'
import { PetCompanion } from '../../components/PetCompanion'
import { SecretCoins } from '../../components/SecretCoins'
import { BlockyRocket, LaunchpadBackdrop, StarMap } from '../../components/WorldScenes'
import { PERFECT_ROUND_REWARD } from '../../progress'
import type { GamePlayContext } from '../types'
import { ROCKET_INTEL, type IntelCard } from '../../learn/intel'
import { PLANETS, SPACE_QUESTIONS, type SpaceQuestion } from './data'
import { makeMineProblem, type MineProblem } from './mining'

const PARTS = [
  { id: 'thrusters', label: 'Thrusters' },
  { id: 'fuel', label: 'Fuel Tank' },
  { id: 'hull', label: 'Shield Hull' },
  { id: 'scanner', label: 'Planet Scanner' },
] as const

export function RocketSim({ ctx }: { ctx: GamePlayContext }) {
  const [question, setQuestion] = useState<SpaceQuestion>(() => SPACE_QUESTIONS[Math.floor(Math.random() * SPACE_QUESTIONS.length)])
  const [fact, setFact] = useState<string | null>(null)
  const [mining, setMining] = useState(false)
  const [mineProblem, setMineProblem] = useState<MineProblem>(() => makeMineProblem(1))
  const [mineMisses, setMineMisses] = useState(0)
  const [sparks, setSparks] = useState(false)
  const [perfect, setPerfect] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [adaptive, setAdaptive] = useState<AdaptiveState>(() => createAdaptive())
  const [solveOpen, setSolveOpen] = useState(false)
  const [tip, setTip] = useState<string | null>(null)
  const [solveKind, setSolveKind] = useState<'science' | 'mine'>('science')
  const [learned, setLearned] = useState<string[]>([])
  const [learnFact, setLearnFact] = useState<string | null>(null)
  const engineRef = useRef<EngineApi | null>(null)
  const known = ROCKET_INTEL.filter((card) => learned.includes(card.id))

  const planet = currentWorld(ctx.rocket.currentPlanet, ctx.rocket.visitedPlanets.length, ctx.rocket.sector)
  const nextPlanet = nextWorld(ctx.rocket.visitedPlanets.length, ctx.rocket.sector)
  const power = Object.values(ctx.rocket.parts).reduce((sum, n) => sum + n, 0)

  const rocketScale = useMemo(() => 1 + power * 0.04, [power])

  function nextQuestion() {
    setQuestion(pickByTier(SPACE_QUESTIONS, adaptive.tier))
  }

  function answerScience(choice: string) {
    const correct = choice === question.answer
    setAdaptive((prev) => recordAdaptive(prev, correct))
    if (!correct) {
      ctx.playSfx('wrong')
      setFact(`Try again. ${question.fact}`)
      setTip(question.fact)
      return
    }
    setSolveOpen(false)
    setTip(null)
    ctx.playSfx('coin')
    ctx.addCoins(10)
    ctx.reportQuest('punch')
    ctx.updateRocket((prev) => ({
      ...prev,
      fuelCells: prev.fuelCells + 2,
      fuelGauge: prev.currentPlanet === 'launchpad' ? Math.min(100, prev.fuelGauge + 20) : prev.fuelGauge,
    }))
    setFact(`Fun Fact! ${question.fact}`)
    nextQuestion()
  }

  function upgrade(part: (typeof PARTS)[number]['id']) {
    const level = ctx.rocket.parts[part]
    const cost = 3 + level * 2
    if (ctx.rocket.fuelCells < cost) return
    ctx.playSfx('buy')
    ctx.updateRocket((prev) => ({
      ...prev,
      fuelCells: prev.fuelCells - cost,
      parts: { ...prev.parts, [part]: prev.parts[part] + 1 },
    }))
  }

  function launch() {
    if (ctx.rocket.fuelGauge < 100 || !nextPlanet) return
    ctx.playSfx('fanfare')
    setLaunching(true)
    window.setTimeout(() => {
      ctx.updateRocket((prev) => ({
        ...prev,
        fuelGauge: 0,
        currentPlanet: nextPlanet.id,
        visitedPlanets: prev.visitedPlanets.includes(nextPlanet.id) ? prev.visitedPlanets : [...prev.visitedPlanets, nextPlanet.id],
        badges: prev.badges.includes(nextPlanet.name) ? prev.badges : [...prev.badges, nextPlanet.name],
        sector: prev.visitedPlanets.length + 1 >= 8 ? prev.sector + (prev.visitedPlanets.length + 1 > 8 ? 1 : 0) || prev.sector : prev.sector,
      }))
      ctx.addCoins(20)
      ctx.reportQuest('ko')
      setLaunching(false)
      setMining(false)
      setFact(nextPlanet.fact)
    }, 900)
  }

  function mineAnswer(choice: string) {
    const correct = choice === mineProblem.answer
    setAdaptive((prev) => recordAdaptive(prev, correct))
    if (!correct) {
      ctx.playSfx('wrong')
      setMineMisses((n) => n + 1)
      setFact('The crystal held tight. Try another blast!')
      setTip(`The answer is ${mineProblem.answer}.`)
      return
    }
    playWorldHit(engineRef.current, 'mine')
    setSolveOpen(false)
    setTip(null)
    ctx.playSfx('punch')
    setSparks(true)
    window.setTimeout(() => setSparks(false), 400)
    ctx.addCoins(8)
    ctx.reportQuest('punch')
    const nextGauge = Math.min(100, ctx.rocket.fuelGauge + 20)
    ctx.updateRocket((prev) => ({ ...prev, fuelGauge: Math.min(100, prev.fuelGauge + 20), fuelCells: prev.fuelCells + 1 }))
    if (nextGauge >= 100 && mineMisses === 0) {
      ctx.addCoins(PERFECT_ROUND_REWARD)
      setPerfect(true)
    }
    setMineProblem(makeMineProblem(adaptive.tier))
    setFact('Crystal chunk blasted! Fuel gauge rising.')
  }

  return (
    <div className="world-game rocket-sim play-3d" data-testid="rocket-sim">
      <GameViewport
        worldId="rocket"
        avatar={ctx.avatar}
        petStage={ctx.petStage}
        petSleeping={ctx.petSleeping}
        coins={ctx.coins}
        soundEnabled={ctx.soundEnabled}
        collectedCoins={ctx.secrets.rocket}
        hudLeft={`${planet?.name ?? 'Launchpad'} · Fuel ${ctx.rocket.fuelGauge}% · T${adaptive.tier}`}
        actionLabel={planet ? 'MINE' : 'SCAN'}
        learnFact={learnFact}
        intelHint={solveKind === 'mine' ? mineProblem.prompt : known[0]?.fact ?? question.fact}
        onLearn={(id) => {
          const card = ROCKET_INTEL[Number(id.replace('learn-', ''))] as IntelCard | undefined
          if (!card) return
          setLearned((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]))
          setLearnFact(`${card.title}: ${card.fact}`)
          setQuestion({ prompt: card.prompt, answer: card.answer, choices: card.choices, fact: card.fact })
          ctx.updateRocket((prev) => ({ ...prev, fuelGauge: Math.min(100, prev.fuelGauge + 8) }))
        }}
        extraActions={[{ id: 'launch', label: 'LAUNCH' }]}
        planetId={ctx.rocket.currentPlanet}
        rocketPower={power}
        solve={
          solveOpen
            ? solveKind === 'mine'
              ? { prompt: mineProblem.prompt, choices: mineProblem.choices, tip }
              : { prompt: question.prompt, choices: question.choices, tip }
            : null
        }
        onExit={ctx.onExitToHub}
        onToggleSound={() => undefined}
        onCollectCoin={(id) => {
          if (ctx.collectSecret('rocket', id)) ctx.playSfx('coin')
        }}
        onAction={(_target, extra) => {
          if (extra === 'launch') {
            launch()
            return
          }
          setSolveKind(planet ? 'mine' : 'science')
          if (planet) setMineProblem(makeMineProblem(adaptive.tier))
          else if (!known.length) {
            setLearnFact('Scan a glowing Info Beacon first to learn planet intel!')
            return
          } else {
            const card = known[known.length - 1]
            setQuestion({ prompt: card.prompt, answer: card.answer, choices: card.choices, fact: card.fact })
          }
          setSolveOpen(true)
        }}
        onSolve={(choice) => (solveKind === 'mine' ? mineAnswer(choice) : answerScience(choice))}
        engineRef={engineRef}
      />
      <div hidden>
      <div className="game-toolbar">
        <button className="chunk-btn ghost" type="button" onClick={ctx.onExitToHub}>
          Hub
        </button>
        <h1>Solar System Rocket Sim</h1>
        <span />
      </div>

      <StarMap visited={ctx.rocket.visitedPlanets} />
      <section className={`launch-scene ${launching ? 'liftoff' : ''}`} data-testid="launch-scene">
        <LaunchpadBackdrop launching={launching} />
        <SecretCoins
          world="rocket"
          collected={ctx.secrets.rocket}
          onCollect={(id) => {
            if (ctx.collectSecret('rocket', id)) ctx.playSfx('coin')
          }}
        />
        <div style={{ transform: `scale(${rocketScale})` }}>
          <BlockyRocket launching={launching} />
        </div>
        <div className="scene-cast">
          <div className="helmet-hero">
            <BlockyAvatar avatar={ctx.avatar} size={84} />
          </div>
          {!ctx.petSleeping ? <PetCompanion stage={ctx.petStage} size={58} /> : null}
        </div>
        <div className="fuel-gauge" data-testid="fuel-gauge" data-fuel={ctx.rocket.fuelGauge}>
          <span style={{ width: `${ctx.rocket.fuelGauge}%` }} />
          <em>Fuel {ctx.rocket.fuelGauge}%</em>
        </div>
      </section>

      <div className="planet-row" data-testid="planet-row">
        {PLANETS.map((item) => (
          <span key={item.id} className={`planet-badge ${ctx.rocket.badges.includes(item.name) ? 'on' : ''}`} style={{ background: item.color }}>
            {item.name}
          </span>
        ))}
      </div>

      <p className="fuel-cells" data-testid="fuel-cells">
        Fuel Cells: {ctx.rocket.fuelCells} · Sector {ctx.rocket.sector} · {planet?.name ?? 'Launchpad'}
      </p>
      {fact ? <p className="answer-flash">{fact}</p> : null}
      {perfect ? <p className="perfect-banner" data-testid="perfect-round">PERFECT ROUND! +30 Coins</p> : null}

      {planet ? (
        <section className="math-panel">
          <p>{planet.fact}</p>
          <button className="chunk-btn play" type="button" data-testid="mine-fuel" onClick={() => setMining(true)}>
            Mine Fuel
          </button>
          {mining ? (
            <div className={`mine-pit ${sparks ? 'sparks' : ''}`} data-testid="mine-game">
              <div className="crystal" />
              <p className="math-prompt" data-testid="mine-prompt">
                {mineProblem.prompt}
              </p>
              <div className="choice-grid">
                {mineProblem.choices.map((choice) => (
                  <button
                    key={choice}
                    className="chunk-btn choice"
                    type="button"
                    data-testid="mine-choice"
                    data-answer={choice === mineProblem.answer ? 'true' : 'false'}
                    onClick={() => mineAnswer(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="math-panel">
          <p className="math-prompt" data-testid="space-prompt">
            {question.prompt}
          </p>
          <div className="choice-grid">
            {question.choices.map((choice) => (
              <button
                key={choice}
                className="chunk-btn choice"
                type="button"
                data-testid="space-choice"
                data-answer={choice === question.answer ? 'true' : 'false'}
                onClick={() => answerScience(choice)}
              >
                {choice}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="upgrade-grid">
        {PARTS.map((part) => {
          const level = ctx.rocket.parts[part.id]
          const cost = 3 + level * 2
          return (
            <button
              key={part.id}
              className="chunk-btn"
              type="button"
              data-testid={`upgrade-${part.id}`}
              disabled={ctx.rocket.fuelCells < cost}
              onClick={() => upgrade(part.id)}
            >
              {part.label} Lv {level} · {cost} cells
            </button>
          )
        })}
      </section>

      <button className="chunk-btn play huge" type="button" data-testid="launch-rocket" disabled={ctx.rocket.fuelGauge < 100 || !nextPlanet} onClick={launch}>
        LAUNCH!
      </button>
      </div>
    </div>
  )
}

function nextWorld(visitedCount: number, sector: number) {
  if (visitedCount < PLANETS.length) return PLANETS[visitedCount]
  const exoIndex = visitedCount - PLANETS.length
  return makeExoplanet(exoIndex, sector)
}

function currentWorld(id: string, visitedCount: number, sector: number) {
  return PLANETS.find((item) => item.id === id) ?? (id === 'launchpad' ? undefined : makeExoplanet(Math.max(0, visitedCount - 1), sector))
}

function makeExoplanet(index: number, sector: number) {
  const names = ['Crystal Kepler', 'Magma Nova', 'Frost Orion', 'Glow Vega', 'Dust Lyra']
  const name = `${names[index % names.length]} ${sector}`
  return {
    id: `exo-${sector}-${index}`,
    name,
    color: ['#80deea', '#ff7043', '#b3e5fc', '#ea80fc', '#ffe082'][index % 5],
    fact: `${name} is a deep-space world in Sector ${sector}, full of glowing crystal veins.`,
  }
}
