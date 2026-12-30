import type { GameDefinition } from '../types'
import { ScienceBattlegrounds } from './ScienceBattlegrounds'

export const scienceBattlegrounds: GameDefinition = {
  id: 'science-battlegrounds',
  title: 'Science Battlegrounds',
  subject: 'Science',
  gradeLevel: '3rd & 4th Grade',
  tagline: 'Pick a science fighter and unleash cinematic energy clashes!',
  status: 'coming-soon',
  accentColor: '#ff7043',
  component: ScienceBattlegrounds,
}
