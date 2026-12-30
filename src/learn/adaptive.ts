export type DifficultyTier = 1 | 2 | 3 | 4 | 5

export interface AdaptiveState {
  tier: DifficultyTier
  correctStreak: number
  missStreak: number
}

export function createAdaptive(): AdaptiveState {
  return { tier: 1, correctStreak: 0, missStreak: 0 }
}

export function recordAdaptive(state: AdaptiveState, correct: boolean): AdaptiveState {
  if (correct) {
    const correctStreak = state.correctStreak + 1
    const tier = (correctStreak >= 3 && state.tier < 5 ? ((state.tier + 1) as DifficultyTier) : state.tier)
    return { tier, correctStreak: correctStreak >= 3 ? 0 : correctStreak, missStreak: 0 }
  }
  const missStreak = state.missStreak + 1
  const tier = missStreak >= 2 && state.tier > 1 ? ((state.tier - 1) as DifficultyTier) : state.tier
  return { tier, correctStreak: 0, missStreak: missStreak >= 2 ? 0 : missStreak }
}

export function mathTip(prompt: string, answer: string): string {
  const mul = prompt.match(/(\d+)\s*×\s*(\d+)/)
  if (mul) {
    const a = Number(mul[1])
    const b = Number(mul[2])
    const addends = Array.from({ length: Math.min(b, 6) }, () => String(a)).join(' + ')
    return `${a} × ${b} = ${a * b} (think ${addends}${b > 6 ? ' …' : ''})`
  }
  const add = prompt.match(/(\d+)\s*\+\s*(\d+)/)
  if (add) return `${add[1]} + ${add[2]} = ${answer} (count on from ${add[1]})`
  const sub = prompt.match(/(\d+)\s*[−-]\s*(\d+)/)
  if (sub) return `${sub[1]} − ${sub[2]} = ${answer} (count back from ${sub[1]})`
  const div = prompt.match(/(\d+)\s*÷\s*(\d+)/)
  if (div) return `${div[1]} ÷ ${div[2]} = ${answer} (${div[2]} groups make ${div[1]})`
  return `The answer is ${answer}. Try the next one!`
}

export function useAdaptiveState() {
  return createAdaptive()
}

export function pickByTier<T>(items: T[], tier: DifficultyTier): T {
  if (!items.length) throw new Error('No questions in bank')
  const start = Math.floor(((tier - 1) / 5) * items.length)
  const end = Math.max(start + 1, Math.floor((tier / 5) * items.length))
  const slice = items.slice(start, end)
  return slice[Math.floor(Math.random() * slice.length)] ?? items[0]
}
