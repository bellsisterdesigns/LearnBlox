import { Peer, type DataConnection } from 'peerjs'
import type { AvatarLoadout } from '../types'
import type { PlayerPose, RoomMessage, RoomPeer, RoomWorld } from './types'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MAX_PLAYERS = 4

export interface RoomSnapshot {
  role: 'idle' | 'host' | 'guest'
  code: string | null
  status: 'idle' | 'connecting' | 'live' | 'error'
  error: string | null
  peers: RoomPeer[]
  remotes: PlayerPose[]
  hostWorld: RoomWorld
  hostName: string
  selfId: string
}

type Listener = (snap: RoomSnapshot) => void

function makeCode(): string {
  let code = ''
  for (let i = 0; i < 4; i++) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  return code
}

function roomPeerId(code: string): string {
  return `learnblox-room-${code}`
}

function emptyPose(partial: Partial<PlayerPose> & Pick<PlayerPose, 'id' | 'nickname' | 'avatar'>): PlayerPose {
  return {
    worldId: 'hub',
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    walking: false,
    jumping: false,
    action: '',
    score: 0,
    ...partial,
  }
}

class RoomSession {
  private peer: Peer | null = null
  private connections = new Map<string, DataConnection>()
  private listeners = new Set<Listener>()
  private poses = new Map<string, PlayerPose>()
  private local: PlayerPose
  private snap: RoomSnapshot = {
    role: 'idle',
    code: null,
    status: 'idle',
    error: null,
    peers: [],
    remotes: [],
    hostWorld: 'hub',
    hostName: '',
    selfId: '',
  }

  constructor() {
    this.local = emptyPose({
      id: `local-${Math.random().toString(36).slice(2, 8)}`,
      nickname: 'BloxKid',
      avatar: { hat: 'cap', gloves: 'classic', outfit: 'classic-blue', effect: 'classic-pow', pet: 'companion' },
    })
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener)
    listener(this.snap)
    return () => this.listeners.delete(listener)
  }

  getSnapshot(): RoomSnapshot {
    return this.snap
  }

  setIdentity(nickname: string, avatar: AvatarLoadout, score: number) {
    this.local = { ...this.local, nickname, avatar, score }
  }

  setLocalWorld(worldId: RoomWorld) {
    this.local = { ...this.local, worldId }
    if (this.snap.role === 'host') {
      this.snap = { ...this.snap, hostWorld: worldId, hostName: this.local.nickname }
      this.broadcastRoster()
    }
    this.publishLocal()
    this.emit()
  }

  setLocalPose(pose: Pick<PlayerPose, 'x' | 'y' | 'z' | 'yaw' | 'walking' | 'jumping' | 'action' | 'worldId' | 'score'>) {
    this.local = { ...this.local, ...pose }
  }

  publishLocal() {
    if (this.snap.status !== 'live') return
    this.sendAll({ t: 'state', player: this.local })
  }

  async host(): Promise<void> {
    if (!navigator.onLine) {
      this.fail('Connect to Wi-Fi to use Room Codes')
      return
    }
    this.leave()
    this.patch({ role: 'host', status: 'connecting', error: null })
    for (let attempt = 0; attempt < 6; attempt++) {
      const code = makeCode()
      try {
        await this.openPeer(roomPeerId(code), true)
        this.local = { ...this.local, id: this.peer?.id ?? this.local.id }
        this.patch({
          role: 'host',
          code,
          status: 'live',
          selfId: this.local.id,
          hostWorld: this.local.worldId,
          hostName: this.local.nickname,
          error: null,
        })
        this.refreshPeers()
        return
      } catch (error) {
        this.destroyPeer()
        const message = error instanceof Error ? error.message : String(error)
        if (!/unavailable|taken|exists/i.test(message) && attempt === 5) {
          this.fail(this.friendlyError(message))
          return
        }
      }
    }
    this.fail('Could not host a room. Try again.')
  }

  async join(rawCode: string): Promise<void> {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (code.length !== 4) {
      this.fail('Enter a 4-letter room code')
      return
    }
    if (!navigator.onLine) {
      this.fail('Connect to Wi-Fi to use Room Codes')
      return
    }
    this.leave()
    this.patch({ role: 'guest', code, status: 'connecting', error: null })
    try {
      await this.openPeer(undefined, false)
      this.local = { ...this.local, id: this.peer?.id ?? this.local.id }
      const conn = this.peer!.connect(roomPeerId(code), { reliable: true, serialization: 'json' })
      await this.waitForOpen(conn)
      this.bindConnection(conn)
      conn.send({ t: 'hello', player: this.local } satisfies RoomMessage)
      this.patch({
        role: 'guest',
        code,
        status: 'live',
        selfId: this.local.id,
        error: null,
      })
    } catch (error) {
      this.destroyPeer()
      const message = error instanceof Error ? error.message : String(error)
      this.fail(this.friendlyError(message))
    }
  }

  leave() {
    if (this.snap.status === 'live') {
      this.sendAll({ t: 'leave', id: this.local.id })
    }
    this.destroyPeer()
    this.connections.clear()
    this.poses.clear()
    this.patch({
      role: 'idle',
      code: null,
      status: 'idle',
      error: null,
      peers: [],
      remotes: [],
      hostWorld: 'hub',
      hostName: '',
      selfId: '',
    })
  }

  private async openPeer(id: string | undefined, host: boolean): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const peer = id ? new Peer(id, { debug: 0 }) : new Peer({ debug: 0 })
      this.peer = peer
      const timer = window.setTimeout(() => reject(new Error('Room server timed out')), 12000)
      peer.on('open', () => {
        window.clearTimeout(timer)
        resolve()
      })
      peer.on('error', (err) => {
        window.clearTimeout(timer)
        reject(err)
      })
      if (host) {
        peer.on('connection', (conn) => this.onIncoming(conn))
      }
    })
  }

  private onIncoming(conn: DataConnection) {
    if (this.connections.size >= MAX_PLAYERS - 1) {
      conn.close()
      return
    }
    this.bindConnection(conn)
    conn.on('open', () => {
      conn.send({ t: 'hello', player: this.local } satisfies RoomMessage)
      this.broadcastRoster()
    })
  }

  private bindConnection(conn: DataConnection) {
    this.connections.set(conn.peer, conn)
    conn.on('data', (data) => this.onData(conn, data as RoomMessage))
    conn.on('close', () => {
      this.connections.delete(conn.peer)
      for (const [id, pose] of this.poses) {
        if (pose.id === conn.peer || id === conn.peer) this.poses.delete(id)
      }
      this.refreshPeers()
      if (this.snap.role === 'host') this.broadcastRoster()
      if (this.snap.role === 'guest' && this.connections.size === 0) {
        this.fail('Host left the room')
      }
    })
    conn.on('error', () => {
      this.connections.delete(conn.peer)
      this.refreshPeers()
    })
  }

  private onData(conn: DataConnection, message: RoomMessage) {
    if (!message || typeof message !== 'object' || !('t' in message)) return
    if (message.t === 'hello' || message.t === 'state') {
      this.poses.set(message.player.id, message.player)
      if (this.snap.role === 'host') {
        this.relay(conn.peer, message)
        this.broadcastRoster()
      }
      if (this.snap.role === 'guest' && message.player.id !== this.local.id) {
        this.patch({
          hostWorld: message.t === 'hello' || message.player.worldId ? this.snap.hostWorld : this.snap.hostWorld,
        })
      }
      this.refreshPeers()
      return
    }
    if (message.t === 'roster') {
      this.patch({
        peers: message.players,
        hostWorld: message.hostWorld,
        hostName: message.hostName,
      })
      return
    }
    if (message.t === 'leave') {
      this.poses.delete(message.id)
      this.refreshPeers()
      if (this.snap.role === 'host') {
        this.relay(conn.peer, message)
        this.broadcastRoster()
      }
    }
  }

  private relay(fromPeer: string, message: RoomMessage) {
    for (const [id, conn] of this.connections) {
      if (id !== fromPeer && conn.open) conn.send(message)
    }
  }

  private sendAll(message: RoomMessage) {
    for (const conn of this.connections.values()) {
      if (conn.open) conn.send(message)
    }
  }

  private broadcastRoster() {
    if (this.snap.role !== 'host') return
    const players: RoomPeer[] = [
      {
        id: this.local.id,
        nickname: this.local.nickname,
        avatar: this.local.avatar,
        worldId: this.local.worldId,
        score: this.local.score,
        isHost: true,
      },
      ...[...this.poses.values()].map((pose) => ({
        id: pose.id,
        nickname: pose.nickname,
        avatar: pose.avatar,
        worldId: pose.worldId,
        score: pose.score,
        isHost: false,
      })),
    ]
    this.patch({ peers: players, hostWorld: this.local.worldId, hostName: this.local.nickname })
    this.sendAll({
      t: 'roster',
      players,
      hostWorld: this.local.worldId,
      hostName: this.local.nickname,
    })
  }

  private refreshPeers() {
    const remotes = [...this.poses.values()].filter((pose) => pose.id !== this.local.id)
    if (this.snap.role === 'guest') {
      const host = remotes.find((pose) => pose.worldId) ?? remotes[0]
      this.patch({
        remotes,
        hostWorld: host?.worldId ?? this.snap.hostWorld,
        hostName: host?.nickname ?? this.snap.hostName,
        peers:
          this.snap.peers.length > 0
            ? this.snap.peers.map((peer) => {
                const live = remotes.find((item) => item.id === peer.id)
                return live
                  ? { ...peer, worldId: live.worldId, score: live.score, nickname: live.nickname, avatar: live.avatar }
                  : peer
              })
            : remotes.map((pose) => ({
                id: pose.id,
                nickname: pose.nickname,
                avatar: pose.avatar,
                worldId: pose.worldId,
                score: pose.score,
                isHost: true,
              })),
      })
      return
    }
    this.patch({ remotes })
    if (this.snap.role === 'host') this.broadcastRoster()
  }

  private waitForOpen(conn: DataConnection): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('Could not reach that room')), 12000)
      conn.on('open', () => {
        window.clearTimeout(timer)
        resolve()
      })
      conn.on('error', (err) => {
        window.clearTimeout(timer)
        reject(err)
      })
    })
  }

  private destroyPeer() {
    for (const conn of this.connections.values()) conn.close()
    this.peer?.destroy()
    this.peer = null
  }

  private friendlyError(message: string): string {
    if (!navigator.onLine) return 'Connect to Wi-Fi to use Room Codes'
    if (/peer-unavailable|Could not connect|not found/i.test(message)) return 'No room found for that code'
    if (/network|socket|server|Lost connection/i.test(message)) return 'Connect to Wi-Fi to use Room Codes'
    return 'Could not join that room. Check the code and Wi-Fi.'
  }

  private fail(error: string) {
    this.destroyPeer()
    this.connections.clear()
    this.poses.clear()
    this.patch({
      role: 'idle',
      status: 'error',
      error,
      peers: [],
      remotes: [],
      code: this.snap.code,
    })
  }

  private patch(partial: Partial<RoomSnapshot>) {
    this.snap = { ...this.snap, ...partial }
    this.emit()
  }

  private emit() {
    for (const listener of this.listeners) listener(this.snap)
  }
}

export const roomSession = new RoomSession()
