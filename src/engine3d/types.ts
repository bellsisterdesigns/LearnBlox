import type { AvatarLoadout } from '../types'

export type WorldId = 'math' | 'history' | 'rocket' | 'rivals' | 'science'
export type CameraMode = 'first' | 'third'
export type HitFx = 'punch' | 'laser' | 'mine' | 'finisher' | 'portal'
export type EmoteId = 'wave' | 'dance' | 'backflip' | 'flex' | 'spin'
export type PowerKind = 'magnet' | 'speed' | 'shield'
export type StrikeResult = 'crate' | 'enemy' | 'rival' | 'drone' | 'orb' | 'miss'

export interface LocalPose {
  x: number
  y: number
  z: number
  yaw: number
  facing: number
  walking: boolean
  jumping: boolean
  action: string
}

export interface RemoteAvatarState {
  id: string
  nickname: string
  avatar: AvatarLoadout
  x: number
  y: number
  z: number
  yaw: number
  walking: boolean
  jumping: boolean
  action: string
}

export interface Collider {
  minX: number
  maxX: number
  minY: number
  maxY: number
  minZ: number
  maxZ: number
}

export interface WorldTarget {
  id: string
  label: string
  kind: string
  x: number
  y: number
  z: number
  radius: number
}

export interface CombatHud {
  name: string
  hp: number
  maxHp: number
  boss?: boolean
  wave?: number
}

export interface EngineOptions {
  canvas: HTMLCanvasElement
  worldId: WorldId
  avatar: AvatarLoadout
  petStage: number
  petSleeping: boolean
  collectedCoins: string[]
  eraId?: string
  planetId?: string
  rocketPower?: number
  onCoin: (id: string) => void
  onJump?: () => void
  onLand?: () => void
  onSpawn?: (boss: boolean) => void
  onLearn?: (id: string) => void
  onMission?: (id: string) => void
  onPickup?: (kind: PowerKind | 'crate' | 'crown' | 'drone') => void
  onHurt?: () => void
  onTag?: () => void
  onSfx?: (name: 'punch' | 'laser' | 'coin' | 'powerup' | 'hit' | 'blast' | 'finisher') => void
  onFinisher?: (state: { active: boolean; callout: string }) => void
  onPortal?: (id: string) => void
}

export interface WorldPad {
  kind: 'jump' | 'speed'
  x: number
  z: number
  r: number
  y?: number
}

export interface MissionDef {
  id: string
  label: string
  x: number
  y: number
  z: number
}

export interface EngineApi {
  setCameraMode: (mode: CameraMode) => void
  setMove: (x: number, y: number) => void
  clearInput: () => void
  setInputLocked: (locked: boolean) => void
  look: (dx: number, dy: number) => void
  jump: () => void
  getNearbyTarget: () => WorldTarget | null
  playHit: (fx: HitFx) => void
  strike: () => StrikeResult
  celebrateKo: () => void
  playFinisher: (kind: 'punch' | 'beam') => void
  skipFinisher: () => void
  playEmote: (id: EmoteId) => void
  respawn: () => void
  getLocalPose: () => LocalPose
  setRemotes: (remotes: RemoteAvatarState[]) => void
  setPetSleeping: (sleeping: boolean) => void
  setPetStage: (stage: number) => void
  setCombatPaused: (paused: boolean) => void
  setCombatHud: (hud: CombatHud | null) => void
  spawnChallenger: (hud: CombatHud) => void
  setMission: (mission: MissionDef | null) => void
  hideFighter: () => void
  dropLoot: () => void
  dash: () => void
  getObjective: () => { x: number; z: number; label: string }
  resize: () => void
  dispose: () => void
}
