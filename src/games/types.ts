import type { ComponentType } from 'react'
import type { AvatarLoadout, HistorySave, QuestEvent, RivalsSave, RocketSave, ScienceSave, SecretWorld, SfxName, StatKey } from '../types'

export type GameStatus = 'playable' | 'coming-soon'

export interface GamePlayContext {
  coins: number
  addCoins: (amount: number) => void
  avatar: AvatarLoadout
  soundEnabled: boolean
  playSfx: (name: SfxName) => void
  onExitToHub: () => void
  onVisitShop: () => void
  recordStat: (key: StatKey, amount?: number) => void
  petStage: number
  petName: string
  petSleeping: boolean
  reportQuest: (event: QuestEvent, amount?: number) => void
  history: HistorySave
  updateHistory: (updater: (prev: HistorySave) => HistorySave) => void
  rocket: RocketSave
  updateRocket: (updater: (prev: RocketSave) => RocketSave) => void
  rivals: RivalsSave
  updateRivals: (updater: (prev: RivalsSave) => RivalsSave) => void
  science: ScienceSave
  updateScience: (updater: (prev: ScienceSave) => ScienceSave) => void
  secrets: Record<SecretWorld, string[]>
  collectSecret: (world: SecretWorld, id: string) => boolean
  mathDays: number
  nextMathProblem: (
    grade: '3' | '4' | 'mix',
    topic: 'all' | 'muldiv' | 'addsub' | 'word',
    avoid?: string,
    snappy?: boolean,
  ) => { prompt: string; answer: string; choices: string[]; kind: 'integer' | 'fraction'; tip?: string }
  recordMathAnswer: (
    problem: { prompt: string; answer: string; choices: string[]; kind: 'integer' | 'fraction' },
    correct: boolean,
  ) => void
}

export interface GameDefinition {
  id: string
  title: string
  subject: string
  gradeLevel: string
  tagline: string
  status: GameStatus
  accentColor: string
  component?: ComponentType<{ ctx: GamePlayContext }>
}
