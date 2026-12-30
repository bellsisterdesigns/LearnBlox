import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAppState } from '../state/AppState'
import { roomSession, type RoomSnapshot } from './room'
import type { PlayerPose, RoomWorld } from './types'

interface MultiplayerValue extends RoomSnapshot {
  pickerOpen: boolean
  openPicker: () => void
  closePicker: () => void
  hostRoom: () => Promise<void>
  joinRoom: (code: string) => Promise<void>
  leaveRoom: () => void
  setLocalWorld: (world: RoomWorld) => void
  publishPose: (pose: Pick<PlayerPose, 'x' | 'y' | 'z' | 'yaw' | 'walking' | 'jumping' | 'action' | 'worldId' | 'score'>) => void
}

const MultiplayerContext = createContext<MultiplayerValue | null>(null)

export function MultiplayerProvider({ children }: { children: ReactNode }) {
  const { nickname, avatar, coins } = useAppState()
  const [snap, setSnap] = useState<RoomSnapshot>(() => roomSession.getSnapshot())
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => roomSession.subscribe(setSnap), [])

  useEffect(() => {
    roomSession.setIdentity(nickname, avatar, coins)
  }, [nickname, avatar, coins])

  useEffect(() => {
    if (snap.status !== 'live') return
    const id = window.setInterval(() => roomSession.publishLocal(), 1000 / 15)
    return () => window.clearInterval(id)
  }, [snap.status])

  const value = useMemo<MultiplayerValue>(
    () => ({
      ...snap,
      pickerOpen,
      openPicker: () => setPickerOpen(true),
      closePicker: () => setPickerOpen(false),
      hostRoom: () => roomSession.host(),
      joinRoom: (code: string) => roomSession.join(code),
      leaveRoom: () => roomSession.leave(),
      setLocalWorld: (world) => roomSession.setLocalWorld(world),
      publishPose: (pose) => roomSession.setLocalPose(pose),
    }),
    [snap, pickerOpen],
  )

  return <MultiplayerContext.Provider value={value}>{children}</MultiplayerContext.Provider>
}

export function useMultiplayer(): MultiplayerValue {
  const ctx = useContext(MultiplayerContext)
  if (!ctx) throw new Error('useMultiplayer must be used within MultiplayerProvider')
  return ctx
}
