import * as THREE from 'three'
import { emoteById, emoteFromAction } from './emotes'
import {
  applyEmote,
  createAvatar,
  createBlockyFoe,
  createFirstPersonTool,
  createHpBar,
  createNameTag,
  createPet,
  createPopup,
  swingLimbs,
  updateHpBar,
} from './models'
import type {
  CameraMode,
  CombatHud,
  EngineApi,
  EngineOptions,
  HitFx,
  LocalPose,
  RemoteAvatarState,
  WorldTarget,
} from './types'
import { buildWorld } from './worlds'

interface RemoteActor {
  group: THREE.Group
  target: RemoteAvatarState
  emoteT: number
  emoteId: string | null
}

const JUMP_SPEED = 12
const STEP = 0.55
const RADIUS = 0.38
const HEIGHT = 1.85

export function createEngine(options: EngineOptions): EngineApi {
  const renderer = new THREE.WebGLRenderer({
    canvas: options.canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(70, 1, 0.08, 160)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.15)
  const sun = new THREE.DirectionalLight(0xffffff, 1.05)
  sun.position.set(10, 18, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 60
  sun.shadow.camera.left = -24
  sun.shadow.camera.right = 24
  sun.shadow.camera.top = 24
  sun.shadow.camera.bottom = -24
  scene.add(hemi, sun)

  const world = buildWorld(options.worldId, {
    eraId: options.eraId,
    planetId: options.planetId,
    rocketPower: options.rocketPower,
  })
  scene.add(world.root)
  addSky(scene, world.sky, world.skyTop)

  const player = createAvatar(options.avatar)
  player.position.copy(world.spawn)
  scene.add(player)

  const pet = createPet(options.petStage)
  pet.visible = !options.petSleeping
  scene.add(pet)

  const toolKind =
    options.worldId === 'rivals'
      ? 'blaster'
      : options.worldId === 'rocket'
        ? 'pickaxe'
        : options.worldId === 'science'
          ? 'aura'
          : 'glove'
  const tool = createFirstPersonTool(toolKind, options.avatar.gloves)
  camera.add(tool)
  scene.add(camera)

  const collected = new Set(options.collectedCoins)
  const learned = new Set<string>()
  for (const coin of world.coins) coin.mesh.visible = !collected.has(coin.id)

  let cameraMode: CameraMode = 'first'
  let yaw = 0
  let pitch = 0
  let moveX = 0
  let moveZ = 0
  let vy = 0
  let onGround = true
  let punchT = 0
  let shake = 0
  let walking = false
  let localAction = ''
  let emoteId: string | null = null
  let emoteT = 0
  let emoteDuration = 0
  let cameraBeforeEmote: CameraMode | null = null
  let combatPaused = false
  let fighter = world.fighter
  let patrolDir = 1
  const remotes = new Map<string, RemoteActor>()
  const keys = new Set<string>()
  const clock = new THREE.Clock()
  let raf = 0
  let disposed = false
  const particles: THREE.Mesh[] = []
  const popups: { sprite: THREE.Sprite; life: number }[] = []

  function resize() {
    const width = options.canvas.clientWidth || window.innerWidth
    const height = options.canvas.clientHeight || window.innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / Math.max(1, height)
    camera.updateProjectionMatrix()
  }

  function overlaps(c: { minX: number; maxX: number; minZ: number; maxZ: number }, x: number, z: number, r = RADIUS) {
    return x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ
  }

  function blocked(x: number, feet: number, z: number) {
    const head = feet + HEIGHT
    for (const c of world.colliders) {
      if (!overlaps(c, x, z)) continue
      if (feet >= c.maxY - 0.06) continue
      if (onGround && c.maxY - feet <= STEP) continue
      if (head > c.minY && feet < c.maxY) return true
    }
    return false
  }

  function supportTop(x: number, z: number, feet: number, prevFeet: number) {
    let top = 0
    for (const c of world.colliders) {
      if (!overlaps(c, x, z, RADIUS * 0.85)) continue
      const swept = prevFeet >= c.maxY - 0.15 && feet <= c.maxY + 0.1
      const standing = Math.abs(feet - c.maxY) <= 0.12
      if ((swept || standing) && c.maxY >= top) top = c.maxY
    }
    return top
  }

  function burst(color: number, at: THREE.Vector3, count = 12) {
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color }))
      p.position.copy(at)
      p.userData.v = new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 6, (Math.random() - 0.5) * 7)
      p.userData.life = 0.5
      scene.add(p)
      particles.push(p)
    }
  }

  function popup(text: string, at: THREE.Vector3, color?: string) {
    const sprite = createPopup(text, color)
    sprite.position.copy(at)
    scene.add(sprite)
    popups.push({ sprite, life: 0.8 })
  }

  function syncTarget() {
    if (!fighter) return
    const target = world.targets.find((item) => item.kind === 'enemy' || item.kind === 'rival' || item.kind === 'fighter')
    if (!target) return
    target.x = fighter.group.position.x
    target.y = fighter.group.position.y + 1.1
    target.z = fighter.group.position.z
  }

  function nearby(): WorldTarget | null {
    syncTarget()
    let best: WorldTarget | null = null
    let bestDist = 999
    for (const target of world.targets) {
      const dx = player.position.x - target.x
      const dz = player.position.z - target.z
      const dist = Math.hypot(dx, dz)
      if (dist < target.radius + 1.4 && dist < bestDist) {
        best = target
        bestDist = dist
      }
    }
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(0, 0), camera)
    for (const target of world.targets) {
      const hit = ray.ray.distanceToPoint(new THREE.Vector3(target.x, target.y, target.z))
      const ahead = new THREE.Vector3(target.x, target.y, target.z).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()))
      if (hit < 1.8 && ahead > 0 && ahead < 16) return target
    }
    return best
  }

  function pose(): LocalPose {
    return {
      x: player.position.x,
      y: player.position.y,
      z: player.position.z,
      yaw,
      walking,
      jumping: !onGround,
      action: localAction,
    }
  }

  function upsertRemote(state: RemoteAvatarState) {
    let actor = remotes.get(state.id)
    if (!actor) {
      const group = createAvatar(state.avatar)
      group.add(createNameTag(state.nickname))
      scene.add(group)
      actor = { group, target: state, emoteT: 0, emoteId: null }
      remotes.set(state.id, actor)
    }
    actor.target = state
    const nextEmote = emoteFromAction(state.action)
    if (nextEmote && nextEmote !== actor.emoteId) {
      actor.emoteId = nextEmote
      actor.emoteT = 0
    }
    if (!nextEmote) actor.emoteId = null
  }

  function updateFighter(dt: number, time: number) {
    if (!fighter) return
    const group = fighter.group
    const aura = group.children.find((child) => child.userData.aura)
    if (aura) aura.rotation.z += dt * 1.8
    const toPlayer = Math.hypot(player.position.x - group.position.x, player.position.z - group.position.z)
    if (combatPaused) {
      group.lookAt(player.position.x, group.position.y, player.position.z)
      swingLimbs(group, time, false)
      return
    }
    if (toPlayer < 4.2) {
      group.lookAt(player.position.x, group.position.y, player.position.z)
      swingLimbs(group, time, false)
      return
    }
    const speed = fighter.boss ? 1.6 : 2.4
    group.position.x += patrolDir * speed * dt
    if (group.position.x > fighter.zone.maxX || group.position.x < fighter.zone.minX) {
      patrolDir *= -1
      group.position.x = THREE.MathUtils.clamp(group.position.x, fighter.zone.minX, fighter.zone.maxX)
    }
    group.rotation.y = patrolDir > 0 ? Math.PI / 2 : -Math.PI / 2
    swingLimbs(group, time, true)
  }

  function tick() {
    if (disposed) return
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.033, clock.getDelta())
    const time = clock.elapsedTime
    world.update(dt, time)
    updateFighter(dt, time)

    let inputX = moveX
    let inputZ = moveZ
    if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ -= 1
    if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ += 1
    if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1
    if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1
    const mag = Math.hypot(inputX, inputZ)
    if (mag > 1) {
      inputX /= mag
      inputZ /= mag
    }
    walking = mag > 0.1 && !emoteId

    if (!emoteId) {
      const speed = 7.4
      const sin = Math.sin(yaw)
      const cos = Math.cos(yaw)
      const vx = (inputX * cos + inputZ * sin) * speed
      const vz = (-inputX * sin + inputZ * cos) * speed
      const nextX = player.position.x + vx * dt
      const nextZ = player.position.z + vz * dt
      if (!blocked(nextX, player.position.y, player.position.z)) player.position.x = nextX
      if (!blocked(player.position.x, player.position.y, nextZ)) player.position.z = nextZ
      if (onGround) {
        const stepTop = supportTop(player.position.x, player.position.z, player.position.y + STEP, player.position.y)
        if (stepTop > player.position.y + 0.05 && stepTop - player.position.y <= STEP) player.position.y = stepTop
      }
      player.position.x = THREE.MathUtils.clamp(player.position.x, -22, 22)
      player.position.z = THREE.MathUtils.clamp(player.position.z, -22, 22)
    }

    const prevFeet = player.position.y
    vy -= world.gravity * dt
    player.position.y += vy * dt
    const top = supportTop(player.position.x, player.position.z, player.position.y, prevFeet)
    if (vy <= 0 && prevFeet >= top - 0.15 && player.position.y <= top + 0.1) {
      if (!onGround) options.onLand?.()
      player.position.y = top
      vy = 0
      onGround = true
    } else if (player.position.y < top && prevFeet >= top - 0.15) {
      player.position.y = top
      vy = 0
      onGround = true
    } else {
      onGround = player.position.y <= top + 0.02 && vy <= 0.01
      if (onGround) player.position.y = top
    }

    if (emoteId) {
      emoteT += dt
      applyEmote(player, emoteId, emoteT, emoteDuration)
      const bob = Number(player.userData.emoteBob ?? 0)
      if (emoteId === 'dance') player.position.y = top + bob
      if (emoteId === 'backflip') player.position.y = top + Math.sin(Math.min(1, emoteT / emoteDuration) * Math.PI) * 1.4
      if (emoteT >= emoteDuration) {
        emoteId = null
        localAction = ''
        player.rotation.x = 0
        player.userData.emoteBob = 0
        if (cameraBeforeEmote) {
          cameraMode = cameraBeforeEmote
          cameraBeforeEmote = null
        }
      }
    } else {
      player.rotation.y = yaw
      swingLimbs(player, time, walking)
    }

    player.visible = cameraMode === 'third' || Boolean(emoteId)

    if (pet.visible) {
      const follow = player.position.clone().add(new THREE.Vector3(Math.sin(yaw) * 1.3, 0, Math.cos(yaw) * 1.3))
      pet.position.lerp(follow, 1 - Math.pow(0.001, dt))
      pet.position.y = player.position.y + Math.abs(Math.sin(time * 8)) * 0.18
      pet.rotation.y = yaw
    }

    for (const actor of remotes.values()) {
      const target = actor.target
      actor.group.position.x += (target.x - actor.group.position.x) * Math.min(1, dt * 12)
      actor.group.position.y += (target.y - actor.group.position.y) * Math.min(1, dt * 12)
      actor.group.position.z += (target.z - actor.group.position.z) * Math.min(1, dt * 12)
      actor.group.rotation.y = target.yaw
      if (actor.emoteId) {
        actor.emoteT += dt
        const def = emoteById(actor.emoteId)
        applyEmote(actor.group, actor.emoteId, actor.emoteT, def?.duration ?? 1.6)
        if (def && actor.emoteT >= def.duration) actor.emoteId = null
      } else {
        actor.group.rotation.x = 0
        swingLimbs(actor.group, time, target.walking)
      }
    }

    for (const target of world.targets) {
      if (target.kind !== 'learn' || learned.has(target.id)) continue
      if (Math.hypot(player.position.x - target.x, player.position.z - target.z) < target.radius) {
        learned.add(target.id)
        burst(0x76ff03, new THREE.Vector3(target.x, target.y + 0.6, target.z), 14)
        options.onLearn?.(target.id)
      }
    }

    for (const coin of world.coins) {
      if (!coin.mesh.visible) continue
      coin.mesh.rotation.y += dt * 2.8
      coin.mesh.position.y = coin.mesh.userData.baseY ?? coin.mesh.position.y
      if (coin.mesh.userData.baseY == null) coin.mesh.userData.baseY = coin.mesh.position.y
      coin.mesh.position.y = coin.mesh.userData.baseY + Math.sin(time * 3 + coin.mesh.position.x) * 0.12
      if (coin.mesh.position.distanceTo(player.position) < 1.35) {
        coin.mesh.visible = false
        collected.add(coin.id)
        burst(0xffca28, coin.mesh.position.clone(), 16)
        popup('+15 B', coin.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffd54f')
        options.onCoin(coin.id)
      }
    }

    if (punchT > 0) {
      punchT -= dt
      const swing = Math.sin((0.25 - punchT) * 18)
      tool.position.z = -0.12 - swing * 0.22
      tool.rotation.x = swing * 0.35
      localAction = localAction.startsWith('emote:') ? localAction : 'punch'
    } else {
      tool.position.z = 0
      tool.rotation.x = 0
      if (localAction === 'punch') localAction = ''
    }
    tool.position.y = walking ? Math.sin(time * 10) * 0.03 : 0
    tool.visible = cameraMode === 'first' && !emoteId

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.userData.life -= dt
      p.position.addScaledVector(p.userData.v, dt)
      p.userData.v.y -= 10 * dt
      if (p.userData.life <= 0) {
        scene.remove(p)
        p.geometry.dispose()
        ;(p.material as THREE.Material).dispose()
        particles.splice(i, 1)
      }
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const item = popups[i]
      item.life -= dt
      item.sprite.position.y += dt * 1.4
      if (item.life <= 0) {
        scene.remove(item.sprite)
        popups.splice(i, 1)
      }
    }

    if (shake > 0) shake -= dt

    const eye = player.position.clone().add(new THREE.Vector3(0, 1.62, 0))
    const shakeX = shake > 0 ? (Math.random() - 0.5) * 0.12 : 0
    if (cameraMode === 'first' && !emoteId) {
      camera.position.copy(eye)
      camera.position.x += shakeX
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    } else {
      const back = new THREE.Vector3(Math.sin(yaw) * 5.6, 2.85, Math.cos(yaw) * 5.6)
      camera.position.copy(player.position).add(back)
      camera.position.x += shakeX
      camera.lookAt(player.position.x, player.position.y + 1.45, player.position.z)
    }

    renderer.render(scene, camera)

    const debug = {
      ...pose(),
      nearby: nearby()?.id ?? null,
      cameraMode,
      remotes: remotes.size,
      spawnX: world.spawn.x,
      spawnZ: world.spawn.z,
      pedestal: world.pedestal,
      maxJumpH: (JUMP_SPEED * JUMP_SPEED) / (2 * world.gravity),
      warp(x: number, y: number, z: number) {
        player.position.set(x, y, z)
        vy = 0
      },
    }
    ;(window as Window & { __lb3d?: typeof debug }).__lb3d = debug
  }

  function onKey(event: KeyboardEvent, down: boolean) {
    if (down) keys.add(event.code)
    else keys.delete(event.code)
    if (down && event.code === 'Space') jump()
  }
  const keyDown = (e: KeyboardEvent) => onKey(e, true)
  const keyUp = (e: KeyboardEvent) => onKey(e, false)
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)

  function jump() {
    if (onGround && !emoteId) {
      const jump = world.gravity < 12 ? 8.4 : JUMP_SPEED
      vy = jump
      onGround = false
      options.onJump?.()
    }
  }

  function setCombatHud(hud: CombatHud | null) {
    if (!fighter || !hud) return
    fighter.name = hud.name
    fighter.hp = hud.hp
    fighter.maxHp = hud.maxHp
    fighter.boss = Boolean(hud.boss)
    updateHpBar(fighter.hpBar, hud.name, hud.hp, hud.maxHp, fighter.boss)
  }

  function spawnChallenger(hud: CombatHud) {
    if (fighter) {
      world.root.remove(fighter.group)
    }
    const boss = Boolean(hud.boss)
    const group = createBlockyFoe(boss ? 0x5c6bc0 : 0x66bb6a, boss ? 2 : 1, boss, boss ? 'boss' : 'enemy')
    const spot = world.pedestal
    group.position.set(spot.x, spot.top, spot.z)
    const hpBar = createHpBar(hud.name, hud.hp, hud.maxHp, boss)
    group.add(hpBar)
    world.root.add(group)
    fighter = {
      id: 'foe',
      group,
      name: hud.name,
      hp: hud.hp,
      maxHp: hud.maxHp,
      boss,
      zone: { minX: spot.x - 3.5, maxX: spot.x + 3.5, minZ: spot.z - 2.2, maxZ: spot.z + 2.2 },
      hpBar,
    }
    world.fighter = fighter
    burst(boss ? 0xff1744 : 0x40c4ff, group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 22)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.7, 6, 12),
      new THREE.MeshBasicMaterial({ color: boss ? 0xff1744 : 0x40c4ff, transparent: true, opacity: 0.55 }),
    )
    beam.position.set(spot.x, 3, spot.z)
    scene.add(beam)
    window.setTimeout(() => {
      scene.remove(beam)
      beam.geometry.dispose()
      ;(beam.material as THREE.Material).dispose()
    }, 420)
    options.onSpawn?.(boss)
    syncTarget()
  }

  resize()
  tick()

  return {
    setCameraMode(mode) {
      cameraMode = mode
    },
    setMove(x, y) {
      moveX = x
      moveZ = y
    },
    look(dx, dy) {
      yaw -= dx * 0.005
      pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.1, 1.1)
    },
    jump,
    getNearbyTarget: nearby,
    playHit(fx: HitFx) {
      punchT = 0.25
      shake = 0.18
      localAction = fx
      const target = nearby() ?? world.targets[0]
      if (target) {
        const at = new THREE.Vector3(target.x, target.y + 0.6, target.z)
        burst(fx === 'laser' ? 0x00e5ff : fx === 'mine' ? 0x40c4ff : 0xffeb3b, at, 16)
        popup(fx === 'finisher' ? 'CRIT!' : fx === 'laser' ? 'PEW!' : 'POW!', at.clone().add(new THREE.Vector3(0, 0.8, 0)))
      }
    },
    playEmote(id) {
      const def = emoteById(id)
      if (!def) return
      emoteId = id
      emoteT = 0
      emoteDuration = def.duration
      localAction = `emote:${id}`
      if (cameraMode === 'first') {
        cameraBeforeEmote = 'first'
        cameraMode = 'third'
      }
    },
    respawn() {
      player.position.copy(world.spawn)
      vy = 0
      onGround = true
      emoteId = null
      localAction = ''
      player.rotation.x = 0
      burst(0x81d4fa, world.spawn.clone().add(new THREE.Vector3(0, 1, 0)))
    },
    getLocalPose: pose,
    setRemotes(list) {
      const seen = new Set(list.map((item) => item.id))
      for (const [id, actor] of remotes) {
        if (!seen.has(id)) {
          scene.remove(actor.group)
          remotes.delete(id)
        }
      }
      for (const state of list) upsertRemote(state)
    },
    setPetSleeping(sleeping) {
      pet.visible = !sleeping
    },
    setCombatPaused(paused) {
      combatPaused = paused
    },
    setCombatHud,
    spawnChallenger,
    resize,
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const material = mesh.material
        if (Array.isArray(material)) material.forEach((item) => item.dispose())
        else if (material) material.dispose()
      })
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

function addSky(scene: THREE.Scene, bottom: number, top: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256)
    gradient.addColorStop(0, `#${top.toString(16).padStart(6, '0')}`)
    gradient.addColorStop(1, `#${bottom.toString(16).padStart(6, '0')}`)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 16, 256)
  }
  const texture = new THREE.CanvasTexture(canvas)
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(90, 24, 16),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide }),
  )
  scene.add(dome)
  scene.fog = new THREE.Fog(bottom, 28, 80)
}
