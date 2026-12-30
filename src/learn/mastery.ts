import { localDateKey } from '../progress'
import type { MathMastery, MathReviewFact } from '../types'

export function emptyMastery(today = localDateKey()): MathMastery {
  return { days: [today], review: [], hits: {} }
}

export function markMathDay(mastery: MathMastery | undefined, today = localDateKey()): MathMastery {
  const current = mastery ?? emptyMastery(today)
  if (current.days.includes(today)) return current
  return { ...current, days: [...current.days, today] }
}

export function mathDaysPlayed(mastery: MathMastery | undefined): number {
  return Math.max(1, mastery?.days.length ?? 1)
}

export function dayBand(days: number): 1 | 2 | 3 | 4 {
  if (days <= 3) return 1
  if (days <= 10) return 2
  if (days <= 25) return 3
  return 4
}

export function tickReview(review: MathReviewFact[]): MathReviewFact[] {
  return review.map((fact) => ({ ...fact, due: fact.due - 1 }))
}

export function takeDueReview(review: MathReviewFact[]): { fact: MathReviewFact | null; rest: MathReviewFact[] } {
  const index = review.findIndex((fact) => fact.due <= 0)
  if (index < 0) return { fact: null, rest: review }
  const fact = review[index]
  return { fact, rest: review.filter((_, i) => i !== index) }
}
