import * as THREE from 'three'
import { emoteById, emoteFromAction } from './emotes'
import {
  applyEmote,
  createAvatar,
  createFirstPersonTool,
  createNameTag,
  createPet,
  swingLimbs,
} from './models'
import type {
  CameraMode,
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

export function createEngine(options: EngineOptions): EngineApi {
  const renderer = new THREE.WebGLRenderer({
    canvas: options.canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(70, 1, 0.08, 120)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.05)
  const sun = new THREE.DirectionalLight(0xffffff, 0.85)
  sun.position.set(8, 16, 6)
  scene.add(hemi, sun)

  const world = buildWorld(options.worldId, {
    eraId: options.eraId,
    planetId: options.planetId,
    rocketPower: options.rocketPower,
  })
  scene.background = new THREE.Color(world.sky)
  scene.add(world.root)

  const player = createAvatar(options.avatar)
  player.position.copy(world.spawn)
  scene.add(player)

  const pet = createPet(options.petStage)
  pet.visible = !options.petSleeping
  scene.add(pet)

  const toolKind =
    options.worldId === 'rivals' ? 'blaster' : options.worldId === 'rocket' ? 'pickaxe' : 'glove'
  const tool = createFirstPersonTool(toolKind)
  camera.add(tool)
  scene.add(camera)

  const collected = new Set(options.collectedCoins)
  for (const coin of world.coins) coin.mesh.visible = !collected.has(coin.id)

  let cameraMode: CameraMode = 'first'
  let yaw = Math.PI
  let pitch = 0
  let moveX = 0
  let moveZ = 0
  let vy = 0
  let onGround = true
  let punchT = 0
  let hitFlash = 0
  let walking = false
  let localAction = ''
  let emoteId: string | null = null
  let emoteT = 0
  let emoteDuration = 0
  let cameraBeforeEmote: CameraMode | null = null
  const remotes = new Map<string, RemoteActor>()
  const keys = new Set<string>()
  const clock = new THREE.Clock()
  let raf = 0
  let disposed = false

  const particles: THREE.Mesh[] = []

  function resize() {
    const width = options.canvas.clientWidth || window.innerWidth
    const height = options.canvas.clientHeight || window.innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / Math.max(1, height)
    camera.updateProjectionMatrix()
  }

  function collides(x: number, y: number, z: number) {
    const r = 0.38
    const feet = y
    const head = y + 1.8
    for (const c of world.colliders) {
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ && head > c.minY && feet < c.maxY) {
        return c
      }
    }
    return null
  }

  function groundHeight(x: number, z: number, y: number) {
    let ground = 0
    for (const c of world.colliders) {
      if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && y + 0.2 >= c.maxY && c.maxY > ground) {
        ground = c.maxY
      }
    }
    return ground
  }

  function burst(color: number, at: THREE.Vector3) {
    for (let i = 0; i < 10; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color }))
      p.position.copy(at)
      p.userData.v = new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6)
      p.userData.life = 0.45
      scene.add(p)
      particles.push(p)
    }
  }

  function nearby(): WorldTarget | null {
    let best: WorldTarget | null = null
    let bestDist = 999
    for (const target of world.targets) {
      const dx = player.position.x - target.x
      const dz = player.position.z - target.z
      const dist = Math.hypot(dx, dz)
      if (dist < target.radius + 0.6 && dist < bestDist) {
        best = target
        bestDist = dist
      }
    }
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(0, 0), camera)
    for (const target of world.targets) {
      const hit = ray.ray.distanceToPoint(new THREE.Vector3(target.x, target.y, target.z))
      const ahead = new THREE.Vector3(target.x, target.y, target.z).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()))
      if (hit < 1.4 && ahead > 0 && ahead < 14) return target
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

  function tick() {
    if (disposed) return
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.033, clock.getDelta())
    const time = clock.elapsedTime
    world.update(dt, time)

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
      const speed = 7.2
      const sin = Math.sin(yaw)
      const cos = Math.cos(yaw)
      const vx = (inputX * cos + inputZ * sin) * speed
      const vz = (-inputX * sin + inputZ * cos) * speed
      const nextX = player.position.x + vx * dt
      const nextZ = player.position.z + vz * dt
      if (!collides(nextX, player.position.y, player.position.z)) player.position.x = nextX
      if (!collides(player.position.x, player.position.y, nextZ)) player.position.z = nextZ
      player.position.x = THREE.MathUtils.clamp(player.position.x, -24, 24)
      player.position.z = THREE.MathUtils.clamp(player.position.z, -24, 24)
    }

    vy -= world.gravity * dt
    player.position.y += vy * dt
    const ground = groundHeight(player.position.x, player.position.z, player.position.y)
    if (player.position.y <= ground) {
      player.position.y = ground
      vy = 0
      onGround = true
    } else {
      onGround = false
    }

    if (emoteId) {
      emoteT += dt
      applyEmote(player, emoteId, emoteT, emoteDuration)
      const bob = Number(player.userData.emoteBob ?? 0)
      if (emoteId === 'dance') player.position.y = ground + bob
      if (emoteId === 'backflip') player.position.y = ground + Math.sin(Math.min(1, emoteT / emoteDuration) * Math.PI) * 1.4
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

    const showSelf = cameraMode === 'third' || Boolean(emoteId)
    player.visible = showSelf
    if (emoteId) player.rotation.y = yaw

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

    for (const coin of world.coins) {
      if (!coin.mesh.visible) continue
      coin.mesh.rotation.y += dt * 2.4
      if (coin.mesh.position.distanceTo(player.position) < 1.15) {
        coin.mesh.visible = false
        collected.add(coin.id)
        burst(0xffca28, coin.mesh.position.clone())
        options.onCoin(coin.id)
      }
    }

    if (punchT > 0) {
      punchT -= dt
      tool.position.z = -0.15 - Math.sin((0.25 - punchT) * 18) * 0.2
      localAction = localAction.startsWith('emote:') ? localAction : 'punch'
    } else {
      tool.position.z = 0
      if (localAction === 'punch') localAction = ''
    }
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

    if (hitFlash > 0) hitFlash -= dt

    const eye = player.position.clone().add(new THREE.Vector3(0, 1.55, 0))
    if (cameraMode === 'first' && !emoteId) {
      camera.position.copy(eye)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    } else {
      const back = new THREE.Vector3(Math.sin(yaw) * 5.2, 2.6, Math.cos(yaw) * 5.2)
      camera.position.copy(player.position).add(back)
      camera.lookAt(player.position.x, player.position.y + 1.3, player.position.z)
    }

    renderer.render(scene, camera)

    const debug = {
      ...pose(),
      nearby: nearby()?.id ?? null,
      cameraMode,
      remotes: remotes.size,
      spawnX: world.spawn.x,
      spawnZ: world.spawn.z,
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
      vy = world.gravity < 12 ? 5.4 : 8.2
      onGround = false
    }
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
      localAction = fx
      const target = nearby() ?? world.targets[0]
      if (target) burst(fx === 'laser' ? 0x00e5ff : fx === 'mine' ? 0x40c4ff : 0xffeb3b, new THREE.Vector3(target.x, target.y + 0.6, target.z))
      hitFlash = 0.2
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
