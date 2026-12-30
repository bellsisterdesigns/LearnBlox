export const PROFILES_KEY = 'learnblox-profiles-v1'
export const LEGACY_SAVE_KEY = 'learnblox-save-v1'
export const PICKER_SEEN_KEY = 'learnblox-picker-seen-v1'

export interface PlayerProfile {
  id: string
  nickname: string
  outfit: string
}

export interface ProfileIndex {
  activeId: string
  profiles: PlayerProfile[]
}

export function profileSaveKey(id: string): string {
  return `learnblox-save-v1:${id}`
}

export function loadProfileIndex(): ProfileIndex {
  try {
    const raw = localStorage.getItem(PROFILES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as ProfileIndex
      if (parsed?.activeId && Array.isArray(parsed.profiles) && parsed.profiles.length) {
        return parsed
      }
    }
  } catch {
    // Fall through to migration.
  }

  const id = 'profile-1'
  const legacy = localStorage.getItem(LEGACY_SAVE_KEY)
  if (legacy) localStorage.setItem(profileSaveKey(id), legacy)
  let nickname = 'BloxKid'
  let outfit = 'classic-blue'
  try {
    const parsed = legacy ? (JSON.parse(legacy) as { nickname?: string; avatar?: { outfit?: string } }) : null
    if (parsed?.nickname) nickname = parsed.nickname
    if (parsed?.avatar?.outfit) outfit = parsed.avatar.outfit
  } catch {
    // Keep defaults.
  }
  const index: ProfileIndex = { activeId: id, profiles: [{ id, nickname, outfit }] }
  localStorage.setItem(PROFILES_KEY, JSON.stringify(index))
  return index
}

export function persistProfileIndex(index: ProfileIndex): void {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(index))
}

export function shouldShowPicker(): boolean {
  return localStorage.getItem(PICKER_SEEN_KEY) !== '1'
}

export function markPickerSeen(): void {
  localStorage.setItem(PICKER_SEEN_KEY, '1')
}

export function nextProfileId(profiles: PlayerProfile[]): string {
  let n = profiles.length + 1
  while (profiles.some((profile) => profile.id === `profile-${n}`)) n += 1
  return `profile-${n}`
}
