export type MoveKind = 'strike' | 'special' | 'block' | 'ultimate'

export interface FighterDef {
  id: string
  name: string
  topic: 'physics' | 'chemistry' | 'biology'
  color: string
  moves: Record<MoveKind, string>
}

export const FIGHTERS: FighterDef[] = [
  {
    id: 'volt',
    name: 'Volt Striker',
    topic: 'physics',
    color: '#40c4ff',
    moves: {
      strike: 'Kinetic Dash',
      special: 'Gravity Slam',
      block: 'Forcefield',
      ultimate: 'SUPERNOVA SHOCKWAVE!',
    },
  },
  {
    id: 'chemi',
    name: 'Chemi-Blaze',
    topic: 'chemistry',
    color: '#ff7043',
    moves: {
      strike: 'Fizz Punch',
      special: 'Reaction Burst',
      block: 'Crystal Guard',
      ultimate: 'ELEMENTAL VOLCANO!',
    },
  },
  {
    id: 'bio',
    name: 'Bio-Titan',
    topic: 'biology',
    color: '#66bb6a',
    moves: {
      strike: 'Vine Strike',
      special: 'Dino Quake',
      block: 'Cell Shield',
      ultimate: 'APEX TITAN CRUSH!',
    },
  },
]
