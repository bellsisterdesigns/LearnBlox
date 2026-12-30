import * as THREE from 'three'
import { emoteById, emoteFromAction } from './emotes'
import {
  applyEmote,
  createAvatar,
  createBlockyFoe,
  createContactShadow,
  createFirstPersonTool,
  createHpBar,
  createNameTag,
  animateAvatarFx,
  animatePet,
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
  PowerKind,
  RemoteAvatarState,
  StrikeResult,
  WorldId,
  WorldTarget,
} from './types'
import { applyRendererLook, applySkyEnvironment, worldFog, worldLights } from './renderLook'
import { buildWorld } from './worlds'

interface RemoteActor {
  group: THREE.Group
  target: RemoteAvatarState
  emoteT: number
  emoteId: string | null
}

interface Bolt {
  mesh: THREE.Mesh
  vel: THREE.Vector3
  life: number
  fromPlayer: boolean
  hostile: boolean
}

const JUMP_SPEED = 12
const STEP = 0.55
const RADIUS = 0.38
const BOSS_RADIUS = 1.12
const HEIGHT = 2.2
const TURN_SPEED = 14
const FACE_ARENA = Math.PI

export function createEngine(options: EngineOptions): EngineApi {
  const renderer = new THREE.WebGLRenderer({
    canvas: options.canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  applyRendererLook(renderer)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 260)
  const world = buildWorld(options.worldId, {
    eraId: options.eraId,
    planetId: options.planetId,
    rocketPower: options.rocketPower,
  })
  const crates = (world.crates ??= [])
  const orbs = (world.orbs ??= [])
  const drones = (world.drones ??= [])
  const cover = (world.cover ??= [])
  const lights = worldLights(options.worldId)
  const hemi = new THREE.HemisphereLight(lights.sky, lights.ground, lights.hemi)
  const sun = new THREE.DirectionalLight(lights.sun, lights.sunI)
  sun.position.set(14, 22, 10)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 90
  sun.shadow.camera.left = -42
  sun.shadow.camera.right = 42
  sun.shadow.camera.top = 42
  sun.shadow.camera.bottom = -42
  sun.shadow.bias = -0.0007
  sun.shadow.normalBias = 0.035
  scene.add(hemi, sun)
  scene.add(world.root)
  const skyDome = addSky(scene, options.worldId, world.sky, world.skyTop)
  const clouds = addBlockyClouds(scene, options.worldId)
  const playerSpot = new THREE.SpotLight(0xfff4d6, 0, 34, 0.46, 0.42, 1.15)
  const bossSpot = new THREE.SpotLight(0xff8a80, 0, 36, 0.4, 0.38, 1.05)
  playerSpot.position.set(0, 12, 0)
  bossSpot.position.set(0, 12, 0)
  scene.add(playerSpot, playerSpot.target, bossSpot, bossSpot.target)
  const playerCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 9.2, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff8e1, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
  )
  const bossCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.8, 9.4, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff8a80, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
  )
  const playerPool = new THREE.Mesh(
    new THREE.CircleGeometry(2.3, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0, depthWrite: false }),
  )
  const bossPool = new THREE.Mesh(
    new THREE.CircleGeometry(2.5, 20),
    new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0, depthWrite: false }),
  )
  playerPool.rotation.x = -Math.PI / 2
  bossPool.rotation.x = -Math.PI / 2
  scene.add(playerCone, bossCone, playerPool, bossPool)
  let wayIndex = 0
  let chamberLit = false
  const envTarget = applySkyEnvironment(renderer, scene, world.skyTop, world.sky)
  scene.fog = worldFog(options.worldId, world.sky)

  const player = createAvatar(options.avatar, options.worldId === 'rivals' ? 'blaster' : null)
  player.position.copy(world.spawn)
  player.rotation.y = FACE_ARENA
  scene.add(player)

  let pet = createPet(options.petStage, options.avatar.pet)
  pet.visible = !options.petSleeping
  scene.add(pet)
  const petShadow = createContactShadow(0.4)
  scene.add(petShadow)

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

  let cameraMode: CameraMode = 'third'
  let camYaw = 0
  let faceYaw = FACE_ARENA
  let pitch = 0
  let moveX = 0
  let moveZ = 0
  let inputLocked = false
  let velX = 0
  let velZ = 0
  let vy = 0
  let onGround = true
  let punchT = 0
  let landT = 0
  let shake = 0
  let walking = false
  let localAction = ''
  let emoteId: string | null = null
  let emoteT = 0
  let emoteDuration = 0
  let cameraBeforeEmote: CameraMode | null = null
  let combatPaused = false
  let mission: { id: string; label: string; x: number; y: number; z: number } | null = null
  let dashT = 0
  let ringsGot = 0
  let loot: THREE.Group | null = null
  let fighter = world.fighter
  let patrolDir = 1
  const remotes = new Map<string, RemoteActor>()
  const keys = new Set<string>()
  const clock = new THREE.Clock()
  let raf = 0
  let disposed = false
  const particles: THREE.Mesh[] = []
  const popups: { sprite: THREE.Sprite; life: number }[] = []
  const bolts: Bolt[] = []
  let dustT = 0
  let magnetT = 0
  let speedT = 0
  let shieldT = 0
  let telegraphT = 0
  let telegraphWait = 4.8
  let rivalFireT = 2.6
  let rivalCover = 0
  let rivalVy = 0
  let fireCool = 0
  let rainLeft = 0
  const camPos = new THREE.Vector3()
  const lookPos = new THREE.Vector3()
  let camReady = false
  const telegraph = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 1.55, 28),
    new THREE.MeshBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.0, side: THREE.DoubleSide }),
  )
  telegraph.rotation.x = -Math.PI / 2
  telegraph.visible = false
  scene.add(telegraph)
  const rainCoins: THREE.Mesh[] = []
  let finisherT = 0
  let finisherKind: 'punch' | 'beam' | null = null
  let finisherHit = false
  let portalCool = 0
  const finisherFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff176, transparent: true, opacity: 0 }),
  )
  scene.add(finisherFlash)

  function resize() {
    const rect = options.canvas.getBoundingClientRect()
    const width = Math.max(1, Math.round(rect.width || options.canvas.clientWidth || window.visualViewport?.width || window.innerWidth))
    const height = Math.max(1, Math.round(rect.height || options.canvas.clientHeight || window.visualViewport?.height || window.innerHeight))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.fov = width >= height ? 68 : 76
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

  function fighterBlocked(x: number, z: number, radius = BOSS_RADIUS) {
    for (const c of world.colliders) {
      if (c.maxY < 1.2) continue
      if (overlaps(c, x, z, radius)) return true
    }
    return false
  }

  function chamberWalls() {
    const chamber = world.chamber
    if (!chamber) return []
    return world.colliders.filter(
      (c) => c.maxY > 4 && c.minX < chamber.maxX + 2 && c.maxX > chamber.minX - 2 && c.minZ < chamber.maxZ + 2 && c.maxZ > chamber.minZ - 2,
    )
  }

  function segmentHitsWall(ax: number, az: number, bx: number, bz: number) {
    const dx = bx - ax
    const dz = bz - az
    for (const c of chamberWalls()) {
      let t0 = 0
      let t1 = 1
      const clip = (p: number, q: number) => {
        if (Math.abs(p) < 1e-8) return q >= 0
        const r = q / p
        if (p < 0) {
          if (r > t1) return false
          if (r > t0) t0 = r
        } else {
          if (r < t0) return false
          if (r < t1) t1 = r
        }
        return true
      }
      if (clip(-dx, ax - c.minX) && clip(dx, c.maxX - ax) && clip(-dz, az - c.minZ) && clip(dz, c.maxZ - az) && t0 < t1) {
        return true
      }
    }
    return false
  }

  function pushBossOut(group: THREE.Group) {
    for (let n = 0; n < 4; n++) {
      let moved = false
      for (const c of chamberWalls()) {
        if (!overlaps(c, group.position.x, group.position.z, BOSS_RADIUS)) continue
        const left = group.position.x + BOSS_RADIUS - c.minX
        const right = c.maxX - (group.position.x - BOSS_RADIUS)
        const near = group.position.z + BOSS_RADIUS - c.minZ
        const far = c.maxZ - (group.position.z - BOSS_RADIUS)
        const minPen = Math.min(left, right, near, far)
        if (minPen === left) group.position.x = c.minX - BOSS_RADIUS - 0.02
        else if (minPen === right) group.position.x = c.maxX + BOSS_RADIUS + 0.02
        else if (minPen === near) group.position.z = c.minZ - BOSS_RADIUS - 0.02
        else group.position.z = c.maxZ + BOSS_RADIUS + 0.02
        moved = true
      }
      if (!moved) break
    }
  }

  function nextChamberStep(fromX: number, fromZ: number, goalX: number, goalZ: number) {
    const chamber = world.chamber
    if (!chamber) return { x: goalX, z: goalZ }
    if (!segmentHitsWall(fromX, fromZ, goalX, goalZ)) return { x: goalX, z: goalZ }
    let best = chamber.waypoints[0] ?? { x: goalX, z: goalZ }
    let bestScore = Infinity
    for (const point of chamber.waypoints) {
      if (segmentHitsWall(fromX, fromZ, point.x, point.z)) continue
      const score = Math.hypot(point.x - goalX, point.z - goalZ) + Math.hypot(point.x - fromX, point.z - fromZ) * 0.15
      if (score < bestScore) {
        best = point
        bestScore = score
      }
    }
    return best
  }

  function inChamber(x: number, z: number) {
    const chamber = world.chamber
    if (!chamber) return false
    return x >= chamber.minX && x <= chamber.maxX && z >= chamber.minZ && z <= chamber.maxZ
  }

  function cameraClear(from: THREE.Vector3, to: THREE.Vector3) {
    const steps = 10
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      const x = from.x + (to.x - from.x) * t
      const y = from.y + (to.y - from.y) * t
      const z = from.z + (to.z - from.z) * t
      for (const c of world.colliders) {
        if (c.maxY < 1.4) continue
        if (x > c.minX - 0.28 && x < c.maxX + 0.28 && z > c.minZ - 0.28 && z < c.maxZ + 0.28 && y > c.minY && y < c.maxY + 0.2) {
          return Math.max(0.18, (i - 1) / steps)
        }
      }
    }
    return 1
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

  function puff(color: number, at: THREE.Vector3, count = 5) {
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.1, 0.16),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7 }),
      )
      p.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.05, (Math.random() - 0.5) * 0.4))
      p.userData.v = new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.8 + Math.random(), (Math.random() - 0.5) * 1.4)
      p.userData.life = 0.38
      scene.add(p)
      particles.push(p)
    }
  }

  function jumpRing(at: THREE.Vector3) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.05, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff176, transparent: true, opacity: 0.85 }),
    )
    ring.rotation.x = Math.PI / 2
    ring.position.copy(at)
    ring.userData.v = new THREE.Vector3(0, 0.2, 0)
    ring.userData.life = 0.35
    ring.userData.grow = true
    scene.add(ring)
    particles.push(ring)
  }

  function popup(text: string, at: THREE.Vector3, color?: string) {
    const sprite = createPopup(text, color)
    sprite.position.copy(at)
    scene.add(sprite)
    popups.push({ sprite, life: 0.9 })
  }

  function shortestAngle(from: number, to: number) {
    let delta = to - from
    while (delta > Math.PI) delta -= Math.PI * 2
    while (delta < -Math.PI) delta += Math.PI * 2
    return delta
  }

  function turnToward(target: number, dt: number) {
    const delta = shortestAngle(faceYaw, target)
    const step = TURN_SPEED * dt
    faceYaw += THREE.MathUtils.clamp(delta, -step, step)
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
      yaw: camYaw,
      facing: faceYaw,
      walking,
      jumping: !onGround,
      action: localAction,
    }
  }

  function upsertRemote(state: RemoteAvatarState) {
    let actor = remotes.get(state.id)
    if (!actor) {
      const group = createAvatar(state.avatar, options.worldId === 'rivals' ? 'blaster' : null)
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

  function grantPower(kind: PowerKind) {
    if (kind === 'magnet') magnetT = 8
    if (kind === 'speed') speedT = 6
    if (kind === 'shield') shieldT = 7
    popup(kind === 'magnet' ? 'MAGNET!' : kind === 'speed' ? 'SPEED!' : 'SHIELD!', player.position.clone().add(new THREE.Vector3(0, 2.2, 0)), '#fff176')
    options.onPickup?.(kind)
    options.onSfx?.('powerup')
  }

  function smashCrate(id: string) {
    const crate = crates.find((item) => item.id === id && !item.broken)
    if (!crate) return false
    crate.broken = true
    crate.mesh.visible = false
    burst(0xffca28, crate.mesh.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 18)
    popup('+2 COINS!', crate.mesh.position.clone().add(new THREE.Vector3(0, 1.4, 0)), '#ffd54f')
    options.onPickup?.('crate')
    options.onSfx?.('coin')
    return true
  }

  function spawnBolt(from: THREE.Vector3, dir: THREE.Vector3, color: number, fromPlayer: boolean, hostile: boolean) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 1.05),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }),
    )
    mesh.position.copy(from)
    mesh.lookAt(from.clone().add(dir))
    scene.add(mesh)
    bolts.push({ mesh, vel: dir.clone().normalize().multiplyScalar(hostile ? 16 : 28), life: 1.3, fromPlayer, hostile })
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 8, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 }),
    )
    halo.position.copy(from)
    halo.userData.v = dir.clone().normalize().multiplyScalar(hostile ? 16 : 28)
    halo.userData.life = 0.28
    scene.add(halo)
    particles.push(halo)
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
    if (group.userData.combatHidden) return

    const chamber = world.chamber
    const bossInChamber = Boolean(chamber && fighter.boss && inChamber(group.position.x, group.position.z))
    if (bossInChamber && chamber) {
      const seesPlayer = !segmentHitsWall(group.position.x, group.position.z, player.position.x, player.position.z)
      const hunt = toPlayer < 9 && seesPlayer
      const patrol = chamber.waypoints[wayIndex % chamber.waypoints.length]
      if (!hunt && Math.hypot(patrol.x - group.position.x, patrol.z - group.position.z) < 0.8) {
        wayIndex = (wayIndex + 1) % chamber.waypoints.length
      }
      const rawGoal = hunt ? { x: player.position.x, z: player.position.z } : chamber.waypoints[wayIndex % chamber.waypoints.length]
      const goal = nextChamberStep(group.position.x, group.position.z, rawGoal.x, rawGoal.z)
      const dx = goal.x - group.position.x
      const dz = goal.z - group.position.z
      const dist = Math.hypot(dx, dz)
      if (dist > 0.2) {
        const speed = hunt ? 3.1 : 2.2
        const step = Math.min(dist, speed * dt)
        const nx = group.position.x + (dx / dist) * step
        const nz = group.position.z + (dz / dist) * step
        if (!fighterBlocked(nx, group.position.z)) group.position.x = nx
        if (!fighterBlocked(group.position.x, nz)) group.position.z = nz
        group.lookAt(goal.x, group.position.y, goal.z)
      }
      pushBossOut(group)
      swingLimbs(group, time, dist > 0.4)
      if (options.worldId === 'rivals') {
        rivalFireT -= dt
        if (rivalFireT <= 0 && toPlayer < 14) {
          rivalFireT = 1.45
          const origin = group.position.clone().add(new THREE.Vector3(0, 1.3, 0))
          const aim = player.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(origin)
          spawnBolt(origin, aim, 0xff4fd8, false, true)
          options.onSfx?.('blast')
        }
      } else {
        telegraphWait -= dt
        if (telegraphT > 0) {
          telegraphT -= dt
          telegraph.visible = true
          telegraph.material.opacity = 0.35 + Math.sin(time * 12) * 0.2
          telegraph.scale.setScalar(1 + (1.1 - telegraphT) * 0.8)
          if (telegraphT <= 0) {
            telegraph.visible = false
            const hit = Math.hypot(player.position.x - telegraph.position.x, player.position.z - telegraph.position.z) < 1.7 && player.position.y < 1.1
            burst(0xff1744, telegraph.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 10)
            if (hit && shieldT <= 0) {
              options.onHurt?.()
              options.onSfx?.('hit')
              popup('OOF!', player.position.clone().add(new THREE.Vector3(0, 2, 0)), '#ff8a80')
            } else if (!hit) {
              popup('DODGE!', player.position.clone().add(new THREE.Vector3(0, 2.1, 0)), '#76ff03')
            }
            telegraphWait = 2.2
          }
        } else if (telegraphWait <= 0 && toPlayer < 8) {
          telegraphT = 1.05
          telegraph.position.set(player.position.x, 0.06, player.position.z)
          telegraph.scale.setScalar(1)
        }
      }
      return
    }

    if (options.worldId === 'rivals') {
      const spot = cover[rivalCover % Math.max(1, cover.length)] ?? { x: 0, z: -7 }
      const dx = spot.x - group.position.x
      const dz = spot.z - group.position.z
      const dist = Math.hypot(dx, dz)
      if (dist < 0.6) rivalCover = (rivalCover + 1) % Math.max(1, cover.length)
      else {
        group.position.x += (dx / dist) * 3.4 * dt
        group.position.z += (dz / dist) * 3.4 * dt
      }
      rivalVy -= world.gravity * dt
      group.position.y += rivalVy * dt
      if (group.position.y <= 0) {
        group.position.y = 0
        rivalVy = 0
        if (Math.random() < 0.012) rivalVy = 8.5
      }
      group.lookAt(player.position.x, group.position.y, player.position.z)
      swingLimbs(group, time, dist > 0.6, group.position.y > 0.05)
      rivalFireT -= dt
      if (rivalFireT <= 0) {
        rivalFireT = 1.55
        const origin = group.position.clone().add(new THREE.Vector3(0, 1.3, 0))
        const aim = player.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(origin)
        spawnBolt(origin, aim, 0xff4fd8, false, true)
        options.onSfx?.('blast')
      }
      return
    }

    if (options.worldId === 'math') {
      telegraphWait -= dt
      if (telegraphT > 0) {
        telegraphT -= dt
        telegraph.visible = true
        telegraph.material.opacity = 0.35 + Math.sin(time * 12) * 0.2
        const grow = 1 + (1.1 - telegraphT) * 0.8
        telegraph.scale.setScalar(grow)
        if (telegraphT <= 0) {
          telegraph.visible = false
          const hit = Math.hypot(player.position.x - telegraph.position.x, player.position.z - telegraph.position.z) < 1.7 && player.position.y < 1.1
          burst(0xff1744, telegraph.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 10)
          if (hit && shieldT <= 0) {
            options.onHurt?.()
            options.onSfx?.('hit')
            popup('OOF!', player.position.clone().add(new THREE.Vector3(0, 2, 0)), '#ff8a80')
          } else if (!hit) {
            popup('DODGE!', player.position.clone().add(new THREE.Vector3(0, 2.1, 0)), '#76ff03')
          }
          telegraphWait = 2.6
        }
      } else if (telegraphWait <= 0 && toPlayer < 9) {
        telegraphT = 1.05
        telegraph.position.set(player.position.x, 0.06, player.position.z)
        telegraph.scale.setScalar(1)
      }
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

  function updateBolts(dt: number) {
    for (let i = bolts.length - 1; i >= 0; i--) {
      const bolt = bolts[i]
      bolt.life -= dt
      bolt.mesh.position.addScaledVector(bolt.vel, dt)
      if (bolt.hostile) {
        if (bolt.mesh.position.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1, 0))) < 0.85) {
          if (shieldT <= 0 && player.position.y < 1.4) {
            options.onHurt?.()
            options.onSfx?.('hit')
            popup('TAGGED!', player.position.clone().add(new THREE.Vector3(0, 2, 0)), '#ff8a80')
          } else {
            popup('DODGE!', player.position.clone().add(new THREE.Vector3(0, 2.1, 0)), '#76ff03')
          }
          bolt.life = 0
        }
      } else if (bolt.fromPlayer) {
        for (const crate of crates) {
          if (crate.broken) continue
          if (bolt.mesh.position.distanceTo(crate.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0))) < 0.9) {
            smashCrate(crate.id)
            bolt.life = 0
          }
        }
        for (const drone of drones) {
          if (drone.hp <= 0) continue
          if (bolt.mesh.position.distanceTo(drone.mesh.position) < 0.9) {
            drone.hp = 0
            drone.mesh.visible = false
            burst(0x00e5ff, drone.mesh.position.clone(), 14)
            popup('+10 COINS!', drone.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)), '#80deea')
            options.onPickup?.('drone')
            options.onSfx?.('coin')
            bolt.life = 0
          }
        }
        if (fighter?.group.visible) {
          const at = fighter.group.position.clone().add(new THREE.Vector3(0, 1.1, 0))
          if (bolt.mesh.position.distanceTo(at) < 1.7) {
            burst(0x00e5ff, at, 12)
            popup('TAG!', at.clone().add(new THREE.Vector3(0, 0.8, 0)), '#00e5ff')
            options.onTag?.()
            options.onSfx?.('laser')
            bolt.life = 0
          }
        }
      }
      if (bolt.life <= 0 || Math.abs(bolt.mesh.position.x) > world.bounds + 4 || Math.abs(bolt.mesh.position.z) > world.bounds + 4) {
        scene.remove(bolt.mesh)
        bolt.mesh.geometry.dispose()
        ;(bolt.mesh.material as THREE.Material).dispose()
        bolts.splice(i, 1)
      }
    }
  }

  function tick() {
    if (disposed) return
    raf = requestAnimationFrame(tick)
    const rawDt = clock.getDelta()
    let dt = Math.min(0.05, Number.isFinite(rawDt) ? rawDt : 0.016)
    const time = clock.elapsedTime
    if (finisherT > 0) dt *= finisherHit ? 0.22 : 0.42
    world.update(dt, time)
    updateFighter(dt, time)
    updateBolts(dt)
    if (magnetT > 0) magnetT -= dt
    if (speedT > 0) speedT -= dt
    if (shieldT > 0) shieldT -= dt
    if (fireCool > 0) fireCool -= dt
    if (landT > 0) landT = Math.max(0, landT - dt * 4)

    let inputX = inputLocked ? 0 : moveX
    let inputZ = inputLocked ? 0 : moveZ
    if (!inputLocked) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ -= 1
      if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ += 1
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1
      if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1
    }
    const mag = Math.hypot(inputX, inputZ)
    if (mag > 1) {
      inputX /= mag
      inputZ /= mag
    }

    const cos = Math.cos(camYaw)
    const sin = Math.sin(camYaw)
    const wishX = inputX * cos + inputZ * sin
    const wishZ = -inputX * sin + inputZ * cos
    const wishMag = Math.hypot(wishX, wishZ)
    walking = wishMag > 0.1 && !emoteId

    if (!emoteId) {
      let speed = dashT > 0 ? 13.5 : 7.4
      if (speedT > 0) speed *= 1.35
      for (const pad of world.pads) {
        const padY = pad.y ?? 0
        if (pad.kind === 'speed' && Math.hypot(player.position.x - pad.x, player.position.z - pad.z) < pad.r && Math.abs(player.position.y - padY) < 1.2) {
          speed *= 1.55
        }
      }
      if (wishMag > 0.08) {
        const nx = wishX / wishMag
        const nz = wishZ / wishMag
        velX += nx * 46 * dt
        velZ += nz * 46 * dt
        const spd = Math.hypot(velX, velZ)
        if (spd > speed) {
          velX = (velX / spd) * speed
          velZ = (velZ / spd) * speed
        }
        turnToward(Math.atan2(nx, nz), dt)
      } else {
        velX = 0
        velZ = 0
      }
      const nextX = player.position.x + velX * dt
      const nextZ = player.position.z + velZ * dt
      if (!blocked(nextX, player.position.y, player.position.z)) player.position.x = nextX
      else velX = 0
      if (!blocked(player.position.x, player.position.y, nextZ)) player.position.z = nextZ
      else velZ = 0
      if (onGround) {
        const stepTop = supportTop(player.position.x, player.position.z, player.position.y + STEP, player.position.y)
        if (stepTop > player.position.y + 0.05 && stepTop - player.position.y <= STEP) player.position.y = stepTop
      }
      player.position.x = THREE.MathUtils.clamp(player.position.x, -world.bounds, world.bounds)
      player.position.z = THREE.MathUtils.clamp(player.position.z, -world.bounds, world.bounds)
    }
    if (![player.position.x, player.position.y, player.position.z, velX, velZ, vy].every(Number.isFinite)) {
      player.position.copy(world.spawn)
      velX = 0
      velZ = 0
      vy = 0
      moveX = 0
      moveZ = 0
    }

    const prevFeet = player.position.y
    vy -= world.gravity * dt
    player.position.y += vy * dt
    const top = supportTop(player.position.x, player.position.z, player.position.y, prevFeet)
    const wasAir = !onGround
    if (vy <= 0 && prevFeet >= top - 0.15 && player.position.y <= top + 0.1) {
      if (!onGround) {
        options.onLand?.()
        landT = 1
      }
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
    if (wasAir && onGround) landT = 1
    if (onGround) {
      for (const pad of world.pads) {
        const padY = pad.y ?? 0
        if (pad.kind === 'jump' && Math.hypot(player.position.x - pad.x, player.position.z - pad.z) < pad.r && Math.abs(player.position.y - padY) < 0.8) {
          vy = 16.2
          onGround = false
          options.onJump?.()
          jumpRing(player.position.clone())
          puff(0x69f0ae, player.position.clone(), 8)
        }
      }
    }
    const planar = Math.hypot(velX, velZ)
    if (walking && onGround) {
      dustT += dt
      if (dustT > 0.16) {
        dustT = 0
        const boosting = world.pads.some((pad) => pad.kind === 'speed' && Math.hypot(player.position.x - pad.x, player.position.z - pad.z) < pad.r + 0.4)
        puff(boosting ? 0x76ff03 : options.worldId === 'rivals' ? 0x80deea : 0xc5e1a5, player.position.clone())
        if (boosting) puff(0xfff176, player.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 3)
      }
    }

    if (mission?.id === 'rings') {
      for (const ring of world.rings) {
        if (!ring.visible) continue
        if (Math.hypot(player.position.x - ring.position.x, player.position.z - ring.position.z) < 1.5) {
          ring.visible = false
          ringsGot += 1
          burst(0xfff176, ring.position.clone(), 12)
        }
      }
      if (ringsGot >= 4) {
        const done = mission
        mission = null
        options.onMission?.(done.id)
      }
    } else if (mission?.id === 'rain') {
      rainLeft -= dt
      if (rainLeft <= 0 && rainCoins.length < 8) {
        rainLeft = 0.35
        const coin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12),
          new THREE.MeshBasicMaterial({ color: 0xffca28 }),
        )
        coin.rotation.z = Math.PI / 2
        coin.position.set((Math.random() - 0.5) * 10, 7, -2 + (Math.random() - 0.5) * 8)
        coin.userData.vy = -2.4
        scene.add(coin)
        rainCoins.push(coin)
      }
      for (let i = rainCoins.length - 1; i >= 0; i--) {
        const coin = rainCoins[i]
        coin.position.y += (coin.userData.vy as number) * dt
        coin.rotation.y += dt * 4
        if (coin.position.distanceTo(player.position) < 1.3) {
          burst(0xffca28, coin.position.clone(), 8)
          popup('+2 COINS!', coin.position.clone().add(new THREE.Vector3(0, 0.8, 0)), '#ffd54f')
          options.onPickup?.('crate')
          scene.remove(coin)
          rainCoins.splice(i, 1)
          ringsGot += 1
        } else if (coin.position.y < 0.2) {
          scene.remove(coin)
          rainCoins.splice(i, 1)
        }
      }
      if (ringsGot >= 5) {
        const done = mission
        mission = null
        options.onMission?.(done.id)
      }
    } else if (mission && Math.hypot(player.position.x - mission.x, player.position.z - mission.z) < 2.4 && player.position.y + 0.4 >= mission.y - 1.2) {
      const done = mission
      mission = null
      options.onMission?.(done.id)
    }
    if (dashT > 0) dashT -= dt
    if (portalCool > 0) portalCool -= rawDt
    if (portalCool <= 0) {
      for (const portal of world.portals ?? []) {
        if (Math.hypot(player.position.x - portal.x, player.position.z - portal.z) < portal.r && Math.abs(player.position.y - portal.y) < 2.2) {
          player.position.set(portal.tx, portal.ty, portal.tz)
          velX = 0
          velZ = 0
          vy = 0
          portalCool = 1.4
          camReady = false
          if (portal.id === 'champs' || portal.id === 'showdown') {
            faceYaw = 0
            camYaw = Math.PI
            player.rotation.y = 0
          } else if (portal.id === 'return') {
            faceYaw = FACE_ARENA
            camYaw = 0
            player.rotation.y = FACE_ARENA
          }
          burst(0x80deea, player.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 22)
          popup(portal.label, player.position.clone().add(new THREE.Vector3(0, 2.3, 0)), '#80deea')
          options.onSfx?.('blast')
          options.onPortal?.(portal.id)
          break
        }
      }
    }
    if (finisherT > 0) {
      finisherT -= rawDt
      const foe = fighter?.group
      if (foe && finisherT < 1.05 && !finisherHit) {
        finisherHit = true
        shake = 0.45
        finisherFlash.position.copy(foe.position).add(new THREE.Vector3(0, 1.3, 0))
        finisherFlash.material.opacity = 0.85
        finisherFlash.scale.setScalar(2.4)
        burst(0xfff176, finisherFlash.position.clone(), 26)
        burst(0xffca28, finisherFlash.position.clone(), 18)
        jumpRing(foe.position.clone())
        const away = foe.position.clone().sub(player.position)
        away.y = 0
        if (away.lengthSq() < 0.01) away.set(0, 0, -1)
        away.normalize()
        foe.userData.koVel = away.multiplyScalar(finisherKind === 'beam' ? 10 : 8)
        foe.userData.koVy = 7
        options.onSfx?.('finisher')
      }
      if (foe?.userData.koVel) {
        const vel = foe.userData.koVel as THREE.Vector3
        foe.position.addScaledVector(vel, rawDt)
        foe.userData.koVy = (foe.userData.koVy as number) - 18 * rawDt
        foe.position.y += (foe.userData.koVy as number) * rawDt
        if (inChamber(foe.position.x, foe.position.z)) pushBossOut(foe)
        foe.rotation.x += rawDt * 4
      }
      finisherFlash.material.opacity = Math.max(0, finisherFlash.material.opacity - rawDt * 1.6)
      finisherFlash.scale.addScalar(rawDt * 3)
      if (finisherT <= 0) {
        finisherKind = null
        finisherHit = false
        if (foe) {
          foe.rotation.x = 0
          foe.userData.koVel = null
        }
        options.onFinisher?.({ active: false, callout: '' })
        camReady = false
      }
    }

    for (const orb of orbs) {
      if (orb.taken) continue
      orb.mesh.position.y = orb.y + Math.sin(time * 3 + orb.x) * 0.16
      orb.mesh.rotation.y += dt * 2
      if (Math.hypot(player.position.x - orb.x, player.position.z - orb.z) < 1.15 && Math.abs(player.position.y + 1 - orb.mesh.position.y) < 1.4) {
        orb.taken = true
        orb.mesh.visible = false
        grantPower(orb.kind)
      }
    }
    if (world.crown && world.crown.mesh.visible) {
      if (Math.hypot(player.position.x - world.crown.x, player.position.z - world.crown.z) < 1.3 && player.position.y > world.crown.y - 1.4) {
        world.crown.mesh.visible = false
        burst(0xffd54f, world.crown.mesh.position.clone(), 20)
        popup('CROWN!', world.crown.mesh.position.clone().add(new THREE.Vector3(0, 1, 0)), '#ffd54f')
        options.onPickup?.('crown')
        options.onSfx?.('powerup')
      }
    }
    if (magnetT > 0) {
      for (const coin of world.coins) {
        if (!coin.mesh.visible) continue
        const dx = player.position.x - coin.mesh.position.x
        const dz = player.position.z - coin.mesh.position.z
        const dist = Math.hypot(dx, dz)
        if (dist < 8 && dist > 0.2) {
          coin.mesh.position.x += (dx / dist) * 6 * dt
          coin.mesh.position.z += (dz / dist) * 6 * dt
        }
      }
    }

    if (emoteId) {
      emoteT += rawDt
      applyEmote(player, emoteId, emoteT, emoteDuration)
      const bob = Number(player.userData.emoteBob ?? 0)
      if (emoteId === 'dance') player.position.y = top + bob
      if (emoteId === 'backflip') player.position.y = top + Math.sin(Math.min(1, emoteT / emoteDuration) * Math.PI) * 1.4
      if (emoteT >= emoteDuration) {
        emoteId = null
        localAction = ''
        player.rotation.x = 0
        player.scale.set(1, 1, 1)
        player.userData.emoteBob = 0
        if (cameraBeforeEmote) {
          cameraMode = cameraBeforeEmote
          cameraBeforeEmote = null
        }
      }
    } else {
      player.rotation.y = faceYaw
      swingLimbs(player, time, walking, !onGround, planar / 7.4, punchT > 0 ? punchT / 0.25 : 0, landT)
    }

    const shadow = player.children.find((child) => child.userData.contactShadow)
    if (shadow) shadow.position.y = 0.03 - player.position.y + top
    petShadow.visible = pet.visible
    petShadow.position.set(pet.position.x, player.position.y + 0.03, pet.position.z)

    player.visible = cameraMode === 'third' || Boolean(emoteId)

    if (pet.visible) {
      const rightX = Math.cos(faceYaw)
      const rightZ = -Math.sin(faceYaw)
      const fwdX = Math.sin(faceYaw)
      const fwdZ = Math.cos(faceYaw)
      const follow = player.position.clone().add(new THREE.Vector3(rightX * 1.25 - fwdX * 0.7, 0, rightZ * 1.25 - fwdZ * 0.7))
      pet.position.lerp(follow, 1 - Math.pow(0.0008, dt))
      pet.position.y = player.position.y + 0.12 + Math.abs(Math.sin(time * 9)) * 0.28
      pet.rotation.y = faceYaw
      animatePet(pet, time, walking)
    }
    animateAvatarFx(player, time)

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
        popup('+2 COINS!', coin.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), '#ffd54f')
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
      if (p.userData.grow) p.scale.addScalar(dt * 3.2)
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

    const inside = inChamber(player.position.x, player.position.z)
    if (inside !== chamberLit) {
      chamberLit = inside
      camReady = false
    }
    skyDome.visible = !inside
    clouds.visible = !inside
    if (inside) {
      hemi.intensity = 0.16
      sun.intensity = 0.02
      scene.fog = new THREE.Fog(0x05060c, 14, 48)
      scene.background = new THREE.Color(0x05060c)
      renderer.toneMappingExposure = 0.92
      const strobe = 0.7 + Math.abs(Math.sin(time * 9.5)) * 1.7 + (Math.sin(time * 23) > 0.72 ? 1.2 : 0)
      playerSpot.intensity = strobe * 3.2
      playerSpot.position.set(player.position.x, 11.4, player.position.z)
      playerSpot.target.position.set(player.position.x, 0, player.position.z)
      playerSpot.target.updateMatrixWorld()
      playerCone.position.set(player.position.x, 6.6, player.position.z)
      playerCone.material.opacity = 0.05 + strobe * 0.03
      playerPool.position.set(player.position.x, 0.05, player.position.z)
      playerPool.material.opacity = 0.18 + strobe * 0.08
      const foe = fighter?.group
      if (foe?.visible) {
        bossSpot.intensity = strobe * 2.1
        bossSpot.position.set(foe.position.x, 11.6, foe.position.z)
        bossSpot.target.position.set(foe.position.x, 0, foe.position.z)
        bossSpot.target.updateMatrixWorld()
        bossCone.position.set(foe.position.x, 6.7, foe.position.z)
        bossCone.material.opacity = 0.06 + strobe * 0.035
        bossPool.position.set(foe.position.x, 0.05, foe.position.z)
        bossPool.material.opacity = 0.2 + strobe * 0.08
      } else {
        bossSpot.intensity = 0
        bossCone.material.opacity = 0
        bossPool.material.opacity = 0
      }
    } else {
      hemi.intensity = lights.hemi
      sun.intensity = lights.sunI
      scene.fog = worldFog(options.worldId, world.sky)
      scene.background = null
      renderer.toneMappingExposure = 1.08
      playerSpot.intensity = 0
      bossSpot.intensity = 0
      playerCone.material.opacity = 0
      bossCone.material.opacity = 0
      playerPool.material.opacity = 0
      bossPool.material.opacity = 0
    }

    const eye = player.position.clone().add(new THREE.Vector3(0, 1.85, 0))
    const shakeX = shake > 0 ? (Math.random() - 0.5) * 0.12 : 0
    if (cameraMode === 'first' && !emoteId) {
      camera.position.copy(eye)
      camera.position.x += shakeX
      camera.rotation.set(pitch, camYaw, 0, 'YXZ')
    } else if (finisherT > 0 && fighter) {
      const focus = fighter.group.position
      const side = new THREE.Vector3(player.position.x - focus.x, 0, player.position.z - focus.z)
      if (side.lengthSq() < 0.01) side.set(0, 0, 1)
      side.normalize()
      camera.position.set(focus.x + side.x * 4.8, focus.y + 1.05, focus.z + side.z * 4.8)
      camera.lookAt((focus.x + player.position.x) * 0.5, focus.y + 1.25, (focus.z + player.position.z) * 0.5)
      camPos.copy(camera.position)
    } else {
      const dist = 6.2
      const shoulder = 0.85
      const forwardX = -Math.sin(camYaw)
      const forwardZ = -Math.cos(camYaw)
      const rightX = Math.cos(camYaw)
      const rightZ = -Math.sin(camYaw)
      const desired = new THREE.Vector3(
        player.position.x - forwardX * dist + rightX * shoulder + shakeX,
        player.position.y + 3.15 - pitch * 1.1,
        player.position.z - forwardZ * dist + rightZ * shoulder,
      )
      const desiredLook = new THREE.Vector3(
        player.position.x + forwardX * 3.2,
        player.position.y + 1.65 + pitch * 1.4,
        player.position.z + forwardZ * 3.2,
      )
      const pivot = new THREE.Vector3(player.position.x, player.position.y + 1.7, player.position.z)
      const clear = cameraClear(pivot, desired)
      if (clear < 1) desired.lerpVectors(pivot, desired, Math.max(clear, 0.42))
      desired.y = Math.max(desired.y, player.position.y + 1.55)
      if (!camReady) {
        camPos.copy(desired)
        lookPos.copy(desiredLook)
        camReady = true
      } else {
        const follow = 1 - Math.exp(-10 * dt)
        camPos.lerp(desired, follow)
        lookPos.lerp(desiredLook, 1 - Math.exp(-12 * dt))
      }
      const pulled = cameraClear(pivot, camPos)
      if (pulled < 1) camPos.lerpVectors(pivot, camPos, Math.max(pulled, 0.42))
      camera.position.copy(camPos)
      camera.lookAt(lookPos)
    }

    if (fighter?.group.visible) {
      const bar = fighter.hpBar
      const worldPos = new THREE.Vector3()
      bar.getWorldPosition(worldPos)
      const projected = worldPos.clone().project(camera)
      const baseY = fighter.boss ? 3.6 : 2.15
      bar.position.y = projected.y > 0.62 ? baseY - (projected.y - 0.62) * 2.4 : baseY
    }
    syncTarget()
    const chamberBoss = Boolean(world.chamber && fighter?.boss && !fighter.group.userData.combatHidden && inChamber(player.position.x, player.position.z))
    if (chamberBoss && fighter) {
      const blockedView = segmentHitsWall(camera.position.x, camera.position.z, fighter.group.position.x, fighter.group.position.z)
      fighter.group.visible = !blockedView
      fighter.hpBar.visible = !blockedView
      if (blockedView) {
        bossSpot.intensity = 0
        bossCone.material.opacity = 0
        bossPool.material.opacity = 0
      }
    } else if (fighter && inChamber(player.position.x, player.position.z)) {
      fighter.group.visible = true
      fighter.hpBar.visible = true
    }

    renderer.render(scene, camera)

    const debug = {
      ...pose(),
      nearby: nearby()?.id ?? null,
      cameraMode,
      remotes: remotes.size,
      spawnX: world.spawn.x,
      spawnZ: world.spawn.z,
      facing: faceYaw,
      cameraZ: camera.position.z,
      cameraAspect: camera.aspect,
      finisher: finisherT > 0,
      bounds: world.bounds,
      objective: mission ?? world.objective,
      pedestal: world.pedestal,
      inChamber: inChamber(player.position.x, player.position.z),
      bossX: fighter?.group.position.x ?? 0,
      bossZ: fighter?.group.position.z ?? 0,
      bossHp: fighter?.hp ?? 0,
      bossVisible: Boolean(fighter?.group.visible),
      bossBarVisible: Boolean(fighter?.hpBar.visible),
      bossBlocked: fighter ? fighterBlocked(fighter.group.position.x, fighter.group.position.z) : false,
      bossLosBlocked: fighter ? segmentHitsWall(camera.position.x, camera.position.z, fighter.group.position.x, fighter.group.position.z) : false,
      cameraX: camera.position.x,
      cameraY: camera.position.y,
      maxJumpH: (JUMP_SPEED * JUMP_SPEED) / (2 * world.gravity),
      speed: planar,
      velX,
      velZ,
      moveX,
      moveZ,
      warp(x: number, y: number, z: number) {
        player.position.set(x, y, z)
        vy = 0
        velX = 0
        velZ = 0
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
      jumpRing(player.position.clone())
    }
  }

  function setCombatHud(hud: CombatHud | null) {
    if (!fighter || !hud) return
    fighter.name = hud.name
    fighter.hp = hud.hp
    fighter.maxHp = hud.maxHp
    fighter.boss = Boolean(hud.boss) || (fighter.boss && inChamber(player.position.x, player.position.z))
    updateHpBar(fighter.hpBar, hud.name, hud.hp, hud.maxHp, fighter.boss)
  }

  function spawnChallenger(hud: CombatHud) {
    if (fighter) {
      world.root.remove(fighter.group)
    }
    const boss = Boolean(hud.boss)
    const group = createBlockyFoe(boss ? 0x5c6bc0 : 0x66bb6a, boss ? 2 : 1, boss, boss ? 'boss' : 'enemy')
    const inBossRoom = inChamber(player.position.x, player.position.z) && world.chamber
    const zones = world.spawnZones?.length ? world.spawnZones : [world.pedestal]
    const spot = inBossRoom && world.chamber ? world.chamber.bossSpawn : zones[Math.max(0, (hud.wave ?? 1) - 1) % zones.length]
    world.pedestal = spot
    group.position.set(spot.x, spot.top, spot.z)
    if (inBossRoom) pushBossOut(group)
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
      zone: inBossRoom && world.chamber
        ? { minX: world.chamber.minX + 1, maxX: world.chamber.maxX - 1, minZ: world.chamber.minZ + 1, maxZ: world.chamber.maxZ - 1 }
        : { minX: spot.x - 3.5, maxX: spot.x + 3.5, minZ: spot.z - 2.2, maxZ: spot.z + 2.2 },
      hpBar,
    }
    group.visible = true
    group.userData.combatHidden = false
    world.fighter = fighter
    if (inBossRoom) {
      world.objective = { x: group.position.x, z: group.position.z, label: 'Boss' }
      const target = world.targets.find((item) => item.kind === 'enemy' || item.kind === 'rival' || item.kind === 'fighter')
      if (target) target.radius = 4.2
    }
    burst(boss ? 0xff1744 : 0x40c4ff, group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 22)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.1, 10, 12),
      new THREE.MeshBasicMaterial({ color: boss ? 0xff1744 : 0xfff176, transparent: true, opacity: 0.5 }),
    )
    beam.position.set(spot.x, 5, spot.z)
    scene.add(beam)
    window.setTimeout(() => {
      scene.remove(beam)
      beam.geometry.dispose()
      ;(beam.material as THREE.Material).dispose()
    }, 900)
    options.onSpawn?.(boss)
    syncTarget()
  }

  function strike(): StrikeResult {
    punchT = 0.25
    shake = 0.12
    localAction = 'punch'
    options.onSfx?.(options.worldId === 'rivals' ? 'laser' : 'punch')
    if (options.worldId === 'rivals') {
      if (fireCool > 0) return 'miss'
      fireCool = 0.18
      const dir = new THREE.Vector3(Math.sin(faceYaw), 0.02, Math.cos(faceYaw))
      const origin = player.position.clone().add(new THREE.Vector3(0, 1.25, 0)).add(dir.clone().multiplyScalar(0.6))
      spawnBolt(origin, dir, 0x00e5ff, true, false)
      burst(0x00e5ff, origin, 6)
      return 'miss'
    }
    for (const crate of crates) {
      if (crate.broken) continue
      if (Math.hypot(player.position.x - crate.x, player.position.z - crate.z) < 1.7) {
        smashCrate(crate.id)
        burst(0xffeb3b, crate.mesh.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 10)
        popup('POW!', crate.mesh.position.clone().add(new THREE.Vector3(0, 1.3, 0)))
        return 'crate'
      }
    }
    syncTarget()
    const foe = world.targets.find((item) => item.kind === 'enemy' || item.kind === 'fighter')
    if (foe && Math.hypot(player.position.x - foe.x, player.position.z - foe.z) < foe.radius + 1.2) {
      faceYaw = Math.atan2(foe.x - player.position.x, foe.z - player.position.z)
      player.rotation.y = faceYaw
      return 'enemy'
    }
    popup('WHIFF', player.position.clone().add(new THREE.Vector3(0, 2, 0)), '#eceff1')
    return 'miss'
  }

  function celebrateKo() {
    const at = fighter?.group.position.clone() ?? player.position.clone()
    burst(0xffd54f, at.clone().add(new THREE.Vector3(0, 1.2, 0)), 28)
    burst(0xff4081, at.clone().add(new THREE.Vector3(0, 1.6, 0)), 18)
    burst(0x40c4ff, at.clone().add(new THREE.Vector3(0, 1.4, 0)), 16)
    for (let i = 0; i < 10; i++) {
      const coin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.06), new THREE.MeshBasicMaterial({ color: 0xffca28 }))
      coin.position.copy(at).add(new THREE.Vector3(0, 1, 0))
      coin.userData.v = new THREE.Vector3((Math.random() - 0.5) * 6, 4 + Math.random() * 4, (Math.random() - 0.5) * 6)
      coin.userData.life = 0.8
      scene.add(coin)
      particles.push(coin)
    }
    popup('KO!', at.clone().add(new THREE.Vector3(0, 2.2, 0)), '#ffeb3b')
    popup('+ COINS!', at.clone().add(new THREE.Vector3(0.4, 2.8, 0)), '#ffd54f')
  }

  resize()
  tick()

  return {
    setCameraMode(mode) {
      cameraMode = mode
    },
    setMove(x, y) {
      if (inputLocked) {
        moveX = 0
        moveZ = 0
        return
      }
      moveX = Number.isFinite(x) ? x : 0
      moveZ = Number.isFinite(y) ? y : 0
    },
    clearInput() {
      moveX = 0
      moveZ = 0
      keys.clear()
      velX = 0
      velZ = 0
    },
    setInputLocked(locked) {
      inputLocked = locked
      if (locked) {
        moveX = 0
        moveZ = 0
        keys.clear()
        velX = 0
        velZ = 0
      }
    },
    look(dx, dy) {
      camYaw -= dx * 0.005
      pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -0.85, 0.7)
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
        if (fx === 'laser' || fx === 'finisher') {
          const trail = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.1, 2.8),
            new THREE.MeshBasicMaterial({ color: fx === 'finisher' ? 0xfff176 : 0x00e5ff, transparent: true, opacity: 0.85 }),
          )
          trail.position.copy(player.position).add(new THREE.Vector3(0, 1.2, 0)).lerp(at, 0.5)
          trail.lookAt(at)
          trail.userData.v = new THREE.Vector3()
          trail.userData.life = 0.22
          scene.add(trail)
          particles.push(trail)
        }
        popup(fx === 'finisher' ? 'MEGA HIT!' : fx === 'laser' ? 'LOCKED ON!' : 'POW!', at.clone().add(new THREE.Vector3(0, 0.8, 0)))
      }
    },
    strike,
    celebrateKo,
    playFinisher(kind) {
      finisherKind = kind
      finisherT = 1.8
      finisherHit = false
      celebrateKo()
      options.onFinisher?.({ active: true, callout: kind === 'beam' ? 'SUPER BEAM!' : 'ULTIMATE FINISHER!' })
      if (fighter) {
        const dx = fighter.group.position.x - player.position.x
        const dz = fighter.group.position.z - player.position.z
        faceYaw = Math.atan2(dx, dz)
      }
    },
    skipFinisher() {
      if (finisherT > 0) finisherT = 0.02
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
      velX = 0
      velZ = 0
      onGround = true
      emoteId = null
      localAction = ''
      faceYaw = FACE_ARENA
      camYaw = 0
      player.rotation.x = 0
      player.rotation.y = FACE_ARENA
      player.scale.set(1, 1, 1)
      camReady = false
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
    setPetStage(stage) {
      const visible = pet.visible
      scene.remove(pet)
      pet = createPet(stage, options.avatar.pet)
      pet.visible = visible
      scene.add(pet)
    },
    setCombatPaused(paused) {
      combatPaused = paused
    },
    setCombatHud,
    spawnChallenger,
    setMission(next) {
      mission = next
      ringsGot = 0
      rainLeft = 0
      for (const ring of world.rings) ring.visible = next?.id === 'rings'
      if (next) {
        world.objective = { x: next.x, z: next.z, label: next.label }
      } else if (fighter) {
        fighter.group.visible = true
        fighter.group.userData.combatHidden = false
      }
    },
    hideFighter() {
      if (fighter) {
        fighter.group.visible = false
        fighter.group.userData.combatHidden = true
      }
    },
    dropLoot() {
      if (loot) {
        scene.remove(loot)
        loot = null
      }
      const at = fighter?.group.position ?? player.position
      loot = new THREE.Group()
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.7), new THREE.MeshLambertMaterial({ color: 0xffc107, emissive: 0xff8f00 }))
      chest.position.y = 0.4
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), new THREE.MeshLambertMaterial({ color: 0x76ff03, emissive: 0x33691e }))
      key.position.set(0.2, 0.95, 0)
      loot.add(chest, key)
      loot.position.set(at.x, at.y, at.z)
      scene.add(loot)
      burst(0xffd54f, loot.position.clone().add(new THREE.Vector3(0, 1, 0)), 18)
    },
    getObjective() {
      if (fighter && !fighter.group.userData.combatHidden && inChamber(player.position.x, player.position.z)) {
        return { x: fighter.group.position.x, z: fighter.group.position.z, label: 'Boss' }
      }
      if (mission?.id === 'rings') {
        const next = world.rings.find((ring) => ring.visible)
        if (next) return { x: next.position.x, z: next.position.z, label: mission.label }
      }
      return mission ?? world.objective
    },
    dash() {
      dashT = 0.45
    },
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
      envTarget.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

function addBlockyClouds(scene: THREE.Scene, worldId: WorldId) {
  const group = new THREE.Group()
  scene.add(group)
  if (worldId === 'rocket' || worldId === 'science') return group
  const spots: [number, number, number][] = [
    [-18, 16, -28],
    [12, 18, -32],
    [26, 15, 8],
    [-28, 17, 14],
    [4, 19, 30],
    [-8, 20, -8],
  ]
  for (const [x, y, z] of spots) {
    const cloud = new THREE.Group()
    const matCloud = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 })
    const a = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 1.6), matCloud)
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 1.3), matCloud)
    b.position.set(1.3, 0.3, 0.1)
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 1.2), matCloud)
    c.position.set(-1.3, 0.2, -0.1)
    cloud.add(a, b, c)
    cloud.position.set(x, y, z)
    group.add(cloud)
  }
  return group
}

function addSky(scene: THREE.Scene, worldId: WorldId, bottom: number, top: number) {
  void bottom
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512)
    if (worldId === 'history') {
      gradient.addColorStop(0, '#ff8a65')
      gradient.addColorStop(0.45, '#ffcc80')
      gradient.addColorStop(1, '#ffe0b2')
    } else if (worldId === 'rocket') {
      gradient.addColorStop(0, '#02030a')
      gradient.addColorStop(0.55, '#1a237e')
      gradient.addColorStop(1, '#311b92')
    } else if (worldId === 'rivals') {
      gradient.addColorStop(0, '#29b6f6')
      gradient.addColorStop(0.42, '#81d4fa')
      gradient.addColorStop(0.78, '#e1f5fe')
      gradient.addColorStop(1, '#fff8e1')
    } else if (worldId === 'science') {
      gradient.addColorStop(0, '#4a148c')
      gradient.addColorStop(0.5, '#7c4dff')
      gradient.addColorStop(1, '#ea80fc')
    } else {
      gradient.addColorStop(0, `#${top.toString(16).padStart(6, '0')}`)
      gradient.addColorStop(0.55, '#81d4fa')
      gradient.addColorStop(1, '#fff3d6')
    }
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 1024, 512)
    const sunX = worldId === 'rivals' ? 780 : 760
    const sunY = 110
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120)
    glow.addColorStop(0, 'rgba(255,249,196,0.95)')
    glow.addColorStop(0.35, 'rgba(255,213,79,0.45)')
    glow.addColorStop(1, 'rgba(255,213,79,0)')
    ctx.fillStyle = glow
    ctx.fillRect(sunX - 130, sunY - 130, 260, 260)
    ctx.fillStyle = '#fffde7'
    ctx.beginPath()
    ctx.arc(sunX, sunY, 28, 0, Math.PI * 2)
    ctx.fill()
    if (worldId === 'rocket') {
      ctx.fillStyle = '#ffffff'
      for (let i = 0; i < 80; i++) ctx.fillRect((i * 47) % 1024, (i * 29) % 280, 2, 2)
    }
    ctx.fillStyle = 'rgba(255,255,255,0.78)'
    for (const [x, y] of [[90, 120], [250, 86], [430, 140], [610, 100]] as [number, number][]) {
      ctx.fillRect(x, y, 70, 18)
      ctx.fillRect(x + 16, y - 12, 36, 16)
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 20),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false }),
  )
  scene.add(dome)
  return dome
}
