import type { AvatarLoadout } from '../types'
import type { WorldId } from '../engine3d/types'

export type RoomWorld = WorldId | 'hub'

export interface PlayerPose {
  id: string
  nickname: string
  avatar: AvatarLoadout
  worldId: RoomWorld
  x: number
  y: number
  z: number
  yaw: number
  walking: boolean
  jumping: boolean
  action: string
  score: number
}

export interface RoomPeer {
  id: string
  nickname: string
  avatar: AvatarLoadout
  worldId: RoomWorld
  score: number
  isHost: boolean
}

export type RoomMessage =
  | { t: 'hello'; player: PlayerPose }
  | { t: 'state'; player: PlayerPose }
  | { t: 'roster'; players: RoomPeer[]; hostWorld: RoomWorld; hostName: string }
  | { t: 'leave'; id: string }

export const WORLD_TITLES: Record<RoomWorld, string> = {
  hub: 'Hub',
  math: 'Math Brawl Arena',
  history: 'History Time Quest',
  rocket: 'Solar System Rocket Sim',
  rivals: 'Math Rivals',
  science: 'Science Battlegrounds',
}

export const GAME_FOR_WORLD: Record<WorldId, string> = {
  math: 'math-brawl',
  history: 'history-quest',
  rocket: 'rocket-sim',
  rivals: 'math-rivals',
  science: 'science-battlegrounds',
}

export const WORLD_FOR_GAME: Record<string, WorldId> = {
  'math-brawl': 'math',
  'history-quest': 'history',
  'rocket-sim': 'rocket',
  'math-rivals': 'rivals',
  'science-battlegrounds': 'science',
}
