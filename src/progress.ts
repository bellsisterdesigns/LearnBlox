import { markMathDay } from './learn/mastery'
import type { DailyQuestId, DailyState, QuestEvent, SaveData, StreakState } from './types'

export const DAILY_QUESTS: {
  id: DailyQuestId
  title: string
  goal: number
  reward: number
}[] = [
  { id: 'punches', title: 'Land 10 Math Punches', goal: 10, reward: 25 },
  { id: 'combo5', title: 'Reach a 5x Combo', goal: 5, reward: 30 },
  { id: 'kos', title: 'Defeat 3 Enemies / 1 Boss', goal: 3, reward: 40 },
]

export const STREAK_REWARDS = [15, 20, 30, 40, 55, 75, 150]

export const PET_STAGES = [
  { stage: 1, name: 'Mystery Block Egg', minCoins: 0 },
  { stage: 2, name: 'Blox Pup', minCoins: 80 },
  { stage: 3, name: 'Turbo Fox', minCoins: 200 },
  { stage: 4, name: 'Golden Blox Dragon', minCoins: 400 },
  { stage: 5, name: 'Galaxy Titan Pet', minCoins: 750 },
] as const

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function shiftDateKey(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() + days)
  return localDateKey(date)
}

export function emptyDaily(date = localDateKey()): DailyState {
  return {
    date,
    quests: {
      punches: { progress: 0, claimed: false },
      combo5: { progress: 0, claimed: false },
      kos: { progress: 0, claimed: false },
    },
  }
}

export function emptyStreak(): StreakState {
  return {
    count: 0,
    lastVisitDate: '',
    lastClaimDate: '',
  }
}

export function petFromLifetime(lifetimeCoins: number) {
  let current: (typeof PET_STAGES)[number] = PET_STAGES[0]
  for (const stage of PET_STAGES) {
    if (lifetimeCoins >= stage.minCoins) current = stage
  }
  const next = PET_STAGES.find((stage) => stage.stage === current.stage + 1)
  const start = current.minCoins
  const end = next?.minCoins ?? current.minCoins
  const span = Math.max(1, end - start)
  const progress = next ? Math.min(1, (lifetimeCoins - start) / span) : 1
  return {
    stage: current.stage,
    name: current.name,
    nextName: next?.name ?? null,
    progress,
    lifetimeCoins,
    nextAt: next?.minCoins ?? null,
  }
}

export function syncCalendar(save: SaveData, today = localDateKey()): SaveData {
  const daily = save.daily.date === today ? save.daily : emptyDaily(today)
  const secrets = save.secrets?.date === today ? save.secrets : emptySecrets(today)
  let streak = save.streak
  if (streak.lastVisitDate !== today) {
    const continued = streak.lastVisitDate === shiftDateKey(today, -1)
    streak = {
      ...streak,
      count: continued ? streak.count + 1 : 1,
      lastVisitDate: today,
    }
  }
  const mathMastery = markMathDay(save.mathMastery, today)
  if (daily === save.daily && streak === save.streak && secrets === save.secrets && mathMastery === save.mathMastery) return save
  return { ...save, daily, streak, secrets, mathMastery }
}

export function applyQuestEvent(daily: DailyState, event: QuestEvent, amount = 1): DailyState {
  const quests = { ...daily.quests }
  if (event === 'punch') {
    quests.punches = {
      ...quests.punches,
      progress: Math.min(10, quests.punches.progress + amount),
    }
  }
  if (event === 'combo') {
    quests.combo5 = {
      ...quests.combo5,
      progress: Math.max(quests.combo5.progress, Math.min(5, amount)),
    }
  }
  if (event === 'ko') {
    quests.kos = {
      ...quests.kos,
      progress: Math.min(3, quests.kos.progress + amount),
    }
  }
  if (event === 'boss') {
    quests.kos = { ...quests.kos, progress: 3 }
  }
  return { ...daily, quests }
}

export function streakRewardFor(count: number): number {
  const day = ((Math.max(1, count) - 1) % 7) + 1
  return STREAK_REWARDS[day - 1]
}

export function streakDayIndex(count: number): number {
  return ((Math.max(1, count) - 1) % 7) + 1
}

export const EVOLUTION_BONUS: Record<number, number> = {
  2: 40,
  3: 75,
  4: 120,
  5: 200,
}

export const SECRET_COIN_IDS = ['coin-1', 'coin-2', 'coin-3'] as const
export const SECRET_COIN_REWARD = 15
export const PERFECT_ROUND_REWARD = 30

export function isWeekend(date = new Date()): boolean {
  const day = date.getDay()
  return day === 0 || day === 6
}

export function daysUntilWeekend(date = new Date()): number {
  const day = date.getDay()
  if (day === 0 || day === 6) return 0
  return 6 - day
}

export function coinMultiplier(date = new Date()): number {
  return isWeekend(date) ? 2 : 1
}

export function emptySecrets(date = localDateKey()) {
  return { date, math: [] as string[], history: [] as string[], rocket: [] as string[], rivals: [] as string[], science: [] as string[] }
}

export function applyEarn(
  prev: SaveData,
  baseAmount: number,
): { next: SaveData; evolution: { stage: number; name: string; bonus: number } | null } {
  if (baseAmount <= 0) return { next: prev, evolution: null }
  const gained = baseAmount * coinMultiplier()
  let total = prev.stats.totalCoinsEarned + gained
  let coins = prev.coins + gained
  let rewarded = prev.petRewardedStage
  let evolution: { stage: number; name: string; bonus: number } | null = null
  let stage = petFromLifetime(total).stage
  while (stage > rewarded) {
    rewarded += 1
    const bonus = (EVOLUTION_BONUS[rewarded] ?? 0) * coinMultiplier()
    coins += bonus
    total += bonus
    evolution = { stage: rewarded, name: petFromLifetime(total).name, bonus }
    stage = petFromLifetime(total).stage
  }
  return {
    next: {
      ...prev,
      coins,
      petRewardedStage: rewarded,
      stats: { ...prev.stats, totalCoinsEarned: total },
    },
    evolution,
  }
}
