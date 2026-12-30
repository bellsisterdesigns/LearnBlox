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

const JUMP_SPEED = 12
const STEP = 0.55
const RADIUS = 0.38
const HEIGHT = 2.2

export function createEngine(options: EngineOptions): EngineApi {
  const renderer = new THREE.WebGLRenderer({
    canvas: options.canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  applyRendererLook(renderer)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 240)
  const world = buildWorld(options.worldId, {
    eraId: options.eraId,
    planetId: options.planetId,
    rocketPower: options.rocketPower,
  })
  const lights = worldLights(options.worldId)
  const hemi = new THREE.HemisphereLight(lights.sky, lights.ground, lights.hemi)
  const sun = new THREE.DirectionalLight(lights.sun, lights.sunI)
  sun.position.set(10, 18, 8)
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
  addSky(scene, options.worldId, world.sky, world.skyTop)
  const envTarget = applySkyEnvironment(renderer, scene, world.skyTop, world.sky)
  scene.fog = worldFog(options.worldId, world.sky)

  const player = createAvatar(options.avatar)
  player.position.copy(world.spawn)
  player.rotation.y = 0
  scene.add(player)

  let pet = createPet(options.petStage)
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

  let cameraMode: CameraMode = 'third'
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
  let dustT = 0
  let moteT = 0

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
    if (!group.visible) return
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
    const rawDt = clock.getDelta()
    const dt = Math.min(0.05, rawDt)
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
      let speed = dashT > 0 ? 13.5 : 7.4
      for (const pad of world.pads) {
        if (pad.kind === 'speed' && Math.hypot(player.position.x - pad.x, player.position.z - pad.z) < pad.r) speed *= 1.55
      }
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
      player.position.x = THREE.MathUtils.clamp(player.position.x, -world.bounds, world.bounds)
      player.position.z = THREE.MathUtils.clamp(player.position.z, -world.bounds, world.bounds)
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
    if (onGround) {
      for (const pad of world.pads) {
        if (pad.kind === 'jump' && Math.hypot(player.position.x - pad.x, player.position.z - pad.z) < pad.r) {
          vy = 15.5
          onGround = false
          options.onJump?.()
          jumpRing(player.position.clone())
        }
      }
    }
    if (walking && onGround) {
      dustT += dt
      if (dustT > 0.16) {
        dustT = 0
        puff(options.worldId === 'history' ? 0xe0b15a : options.worldId === 'rocket' ? 0x90a4ae : 0xc5e1a5, player.position.clone())
      }
    }
    if (options.worldId === 'science' || options.worldId === 'rocket') {
      moteT += dt
      if (moteT > 0.22) {
        moteT = 0
        puff(options.worldId === 'science' ? 0xea80fc : 0x80d8ff, player.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 1.4, (Math.random() - 0.5) * 6)), 1)
      }
    }
    if (options.worldId === 'rocket' && moteT === 0) {
      puff(0xff6d00, new THREE.Vector3(0, 0.25, -2), 2)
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
      if (ringsGot >= 3) {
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
        player.userData.emoteBob = 0
        if (cameraBeforeEmote) {
          cameraMode = cameraBeforeEmote
          cameraBeforeEmote = null
        }
      }
    } else {
      player.rotation.y = yaw
      swingLimbs(player, time, walking, !onGround)
    }

    player.visible = cameraMode === 'third' || Boolean(emoteId)

    if (pet.visible) {
      const rightX = Math.cos(yaw)
      const rightZ = -Math.sin(yaw)
      const fwdX = -Math.sin(yaw)
      const fwdZ = -Math.cos(yaw)
      const follow = player.position.clone().add(new THREE.Vector3(rightX * 1.25 + fwdX * 0.7, 0, rightZ * 1.25 + fwdZ * 0.7))
      pet.position.lerp(follow, 1 - Math.pow(0.0008, dt))
      pet.position.y = player.position.y + 0.12 + Math.abs(Math.sin(time * 9)) * 0.28
      pet.rotation.y = yaw
      const tail = pet.userData.tail as THREE.Mesh | undefined
      if (tail) tail.rotation.y = Math.sin(time * 8) * 0.55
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

    const eye = player.position.clone().add(new THREE.Vector3(0, 1.85, 0))
    const shakeX = shake > 0 ? (Math.random() - 0.5) * 0.12 : 0
    if (cameraMode === 'first' && !emoteId) {
      camera.position.copy(eye)
      camera.position.x += shakeX
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    } else {
      const dist = 6
      const shoulder = 0.85
      const backX = -Math.sin(yaw) * dist + Math.cos(yaw) * shoulder
      const backZ = -Math.cos(yaw) * dist - Math.sin(yaw) * shoulder
      camera.position.set(player.position.x + backX + shakeX, player.position.y + 3.2 - pitch * 1.1, player.position.z + backZ)
      camera.lookAt(
        player.position.x - Math.sin(yaw) * 3.2,
        player.position.y + 1.65 + pitch * 1.4,
        player.position.z - Math.cos(yaw) * 3.2,
      )
    }

    if (fighter?.group.visible) {
      const bar = fighter.hpBar
      const worldPos = new THREE.Vector3()
      bar.getWorldPosition(worldPos)
      const projected = worldPos.clone().project(camera)
      const baseY = fighter.boss ? 3.6 : 2.15
      bar.position.y = projected.y > 0.62 ? baseY - (projected.y - 0.62) * 2.4 : baseY
    }

    renderer.render(scene, camera)

    const debug = {
      ...pose(),
      nearby: nearby()?.id ?? null,
      cameraMode,
      remotes: remotes.size,
      spawnX: world.spawn.x,
      spawnZ: world.spawn.z,
      facing: player.rotation.y,
      cameraZ: camera.position.z,
      bounds: world.bounds,
      objective: mission ?? world.objective,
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
      jumpRing(player.position.clone())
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
    const zones = world.spawnZones?.length ? world.spawnZones : [world.pedestal]
    const spot = zones[Math.max(0, (hud.wave ?? 1) - 1) % zones.length]
    world.pedestal = spot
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
    group.visible = true
    world.fighter = fighter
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
        if (fx === 'laser') {
          const trail = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.08, 2.4),
            new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.8 }),
          )
          trail.position.copy(player.position).add(new THREE.Vector3(0, 1.2, 0)).lerp(at, 0.5)
          trail.lookAt(at)
          trail.userData.v = new THREE.Vector3()
          trail.userData.life = 0.18
          scene.add(trail)
          particles.push(trail)
        }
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
    setPetStage(stage) {
      const visible = pet.visible
      scene.remove(pet)
      pet = createPet(stage)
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
      for (const ring of world.rings) ring.visible = next?.id === 'rings'
      if (next) {
        world.objective = { x: next.x, z: next.z, label: next.label }
      }
    },
    hideFighter() {
      if (fighter) fighter.group.visible = false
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

function addSky(scene: THREE.Scene, worldId: WorldId, bottom: number, top: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256)
    if (worldId === 'history') {
      gradient.addColorStop(0, '#ff8a65')
      gradient.addColorStop(0.45, '#ffcc80')
      gradient.addColorStop(1, '#ffe0b2')
    } else if (worldId === 'rocket') {
      gradient.addColorStop(0, '#02030a')
      gradient.addColorStop(0.55, '#1a237e')
      gradient.addColorStop(1, '#311b92')
    } else if (worldId === 'rivals') {
      gradient.addColorStop(0, '#4fc3f7')
      gradient.addColorStop(0.55, '#81d4fa')
      gradient.addColorStop(1, '#e1f5fe')
    } else if (worldId === 'science') {
      gradient.addColorStop(0, '#4a148c')
      gradient.addColorStop(0.5, '#7c4dff')
      gradient.addColorStop(1, '#ea80fc')
    } else {
      gradient.addColorStop(0, `#${top.toString(16).padStart(6, '0')}`)
      gradient.addColorStop(1, `#${bottom.toString(16).padStart(6, '0')}`)
    }
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 512, 256)
    if (worldId === 'rocket') {
      ctx.fillStyle = '#ffffff'
      for (let i = 0; i < 80; i++) ctx.fillRect((i * 47) % 512, (i * 29) % 180, 2, 2)
    }
    if (worldId === 'rivals') {
      ctx.fillStyle = '#fff176'
      ctx.beginPath()
      ctx.arc(410, 52, 24, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.88)'
      for (const [x, y] of [[70, 64], [190, 46], [300, 78]] as [number, number][]) {
        ctx.fillRect(x, y, 48, 14)
        ctx.fillRect(x + 12, y - 10, 26, 12)
      }
    }
    if (worldId === 'rocket') {
      ctx.fillStyle = 'rgba(234,128,252,0.28)'
      ctx.beginPath()
      ctx.ellipse(360, 70, 90, 36, 0.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#29b6f6'
      ctx.beginPath()
      ctx.arc(120, 78, 18, 0, Math.PI * 2)
      ctx.fill()
    }
    if (worldId === 'math' || worldId === 'history') {
      ctx.fillStyle = worldId === 'history' ? '#ff7043' : '#fff176'
      ctx.beginPath()
      ctx.arc(400, 58, 22, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.82)'
      for (const [x, y] of [[80, 70], [180, 50], [280, 84]] as [number, number][]) {
        ctx.fillRect(x, y, 46, 14)
        ctx.fillRect(x + 12, y - 10, 28, 12)
      }
    }
    if (worldId === 'rivals') {
      ctx.fillStyle = '#1565c0'
      for (let i = 0; i < 12; i++) ctx.fillRect(20 + i * 42, 168 - (i % 4) * 14, 28, 70)
      ctx.fillStyle = '#00e5ff'
      for (let i = 0; i < 12; i++) ctx.fillRect(26 + i * 42, 176 - (i % 4) * 14, 6, 8)
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(150, 28, 18),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide }),
  )
  scene.add(dome)
}
