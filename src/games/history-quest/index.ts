import type { GameDefinition } from '../types'
import { HistoryQuest } from './HistoryQuest'

export const historyTimeQuest: GameDefinition = {
  id: 'history-quest',
  title: 'History Time Quest',
  subject: 'History',
  gradeLevel: '3rd & 4th Grade',
  tagline: 'Charge the time portal, collect relics, and crack detective cases.',
  status: 'coming-soon',
  accentColor: '#8d6e63',
  component: HistoryQuest,
}
