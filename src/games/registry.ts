import { historyTimeQuest } from './history-quest'
import { MathBrawl } from './math-brawl'
import { mathRivals } from './math-rivals'
import { readingDungeon } from './reading-dungeon'
import { rocketSim } from './rocket-sim'
import { scienceBattlegrounds } from './science-battlegrounds'
import type { GameDefinition } from './types'

export const mathBrawlArena: GameDefinition = {
  id: 'math-brawl',
  title: 'Math Brawl Arena',
  subject: 'Math',
  gradeLevel: '3rd & 4th Grade',
  tagline: 'Solve to punch! Combo into a Super Punch and KO blocky bosses.',
  status: 'playable',
  accentColor: '#00c853',
  component: MathBrawl,
}

export const GAME_REGISTRY: GameDefinition[] = [
  mathBrawlArena,
  mathRivals,
  historyTimeQuest,
  rocketSim,
  scienceBattlegrounds,
  readingDungeon,
]

export function getGame(id: string): GameDefinition | undefined {
  return GAME_REGISTRY.find((game) => game.id === id)
}
