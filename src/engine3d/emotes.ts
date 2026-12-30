export type EmoteId = 'wave' | 'dance' | 'backflip' | 'flex' | 'spin'

export interface EmoteDef {
  id: EmoteId
  name: string
  icon: string
  caption: string
  duration: number
  free: boolean
}

export const EMOTES: EmoteDef[] = [
  { id: 'wave', name: 'Wave', icon: '👋', caption: 'Wave!', duration: 1.6, free: true },
  { id: 'dance', name: 'Victory Dance', icon: '💃', caption: 'Victory Dance!', duration: 2.4, free: true },
  { id: 'backflip', name: 'Backflip', icon: '🤸', caption: 'Backflip!', duration: 1.3, free: false },
  { id: 'flex', name: 'Power Flex', icon: '💪', caption: 'Power Flex!', duration: 1.8, free: false },
  { id: 'spin', name: 'Robot Spin', icon: '🤖', caption: 'Robot Spin!', duration: 1.8, free: false },
]

export function emoteById(id: string): EmoteDef | undefined {
  return EMOTES.find((emote) => emote.id === id)
}

export function emoteAction(id: string): string {
  return id ? `emote:${id}` : ''
}

export function emoteFromAction(action: string): EmoteId | null {
  if (!action.startsWith('emote:')) return null
  const id = action.slice(6)
  return emoteById(id)?.id ?? null
}
