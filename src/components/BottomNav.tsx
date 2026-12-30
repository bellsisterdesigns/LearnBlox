export type HubTab = 'games' | 'shop' | 'stats'

export function BottomNav({ tab, onTab }: { tab: HubTab; onTab: (tab: HubTab) => void }) {
  return (
    <nav className="bottom-nav" aria-label="LearnBlox sections">
      <button className={tab === 'games' ? 'active' : ''} type="button" onClick={() => onTab('games')}>
        <span>🎮</span>
        Games
      </button>
      <button className={tab === 'shop' ? 'active' : ''} type="button" onClick={() => onTab('shop')}>
        <span>🛍️</span>
        Avatar/Pet
      </button>
      <button className={tab === 'stats' ? 'active' : ''} type="button" onClick={() => onTab('stats')}>
        <span>🏆</span>
        Stats
      </button>
    </nav>
  )
}
