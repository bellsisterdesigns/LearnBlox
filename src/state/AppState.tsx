import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { playSfx as emitSfx, unlockAudio } from '../audio'
import { generateProblem } from '../games/math-brawl/mathGenerator'
import { dayBand, mathDaysPlayed, takeDueReview, tickReview } from '../learn/mastery'
import { mathTip } from '../learn/adaptive'
import {
  applyEarn,
  applyQuestEvent,
  coinMultiplier,
  DAILY_QUESTS,
  localDateKey,
  petFromLifetime,
  SECRET_COIN_REWARD,
  streakRewardFor,
  syncCalendar,
} from '../progress'
import {
  loadProfileIndex,
  markPickerSeen,
  nextProfileId,
  persistProfileIndex,
  shouldShowPicker,
  type PlayerProfile,
} from '../profiles'
import { findItem } from '../shopCatalog'
import { DEFAULT_SAVE, loadSave, persistSave } from '../storage'
import type {
  AvatarLoadout,
  DailyQuestId,
  HistorySave,
  QuestEvent,
  RivalsSave,
  RocketSave,
  ScienceSave,
  SaveData,
  SecretWorld,
  ShopCategory,
  SfxName,
  StatKey,
} from '../types'

interface AppStateValue extends SaveData {
  pet: ReturnType<typeof petFromLifetime>
  setNickname: (nickname: string) => void
  addCoins: (amount: number) => void
  toggleSound: () => void
  playSfx: (name: SfxName) => void
  recordStat: (key: StatKey, amount?: number) => void
  buyOrEquip: (category: ShopCategory, id: string) => 'equipped' | 'bought' | 'broke'
  equip: (category: ShopCategory, id: string) => void
  reportQuest: (event: QuestEvent, amount?: number) => void
  claimQuest: (id: DailyQuestId) => boolean
  claimStreak: () => boolean
  updateHistory: (updater: (prev: HistorySave) => HistorySave) => void
  updateRocket: (updater: (prev: RocketSave) => RocketSave) => void
  updateRivals: (updater: (prev: RivalsSave) => RivalsSave) => void
  updateScience: (updater: (prev: ScienceSave) => ScienceSave) => void
  setPetSleeping: (sleeping: boolean) => void
  collectSecret: (world: SecretWorld, id: string) => boolean
  mathDays: number
  nextMathProblem: (grade: '3' | '4' | 'mix', topic: 'all' | 'muldiv' | 'addsub' | 'word', avoid?: string, snappy?: boolean) => {
    prompt: string
    answer: string
    choices: string[]
    kind: 'integer' | 'fraction'
    tip?: string
  }
  recordMathAnswer: (problem: { prompt: string; answer: string; choices: string[]; kind: 'integer' | 'fraction' }, correct: boolean) => void
  weekendMultiplier: number
  evolutionEvent: { stage: number; name: string; bonus: number } | null
  clearEvolutionEvent: () => void
  profiles: PlayerProfile[]
  activeProfileId: string
  pickerOpen: boolean
  openPicker: () => void
  closePicker: () => void
  switchProfile: (id: string) => void
  addProfile: (nickname: string, outfit: string) => void
}

const AppStateContext = createContext<AppStateValue | null>(null)

const CATEGORY_TO_AVATAR: Partial<Record<ShopCategory, keyof AvatarLoadout>> = {
  hats: 'hat',
  gloves: 'gloves',
  outfits: 'outfit',
  effects: 'effect',
  pets: 'pet',
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [profileIndex, setProfileIndex] = useState(() => loadProfileIndex())
  const profileIdRef = useRef(profileIndex.activeId)
  const [save, setSave] = useState<SaveData>(() => loadSave(profileIndex.activeId))
  const [pickerOpen, setPickerOpen] = useState(() => shouldShowPicker())
  const [evolutionEvent, setEvolutionEvent] = useState<{ stage: number; name: string; bonus: number } | null>(null)

  useEffect(() => {
    persistSave(save, profileIdRef.current)
    setProfileIndex((prev) => {
      const profiles = prev.profiles.map((profile) =>
        profile.id === profileIdRef.current
          ? { ...profile, nickname: save.nickname, outfit: save.avatar.outfit }
          : profile,
      )
      const next = { ...prev, profiles }
      persistProfileIndex(next)
      return next
    })
  }, [save])

  useEffect(() => {
    const tick = () => setSave((prev) => syncCalendar(prev))
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [])

  const playSfx = useCallback(
    (name: SfxName) => {
      emitSfx(name, save.soundEnabled)
    },
    [save.soundEnabled],
  )

  const setNickname = useCallback((nickname: string) => {
    const next = nickname.trim().slice(0, 16) || 'BloxKid'
    setSave((prev) => ({ ...prev, nickname: next }))
  }, [])

  const addCoins = useCallback((amount: number) => {
    if (amount === 0) return
    setSave((prev) => {
      if (amount < 0) {
        return { ...prev, coins: Math.max(0, prev.coins + amount) }
      }
      const earned = applyEarn(prev, amount)
      if (earned.evolution) setEvolutionEvent(earned.evolution)
      return earned.next
    })
  }, [])

  const toggleSound = useCallback(() => {
    unlockAudio()
    setSave((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
  }, [])

  const recordStat = useCallback((key: StatKey, amount = 1) => {
    setSave((prev) => {
      if (key === 'bestWave') {
        return { ...prev, stats: { ...prev.stats, bestWave: Math.max(prev.stats.bestWave, amount) } }
      }
      return { ...prev, stats: { ...prev.stats, [key]: prev.stats[key] + amount } }
    })
  }, [])

  const reportQuest = useCallback((event: QuestEvent, amount = 1) => {
    setSave((prev) => {
      const synced = syncCalendar(prev)
      return { ...synced, daily: applyQuestEvent(synced.daily, event, amount) }
    })
  }, [])

  const claimQuest = useCallback((id: DailyQuestId) => {
    let claimed = false
    setSave((prev) => {
      const synced = syncCalendar(prev)
      const quest = DAILY_QUESTS.find((item) => item.id === id)
      const progress = synced.daily.quests[id]
      if (!quest || progress.claimed || progress.progress < quest.goal) return synced
      claimed = true
      const earned = applyEarn(synced, quest.reward)
      if (earned.evolution) setEvolutionEvent(earned.evolution)
      return {
        ...earned.next,
        daily: {
          ...synced.daily,
          quests: { ...synced.daily.quests, [id]: { ...progress, claimed: true } },
        },
      }
    })
    return claimed
  }, [])

  const claimStreak = useCallback(() => {
    let claimed = false
    setSave((prev) => {
      const synced = syncCalendar(prev)
      const today = localDateKey()
      if (synced.streak.lastClaimDate === today) return synced
      claimed = true
      const earned = applyEarn(synced, streakRewardFor(synced.streak.count))
      if (earned.evolution) setEvolutionEvent(earned.evolution)
      return {
        ...earned.next,
        streak: { ...synced.streak, lastClaimDate: today },
      }
    })
    return claimed
  }, [])

  const updateHistory = useCallback((updater: (prev: HistorySave) => HistorySave) => {
    setSave((prev) => ({ ...prev, history: updater(prev.history) }))
  }, [])

  const updateRocket = useCallback((updater: (prev: RocketSave) => RocketSave) => {
    setSave((prev) => ({ ...prev, rocket: updater(prev.rocket) }))
  }, [])

  const updateRivals = useCallback((updater: (prev: RivalsSave) => RivalsSave) => {
    setSave((prev) => ({ ...prev, rivals: updater(prev.rivals) }))
  }, [])

  const updateScience = useCallback((updater: (prev: ScienceSave) => ScienceSave) => {
    setSave((prev) => ({ ...prev, science: updater(prev.science) }))
  }, [])

  const setPetSleeping = useCallback((sleeping: boolean) => {
    setSave((prev) => ({ ...prev, petSleeping: sleeping }))
  }, [])

  const collectSecret = useCallback((world: SecretWorld, id: string) => {
    let collected = false
    setSave((prev) => {
      const synced = syncCalendar(prev)
      if (synced.secrets[world].includes(id)) return synced
      if (!['coin-1', 'coin-2', 'coin-3'].includes(id)) return synced
      collected = true
      const earned = applyEarn(synced, SECRET_COIN_REWARD)
      if (earned.evolution) setEvolutionEvent(earned.evolution)
      return {
        ...earned.next,
        secrets: { ...synced.secrets, [world]: [...synced.secrets[world], id] },
      }
    })
    return collected
  }, [])

  const clearEvolutionEvent = useCallback(() => setEvolutionEvent(null), [])

  const equip = useCallback((category: ShopCategory, id: string) => {
    const slot = CATEGORY_TO_AVATAR[category]
    if (!slot) return
    setSave((prev) => {
      if (!prev.unlocked[category].includes(id)) return prev
      return { ...prev, avatar: { ...prev.avatar, [slot]: id } }
    })
  }, [])

  const buyOrEquip = useCallback(
    (category: ShopCategory, id: string): 'equipped' | 'bought' | 'broke' => {
      const item = findItem(id)
      if (!item) return 'broke'
      let result: 'equipped' | 'bought' | 'broke' = 'broke'
      setSave((prev) => {
        const owned = prev.unlocked[category].includes(id)
        const slot = CATEGORY_TO_AVATAR[category]
        if (owned) {
          result = 'equipped'
          if (!slot) return prev
          return { ...prev, avatar: { ...prev.avatar, [slot]: id } }
        }
        if (prev.coins < item.price) {
          result = 'broke'
          return prev
        }
        result = 'bought'
        return {
          ...prev,
          coins: prev.coins - item.price,
          unlocked: { ...prev.unlocked, [category]: [...prev.unlocked[category], id] },
          avatar: slot ? { ...prev.avatar, [slot]: id } : prev.avatar,
        }
      })
      return result
    },
    [],
  )

  const openPicker = useCallback(() => setPickerOpen(true), [])
  const closePicker = useCallback(() => {
    markPickerSeen()
    setPickerOpen(false)
  }, [])

  const switchProfile = useCallback(
    (id: string) => {
      persistSave(save, profileIdRef.current)
      profileIdRef.current = id
      setProfileIndex((prev) => {
        const next = { ...prev, activeId: id }
        persistProfileIndex(next)
        return next
      })
      setSave(loadSave(id))
      setEvolutionEvent(null)
    },
    [save],
  )

  const addProfile = useCallback(
    (nickname: string, outfit: string) => {
      persistSave(save, profileIdRef.current)
      const id = nextProfileId(profileIndex.profiles)
      const nick = nickname.trim().slice(0, 16) || 'BloxKid'
      const nextSave = syncCalendar(structuredClone(DEFAULT_SAVE))
      nextSave.nickname = nick
      nextSave.avatar.outfit = outfit
      nextSave.unlocked.outfits = Array.from(new Set(['classic-blue', outfit]))
      persistSave(nextSave, id)
      const profile = { id, nickname: nick, outfit }
      profileIdRef.current = id
      setProfileIndex((prev) => {
        const next = { activeId: id, profiles: [...prev.profiles, profile] }
        persistProfileIndex(next)
        return next
      })
      setSave(nextSave)
      setEvolutionEvent(null)
      markPickerSeen()
    },
    [profileIndex.profiles, save],
  )

  const pet = useMemo(() => petFromLifetime(save.stats.totalCoinsEarned), [save.stats.totalCoinsEarned])
  const mathDays = mathDaysPlayed(save.mathMastery)

  const nextMathProblem = useCallback(
    (grade: '3' | '4' | 'mix', topic: 'all' | 'muldiv' | 'addsub' | 'word', avoid?: string, snappy = false) => {
      const due = takeDueReview(save.mathMastery.review)
      if (due.fact) {
        setSave((prev) => ({ ...prev, mathMastery: { ...prev.mathMastery, review: due.rest } }))
        return {
          prompt: due.fact.prompt,
          answer: due.fact.answer,
          choices: due.fact.choices,
          kind: due.fact.kind,
          tip: mathTip(due.fact.prompt, due.fact.answer),
        }
      }
      const mastered = Object.entries(save.mathMastery.hits).filter(([, hits]) => hits >= 2)
      if (mastered.length && Math.random() < 0.22) {
        const [prompt] = mastered[Math.floor(Math.random() * mastered.length)]
        const generated = generateProblem(grade, topic, avoid, dayBand(mathDays), snappy)
        if (generated.prompt !== prompt) {
          // Keep repetition light: still generate a fresh nearby fact most of the time.
        }
      }
      return generateProblem(grade, topic, avoid, dayBand(mathDays), snappy)
    },
    [mathDays, save.mathMastery.hits, save.mathMastery.review],
  )

  const recordMathAnswer = useCallback(
    (problem: { prompt: string; answer: string; choices: string[]; kind: 'integer' | 'fraction' }, correct: boolean) => {
      setSave((prev) => {
        const review = tickReview(prev.mathMastery.review)
        const hits = { ...prev.mathMastery.hits }
        if (correct) hits[problem.prompt] = (hits[problem.prompt] ?? 0) + 1
        else if (!review.some((fact) => fact.prompt === problem.prompt)) {
          review.push({ ...problem, due: 3 })
        }
        return { ...prev, mathMastery: { ...prev.mathMastery, review, hits } }
      })
    },
    [],
  )

  const value = useMemo<AppStateValue>(
    () => ({
      ...save,
      pet,
      setNickname,
      addCoins,
      toggleSound,
      playSfx,
      recordStat,
      buyOrEquip,
      equip,
      reportQuest,
      claimQuest,
      claimStreak,
      updateHistory,
      updateRocket,
      updateRivals,
      updateScience,
      setPetSleeping,
      collectSecret,
      mathDays,
      nextMathProblem,
      recordMathAnswer,
      weekendMultiplier: coinMultiplier(),
      evolutionEvent,
      clearEvolutionEvent,
      profiles: profileIndex.profiles,
      activeProfileId: profileIndex.activeId,
      pickerOpen,
      openPicker,
      closePicker,
      switchProfile,
      addProfile,
    }),
    [
      save,
      pet,
      setNickname,
      addCoins,
      toggleSound,
      playSfx,
      recordStat,
      buyOrEquip,
      equip,
      reportQuest,
      claimQuest,
      claimStreak,
      updateHistory,
      updateRocket,
      updateRivals,
      updateScience,
      setPetSleeping,
      collectSecret,
      mathDays,
      nextMathProblem,
      recordMathAnswer,
      evolutionEvent,
      clearEvolutionEvent,
      profileIndex,
      pickerOpen,
      openPicker,
      closePicker,
      switchProfile,
      addProfile,
    ],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext)
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider')
  return ctx
}
