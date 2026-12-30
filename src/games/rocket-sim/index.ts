import type { GameDefinition } from '../types'
import { RocketSim } from './RocketSim'

export const rocketSim: GameDefinition = {
  id: 'rocket-sim',
  title: 'Solar System Rocket Sim',
  subject: 'Science',
  gradeLevel: '3rd & 4th Grade',
  tagline: 'Upgrade a blocky rocket, mine planet crystals, and explore all 8 planets.',
  status: 'coming-soon',
  accentColor: '#5c6bc0',
  component: RocketSim,
}
