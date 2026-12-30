import { useEffect, useState } from 'react'
import { renderWorldThumb, worldThumbKey } from '../engine3d/worldThumb'
import type { AvatarLoadout } from '../types'

export function GameThumb({
  id,
  avatar,
  petStage = 1,
}: {
  id: string
  avatar?: AvatarLoadout
  petStage?: number
}) {
  const loadout = avatar ?? { hat: 'cap', gloves: 'classic', outfit: 'classic-blue', effect: 'classic-pow', pet: 'companion' }
  const [src, setSrc] = useState<string | null>(null)

  const comingSoon = id !== 'math-brawl' && id !== 'math-rivals'

  useEffect(() => {
    if (comingSoon) return
    const handle = window.setTimeout(() => {
      setSrc(renderWorldThumb(id, loadout, petStage))
    }, 0)
    return () => window.clearTimeout(handle)
  }, [comingSoon, id, loadout.hat, loadout.gloves, loadout.outfit, petStage])

  if (comingSoon) {
    return (
      <svg viewBox="0 0 320 180" className="game-thumb" aria-hidden="true">
        <rect width="320" height="180" fill="#1b2428" />
        <rect x="78" y="36" width="164" height="112" fill="#455a64" />
        <rect x="112" y="78" width="96" height="70" fill="#212121" />
        <rect x="96" y="48" width="28" height="18" fill="#ffd54f" />
        <rect x="196" y="48" width="28" height="18" fill="#ffd54f" />
        <rect x="18" y="16" width="110" height="22" rx="6" fill="#111216" />
        <text x="73" y="32" textAnchor="middle" fill="#fff" fontSize="12" fontFamily="Inter, sans-serif">
          COMING SOON
        </text>
      </svg>
    )
  }

  return (
    <img
      className="game-thumb"
      data-testid={`thumb-${id}`}
      data-thumb-key={worldThumbKey(id, loadout, petStage)}
      src={src ?? undefined}
      alt=""
    />
  )
}
