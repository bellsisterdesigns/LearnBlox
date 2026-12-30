export type EnemyKind = 'slime' | 'goblin' | 'skeleton' | 'golem' | 'boss'

export interface EnemyDef {
  kind: EnemyKind
  name: string
  maxHp: number
  accent: string
}

const CYCLE: EnemyKind[] = ['slime', 'goblin', 'skeleton', 'golem']

const NAMES: Record<EnemyKind, string> = {
  slime: 'Slime Block',
  goblin: 'Goblin Noob',
  skeleton: 'Brick Skeleton',
  golem: 'Magma Golem',
  boss: 'Boss Mech',
}

const ACCENTS: Record<EnemyKind, string> = {
  slime: '#66bb6a',
  goblin: '#8d6e63',
  skeleton: '#b0bec5',
  golem: '#ff7043',
  boss: '#5c6bc0',
}

export function enemyForWave(wave: number): EnemyDef {
  const kind: EnemyKind = wave % 5 === 0 ? 'boss' : CYCLE[(wave - 1) % CYCLE.length]
  const tier = Math.floor((wave - 1) / 5)
  const maxHp = kind === 'boss' ? 8 + tier * 2 : 3 + Math.floor((wave - 1) / 3) + tier
  return {
    kind,
    name: NAMES[kind],
    maxHp,
    accent: ACCENTS[kind],
  }
}
