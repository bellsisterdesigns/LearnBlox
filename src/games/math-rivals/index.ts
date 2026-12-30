import type { GameDefinition } from '../types'
import { MathRivals } from './MathRivals'

export const mathRivals: GameDefinition = {
  id: 'math-rivals',
  title: 'Math Rivals',
  subject: 'Math',
  gradeLevel: '3rd & 4th Grade',
  tagline: 'Neon laser-tag duels and tower defense. Tag shields, never hurt!',
  status: 'playable',
  accentColor: '#7c4dff',
  component: MathRivals,
}
