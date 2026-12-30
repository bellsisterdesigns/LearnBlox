export const RIVAL_RANKS = [
  { name: 'Bronze', min: 0 },
  { name: 'Silver', min: 3 },
  { name: 'Gold', min: 8 },
  { name: 'Diamond', min: 15 },
  { name: 'Rival Champion', min: 25 },
  { name: 'Mythic', min: 40 },
] as const

export function rankFor(points: number) {
  let current: (typeof RIVAL_RANKS)[number] = RIVAL_RANKS[0]
  for (const rank of RIVAL_RANKS) {
    if (points >= rank.min) current = rank
  }
  return current
}

export const RIVAL_BOTS = ['CyberBot', 'NeonAce', 'VoltKing'] as const
