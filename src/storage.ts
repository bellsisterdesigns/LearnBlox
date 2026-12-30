import { loadProfileIndex, profileSaveKey } from './profiles'
import { emptyDaily, emptySecrets, emptyStreak, localDateKey, syncCalendar } from './progress'
import { emptyMastery } from './learn/mastery'
import type { DailyQuestId, HistorySave, RocketSave, SaveData } from './types'

export const SAVE_KEY = 'learnblox-save-v1'

export const DEFAULT_HISTORY: HistorySave = {
  unlockedEras: ['egypt'],
  relics: [],
  currentEra: 'egypt',
  detective: {},
  badges: [],
  prestige: 1,
}

export const DEFAULT_ROCKET: RocketSave = {
  fuelCells: 0,
  fuelGauge: 0,
  parts: { thrusters: 0, fuel: 0, hull: 0, scanner: 0 },
  visitedPlanets: [],
  badges: [],
  currentPlanet: 'launchpad',
  sector: 1,
}

export const DEFAULT_SAVE: SaveData = {
  nickname: 'BloxKid',
  coins: 0,
  soundEnabled: true,
  avatar: {
    hat: 'cap',
    gloves: 'classic',
    outfit: 'classic-blue',
    effect: 'classic-pow',
    pet: 'companion',
  },
  unlocked: {
    hats: ['cap'],
    gloves: ['classic'],
    outfits: ['classic-blue'],
    effects: ['classic-pow'],
    emotes: ['wave', 'dance'],
    pets: ['companion'],
  },
  stats: {
    punches: 0,
    superPunches: 0,
    correct: 0,
    wrong: 0,
    bestWave: 0,
    gamesPlayed: 0,
    totalCoinsEarned: 0,
    bossesDefeated: 0,
  },
  daily: emptyDaily(),
  streak: emptyStreak(),
  history: DEFAULT_HISTORY,
  rocket: DEFAULT_ROCKET,
  rivals: { rankPoints: 0, wins: 0, tdBestWave: 0, winStreak: 0 },
  science: { gauntlet: 1, mastery: {} },
  petSleeping: false,
  petRewardedStage: 1,
  secrets: emptySecrets(),
  mathMastery: emptyMastery(),
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function loadSave(profileId?: string): SaveData {
  try {
    const id = profileId ?? loadProfileIndex().activeId
    const raw = localStorage.getItem(profileSaveKey(id)) ?? localStorage.getItem(SAVE_KEY)
    if (!raw) return syncCalendar(structuredClone(DEFAULT_SAVE))
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return syncCalendar(structuredClone(DEFAULT_SAVE))

    const avatar = isRecord(parsed.avatar) ? parsed.avatar : {}
    const unlocked = isRecord(parsed.unlocked) ? parsed.unlocked : {}
    const stats = isRecord(parsed.stats) ? parsed.stats : {}
    const daily = isRecord(parsed.daily) ? parsed.daily : {}
    const streak = isRecord(parsed.streak) ? parsed.streak : {}
    const history = isRecord(parsed.history) ? parsed.history : {}
    const rocket = isRecord(parsed.rocket) ? parsed.rocket : {}
    const parts = isRecord(rocket.parts) ? rocket.parts : {}
    const quests = isRecord(daily.quests) ? daily.quests : {}
    const secrets = isRecord(parsed.secrets) ? parsed.secrets : {}
    const rivals = isRecord(parsed.rivals) ? parsed.rivals : {}

    const loaded: SaveData = {
      nickname:
        typeof parsed.nickname === 'string' && parsed.nickname.trim()
          ? parsed.nickname.trim().slice(0, 16)
          : DEFAULT_SAVE.nickname,
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0,
      soundEnabled: parsed.soundEnabled !== false,
      avatar: {
        hat: typeof avatar.hat === 'string' ? avatar.hat : DEFAULT_SAVE.avatar.hat,
        gloves: typeof avatar.gloves === 'string' ? avatar.gloves : DEFAULT_SAVE.avatar.gloves,
        outfit: typeof avatar.outfit === 'string' ? avatar.outfit : DEFAULT_SAVE.avatar.outfit,
        effect: typeof avatar.effect === 'string' ? avatar.effect : DEFAULT_SAVE.avatar.effect,
        pet: typeof avatar.pet === 'string' ? avatar.pet : DEFAULT_SAVE.avatar.pet,
      },
      unlocked: {
        hats: Array.isArray(unlocked.hats) ? uniqueIds(unlocked.hats, DEFAULT_SAVE.unlocked.hats) : [...DEFAULT_SAVE.unlocked.hats],
        gloves: Array.isArray(unlocked.gloves)
          ? uniqueIds(unlocked.gloves, DEFAULT_SAVE.unlocked.gloves)
          : [...DEFAULT_SAVE.unlocked.gloves],
        outfits: Array.isArray(unlocked.outfits)
          ? uniqueIds(unlocked.outfits, DEFAULT_SAVE.unlocked.outfits)
          : [...DEFAULT_SAVE.unlocked.outfits],
        effects: Array.isArray(unlocked.effects)
          ? uniqueIds(unlocked.effects, DEFAULT_SAVE.unlocked.effects)
          : [...DEFAULT_SAVE.unlocked.effects],
        emotes: Array.isArray(unlocked.emotes)
          ? uniqueIds(unlocked.emotes, DEFAULT_SAVE.unlocked.emotes)
          : [...DEFAULT_SAVE.unlocked.emotes],
        pets: Array.isArray(unlocked.pets)
          ? uniqueIds(unlocked.pets, DEFAULT_SAVE.unlocked.pets)
          : [...DEFAULT_SAVE.unlocked.pets],
      },
      stats: {
        punches: num(stats.punches),
        superPunches: num(stats.superPunches),
        correct: num(stats.correct),
        wrong: num(stats.wrong),
        bestWave: num(stats.bestWave),
        gamesPlayed: num(stats.gamesPlayed),
        totalCoinsEarned: num(stats.totalCoinsEarned),
        bossesDefeated: num(stats.bossesDefeated),
      },
      daily: {
        date: typeof daily.date === 'string' ? daily.date : localDateKey(),
        quests: {
          punches: questProgress(quests.punches),
          combo5: questProgress(quests.combo5),
          kos: questProgress(quests.kos),
        },
      },
      streak: {
        count: num(streak.count),
        lastVisitDate: typeof streak.lastVisitDate === 'string' ? streak.lastVisitDate : '',
        lastClaimDate: typeof streak.lastClaimDate === 'string' ? streak.lastClaimDate : '',
      },
      history: {
        unlockedEras: stringList(history.unlockedEras, DEFAULT_HISTORY.unlockedEras),
        relics: stringList(history.relics, []),
        currentEra: typeof history.currentEra === 'string' ? history.currentEra : 'egypt',
        detective: detectiveMap(history.detective),
        badges: stringList(history.badges, []),
        prestige: Math.max(1, num(history.prestige) || 1),
      },
      rocket: {
        fuelCells: num(rocket.fuelCells),
        fuelGauge: Math.min(100, num(rocket.fuelGauge)),
        parts: {
          thrusters: num(parts.thrusters),
          fuel: num(parts.fuel),
          hull: num(parts.hull),
          scanner: num(parts.scanner),
        },
        visitedPlanets: stringList(rocket.visitedPlanets, []),
        badges: stringList(rocket.badges, []),
        currentPlanet: typeof rocket.currentPlanet === 'string' ? rocket.currentPlanet : 'launchpad',
        sector: Math.max(1, num(rocket.sector) || 1),
      },
      petSleeping: parsed.petSleeping === true,
      petRewardedStage: Math.max(1, num(parsed.petRewardedStage) || 1),
      secrets: {
        date: typeof secrets.date === 'string' ? secrets.date : localDateKey(),
        math: stringList(secrets.math, []),
        history: stringList(secrets.history, []),
        rocket: stringList(secrets.rocket, []),
        rivals: stringList(secrets.rivals, []),
        science: stringList(secrets.science, []),
      },
      rivals: {
        rankPoints: num(rivals.rankPoints),
        wins: num(rivals.wins),
        tdBestWave: num(rivals.tdBestWave),
        winStreak: num(rivals.winStreak),
      },
      science: {
        gauntlet: Math.max(1, num((isRecord(parsed.science) ? parsed.science : {}).gauntlet) || 1),
        mastery: isRecord(parsed.science) && isRecord(parsed.science.mastery)
          ? Object.fromEntries(Object.entries(parsed.science.mastery).map(([key, value]) => [key, num(value)]))
          : {},
      },
      mathMastery: readMastery(parsed.mathMastery),
    }
    return syncCalendar(loaded)
  } catch {
    return syncCalendar(structuredClone(DEFAULT_SAVE))
  }
}

function readMastery(value: unknown) {
  if (!isRecord(value)) return emptyMastery()
  const days = Array.isArray(value.days) ? value.days.filter((day): day is string => typeof day === 'string') : []
  const review = Array.isArray(value.review)
    ? value.review.flatMap((item) => {
        if (!isRecord(item) || typeof item.prompt !== 'string' || typeof item.answer !== 'string') return []
        return [
          {
            prompt: item.prompt,
            answer: item.answer,
            choices: Array.isArray(item.choices) ? item.choices.filter((choice): choice is string => typeof choice === 'string') : [item.answer],
            kind: (item.kind === 'fraction' ? 'fraction' : 'integer') as 'integer' | 'fraction',
            due: Math.max(0, num(item.due)),
          },
        ]
      })
    : []
  const hits = isRecord(value.hits) ? Object.fromEntries(Object.entries(value.hits).map(([key, hit]) => [key, num(hit)])) : {}
  return { days: days.length ? days : emptyMastery().days, review, hits }
}

function questProgress(value: unknown) {
  if (!isRecord(value)) return { progress: 0, claimed: false }
  return { progress: num(value.progress), claimed: value.claimed === true }
}

function detectiveMap(value: unknown): HistorySave['detective'] {
  if (!isRecord(value)) return {}
  const next: HistorySave['detective'] = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry)) continue
    next[key] = { clues: Math.min(3, num(entry.clues)), solved: entry.solved === true }
  }
  return next
}

function stringList(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return [...fallback]
  const ids = value.filter((item): item is string => typeof item === 'string')
  return Array.from(new Set([...fallback, ...ids]))
}

function uniqueIds(value: unknown[], fallback: string[]): string[] {
  const ids = value.filter((item): item is string => typeof item === 'string')
  return Array.from(new Set([...fallback, ...ids]))
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

export function persistSave(save: SaveData, profileId?: string): void {
  const id = profileId ?? loadProfileIndex().activeId
  localStorage.setItem(profileSaveKey(id), JSON.stringify(save))
}

export type { DailyQuestId }
