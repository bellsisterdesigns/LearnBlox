import { useState } from 'react'
import { SECRET_COIN_IDS } from '../progress'
import type { SecretWorld } from '../types'

const SPOTS: Record<SecretWorld, { id: string; top: string; left: string }[]> = {
  math: [
    { id: 'coin-1', top: '42%', left: '6%' },
    { id: 'coin-2', top: '70%', left: '46%' },
    { id: 'coin-3', top: '44%', left: '82%' },
  ],
  history: [
    { id: 'coin-1', top: '16%', left: '10%' },
    { id: 'coin-2', top: '58%', left: '42%' },
    { id: 'coin-3', top: '20%', left: '80%' },
  ],
  rocket: [
    { id: 'coin-1', top: '14%', left: '12%' },
    { id: 'coin-2', top: '60%', left: '48%' },
    { id: 'coin-3', top: '18%', left: '76%' },
  ],
  rivals: [
    { id: 'coin-1', top: '48%', left: '6%' },
    { id: 'coin-2', top: '72%', left: '46%' },
    { id: 'coin-3', top: '50%', left: '84%' },
  ],
  science: [
    { id: 'coin-1', top: '46%', left: '8%' },
    { id: 'coin-2', top: '70%', left: '46%' },
    { id: 'coin-3', top: '48%', left: '82%' },
  ],
}

export function SecretCoins({
  world,
  collected,
  onCollect,
}: {
  world: SecretWorld
  collected: string[]
  onCollect: (id: string) => void
}) {
  const [burst, setBurst] = useState<string | null>(null)
  const found = SECRET_COIN_IDS.filter((id) => collected.includes(id)).length

  return (
    <div className="secret-layer" data-testid={`secret-coins-${world}`}>
      <div className="secret-counter" data-testid={`secret-counter-${world}`}>
        Secret Coins: {found}/3
      </div>
      {SPOTS[world].map((spot) =>
        collected.includes(spot.id) ? null : (
          <button
            key={spot.id}
            className="secret-coin"
            type="button"
            data-testid={`secret-${world}-${spot.id}`}
            style={{ top: spot.top, left: spot.left }}
            aria-label="Secret BloxCoin"
            onClick={() => {
              onCollect(spot.id)
              setBurst(spot.id)
              window.setTimeout(() => setBurst(null), 900)
            }}
          >
            B
          </button>
        ),
      )}
      {burst ? <div className="secret-burst">+15 Secret Coin!</div> : null}
    </div>
  )
}
