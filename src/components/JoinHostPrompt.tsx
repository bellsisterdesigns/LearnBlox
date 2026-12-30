import { useMultiplayer } from '../multiplayer/MultiplayerContext'
import { GAME_FOR_WORLD, WORLD_TITLES, type RoomWorld } from '../multiplayer/types'
import type { WorldId } from '../engine3d/types'

export function JoinHostPrompt({
  localWorld,
  onJoinWorld,
}: {
  localWorld: RoomWorld
  onJoinWorld: (gameId: string) => void
}) {
  const mp = useMultiplayer()
  if (mp.status !== 'live' || mp.role !== 'guest') return null
  if (!mp.hostWorld || mp.hostWorld === 'hub' || mp.hostWorld === localWorld) return null
  const world = mp.hostWorld as WorldId
  const title = WORLD_TITLES[world]
  return (
    <button
      className="join-host-prompt"
      type="button"
      data-testid="join-host-world"
      onClick={() => onJoinWorld(GAME_FOR_WORLD[world])}
    >
      Join {mp.hostName || 'Host'} in {title}
    </button>
  )
}
