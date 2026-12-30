import { useEffect, useRef, useState } from 'react'
import { startWorldMusic, stopWorldMusic } from '../audio'
import { useMultiplayer } from '../multiplayer/MultiplayerContext'
import { useAppState } from '../state/AppState'
import type { AvatarLoadout } from '../types'
import { createEngine } from './Engine'
import { EMOTES, emoteById, type EmoteId } from './emotes'
import type { CameraMode, CombatHud, EngineApi, HitFx, MissionDef, PowerKind, WorldId } from './types'
import './engine3d.css'

export interface SolveChoice {
  label: string
  correct?: boolean
}

export interface GameViewportProps {
  worldId: WorldId
  avatar: AvatarLoadout
  petStage: number
  petSleeping: boolean
  coins: number
  soundEnabled: boolean
  collectedCoins: string[]
  hudLeft: string
  actionLabel: string
  extraActions?: { id: string; label: string }[]
  eraId?: string
  planetId?: string
  rocketPower?: number
  solve: {
    prompt: string
    choices: string[]
    tip?: string | null
  } | null
  onExit: () => void
  onToggleSound: () => void
  onCollectCoin: (id: string) => void
  onAction: (targetId: string | null, extraId?: string) => void
  onSolve: (choice: string) => void
  engineRef?: React.MutableRefObject<EngineApi | null>
  knockedOut?: boolean
  onRespawn?: () => void
  combat?: CombatHud | null
  intelHint?: string | null
  learnFact?: string | null
  onLearn?: (id: string) => void
  mission?: MissionDef | null
  onMission?: (id: string) => void
  missionLocked?: boolean
  onHurt?: () => void
  onPickup?: (kind: PowerKind | 'crate' | 'crown' | 'drone') => void
  onTag?: () => void
  onPortal?: (id: string) => void
}

export function GameViewport(props: GameViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<EngineApi | null>(null)
  const lookRef = useRef<{ id: number; x: number; y: number } | null>(null)
  const stickRef = useRef<HTMLDivElement>(null)
  const stickPointer = useRef<number | null>(null)
  const { nickname, unlocked, playSfx } = useAppState()
  const mp = useMultiplayer()
  const [cameraMode, setCameraMode] = useState<CameraMode>('third')
  const [portraitHint, setPortraitHint] = useState(() => window.innerHeight > window.innerWidth)
  const [stick, setStick] = useState({ x: 0, y: 0 })
  const [emoteOpen, setEmoteOpen] = useState(false)
  const [emoteCaption, setEmoteCaption] = useState<string | null>(null)
  const [respawnFlash, setRespawnFlash] = useState(false)
  const [learnCard, setLearnCard] = useState<string | null>(null)
  const [intelOpen, setIntelOpen] = useState(false)
  const [compass, setCompass] = useState({ angle: 0, label: 'Explore', dist: 0 })
  const [finisher, setFinisher] = useState<{ active: boolean; callout: string } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = createEngine({
      canvas,
      worldId: props.worldId,
      avatar: props.avatar,
      petStage: props.petStage,
      petSleeping: props.petSleeping,
      collectedCoins: props.collectedCoins,
      eraId: props.eraId,
      planetId: props.planetId,
      rocketPower: props.rocketPower,
      onCoin: props.onCollectCoin,
      onJump: () => playSfx('jump'),
      onLand: () => playSfx('land'),
      onSpawn: (boss) => playSfx(boss ? 'boss' : 'spawn'),
      onLearn: (id) => {
        playSfx('powerup')
        props.onLearn?.(id)
        setLearnCard(id)
        window.setTimeout(() => setLearnCard(null), 2600)
      },
      onMission: (id) => {
        playSfx('fanfare')
        props.onMission?.(id)
      },
      onHurt: () => props.onHurt?.(),
      onPickup: (kind) => props.onPickup?.(kind),
      onTag: () => props.onTag?.(),
      onSfx: (name) => playSfx(name),
      onFinisher: (state) => setFinisher(state.active ? state : null),
      onPortal: (id) => props.onPortal?.(id),
    })
    startWorldMusic(props.worldId, props.soundEnabled)
    engineRef.current = engine
    if (props.engineRef) props.engineRef.current = engine
    mp.setLocalWorld(props.worldId)
    const onResize = () => {
      engine.resize()
      setPortraitHint(window.innerHeight > window.innerWidth)
    }
    const onOrient = () => {
      onResize()
      window.setTimeout(onResize, 150)
      window.setTimeout(onResize, 350)
    }
    const mount = canvas.parentElement
    const observer = mount ? new ResizeObserver(onResize) : null
    if (mount && observer) observer.observe(mount)
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onOrient)
    window.visualViewport?.addEventListener('resize', onResize)
    engine.resize()
    engine.setCameraMode('third')
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onOrient)
      window.visualViewport?.removeEventListener('resize', onResize)
      engine.dispose()
      engineRef.current = null
      if (props.engineRef) props.engineRef.current = null
      mp.setLocalWorld('hub')
      stopWorldMusic()
    }
    // Recreate when the world identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.worldId, props.eraId, props.planetId, props.rocketPower, props.avatar.hat, props.avatar.gloves, props.avatar.outfit])

  useEffect(() => {
    engineRef.current?.setPetSleeping(props.petSleeping)
  }, [props.petSleeping])

  useEffect(() => {
    engineRef.current?.setPetStage(props.petStage)
  }, [props.petStage])

  useEffect(() => {
    engineRef.current?.setCombatPaused(Boolean(props.solve) || Boolean(props.missionLocked))
  }, [props.solve, props.missionLocked])

  useEffect(() => {
    const locked = Boolean(props.solve) || Boolean(props.knockedOut) || Boolean(finisher?.active)
    engineRef.current?.setInputLocked(locked)
    if (locked) {
      stickPointer.current = null
      setStick({ x: 0, y: 0 })
      engineRef.current?.clearInput()
    }
  }, [props.solve, props.knockedOut, finisher?.active])

  useEffect(() => {
    const releaseStick = (pointerId?: number) => {
      if (pointerId != null && stickPointer.current != null && stickPointer.current !== pointerId) return
      stickPointer.current = null
      setStick({ x: 0, y: 0 })
      engineRef.current?.clearInput()
    }
    const onPointerUp = (event: PointerEvent) => releaseStick(event.pointerId)
    const onTouchEnd = (event: TouchEvent) => {
      if (stickPointer.current == null) return
      const stillHeld = Array.from(event.touches).some((touch) => touch.identifier === stickPointer.current)
      if (!stillHeld) releaseStick()
    }
    const onBlur = () => releaseStick()
    const onHide = () => {
      if (document.visibilityState === 'hidden') releaseStick()
    }
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('touchend', onTouchEnd)
    window.addEventListener('touchcancel', onTouchEnd)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setMission(props.mission ?? null)
    if (props.mission) {
      engineRef.current?.hideFighter()
      engineRef.current?.dropLoot()
    }
  }, [props.mission])

  useEffect(() => {
    if (props.combat) engineRef.current?.setCombatHud(props.combat)
  }, [props.combat])

  const waveRef = useRef(props.combat?.wave)
  useEffect(() => {
    if (!props.combat?.wave) return
    if (waveRef.current != null && props.combat.wave !== waveRef.current) {
      engineRef.current?.spawnChallenger(props.combat)
    }
    waveRef.current = props.combat.wave
  }, [props.combat])

  useEffect(() => {
    if (props.soundEnabled) startWorldMusic(props.worldId, true)
    else stopWorldMusic()
  }, [props.soundEnabled, props.worldId])

  useEffect(() => {
    const id = window.setInterval(() => {
      const pose = engineRef.current?.getLocalPose()
      if (!pose) return
      const objective = engineRef.current?.getObjective()
      if (objective) {
        const dx = objective.x - pose.x
        const dz = objective.z - pose.z
        const heading = Math.atan2(dx, -dz)
        setCompass({
          angle: ((heading - pose.yaw) * 180) / Math.PI,
          label: objective.label,
          dist: Math.round(Math.hypot(dx, dz)),
        })
      }
      mp.publishPose({
        ...pose,
        yaw: pose.facing,
        worldId: props.worldId,
        score: props.coins,
      })
      engineRef.current?.setRemotes(
        mp.remotes
          .filter((peer) => peer.worldId === props.worldId)
          .map((peer) => ({
            id: peer.id,
            nickname: peer.nickname,
            avatar: peer.avatar,
            x: peer.x,
            y: peer.y,
            z: peer.z,
            yaw: peer.yaw,
            walking: peer.walking,
            jumping: peer.jumping,
            action: peer.action,
          })),
      )
    }, 1000 / 15)
    return () => window.clearInterval(id)
  }, [mp, props.worldId, props.coins])

  function setStickFromEvent(event: React.PointerEvent) {
    const node = stickRef.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1
    const mag = Math.hypot(x, y) || 1
    const nx = mag > 1 ? x / mag : x
    const ny = mag > 1 ? y / mag : y
    setStick({ x: nx, y: ny })
    engineRef.current?.setMove(nx, ny)
  }

  async function goLandscape() {
    try {
      await document.documentElement.requestFullscreen?.()
      const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> }
      await orientation.lock?.('landscape')
    } catch {
      // Fullscreen and orientation lock are optional on some phones.
    }
  }

  function triggerEmote(id: EmoteId) {
    if (!unlocked.emotes.includes(id)) return
    const def = emoteById(id)
    engineRef.current?.playEmote(id)
    playSfx('emote')
    setEmoteOpen(false)
    if (def) {
      setEmoteCaption(`${def.icon} ${def.caption}`)
      window.setTimeout(() => setEmoteCaption(null), Math.round(def.duration * 1000))
    }
  }

  function respawn() {
    engineRef.current?.respawn()
    playSfx('respawn')
    setRespawnFlash(true)
    window.setTimeout(() => setRespawnFlash(false), 420)
    props.onRespawn?.()
  }

  const teammates = mp.peers.filter((peer) => peer.id !== mp.selfId)

  return (
    <div className="lb3d" data-testid={`world3d-${props.worldId}`}>
      <canvas ref={canvasRef} className="lb3d-canvas" data-testid="world3d-canvas" />
      {finisher?.active ? (
        <button
          className="lb3d-finisher"
          type="button"
          data-testid="finisher-overlay"
          onClick={() => engineRef.current?.skipFinisher()}
        >
          <span className="lb3d-letterbox top" />
          <span className="lb3d-letterbox bottom" />
          <span className="lb3d-speedlines" />
          <p className="lb3d-finisher-call">{finisher.callout}</p>
        </button>
      ) : null}
      {cameraMode === 'first' ? <div className="lb3d-crosshair" aria-hidden="true" /> : null}
      <div className="lb3d-compass" data-testid="world-compass">
        <span className="lb3d-compass-arrow" style={{ transform: `rotate(${compass.angle}deg)` }}>
          ▲
        </span>
        <small>
          {compass.label} · {compass.dist}m
        </small>
      </div>
      {respawnFlash ? <div className="lb3d-respawn-flash" data-testid="respawn-flash" /> : null}

      <div className="lb3d-top-left">
        <button className="lb3d-pill" type="button" data-testid="world-hub" onClick={props.onExit}>
          Hub
        </button>
        <span className="lb3d-pill" data-testid="world-hud">
          {props.hudLeft}
        </span>
        <span className="lb3d-pill gold" data-testid="world-coins">
          B {props.coins}
        </span>
      </div>

      <div className="lb3d-top-right">
        <button className="lb3d-icon" type="button" data-testid="play-together-hud" aria-label="Play Together" onClick={mp.openPicker}>
          👥
        </button>
        <button
          className="lb3d-icon"
          type="button"
          data-testid="camera-toggle"
          aria-label={cameraMode === 'third' ? 'Switch to first person' : 'Switch to third person'}
          onClick={() => {
            const next = cameraMode === 'first' ? 'third' : 'first'
            setCameraMode(next)
            engineRef.current?.setCameraMode(next)
          }}
        >
          {cameraMode === 'third' ? '3P' : '1P'}
        </button>
        <button className="lb3d-icon" type="button" data-testid="fullscreen-btn" aria-label="Landscape fullscreen" onClick={() => void goLandscape()}>
          ⛶
        </button>
      </div>

      {teammates.length ? (
        <div className="lb3d-teammates" data-testid="teammate-scores">
          {teammates.map((peer) => (
            <span key={peer.id} className="lb3d-pill">
              {peer.nickname} · {peer.score}
            </span>
          ))}
        </div>
      ) : null}

      {emoteCaption ? (
        <div className="lb3d-emote-caption" data-testid="emote-caption">
          {emoteCaption}
        </div>
      ) : null}

      {portraitHint ? (
        <button className="lb3d-rotate" type="button" data-testid="rotate-banner" onClick={() => setPortraitHint(false)}>
          Rotate Phone Sideways for Full Roblox Mode
        </button>
      ) : null}

      <div
        className="lb3d-look"
        data-testid="look-zone"
        onPointerDown={(event) => {
          if (lookRef.current) return
          lookRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
          try {
            event.currentTarget.setPointerCapture(event.pointerId)
          } catch {
            // Synthetic test pointers may not be active capture targets.
          }
        }}
        onPointerMove={(event) => {
          if (!lookRef.current || lookRef.current.id !== event.pointerId) return
          engineRef.current?.look(event.clientX - lookRef.current.x, event.clientY - lookRef.current.y)
          lookRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        }}
        onPointerUp={(event) => {
          if (lookRef.current?.id === event.pointerId) lookRef.current = null
        }}
        onPointerCancel={(event) => {
          if (lookRef.current?.id === event.pointerId) lookRef.current = null
        }}
      />

      <div
        ref={stickRef}
        className="lb3d-stick"
        hidden={Boolean(props.knockedOut) || Boolean(props.solve) || Boolean(finisher?.active)}
        data-testid="thumbstick"
        onPointerDown={(event) => {
          if (stickPointer.current != null) return
          stickPointer.current = event.pointerId
          try {
            event.currentTarget.setPointerCapture(event.pointerId)
          } catch {
            // Synthetic test pointers may not be active capture targets.
          }
          event.stopPropagation()
          setStickFromEvent(event)
        }}
        onPointerMove={(event) => {
          if (stickPointer.current !== event.pointerId) return
          setStickFromEvent(event)
        }}
        onPointerUp={(event) => {
          if (stickPointer.current !== event.pointerId) return
          stickPointer.current = null
          setStick({ x: 0, y: 0 })
          engineRef.current?.clearInput()
        }}
        onPointerCancel={(event) => {
          if (stickPointer.current !== event.pointerId) return
          stickPointer.current = null
          setStick({ x: 0, y: 0 })
          engineRef.current?.clearInput()
        }}
        onLostPointerCapture={(event) => {
          if (stickPointer.current !== event.pointerId) return
          stickPointer.current = null
          setStick({ x: 0, y: 0 })
          engineRef.current?.clearInput()
        }}
      >
        <span style={{ transform: `translate(${stick.x * 28}px, ${stick.y * 28}px)` }} />
      </div>

      {props.knockedOut ? (
        <div className="lb3d-ko" data-testid="ko-overlay">
          <p>Knocked out!</p>
          <button className="lb3d-respawn" type="button" data-testid="respawn-btn" onClick={respawn}>
            Respawn
          </button>
        </div>
      ) : props.solve ? null : (
        <div className="lb3d-actions">
          <button
            className="lb3d-emote-icon"
            type="button"
            data-testid="emote-btn"
            aria-label="Emotes"
            onClick={() => setEmoteOpen((open) => !open)}
          >
            ☺
          </button>
          {props.extraActions?.map((action) => (
            <button
              key={action.id}
              className="lb3d-jump"
              type="button"
              data-testid={`extra-${action.id}`}
              onPointerDown={(event) => {
                event.stopPropagation()
                props.onAction(engineRef.current?.getNearbyTarget()?.id ?? null, action.id)
              }}
            >
              {action.label}
            </button>
          ))}
          {props.worldId === 'science' ? (
            <button
              className="lb3d-jump"
              type="button"
              data-testid="dash-btn"
              onPointerDown={(event) => {
                event.stopPropagation()
                engineRef.current?.dash()
              }}
            >
              DASH
            </button>
          ) : null}
          <button
            className="lb3d-jump"
            type="button"
            data-testid="jump-btn"
            onPointerDown={(event) => {
              event.stopPropagation()
              event.preventDefault()
              engineRef.current?.jump()
            }}
          >
            JUMP
          </button>
          <button
            className="lb3d-attack"
            type="button"
            data-testid="action-btn"
            onPointerDown={(event) => {
              event.stopPropagation()
              if (props.missionLocked) return
              props.onAction(engineRef.current?.getNearbyTarget()?.id ?? null)
            }}
          >
            {props.actionLabel}
          </button>
        </div>
      )}

      {emoteOpen && !props.solve && !props.knockedOut ? (
        <div className="lb3d-emote-strip" data-testid="emote-strip">
          {EMOTES.map((emote) => {
            const owned = unlocked.emotes.includes(emote.id) || emote.free
            return (
              <button
                key={emote.id}
                className="lb3d-emote"
                type="button"
                data-testid={`emote-${emote.id}`}
                disabled={!owned}
                onClick={() => triggerEmote(emote.id)}
              >
                <span>{emote.icon}</span>
                <small>{owned ? emote.name : 'Shop'}</small>
              </button>
            )
          })}
        </div>
      ) : null}

      {learnCard && !props.solve ? (
        <div className="lb3d-learn" data-testid="learn-card">
          {props.learnFact ?? 'Intel absorbed! Use it in the next challenge.'}
        </div>
      ) : null}

      {props.solve ? (
        <div className="lb3d-solve" data-testid="quick-solve">
          <p data-testid="quick-prompt">{props.solve.prompt}</p>
          {props.intelHint ? (
            <button className="lb3d-intel" type="button" data-testid="check-intel" onClick={() => setIntelOpen((open) => !open)}>
              Check Intel
            </button>
          ) : null}
          {intelOpen && props.intelHint ? (
            <small className="lb3d-tip" data-testid="intel-hint">
              {props.intelHint}
            </small>
          ) : null}
          {props.solve.tip ? (
            <small className="lb3d-tip" data-testid="learn-tip">
              {props.solve.tip}
            </small>
          ) : null}
          <div className="lb3d-choices">
            {props.solve.choices.map((choice) => (
              <button
                key={choice}
                className="lb3d-choice"
                type="button"
                data-testid="quick-choice"
                onClick={() => props.onSolve(choice)}
              >
                {choice}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <span className="sr-only">{nickname}</span>
    </div>
  )
}

export function playWorldHit(engine: EngineApi | null, fx: HitFx) {
  engine?.playHit(fx)
}
