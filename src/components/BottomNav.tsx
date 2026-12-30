export type HubTab = 'games' | 'shop' | 'quests' | 'stats'

export function BottomNav({ tab, onTab }: { tab: HubTab; onTab: (tab: HubTab) => void }) {
  return (
    <nav className="bottom-nav" aria-label="LearnBlox sections">
      <button className={tab === 'games' ? 'active' : ''} type="button" onClick={() => onTab('games')}>
        Discover
      </button>
      <button className={tab === 'shop' ? 'active' : ''} type="button" onClick={() => onTab('shop')}>
        Avatar & Pet
      </button>
      <button className={tab === 'quests' ? 'active' : ''} type="button" onClick={() => onTab('quests')}>
        Quests
      </button>
      <button className={tab === 'stats' ? 'active' : ''} type="button" onClick={() => onTab('stats')}>
        Stats
      </button>
    </nav>
  )
}
