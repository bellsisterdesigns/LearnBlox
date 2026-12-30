import { useMemo, useState } from 'react'
import { BottomNav, type HubTab } from './components/BottomNav'
import { EvolutionModal } from './components/EvolutionModal'
import { Hub } from './components/Hub'
import { Shop } from './components/Shop'
import { Stats } from './components/Stats'
import { TopBar } from './components/TopBar'
import { getGame } from './games/registry'
import type { GamePlayContext } from './games/types'
import { useAppState } from './state/AppState'

export default function App() {
  const state = useAppState()
  const [tab, setTab] = useState<HubTab>('games')
  const [activeGameId, setActiveGameId] = useState<string | null>(null)

  const activeGame = activeGameId ? getGame(activeGameId) : undefined

  const gameCtx = useMemo<GamePlayContext>(
    () => ({
      coins: state.coins,
      addCoins: state.addCoins,
      avatar: state.avatar,
      soundEnabled: state.soundEnabled,
      playSfx: state.playSfx,
      onExitToHub: () => {
        setActiveGameId(null)
        setTab('games')
      },
      onVisitShop: () => {
        setActiveGameId(null)
        setTab('shop')
      },
      recordStat: state.recordStat,
      petStage: state.pet.stage,
      petName: state.pet.name,
      petSleeping: state.petSleeping,
      reportQuest: state.reportQuest,
      history: state.history,
      updateHistory: state.updateHistory,
      rocket: state.rocket,
      updateRocket: state.updateRocket,
      rivals: state.rivals,
      updateRivals: state.updateRivals,
      science: state.science,
      updateScience: state.updateScience,
      secrets: {
        math: state.secrets.math,
        history: state.secrets.history,
        rocket: state.secrets.rocket,
        rivals: state.secrets.rivals,
        science: state.secrets.science,
      },
      collectSecret: state.collectSecret,
    }),
    [state],
  )

  const GameView = activeGame?.component

  return (
    <div className="app-shell">
      <TopBar />
      {GameView ? (
        <GameView ctx={gameCtx} />
      ) : (
        <>
          {tab === 'games' ? <Hub onPlay={setActiveGameId} onOpenPet={() => setTab('shop')} /> : null}
          {tab === 'shop' ? <Shop /> : null}
          {tab === 'stats' ? <Stats /> : null}
          <BottomNav
            tab={tab}
            onTab={(next) => {
              state.playSfx('click')
              setTab(next)
            }}
          />
        </>
      )}
      <EvolutionModal />
    </div>
  )
}
