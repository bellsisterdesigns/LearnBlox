export type SfxName =
  | 'punch'
  | 'superPunch'
  | 'coin'
  | 'ko'
  | 'fanfare'
  | 'wrong'
  | 'click'
  | 'buy'
  | 'charge'
  | 'claim'
  | 'powerup'
  | 'evolve'
  | 'emote'
  | 'respawn'
  | 'jump'
  | 'land'
  | 'laser'
  | 'mine'
  | 'portal'
  | 'blast'
  | 'hit'
  | 'spawn'
  | 'boss'
  | 'finisher'

export type ShopCategory = 'hats' | 'gloves' | 'outfits' | 'effects' | 'emotes' | 'pets'
export type ShopRarity = 'legendary' | 'mythic'

export interface AvatarLoadout {
  hat: string
  gloves: string
  outfit: string
  effect: string
  pet: string
}

export interface UnlockedGear {
  hats: string[]
  gloves: string[]
  outfits: string[]
  effects: string[]
  emotes: string[]
  pets: string[]
}

export interface PlayerStats {
  punches: number
  superPunches: number
  correct: number
  wrong: number
  bestWave: number
  gamesPlayed: number
  totalCoinsEarned: number
  bossesDefeated: number
}

export type StatKey = keyof PlayerStats

export type DailyQuestId = 'punches' | 'combo5' | 'kos'
export type QuestEvent = 'punch' | 'combo' | 'ko' | 'boss'

export interface QuestProgress {
  progress: number
  claimed: boolean
}

export interface DailyState {
  date: string
  quests: Record<DailyQuestId, QuestProgress>
}

export interface StreakState {
  count: number
  lastVisitDate: string
  lastClaimDate: string
}

export interface HistorySave {
  unlockedEras: string[]
  relics: string[]
  currentEra: string
  detective: Record<string, { clues: number; solved: boolean }>
  badges: string[]
  prestige: number
}

export interface RocketSave {
  fuelCells: number
  fuelGauge: number
  parts: {
    thrusters: number
    fuel: number
    hull: number
    scanner: number
  }
  visitedPlanets: string[]
  badges: string[]
  currentPlanet: string
  sector: number
}

export type SecretWorld = 'math' | 'history' | 'rocket' | 'rivals' | 'science'

export interface SecretState {
  date: string
  math: string[]
  history: string[]
  rocket: string[]
  rivals: string[]
  science: string[]
}

export interface RivalsSave {
  rankPoints: number
  wins: number
  tdBestWave: number
  winStreak: number
}

export interface ScienceSave {
  gauntlet: number
  mastery: Record<string, number>
}

export interface MathReviewFact {
  prompt: string
  answer: string
  choices: string[]
  kind: 'integer' | 'fraction'
  due: number
}

export interface MathMastery {
  days: string[]
  review: MathReviewFact[]
  hits: Record<string, number>
}

export interface SaveData {
  nickname: string
  coins: number
  soundEnabled: boolean
  avatar: AvatarLoadout
  unlocked: UnlockedGear
  stats: PlayerStats
  daily: DailyState
  streak: StreakState
  history: HistorySave
  rocket: RocketSave
  rivals: RivalsSave
  science: ScienceSave
  petSleeping: boolean
  petRewardedStage: number
  secrets: SecretState
  mathMastery: MathMastery
}

export interface ShopItem {
  id: string
  name: string
  category: ShopCategory
  price: number
  blurb: string
  color?: string
  vault?: boolean
  rarity?: ShopRarity
  week?: 0 | 1 | 2 | 3
}
