import { useMemo, useState } from 'react'
import { BlockyAvatar } from '../../components/BlockyAvatar'
import { PetCompanion } from '../../components/PetCompanion'
import { SecretCoins } from '../../components/SecretCoins'
import { EraBackdrop, TimePortal } from '../../components/WorldScenes'
import { PERFECT_ROUND_REWARD } from '../../progress'
import type { GamePlayContext } from '../types'
import { DETECTIVE_CASES, ERAS, type HistoryQuestion } from './data'

type Mode = 'eras' | 'detective'

export function HistoryQuest({ ctx }: { ctx: GamePlayContext }) {
  const [mode, setMode] = useState<Mode>('eras')
  const era = ERAS.find((item) => item.id === ctx.history.currentEra) ?? ERAS[0]
  const [charge, setCharge] = useState(0)
  const [question, setQuestion] = useState<HistoryQuestion>(() => pickQuestion(era.questions))
  const [fact, setFact] = useState<string | null>(null)
  const [misses, setMisses] = useState(0)
  const [perfect, setPerfect] = useState(false)
  const [caseId, setCaseId] = useState(DETECTIVE_CASES[0].id)
  const detective = DETECTIVE_CASES.find((item) => item.id === caseId) ?? DETECTIVE_CASES[0]
  const caseSave = ctx.history.detective[detective.id] ?? { clues: 0, solved: false }
  const [clueFact, setClueFact] = useState<string | null>(null)
  const [deduceMiss, setDeduceMiss] = useState(false)

  const unlocked = ctx.history.unlockedEras

  function pickQuestion(bank: HistoryQuestion[]) {
    if (Math.random() < 0.28) return yearQuestion()
    return bank[Math.floor(Math.random() * bank.length)]
  }

  function answerEra(choice: string) {
    if (choice !== question.answer) {
      ctx.playSfx('wrong')
      ctx.recordStat('wrong')
      setMisses((n) => n + 1)
      setFact(`Not quite. ${question.fact}`)
      return
    }
    ctx.playSfx('coin')
    ctx.addCoins(12)
    ctx.recordStat('correct')
    ctx.reportQuest('punch')
    const nextCharge = charge + 1
    setCharge(nextCharge)
    setFact(`Fun Fact! ${question.fact}`)
    if (nextCharge >= 3) {
      const nextEra = ERAS[ERAS.findIndex((item) => item.id === era.id) + 1]
      ctx.updateHistory((prev) => {
        const unlockedEras = nextEra && !prev.unlockedEras.includes(nextEra.id) ? [...prev.unlockedEras, nextEra.id] : prev.unlockedEras
        const looped = !nextEra && unlockedEras.length >= 5
        return {
          ...prev,
          relics: prev.relics.includes(era.relic) ? prev.relics : [...prev.relics, era.relic],
          unlockedEras,
          prestige: looped ? prev.prestige + 1 : prev.prestige,
          currentEra: looped ? 'egypt' : prev.currentEra,
        }
      })
      ctx.addCoins(25)
      ctx.reportQuest('ko')
      ctx.playSfx('fanfare')
      if (misses === 0) {
        ctx.addCoins(PERFECT_ROUND_REWARD)
        setPerfect(true)
      }
      setCharge(0)
      setMisses(0)
    }
    setQuestion(pickQuestion(era.questions))
  }

  function answerClue(choice: string) {
    const clue = detective.clues[caseSave.clues]
    if (!clue) return
    if (choice !== clue.question.answer) {
      ctx.playSfx('wrong')
      setDeduceMiss(true)
      setClueFact(`Keep looking! ${clue.question.fact}`)
      return
    }
    ctx.playSfx('coin')
    ctx.addCoins(10)
    ctx.reportQuest('punch')
    ctx.updateHistory((prev) => ({
      ...prev,
      detective: {
        ...prev.detective,
        [detective.id]: { clues: Math.min(3, (prev.detective[detective.id]?.clues ?? 0) + 1), solved: prev.detective[detective.id]?.solved ?? false },
      },
    }))
    setClueFact(`Clue found! ${clue.clue}`)
  }

  function deduce(choice: string) {
    if (choice !== detective.deduction) {
      ctx.playSfx('wrong')
      setDeduceMiss(true)
      return
    }
    ctx.playSfx('fanfare')
    ctx.addCoins(60)
    ctx.reportQuest('boss')
    if (!deduceMiss) {
      ctx.addCoins(PERFECT_ROUND_REWARD)
      setPerfect(true)
    }
    ctx.updateHistory((prev) => ({
      ...prev,
      badges: prev.badges.includes(detective.badge) ? prev.badges : [...prev.badges, detective.badge],
      detective: { ...prev.detective, [detective.id]: { clues: 3, solved: true } },
    }))
  }

  const currentClue = detective.clues[caseSave.clues]
  const relicList = useMemo(() => ctx.history.relics, [ctx.history.relics])

  return (
    <div className="world-game history-quest" data-testid="history-quest">
      <div className="game-toolbar">
        <button className="chunk-btn ghost" type="button" onClick={ctx.onExitToHub}>
          Hub
        </button>
        <h1>History Time Quest</h1>
        <span />
      </div>

      <div className="chip-row">
        <button className={`toggle-chip ${mode === 'eras' ? 'on' : ''}`} type="button" data-testid="history-eras-tab" onClick={() => setMode('eras')}>
          Era Map
        </button>
        <button className={`toggle-chip ${mode === 'detective' ? 'on' : ''}`} type="button" data-testid="history-detective-tab" onClick={() => setMode('detective')}>
          Time Detective
        </button>
      </div>

      {mode === 'eras' ? (
        <>
          <section className={`era-scene era-${era.id}`} data-testid="era-scene">
            <EraBackdrop eraId={era.id} />
            <SecretCoins
              world="history"
              collected={ctx.secrets.history}
              onCollect={(id) => {
                if (ctx.collectSecret('history', id)) ctx.playSfx('coin')
              }}
            />
            <div className="portal" data-testid="time-portal">
              <TimePortal />
              <span>Portal {charge}/3</span>
            </div>
            <div className="scene-cast">
              <BlockyAvatar avatar={ctx.avatar} size={92} />
              {!ctx.petSleeping ? <PetCompanion stage={ctx.petStage} size={64} /> : null}
            </div>
            <strong className="era-name">
              {era.name} · Loop {ctx.history.prestige}
            </strong>
          </section>

          <div className="era-map" data-testid="era-map">
            {ERAS.map((item) => (
              <button
                key={item.id}
                className={`era-chip ${item.id === era.id ? 'on' : ''}`}
                type="button"
                disabled={!unlocked.includes(item.id)}
                onClick={() => {
                  ctx.updateHistory((prev) => ({ ...prev, currentEra: item.id }))
                  setCharge(0)
                  setMisses(0)
                  setQuestion(pickQuestion(item.questions))
                  setFact(null)
                }}
              >
                {unlocked.includes(item.id) ? item.name : 'Locked'}
              </button>
            ))}
          </div>

          <section className="math-panel">
            <p className="math-prompt" data-testid="history-prompt">
              {question.prompt}
            </p>
            {fact ? <p className="answer-flash">{fact}</p> : null}
            {perfect ? <p className="perfect-banner" data-testid="perfect-round">PERFECT ROUND! +30 Coins</p> : null}
            <div className="choice-grid">
              {question.choices.map((choice) => (
                <button
                  key={choice}
                  className="chunk-btn choice"
                  type="button"
                  data-testid="history-choice"
                  data-answer={choice === question.answer ? 'true' : 'false'}
                  onClick={() => answerEra(choice)}
                >
                  {choice}
                </button>
              ))}
            </div>
          </section>

          <section className="trophy-case" data-testid="relic-case">
            <h2>Relic Trophy Case</h2>
            <div className="relic-row">
              {ERAS.map((item) => (
                <span key={item.relic} className={relicList.includes(item.relic) ? 'relic on' : 'relic'}>
                  {relicList.includes(item.relic) ? item.relic : '???'}
                </span>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section className="detective-board" data-testid="detective-mode">
          <div className="chip-row">
            {DETECTIVE_CASES.map((item) => (
              <button
                key={item.id}
                className={`toggle-chip ${item.id === detective.id ? 'on' : ''}`}
                type="button"
                data-testid={`case-${item.id}`}
                onClick={() => {
                  setCaseId(item.id)
                  setClueFact(null)
                  setDeduceMiss(false)
                }}
              >
                {item.title}
              </button>
            ))}
          </div>
          <div className="caseboard" data-testid="caseboard">
            <h2>{detective.title}</h2>
            <div className="clue-cards">
              {detective.clues.map((clue, index) => (
                <article key={clue.clue} className={`clue-card ${index < caseSave.clues ? 'found' : ''}`}>
                  {index < caseSave.clues ? clue.clue : 'Find this clue'}
                </article>
              ))}
            </div>
          </div>
          {caseSave.solved ? (
            <>
              <p className="answer-flash">Case cracked! Badge: {detective.badge}</p>
              <button
                className="chunk-btn play"
                type="button"
                onClick={() =>
                  ctx.updateHistory((prev) => ({
                    ...prev,
                    detective: { ...prev.detective, [detective.id]: { clues: 0, solved: false } },
                  }))
                }
              >
                Replay Mystery
              </button>
            </>
          ) : caseSave.clues < 3 && currentClue ? (
            <section className="math-panel">
              <p className="eyebrow">{currentClue.era}</p>
              <p className="math-prompt" data-testid="detective-prompt">
                {currentClue.question.prompt}
              </p>
              {clueFact ? <p className="answer-flash">{clueFact}</p> : null}
              <div className="choice-grid">
                {currentClue.question.choices.map((choice) => (
                  <button
                    key={choice}
                    className="chunk-btn choice"
                    type="button"
                    data-testid="detective-choice"
                    data-answer={choice === currentClue.question.answer ? 'true' : 'false'}
                    onClick={() => answerClue(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section className="math-panel">
              <p className="math-prompt">Final deduction: who or what solves the case?</p>
              {perfect ? <p className="perfect-banner">PERFECT ROUND! +30 Coins</p> : null}
              <div className="choice-grid">
                {detective.choices.map((choice) => (
                  <button
                    key={choice}
                    className="chunk-btn choice"
                    type="button"
                    data-testid="deduction-choice"
                    data-answer={choice === detective.deduction ? 'true' : 'false'}
                    onClick={() => deduce(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </section>
          )}
        </section>
      )}
    </div>
  )
}

function yearQuestion(): HistoryQuestion {
  const events = [
    { name: 'Moon Landing', year: 1969 },
    { name: 'Declaration of Independence', year: 1776 },
    { name: 'California Gold Rush', year: 1849 },
    { name: 'Transcontinental Railroad', year: 1869 },
  ]
  const a = events[Math.floor(Math.random() * events.length)]
  let b = events[Math.floor(Math.random() * events.length)]
  while (b.name === a.name) b = events[Math.floor(Math.random() * events.length)]
  const first = a.year < b.year ? a : b
  if (Math.random() < 0.5) {
    return {
      prompt: `Which came first: ${a.name} or ${b.name}?`,
      answer: first.name,
      choices: [a.name, b.name, 'They happened together', 'Neither happened'],
      fact: `${first.name} happened in ${first.year}.`,
    }
  }
  const gap = Math.abs(a.year - b.year)
  return {
    prompt: `How many years apart were the ${a.name} and the ${b.name}?`,
    answer: String(gap),
    choices: [String(gap), String(gap + 10), String(Math.abs(gap - 5)), String(gap + 25)],
    fact: `${a.name} was ${a.year}; ${b.name} was ${b.year}.`,
  }
}
