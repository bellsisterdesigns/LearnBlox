import { DAILY_QUESTS, localDateKey, STREAK_REWARDS, streakDayIndex, streakRewardFor } from '../progress'
import { GAME_REGISTRY } from '../games/registry'
import type { GameDefinition } from '../games/types'
import { useAppState } from '../state/AppState'
import { PetHome } from './PetHome'
import { WeekendBanner } from './WeekendBanner'
import { ColosseumBackdrop } from './WorldScenes'

export function Hub({ onPlay, onOpenPet }: { onPlay: (id: string) => void; onOpenPet: () => void }) {
  const { stats, playSfx, daily, streak, claimQuest, claimStreak, pet } = useAppState()
  const playable = GAME_REGISTRY.filter((game) => game.status === 'playable')
  const soon = GAME_REGISTRY.filter((game) => game.status === 'coming-soon')
  const featured = playable[0]
  const others = playable.slice(1)
  const today = localDateKey()
  const streakClaimed = streak.lastClaimDate === today
  const dayIndex = streakDayIndex(streak.count)

  return (
    <main className="hub">
      <WeekendBanner />
      <section className="hero-banner studs">
        <p className="eyebrow">Discover Lobby</p>
        <h1>Pick a world. Play. Learn. Level up.</h1>
        <p>Earn BloxCoins, grow your pet, and explore five homeschool worlds.</p>
      </section>

      <PetHome compact />
      <button className="chunk-btn ghost pet-home-link" type="button" onClick={onOpenPet}>
        Open Avatar/Pet Home
      </button>

      <section className="reward-card studs" data-testid="daily-streak">
        <div className="streak-head">
          <strong>🔥 {streak.count}-day streak</strong>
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

      {featured ? (
        <article className="featured-card" data-testid="featured-math-brawl">
          <div className="featured-art">
            <MathBrawlArt />
            <span className="badge wave-badge">Best Wave {stats.bestWave || 1}</span>
          </div>
          <div className="featured-copy">
            <p className="eyebrow">{featured.gradeLevel}</p>
            <h2>{featured.title}</h2>
            <p>{featured.tagline}</p>
            <button
              className="chunk-btn play huge"
              type="button"
              data-testid="play-math-brawl"
              onClick={() => {
                playSfx('click')
                onPlay(featured.id)
              }}
            >
              PLAY
            </button>
          </div>
        </article>
      ) : null}

      <div className="playable-grid">
        {others.map((game) => (
          <article key={game.id} className="playable-card" data-testid={`playable-${game.id}`}>
            <p className="eyebrow">{game.subject}</p>
            <h3>{game.title}</h3>
            <p>{game.tagline}</p>
            <button
              className="chunk-btn play"
              type="button"
              data-testid={`play-${game.id}`}
              onClick={() => {
                playSfx('click')
                onPlay(game.id)
              }}
            >
              PLAY
            </button>
          </article>
        ))}
      </div>

      <p className="pet-footnote">
        {pet.name} is {pet.stage < 5 ? 'growing with every coin you earn' : 'fully evolved'}!
      </p>

      <h2 className="section-title">Coming Soon</h2>
      <div className="soon-grid">
        {soon.map((game) => (
          <ComingSoonCard key={game.id} game={game} />
        ))}
      </div>
    </main>
  )
}

function ComingSoonCard({ game }: { game: GameDefinition }) {
  return (
    <article className="soon-card" data-testid={`coming-soon-${game.id}`} style={{ borderColor: game.accentColor }}>
      <div className="soon-art" style={{ background: game.accentColor }}>
        <SoonGlyph id={game.id} />
        <span className="lock-pill">LOCKED</span>
      </div>
      <h3>{game.title}</h3>
      <p>{game.subject}</p>
      <span className="soon-tag">Coming Soon</span>
    </article>
  )
}

function MathBrawlArt() {
  return (
    <div className="featured-svg">
      <ColosseumBackdrop />
    </div>
  )
}

function SoonGlyph({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 64 64" width="48" height="48" data-soon={id} aria-hidden="true">
      <rect x="10" y="18" width="44" height="34" fill="#efebe9" />
      <rect x="16" y="24" width="32" height="22" fill="#fff8e1" />
      <rect x="20" y="28" width="24" height="4" fill="#8d6e63" />
      <rect x="20" y="36" width="18" height="4" fill="#8d6e63" />
    </svg>
  )
}
