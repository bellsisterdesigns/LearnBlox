import { useRef, useState } from 'react'
import { GameViewport, playWorldHit } from '../../engine3d/GameViewport'
import type { EngineApi } from '../../engine3d/types'
import { createAdaptive, recordAdaptive, type AdaptiveState } from '../../learn/adaptive'
import { BlockyAvatar } from '../../components/BlockyAvatar'
import { PetCompanion } from '../../components/PetCompanion'
import { SecretCoins } from '../../components/SecretCoins'
import { ScienceStageBackdrop } from '../../components/WorldScenes'
import { PERFECT_ROUND_REWARD } from '../../progress'
import type { GamePlayContext } from '../types'
import { FIGHTERS, type MoveKind } from './fighters'
import { SCIENCE_ORBS, type IntelCard } from '../../learn/intel'
import type { ScienceQuestion } from './questions'

type Phase = 'select' | 'fight' | 'question' | 'cinematic' | 'over'

export function ScienceBattlegrounds({ ctx }: { ctx: GamePlayContext }) {
  const [fighterId, setFighterId] = useState(FIGHTERS[0].id)
  const fighter = FIGHTERS.find((item) => item.id === fighterId) ?? FIGHTERS[0]
  const [phase, setPhase] = useState<Phase>('select')
  const [playerHp, setPlayerHp] = useState(8)
  const [rivalHp, setRivalHp] = useState(8)
  const [meter, setMeter] = useState(0)
  const [blocking, setBlocking] = useState(false)
  const [move, setMove] = useState<MoveKind>('strike')
  const [question, setQuestion] = useState<ScienceQuestion | null>(null)
  const [fact, setFact] = useState<string | null>(null)
  const [whiff, setWhiff] = useState(false)
  const [cinematic, setCinematic] = useState<{ name: string; finisher: boolean } | null>(null)
  const [misses, setMisses] = useState(0)
  const [perfect, setPerfect] = useState(false)
  const [shake, setShake] = useState(false)
  const [adaptive, setAdaptive] = useState<AdaptiveState>(() => createAdaptive())
  const [tip, setTip] = useState<string | null>(null)
  const [learned, setLearned] = useState<string[]>([])
  const [learnFact, setLearnFact] = useState<string | null>(null)
  const engineRef = useRef<EngineApi | null>(null)

  const orbs = SCIENCE_ORBS[fighter.topic] ?? SCIENCE_ORBS.physics
  const known = orbs.filter((card) => learned.includes(card.id))
  const rivalMax = 8 + Math.floor((ctx.science.gauntlet - 1) / 2) + (ctx.science.gauntlet % 5 === 0 ? 4 : 0)

  function startFight() {
    ctx.playSfx('click')
    setPlayerHp(8)
    setRivalHp(rivalMax)
    setMeter(0)
    setBlocking(false)
    setMisses(0)
    setPerfect(false)
    setFact(null)
    setPhase('fight')
    setLearned([])
    ctx.recordStat('gamesPlayed')
  }

  function absorbOrb(id: string) {
    const card = orbs[Number(id.replace('learn-', ''))]
    if (!card) return
    setLearned((prev) => (prev.includes(card.id) ? prev : [...prev, card.id]))
    setLearnFact(`${card.title}: ${card.fact}`)
    setMeter((value) => Math.min(100, value + 18))
  }

  function chooseMove(kind: MoveKind) {
    if (kind === 'ultimate' && meter < 100) return
    if (!known.length) {
      setFact('Absorb a glowing Power Orb first to learn a science power!')
      return
    }
    setMove(kind)
    const card = known[Math.floor(Math.random() * known.length)] as IntelCard
    setQuestion({ topic: fighter.topic, prompt: card.prompt, choices: card.choices, answer: card.answer, fact: card.fact })
    setFact(null)
    setWhiff(false)
    setPhase('question')
  }

  function answer(choice: string) {
    if (!question) return
    if (choice !== question.answer) {
      ctx.playSfx('wrong')
      ctx.recordStat('wrong')
      setAdaptive((prev) => recordAdaptive(prev, false))
      setTip(question.fact)
      setWhiff(true)
      setMisses((n) => n + 1)
      setFact(`WHIFF! ${question.fact}`)
      const blocked = blocking
      setBlocking(false)
      const nextPlayerHp = Math.max(0, playerHp - (blocked ? 0 : 1))
      setPlayerHp(nextPlayerHp)
      window.setTimeout(() => {
        if (nextPlayerHp <= 0) setPhase('over')
        else setPhase('fight')
      }, 900)
      return
    }

    setAdaptive((prev) => recordAdaptive(prev, true))
    setTip(null)
    playWorldHit(engineRef.current, move === 'ultimate' || rivalHp <= 4 ? 'finisher' : 'punch')
    ctx.playSfx('punch')
    ctx.recordStat('correct')
    ctx.reportQuest('punch')
    ctx.addCoins(move === 'ultimate' ? 18 : 10)
    const dmg = move === 'ultimate' ? 4 : move === 'special' ? 2 : move === 'block' ? 0 : 1
    const nextMeter = move === 'ultimate' ? 0 : Math.min(100, meter + (move === 'special' ? 30 : 20))
    setMeter(nextMeter)
    if (move === 'block') setBlocking(true)
    const nextHp = Math.max(0, rivalHp - dmg)
    const finisher = move === 'ultimate' || nextHp <= 0
    setCinematic({ name: fighter.moves[move], finisher })
    setPhase('cinematic')
    setShake(true)
    ctx.playSfx(finisher ? 'superPunch' : 'charge')
    window.setTimeout(() => {
      setShake(false)
      setRivalHp(nextHp)
      setCinematic(null)
      if (nextHp <= 0) {
        ctx.addCoins(35)
        ctx.reportQuest('boss')
        ctx.playSfx('fanfare')
        ctx.updateScience((prev) => ({
          gauntlet: prev.gauntlet + 1,
          mastery: { ...prev.mastery, [fighter.id]: (prev.mastery[fighter.id] ?? 0) + 1 },
        }))
        if (misses === 0) {
          ctx.addCoins(PERFECT_ROUND_REWARD)
          setPerfect(true)
        }
        setPhase('over')
      } else {
        setPhase('fight')
      }
    }, finisher ? 1800 : 1200)
  }

  return (
    <div className={`world-game science-bg ${shake ? 'shake' : ''}`} data-testid="science-battlegrounds">
      <div className="game-toolbar" hidden={phase !== 'select'}>
        <button className="chunk-btn ghost" type="button" onClick={ctx.onExitToHub}>
          Hub
        </button>
        <h1>Science Battlegrounds</h1>
        <span />
      </div>

      {phase === 'select' ? (
        <section className="fighter-select" data-testid="fighter-select">
          {FIGHTERS.map((item) => (
            <button
              key={item.id}
              className={`chunk-btn ${fighterId === item.id ? 'play' : ''}`}
              type="button"
              data-testid={`fighter-${item.id}`}
              onClick={() => setFighterId(item.id)}
            >
              {item.name}
            </button>
          ))}
          <p>
            {fighter.name} · {fighter.topic}
          </p>
          <button className="chunk-btn play huge" type="button" data-testid="start-science-fight" onClick={startFight}>
            Enter Arena
          </button>
        </section>
      ) : (
        <>
          <GameViewport
            worldId="science"
            avatar={ctx.avatar}
            petStage={ctx.petStage}
            petSleeping={ctx.petSleeping}
            coins={ctx.coins}
            soundEnabled={ctx.soundEnabled}
            collectedCoins={ctx.secrets.science}
            hudLeft={`${fighter.name} · HP ${playerHp} · T${adaptive.tier}`}
            actionLabel="STRIKE"
            combat={{ name: fighter.name, hp: rivalHp, maxHp: rivalMax, boss: ctx.science.gauntlet % 5 === 0 }}
            learnFact={learnFact}
            intelHint={question?.fact ?? known[0]?.fact ?? null}
            onLearn={absorbOrb}
            knockedOut={playerHp <= 0}
            onRespawn={() => {
              setPlayerHp(8)
              setBlocking(false)
              setQuestion(null)
              setFact(null)
              setPhase('fight')
            }}
            extraActions={[
              { id: 'special', label: 'SPEC' },
              { id: 'block', label: 'BLOCK' },
              { id: 'ultimate', label: 'ULT' },
            ]}
            solve={phase === 'question' && question ? { prompt: question.prompt, choices: question.choices, tip } : null}
            onExit={ctx.onExitToHub}
            onToggleSound={() => undefined}
            onCollectCoin={(id) => {
              if (ctx.collectSecret('science', id)) ctx.playSfx('coin')
            }}
            onAction={(_target, extra) => {
              const kind = extra === 'special' || extra === 'block' || extra === 'ultimate' ? extra : 'strike'
              chooseMove(kind)
            }}
            onSolve={answer}
            engineRef={engineRef}
          />
          <section className={`bg-arena ${meter >= 100 ? 'awakened' : ''}`} data-testid="science-arena" hidden>
            <ScienceStageBackdrop awakening={meter >= 100} />
            <SecretCoins
              world="science"
              collected={ctx.secrets.science}
              onCollect={(id) => {
                if (ctx.collectSecret('science', id)) ctx.playSfx('coin')
              }}
            />
            <div className="duel-hud">
              <span>You {playerHp}</span>
              <span>Rival {rivalHp}</span>
            </div>
            <div className="hp-bar">
              <span style={{ width: `${(playerHp / 8) * 100}%`, background: '#69f0ae' }} />
            </div>
            <div className="hp-bar" data-testid="science-rival-hp" data-hp={rivalHp}>
              <span style={{ width: `${(rivalHp / rivalMax) * 100}%`, background: '#ff5252' }} />
            </div>
            <div className="scene-cast">
              <BlockyAvatar avatar={ctx.avatar} size={92} />
              {!ctx.petSleeping ? (
                <div data-testid="science-pet">
                  <PetCompanion stage={ctx.petStage} size={58} cheer={phase === 'cinematic'} />
                </div>
              ) : null}
              <div className="science-rival" style={{ background: fighter.color }} data-testid="science-rival">
                {fighter.name}
              </div>
            </div>
            <div className="hyper-meter" data-testid="awakening-meter">
              Awakening {meter}% · Gauntlet {ctx.science.gauntlet} · Mastery {ctx.science.mastery[fighter.id] ?? 0}
            </div>
            {whiff ? <div className="whiff-tag">WHIFF!</div> : null}
            {fact ? <p className="answer-flash">{fact}</p> : null}
            {perfect ? <p className="perfect-banner">PERFECT ROUND! +30 Coins</p> : null}
          </section>

          {phase === 'fight' ? (
            <div className="move-grid" data-testid="move-grid">
              {(['strike', 'special', 'block', 'ultimate'] as MoveKind[]).map((kind) => (
                <button
                  key={kind}
                  className="chunk-btn play"
                  type="button"
                  data-testid={`move-${kind}`}
                  disabled={kind === 'ultimate' && meter < 100}
                  onClick={() => chooseMove(kind)}
                >
                  {fighter.moves[kind]}
                </button>
              ))}
            </div>
          ) : null}

          {phase === 'question' && question ? (
            <section className="math-panel">
              <p className="math-prompt" data-testid="science-fight-prompt">
                {question.prompt}
              </p>
              <div className="choice-grid">
                {question.choices.map((choice) => (
                  <button
                    key={choice}
                    className="chunk-btn choice"
                    type="button"
                    data-testid="science-fight-choice"
                    data-answer={choice === question.answer ? 'true' : 'false'}
                    onClick={() => answer(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {phase === 'over' && rivalHp <= 0 ? (
            <section className="math-panel">
              <h2>Victory!</h2>
              <button className="chunk-btn play huge" type="button" onClick={startFight}>
                Next Challenger
              </button>
            </section>
          ) : null}
        </>
      )}

      {cinematic ? (
        <div className={`cinematic ${cinematic.finisher ? 'finisher' : ''}`} data-testid="cinematic-overlay">
          <div className="letterbox top" />
          <div className="speed-lines" />
          <div className="cut-in" data-testid="move-cut-in">
            {cinematic.name}!!
          </div>
          <div className="shockwave" />
          {cinematic.finisher ? (
            <div className="finish-banner" data-testid="finish-banner">
              FINISH!
            </div>
          ) : null}
          <div className="letterbox bottom" />
        </div>
      ) : null}
    </div>
  )
}

