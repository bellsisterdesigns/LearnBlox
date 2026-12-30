import { useAppState } from '../state/AppState'

export function Stats() {
  const { stats, coins, nickname } = useAppState()
  const rows = [
    ['Best wave', stats.bestWave],
    ['Games played', stats.gamesPlayed],
    ['Correct answers', stats.correct],
    ['Punches landed', stats.punches],
    ['Super Punches', stats.superPunches],
    ['Bosses KO’d', stats.bossesDefeated],
    ['Coins earned', stats.totalCoinsEarned],
    ['Current BloxCoins', coins],
  ] as const

  return (
    <main className="stats" data-testid="stats-page">
      <section className="hero-banner studs">
        <p className="eyebrow">Player Card</p>
        <h1>{nickname}'s Stats</h1>
        <p>Every punch, combo, and boss KO is saved on this device.</p>
      </section>
      <div className="stats-grid">
        {rows.map(([label, value]) => (
          <article key={label} className="stat-card">
            <strong>{value}</strong>
            <span>{label}</span>
          </article>
        ))}
      </div>
    </main>
  )
}
