import { useState } from 'react'
import { DAILY_QUESTS, localDateKey, STREAK_REWARDS, streakDayIndex, streakRewardFor } from '../progress'
import { GAME_REGISTRY } from '../games/registry'
import type { GameDefinition } from '../games/types'
import { useAppState } from '../state/AppState'
import { GameThumb } from './GameTiles'
import { PetHome } from './PetHome'
import { WeekendBanner } from './WeekendBanner'

const RATINGS: Record<string, string> = {
  'math-brawl': '97%',
  'history-quest': '96%',
  'rocket-sim': '95%',
  'math-rivals': '98%',
  'science-battlegrounds': '96%',
  'reading-dungeon': '—',
}

export function Hub({
  onPlay,
  onOpenPet,
  mode = 'discover',
}: {
  onPlay: (id: string) => void
  onOpenPet: () => void
  mode?: 'discover' | 'quests'
}) {
  const { stats, playSfx, daily, streak, claimQuest, claimStreak, pet, avatar } = useAppState()
  const [sheet, setSheet] = useState<GameDefinition | null>(null)
  const today = localDateKey()
  const streakClaimed = streak.lastClaimDate === today
  const dayIndex = streakDayIndex(streak.count)

  if (mode === 'quests') {
    return (
      <main className="hub">
        <QuestsBlock
          daily={daily}
          streak={streak}
          dayIndex={dayIndex}
          streakClaimed={streakClaimed}
          claimQuest={claimQuest}
          claimStreak={claimStreak}
          playSfx={playSfx}
        />
      </main>
    )
  }

  return (
    <main className="hub">
      <WeekendBanner />
      <h1 className="discover-title">Discover</h1>
      <div className="game-grid">
        {GAME_REGISTRY.map((game) => (
          <button
            key={game.id}
            className="game-tile"
            type="button"
            data-testid={game.status === 'playable' ? `play-${game.id}` : `coming-soon-${game.id}`}
            onClick={() => {
              playSfx('click')
              if (game.status === 'playable') setSheet(game)
            }}
          >
            <GameThumb id={game.id} avatar={avatar} petStage={pet.stage} />
            <strong>{game.title}</strong>
            <span className="game-meta">
              <span>👍 {RATINGS[game.id] ?? '95%'}</span>
              <span className={game.status === 'playable' ? 'live-dot' : 'soon-dot'}>
                {game.status === 'playable' ? 'Playing · 3D Endless' : 'Coming Soon'}
              </span>
            </span>
          </button>
        ))}
      </div>

      <PetHome compact />
      <button className="chunk-btn ghost pet-home-link" type="button" onClick={onOpenPet}>
        Avatar & Pet
      </button>
      <QuestsBlock
        daily={daily}
        streak={streak}
        dayIndex={dayIndex}
        streakClaimed={streakClaimed}
        claimQuest={claimQuest}
        claimStreak={claimStreak}
        playSfx={playSfx}
      />
      <p className="pet-footnote">
        {pet.name} is {pet.stage < 5 ? 'growing with every coin you earn' : 'fully evolved'}! Best wave {stats.bestWave || 1}.
      </p>

      {sheet ? (
        <div className="game-sheet-scrim" data-testid="game-sheet">
          <section className="game-sheet">
            <h2>{sheet.title}</h2>
            <button
              className="chunk-btn play huge"
              type="button"
              data-testid={`launch-${sheet.id}`}
              onClick={() => {
                playSfx('click')
                onPlay(sheet.id)
              }}
            >
              ▶ Play
            </button>
            <p>{sheet.tagline}</p>
            <GameThumb id={sheet.id} avatar={avatar} petStage={pet.stage} />
            <button className="chunk-btn ghost" type="button" onClick={() => setSheet(null)}>
              Close
            </button>
          </section>
        </div>
      ) : null}
    </main>
  )
}

function QuestsBlock({
  daily,
  streak,
  dayIndex,
  streakClaimed,
  claimQuest,
  claimStreak,
  playSfx,
}: {
  daily: ReturnType<typeof useAppState>['daily']
  streak: ReturnType<typeof useAppState>['streak']
  dayIndex: number
  streakClaimed: boolean
  claimQuest: ReturnType<typeof useAppState>['claimQuest']
  claimStreak: ReturnType<typeof useAppState>['claimStreak']
  playSfx: ReturnType<typeof useAppState>['playSfx']
}) {
  return (
    <>
      <section className="reward-card" data-testid="daily-streak">
        <div className="streak-head">
          <strong>{streak.count}-day streak</strong>
          <span>Day {dayIndex} of 7</span>
        </div>
        <div className="chest-bar">
          {STREAK_REWARDS.map((reward, index) => (
            <div key={reward} className={`chest ${index + 1 <= dayIndex ? 'on' : ''} ${index === 6 ? 'mega' : ''}`}>
              <span>{index + 1}</span>
              <small>{index === 6 ? 'MEGA' : `+${reward}`}</small>
            </div>
          ))}
        </div>
        <button
          className="chunk-btn gold"
          type="button"
          data-testid="claim-streak"
          disabled={streakClaimed}
          onClick={() => {
            if (claimStreak()) playSfx('claim')
          }}
        >
          {streakClaimed ? 'Chest claimed today' : `Claim +${streakRewardFor(streak.count)} Coins`}
        </button>
      </section>
      <section className="reward-card" data-testid="daily-quests">
        <h2>Daily Quests</h2>
        {DAILY_QUESTS.map((quest) => {
          const progress = daily.quests[quest.id]
          const pct = Math.min(100, Math.round((progress.progress / quest.goal) * 100))
          const ready = progress.progress >= quest.goal && !progress.claimed
          return (
            <article key={quest.id} className="quest-row" data-testid={`quest-${quest.id}`}>
              <div>
                <strong>{quest.title}</strong>
                <div className="quest-bar">
                  <span style={{ width: `${pct}%` }} />
                </div>
                <small>
                  {Math.min(progress.progress, quest.goal)}/{quest.goal}
                </small>
              </div>
              <button
                className="chunk-btn gold"
                type="button"
                data-testid={`claim-quest-${quest.id}`}
                disabled={!ready}
                onClick={() => {
                  if (claimQuest(quest.id)) playSfx('claim')
                }}
              >
                {progress.claimed ? 'Claimed' : `Claim +${quest.reward} Coins`}
              </button>
            </article>
          )
        })}
      </section>
    </>
  )
}
