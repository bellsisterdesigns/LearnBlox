import * as THREE from 'three'
import type { Collider, WorldId, WorldTarget } from './types'
import { addOutline, box, createBlockyFoe, createCoin, createHpBar, mat } from './models'
import type { PowerKind } from './types'
import type { TexKind } from './textures'

export interface WorldFighter {
  id: string
  group: THREE.Group
  name: string
  hp: number
  maxHp: number
  boss: boolean
  zone: { minX: number; maxX: number; minZ: number; maxZ: number }
  hpBar: THREE.Sprite
}

export interface BuiltWorld {
  root: THREE.Group
  colliders: Collider[]
  targets: WorldTarget[]
  coins: { id: string; mesh: THREE.Group }[]
  spawn: THREE.Vector3
  sky: number
  skyTop: number
  gravity: number
  pedestal: { x: number; z: number; top: number }
  fighter: WorldFighter | null
  bounds: number
  pads: { kind: 'jump' | 'speed'; x: number; z: number; r: number; y?: number }[]
  missions: { id: string; label: string; x: number; y: number; z: number }[]
  objective: { x: number; z: number; label: string }
  rings: THREE.Object3D[]
  spawnZones: { x: number; z: number; top: number }[]
  crates?: WorldCrate[]
  orbs?: WorldOrb[]
  drones?: WorldDrone[]
  flags?: THREE.Object3D[]
  trophy?: THREE.Object3D | null
  crown?: { mesh: THREE.Object3D; x: number; y: number; z: number } | null
  cover?: { x: number; z: number }[]
  portals?: { id: string; label: string; x: number; y: number; z: number; r: number; tx: number; ty: number; tz: number }[]
  chamber?: {
    minX: number
    maxX: number
    minZ: number
    maxZ: number
    bossSpawn: { x: number; z: number; top: number }
    waypoints: { x: number; z: number }[]
  }
  update: (dt: number, time: number) => void
}

export interface WorldCrate {
  id: string
  mesh: THREE.Group
  x: number
  y: number
  z: number
  broken: boolean
}

export interface WorldOrb {
  id: string
  kind: PowerKind
  mesh: THREE.Object3D
  x: number
  y: number
  z: number
  taken: boolean
}

export interface WorldDrone {
  id: string
  mesh: THREE.Object3D
  hp: number
}

function addCollider(list: Collider[], mesh: THREE.Mesh, w: number, h: number, d: number) {
  const { x, y, z } = mesh.position
  list.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: y - h / 2,
    maxY: y + h / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  })
}

function solid(
  root: THREE.Group,
  colliders: Collider[],
  w: number,
  h: number,
  d: number,
  color: number,
  x: number,
  y: number,
  z: number,
  kind: TexKind = 'studs',
) {
  const mesh = addOutline(box(w, h, d, color, x, y, z, kind))
  root.add(mesh)
  addCollider(colliders, mesh, w, h, d)
  if (w >= 1.4 && d >= 1.2) {
    const trim = 0xefebe9
    root.add(box(w + 0.08, 0.08, 0.08, trim, x, y + h / 2 + 0.02, z + d / 2))
    root.add(box(w + 0.08, 0.08, 0.08, trim, x, y + h / 2 + 0.02, z - d / 2))
    root.add(box(0.08, 0.08, d + 0.08, trim, x + w / 2, y + h / 2 + 0.02, z))
    root.add(box(0.08, 0.08, d + 0.08, trim, x - w / 2, y + h / 2 + 0.02, z))
  }
  return mesh
}

function glowHalo(root: THREE.Group, color: number, x: number, y: number, z: number, radius = 0.7) {
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 10),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, depthWrite: false }),
  )
  halo.position.set(x, y, z)
  halo.userData.halo = true
  root.add(halo)
  return halo
}

function wavingFlag(root: THREE.Group, flags: THREE.Object3D[], x: number, z: number, color: number) {
  root.add(box(0.1, 3.4, 0.1, 0xefebe9, x, 1.7, z))
  const cloth = box(1.15, 0.72, 0.06, color, x + 0.58, 2.85, z)
  cloth.userData.flag = true
  root.add(cloth)
  flags.push(cloth)
}

function stadiumArch(root: THREE.Group, x: number, z: number, color: number) {
  root.add(box(0.28, 5.4, 0.28, color, x - 2.2, 2.7, z, 'metal'))
  root.add(box(0.28, 5.4, 0.28, color, x + 2.2, 2.7, z, 'metal'))
  root.add(box(4.7, 0.28, 0.28, color, x, 5.4, z, 'neon'))
  glowHalo(root, color, x, 5.4, z, 0.55)
}

function makeCrate(root: THREE.Group, crates: WorldCrate[], id: string, x: number, y: number, z: number, color: number) {
  const mesh = new THREE.Group()
  const body = box(0.9, 0.9, 0.9, color, 0, 0.45, 0, 'studs')
  body.material = mat(color, { emissive: color, emissiveIntensity: 0.35 })
  mesh.add(body)
  mesh.add(box(0.96, 0.1, 0.96, 0xfff176, 0, 0.92, 0))
  mesh.position.set(x, y, z)
  root.add(mesh)
  glowHalo(root, color, x, y + 0.7, z, 0.62)
  crates.push({ id, mesh, x, y, z, broken: false })
}

function makeOrb(root: THREE.Group, orbs: WorldOrb[], id: string, kind: PowerKind, x: number, y: number, z: number) {
  const color = kind === 'magnet' ? 0xffd54f : kind === 'speed' ? 0x76ff03 : 0x40c4ff
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 14, 12),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.2 }),
  )
  mesh.position.set(x, y, z)
  root.add(mesh)
  glowHalo(root, color, x, y, z, 0.55)
  orbs.push({ id, kind, mesh, x, y, z, taken: false })
}

function makeDrone(root: THREE.Group, drones: WorldDrone[], id: string, x: number, y: number, z: number, color: number) {
  const mesh = new THREE.Group()
  mesh.add(box(0.7, 0.28, 0.7, color, 0, 0, 0, 'neon'))
  mesh.add(box(0.18, 0.18, 0.18, 0xfff176, 0.42, 0, 0))
  mesh.add(box(0.18, 0.18, 0.18, 0xfff176, -0.42, 0, 0))
  mesh.position.set(x, y, z)
  root.add(mesh)
  glowHalo(root, color, x, y, z, 0.5)
  drones.push({ id, mesh, hp: 1 })
}

function emptyExtras(): Pick<BuiltWorld, 'crates' | 'orbs' | 'drones' | 'flags' | 'trophy' | 'crown' | 'cover' | 'portals' | 'chamber'> {
  return { crates: [], orbs: [], drones: [], flags: [], trophy: null, crown: null, cover: [], portals: [], chamber: undefined }
}

function energyCurtain(root: THREE.Group, color: number, x: number, y: number, z: number) {
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.4),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38, side: THREE.DoubleSide }),
  )
  curtain.position.set(x, y, z)
  curtain.userData.curtain = true
  root.add(curtain)
  glowHalo(root, color, x, y, z, 1.3)
  return curtain
}

function addCoins(root: THREE.Group, spots: [number, number, number][]) {
  return spots.map((spot, i) => {
    const mesh = createCoin()
    mesh.position.set(spot[0], spot[1], spot[2])
    root.add(mesh)
    return { id: `coin-${i + 1}`, mesh }
  })
}

function neonSign(root: THREE.Group, text: string, color: number, x: number, y: number, z: number, width = 6.4) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = 'rgba(8,10,16,0.15)'
    ctx.fillRect(0, 0, 512, 128)
    ctx.font = 'bold 72px Inter, sans-serif'
    const measured = ctx.measureText(text).width
    if (measured > 470) ctx.font = `bold ${Math.floor(72 * (470 / measured))}px Inter, sans-serif`
    ctx.textAlign = 'center'
    ctx.shadowColor = `#${color.toString(16).padStart(6, '0')}`
    ctx.shadowBlur = 24
    ctx.fillStyle = '#ffffff'
    ctx.fillText(text, 256, 86)
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }))
  sprite.scale.set(width, width * 0.25, 1)
  sprite.position.set(x, y, z)
  root.add(sprite)
  root.add(box(width + 0.2, 0.12, 0.12, color, x, y - 0.85, z))
  return sprite
}

function floorRing(root: THREE.Group, color: number, radius = 4.2) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius, radius + 0.28, 40),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.04
  root.add(ring)
}

function stairs(root: THREE.Group, colliders: Collider[], x: number, z: number, steps: number, color: number, kind: TexKind) {
  for (let i = 0; i < steps; i++) {
    const h = 0.4 * (i + 1)
    solid(root, colliders, 1.6, h, 1.1, color, x, h / 2, z - i * 1.05, kind)
  }
}

function cloud(root: THREE.Group, x: number, y: number, z: number) {
  root.add(box(2.6, 0.8, 1.4, 0xffffff, x, y, z))
  root.add(box(1.4, 0.7, 1.1, 0xf5f5f5, x + 1.1, y + 0.25, z))
  root.add(box(1.2, 0.6, 1, 0xffffff, x - 1.1, y + 0.15, z + 0.2))
}

function torch(root: THREE.Group, x: number, z: number) {
  root.add(box(0.16, 1.6, 0.16, 0x5d4037, x, 0.8, z, 'wood'))
  root.add(box(0.28, 0.18, 0.28, 0x6d4c41, x, 1.62, z))
  const flame = box(0.18, 0.32, 0.18, 0xff7043, x, 1.86, z)
  flame.material = mat(0xff7043, { emissive: 0xff6d00 })
  root.add(flame)
}

function banner(root: THREE.Group, x: number, z: number, color: number) {
  root.add(box(0.12, 3.2, 0.12, 0xefebe9, x, 1.6, z))
  root.add(box(1.1, 0.7, 0.08, color, x + 0.55, 2.7, z))
}

function palm(root: THREE.Group, x: number, z: number) {
  root.add(box(0.35, 2.6, 0.35, 0x6d4c41, x, 1.3, z))
  root.add(box(2.2, 0.22, 0.45, 0x43a047, x, 2.7, z))
  root.add(box(0.45, 0.22, 2.2, 0x66bb6a, x, 2.7, z))
}

function steppedPyramid(root: THREE.Group, colliders: Collider[], x: number, z: number, steps: number, color: number) {
  for (let i = 0; i < steps; i++) {
    const size = 10 - i * 1.35
    const h = 1.15
    solid(root, colliders, size, h, size, color, x, 0.55 + i * h, z, 'sand')
  }
}

function floodlight(root: THREE.Group, x: number, z: number) {
  root.add(box(0.45, 9, 0.45, 0xcfd8dc, x, 4.5, z, 'metal'))
  root.add(box(1.8, 0.35, 1.2, 0xfff59d, x, 9.1, z))
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 5.5, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.18, side: THREE.DoubleSide }),
  )
  cone.position.set(x, 6.2, z + 1.4)
  cone.rotation.x = Math.PI
  root.add(cone)
}

function makeFighter(name: string, color: number, x: number, y: number, z: number, boss = false, face: 'enemy' | 'boss' | 'robot' | 'visor' = 'enemy'): WorldFighter {
  const group = createBlockyFoe(color, boss ? 2 : 1, boss, boss ? 'boss' : face)
  group.position.set(x, y, z)
  const hpBar = createHpBar(name, 3, 3, boss)
  group.add(hpBar)
  return {
    id: 'foe',
    group,
    name,
    hp: 3,
    maxHp: 3,
    boss,
    zone: { minX: -8, maxX: 8, minZ: -10, maxZ: 2 },
    hpBar,
  }
}

function addLearnNode(root: THREE.Group, targets: WorldTarget[], id: string, label: string, x: number, z: number, color: number) {
  const orb = box(0.7, 0.7, 0.7, color, x, 1.15, z)
  orb.material = mat(color, { emissive: color })
  root.add(orb)
  root.add(box(0.9, 0.12, 0.9, 0xffffff, x, 0.08, z))
  targets.push({ id, label, kind: 'learn', x, y: 1.15, z, radius: 3.1 })
}

function addSpawnPad(world: BuiltWorld): BuiltWorld {
  world.root.add(box(2.6, 0.12, 2.6, 0x29b6f6, world.spawn.x, 0.06, world.spawn.z, 'studs'))
  world.root.add(box(1.3, 0.08, 1.3, 0xfff176, world.spawn.x, 0.14, world.spawn.z))
  return world
}

export function buildWorld(
  worldId: WorldId,
  opts: { eraId?: string; planetId?: string; rocketPower?: number },
): BuiltWorld {
  const built =
    worldId === 'history'
      ? buildHistory(opts.eraId ?? 'egypt')
      : worldId === 'rocket'
        ? buildRocket(opts.planetId ?? 'launchpad', opts.rocketPower ?? 0)
        : worldId === 'rivals'
          ? buildRivals()
          : worldId === 'science'
            ? buildScience()
            : buildMath()
  const filled = { ...emptyExtras(), ...built }
  filled.crates = filled.crates ?? []
  filled.orbs = filled.orbs ?? []
  filled.drones = filled.drones ?? []
  filled.flags = filled.flags ?? []
  filled.cover = filled.cover ?? []
  filled.portals = filled.portals ?? []
  filled.chamber = filled.chamber
  return addSpawnPad(filled)
}

function neonEdge(root: THREE.Group, w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
  const trim = 0.1
  root.add(box(w + 0.06, trim, trim, color, x, y + h / 2, z + d / 2, 'neon'))
  root.add(box(w + 0.06, trim, trim, color, x, y + h / 2, z - d / 2, 'neon'))
  root.add(box(trim, trim, d + 0.06, color, x + w / 2, y + h / 2, z, 'neon'))
  root.add(box(trim, trim, d + 0.06, color, x - w / 2, y + h / 2, z, 'neon'))
  root.add(box(trim, h, trim, color, x + w / 2, y, z + d / 2, 'neon'))
  root.add(box(trim, h, trim, color, x - w / 2, y, z + d / 2, 'neon'))
  root.add(box(trim, h, trim, color, x + w / 2, y, z - d / 2, 'neon'))
  root.add(box(trim, h, trim, color, x - w / 2, y, z - d / 2, 'neon'))
}

function chamberWall(
  root: THREE.Group,
  colliders: Collider[],
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  trim: number,
) {
  const mesh = solid(root, colliders, w, h, d, 0x12141c, x, h / 2, z, 'studs')
  const material = mesh.material as THREE.MeshStandardMaterial
  material.transparent = false
  material.opacity = 1
  material.depthWrite = true
  material.depthTest = true
  mesh.userData.chamberWall = true
  neonEdge(root, w, h, d, trim, x, h / 2, z)
}

function addBossChamber(
  root: THREE.Group,
  colliders: Collider[],
  originZ: number,
  trim: number,
): NonNullable<BuiltWorld['chamber']> {
  const half = 18
  const wallH = 10.4
  root.add(box(40, 0.28, 40, 0x0b0d14, 0, -0.12, originZ, 'studs'))
  root.add(box(40, 0.22, 40, 0x07080e, 0, wallH + 0.2, originZ, 'studs'))
  for (let i = -16; i <= 16; i += 4) {
    root.add(box(0.06, 0.04, 36, 0x1c2740, i, 0.04, originZ, 'neon'))
    root.add(box(36, 0.04, 0.06, 0x1c2740, 0, 0.04, originZ + i, 'neon'))
  }
  chamberWall(root, colliders, 40, wallH, 1.4, 0, originZ - half, trim)
  chamberWall(root, colliders, 40, wallH, 1.4, 0, originZ + half, trim)
  chamberWall(root, colliders, 1.4, wallH, 40, -half, originZ, trim)
  chamberWall(root, colliders, 1.4, wallH, 40, half, originZ, trim)
  // Wide Backrooms corridors. Keep the entrance lane clear so the 3P camera is never born inside a wall.
  chamberWall(root, colliders, 1.6, wallH, 11, -7.4, originZ + 1.5, trim)
  chamberWall(root, colliders, 1.6, wallH, 11, 7.4, originZ + 4.5, trim)
  chamberWall(root, colliders, 11, wallH, 1.6, -5.2, originZ + 9.2, trim)
  chamberWall(root, colliders, 11, wallH, 1.6, 5.4, originZ - 3.4, trim)
  chamberWall(root, colliders, 1.6, wallH, 8, -12.6, originZ + 7, trim)
  chamberWall(root, colliders, 1.6, wallH, 8, 12.6, originZ - 2, trim)
  chamberWall(root, colliders, 7.5, wallH, 1.6, 11.2, originZ + 11.4, trim)
  chamberWall(root, colliders, 7.5, wallH, 1.6, -11.2, originZ - 8.6, trim)
  const returnZ = originZ - 14.2
  root.add(box(0.2, 4.4, 0.2, 0x76ff03, -2.2, 2.3, returnZ, 'neon'))
  root.add(box(0.2, 4.4, 0.2, 0x76ff03, 2.2, 2.3, returnZ, 'neon'))
  root.add(box(4.6, 0.2, 0.2, 0x76ff03, 0, 4.5, returnZ, 'neon'))
  energyCurtain(root, 0x76ff03, 0, 2.3, returnZ)
  neonSign(root, 'RETURN', 0x76ff03, 0, 5.3, returnZ, 4.6)
  root.add(box(2.4, 0.14, 2.4, 0x69f0ae, 0, 0.08, returnZ, 'neon'))
  glowHalo(root, 0x69f0ae, 0, 0.4, returnZ, 1.1)
  const chamberSign = neonSign(root, 'BOSS CHAMBER', trim, 0, 5.6, originZ - 8.2, 7.2)
  chamberSign.material.depthTest = true
  chamberSign.userData.chamberSign = true
  return {
    minX: -17,
    maxX: 17,
    minZ: originZ - 17,
    maxZ: originZ + 17,
    bossSpawn: { x: 10.2, z: originZ + 6.2, top: 0 },
    waypoints: [
      { x: 0, z: originZ - 11 },
      { x: 0, z: originZ - 6 },
      { x: 0, z: originZ + 1 },
      { x: 10.2, z: originZ + 1 },
      { x: 10.2, z: originZ + 6.2 },
      { x: 9.4, z: originZ + 14.2 },
      { x: 0, z: originZ + 13 },
      { x: -10.2, z: originZ + 13 },
      { x: -10.2, z: originZ + 4 },
      { x: -10.2, z: originZ - 4 },
      { x: 4.2, z: originZ + 6 },
    ],
  }
}

function buildMath(): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  const crates: WorldCrate[] = []
  const orbs: WorldOrb[] = []
  const flags: THREE.Object3D[] = []
  root.add(box(78, 0.4, 78, 0x43a047, 0, -0.2, 0, 'grass'))
  root.add(box(16, 0.08, 16, 0xe53935, 0, 0.04, -2, 'arena'))
  for (const z of [-32, 32]) solid(root, colliders, 66, 4.2, 1.4, 0x1565c0, 0, 2.1, z, 'studs')
  for (const x of [-32, 32]) solid(root, colliders, 1.4, 4.2, 66, 0x0d47a1, x, 2.1, 0, 'studs')
  for (const x of [-24, -16, 16, 24]) {
    solid(root, colliders, 6, 1.2, 2.2, 0xffca28, x, 0.6, 28, 'studs')
    solid(root, colliders, 6, 1.2, 2.2, 0xff7043, x, 1.8, 30, 'studs')
  }
  palm(root, -26, 18)
  palm(root, 26, 18)
  palm(root, -26, -18)
  palm(root, 26, -20)
  floorRing(root, 0xffd54f, 5.2)
  neonSign(root, 'ARENA', 0xffd54f, 0, 6.2, -14)
  root.add(box(0.22, 5.2, 0.22, 0xffd54f, -2.6, 2.6, -14, 'neon'))
  root.add(box(0.22, 5.2, 0.22, 0xffd54f, 2.6, 2.6, -14, 'neon'))
  root.add(box(5.4, 0.22, 0.22, 0xfff176, 0, 5.2, -14, 'neon'))
  const arenaCurtain = energyCurtain(root, 0x40c4ff, 0, 2.5, -14)
  cloud(root, -10, 10, -18)
  cloud(root, 8, 11, -20)
  cloud(root, 0, 12, 16)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const x = Math.cos(a) * 17
    const z = Math.sin(a) * 17
    solid(root, colliders, 2.2, 1.1, 1.6, i % 2 ? 0x1e88e5 : 0xe53935, x, 0.55, z, 'studs')
    solid(root, colliders, 2.2, 1.1, 1.6, i % 2 ? 0x29b6f6 : 0xff7043, x * 1.12, 1.65, z * 1.12, 'studs')
    root.add(box(0.55, 0.7, 0.4, i % 3 ? 0xffe0b2 : 0xffcc80, x * 1.12, 2.45, z * 1.12))
    root.add(box(0.18, 1.4, 0.7, i % 2 ? 0xffd54f : 0x76ff03, x * 0.92, 2.2, z * 0.92))
  }
  floodlight(root, -28, -28)
  floodlight(root, 28, -28)
  floodlight(root, -28, 28)
  floodlight(root, 28, 28)
  wavingFlag(root, flags, -12, -16, 0xe53935)
  wavingFlag(root, flags, 12, -16, 0x1e88e5)
  wavingFlag(root, flags, -18, 6, 0xffd54f)
  wavingFlag(root, flags, 18, 6, 0x29b6f6)
  stadiumArch(root, 0, -18, 0xffd54f)
  stadiumArch(root, -16, 0, 0xe53935)
  stadiumArch(root, 16, 0, 0x1e88e5)
  const trophy = new THREE.Group()
  trophy.add(box(1.6, 0.28, 1.6, 0xffd54f, 0, 0, 0))
  trophy.add(box(0.7, 1.1, 0.7, 0xffc107, 0, 0.7, 0))
  trophy.add(box(1.5, 0.22, 0.22, 0xffe082, 0, 1.15, 0))
  trophy.add(box(0.28, 0.7, 0.28, 0xffd54f, -0.7, 0.85, 0))
  trophy.add(box(0.28, 0.7, 0.28, 0xffd54f, 0.7, 0.85, 0))
  trophy.position.set(0, 9.4, -2)
  root.add(trophy)
  glowHalo(root, 0xffd54f, 0, 10.2, -2, 1.4)
  const bannerBoard = box(6.4, 1.1, 0.16, 0x1565c0, 0, 8.1, -2)
  root.add(bannerBoard)
  neonSign(root, 'CHAMPS', 0xfff176, 0, 8.15, -1.7)
  torch(root, -6, 14)
  torch(root, 6, 14)
  solid(root, colliders, 8, 1.2, 3.2, 0x29b6f6, 10, 2.6, -14, 'studs')
  stairs(root, colliders, 10, -8, 4, 0xffca28, 'studs')
  root.add(box(1.2, 1.2, 1.2, 0x76ff03, 10, 3.6, -14))
  root.add(box(1.6, 0.2, 1.6, 0x00e676, -8, 0.12, 10))
  root.add(box(1.6, 0.2, 1.6, 0x00e676, 10, 0.12, -12))
  root.add(box(1.6, 0.2, 1.6, 0x00e676, -14, 0.12, -8))
  glowHalo(root, 0x69f0ae, -8, 0.4, 10, 0.9)
  glowHalo(root, 0x69f0ae, 10, 0.4, -12, 0.9)
  glowHalo(root, 0x69f0ae, -14, 0.4, -8, 0.9)
  root.add(box(2.4, 0.1, 2.4, 0x76ff03, 0, 0.08, 12, 'neon'))
  glowHalo(root, 0x76ff03, 0, 0.3, 12, 0.8)
  const rings: THREE.Object3D[] = []
  for (const [x, z] of [[-16, 12], [-12, 16], [-18, 8], [-8, 14]] as [number, number][]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.1, 8, 16), new THREE.MeshBasicMaterial({ color: 0xfff176 }))
    ring.position.set(x, 1.3, z)
    ring.visible = false
    root.add(ring)
    rings.push(ring)
  }
  makeCrate(root, crates, 'crate-1', -4.2, 0, 6.2, 0xffca28)
  makeCrate(root, crates, 'crate-2', 6.4, 0, 1.2, 0xff7043)
  makeCrate(root, crates, 'crate-3', -10, 0, -2, 0x29b6f6)
  makeCrate(root, crates, 'crate-4', 8.5, 0, 8, 0xffd54f)
  makeCrate(root, crates, 'crate-5', -22, 0, -12, 0xffca28)
  makeOrb(root, orbs, 'orb-magnet', 'magnet', -2.4, 1.2, 2.2)
  makeOrb(root, orbs, 'orb-speed', 'speed', 3.2, 1.2, -1.4)
  makeOrb(root, orbs, 'orb-shield', 'shield', 0, 1.2, -6)
  solid(root, colliders, 2.2, 0.35, 2.2, 0xfff176, -6, 4.4, 2, 'studs')
  solid(root, colliders, 2.2, 0.35, 2.2, 0xffca28, -3.2, 5.6, -0.4, 'studs')
  solid(root, colliders, 2.2, 0.35, 2.2, 0xffd54f, -0.2, 6.8, -2.6, 'studs')
  solid(root, colliders, 2.4, 0.4, 2.4, 0xffc107, 2.6, 8.1, -4.4, 'studs')
  const crown = new THREE.Group()
  crown.add(box(0.7, 0.16, 0.7, 0xffd54f, 0, 0.2, 0))
  crown.add(box(0.16, 0.28, 0.16, 0xffc107, 0, 0.4, 0))
  crown.position.set(2.6, 8.5, -4.4)
  root.add(crown)
  glowHalo(root, 0xffd54f, 2.6, 8.8, -4.4, 0.7)
  root.add(box(1.3, 1.1, 1.1, 0xffc107, 10, 3.85, -14))
  glowHalo(root, 0xffd54f, 10, 4.1, -14, 0.8)
  solid(root, colliders, 12, 1.2, 12, 0x5c6bc0, 0, 0.6, 24, 'studs')
  solid(root, colliders, 12.4, 2.4, 0.4, 0xffd54f, 0, 2.2, 29.6, 'studs')
  solid(root, colliders, 0.4, 2.4, 12, 0x1e88e5, -6, 2.2, 24, 'studs')
  solid(root, colliders, 0.4, 2.4, 12, 0xe53935, 6, 2.2, 24, 'studs')
  neonSign(root, 'CHAMPS RING', 0xfff176, 0, 4.6, 29.2, 7.2)
  root.add(box(0.2, 4.2, 0.2, 0x76ff03, -2.2, 3.3, 27.2, 'neon'))
  root.add(box(0.2, 4.2, 0.2, 0x76ff03, 2.2, 3.3, 27.2, 'neon'))
  root.add(box(4.6, 0.2, 0.2, 0x76ff03, 0, 5.4, 27.2, 'neon'))
  const returnCurtain = energyCurtain(root, 0x76ff03, 0, 3.2, 27.2)
  neonSign(root, 'RETURN', 0x76ff03, 0, 5.8, 27.2, 4.6)
  root.add(box(1.8, 0.16, 1.8, 0x69f0ae, -18, 0.1, 16))
  root.add(box(1.8, 0.16, 1.8, 0x69f0ae, -15, 0.1, 18))
  solid(root, colliders, 2.4, 0.35, 2.4, 0xfff176, 18, 3.2, -20, 'studs')
  solid(root, colliders, 2.4, 0.35, 2.4, 0xffca28, 15.2, 4.4, -22, 'studs')
  solid(root, colliders, 2.6, 0.4, 2.6, 0xffc107, 12, 5.6, -24, 'studs')
  root.add(box(1.1, 0.9, 0.9, 0xffc107, 12, 6.3, -24))
  glowHalo(root, 0xffd54f, 12, 6.5, -24, 0.7)
  solid(root, colliders, 4.2, 0.4, 4.2, 0xff7043, -20, 0.2, 8, 'studs')
  solid(root, colliders, 4.2, 0.4, 4.2, 0x29b6f6, 20, 0.2, -8, 'studs')
  solid(root, colliders, 4.2, 0.4, 4.2, 0xffca28, -10, 0.2, -22, 'studs')
  solid(root, colliders, 4.2, 0.4, 4.2, 0x66bb6a, 18, 0.2, 18, 'studs')
  root.add(box(28, 0.08, 3.2, 0xffe082, 0, 0.05, 18, 'studs'))
  root.add(box(3.2, 0.08, 28, 0xffe082, 18, 0.05, 0, 'studs'))
  root.add(box(1.1, 1.4, 0.4, 0xffd54f, 16, 0.8, 14))
  root.add(box(0.3, 1.6, 0.3, 0xff7043, 16.6, 1.4, 14))
  solid(root, colliders, 3.2, 1.2, 3.2, 0x66bb6a, 4.4, 0.6, 4.6, 'grass')
  stairs(root, colliders, -6.5, -2, 3, 0xffca28, 'studs')
  solid(root, colliders, 3.4, 1.2, 3.4, 0x29b6f6, -6.5, 0.6, -5.4, 'studs')
  for (const x of [-14, 14]) {
    root.add(box(0.4, 8, 0.4, 0xeceff1, x, 4, -14))
    root.add(box(1.4, 0.3, 1.4, 0xfff176, x, 8.1, -14))
  }
  const fighter = makeFighter('Slime Block', 0x66bb6a, 4.4, 1.2, 4.6)
  root.add(fighter.group)
  const chamberZ = 88
  const chamber = addBossChamber(root, colliders, chamberZ, 0xff1744)
  const coins = addCoins(root, [
    [4.4, 2.1, 4.6],
    [-18, 0.9, -16],
    [12, 6.4, -24],
  ])
  return {
    root,
    colliders,
    targets: [{ id: 'enemy', label: 'Enemy', kind: 'enemy', x: 4.4, y: 2.2, z: 4.6, radius: 3.4 }],
    coins,
    spawn: new THREE.Vector3(0, 0, 8),
    sky: 0x4fc3f7,
    skyTop: 0x1565c0,
    gravity: 22,
    pedestal: { x: 4.4, z: 4.6, top: 1.2 },
    fighter,
    bounds: 108,
    pads: [
      { kind: 'jump', x: -8, z: 10, r: 1.3 },
      { kind: 'jump', x: 10, z: -12, r: 1.3 },
      { kind: 'jump', x: -14, z: -8, r: 1.3 },
      { kind: 'speed', x: 0, z: 12, r: 1.4 },
      { kind: 'jump', x: -18, z: 16, r: 1.2 },
      { kind: 'jump', x: -15, z: 18, r: 1.2 },
    ],
    missions: [
      { id: 'chest', label: 'Bounce the obby and smash the Golden Chest', x: 10, y: 3.4, z: -14 },
      { id: 'rings', label: 'Sprint through 4 glowing Speed Rings', x: -16, y: 1.2, z: 12 },
      { id: 'rain', label: 'Collect the Coin Rain', x: 0, y: 1.2, z: -2 },
    ],
    objective: { x: 4.4, z: 4.6, label: 'Fight' },
    rings,
    spawnZones: [
      { x: 4.4, z: 4.6, top: 1.2 },
      { x: -20, z: 8, top: 0.4 },
      { x: 20, z: -8, top: 0.4 },
      { x: -10, z: -22, top: 0.4 },
      { x: 18, z: 18, top: 0.4 },
    ],
    crates,
    orbs,
    drones: [],
    flags,
    trophy,
    crown: { mesh: crown, x: 2.6, y: 8.5, z: -4.4 },
    cover: [],
    portals: [
      { id: 'champs', label: 'BOSS CHAMBER!', x: 0, y: 0, z: -14, r: 2.1, tx: 0, ty: 0, tz: chamberZ - 5 },
      { id: 'return', label: 'BACK TO ARENA', x: 0, y: 0, z: chamberZ - 14.2, r: 1.8, tx: 0, ty: 0, tz: -10.5 },
    ],
    chamber,
    update: (_dt, time) => {
      trophy.rotation.y = time * 0.7
      trophy.position.y = 9.4 + Math.sin(time * 1.4) * 0.18
      crown.rotation.y = time * 1.6
      crown.position.y = 8.5 + Math.sin(time * 2.2) * 0.12
      arenaCurtain.material.opacity = 0.28 + Math.sin(time * 4) * 0.12
      returnCurtain.material.opacity = 0.28 + Math.sin(time * 4.4) * 0.12
      for (const flag of flags) flag.rotation.y = Math.sin(time * 3 + flag.position.x) * 0.35
    },
  }
}

function buildHistory(eraId: string): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  const palette: Record<string, { ground: number; sky: number; top: number; accent: number; kind: TexKind; sign: string }> = {
    egypt: { ground: 0xf0c14b, sky: 0xffe082, top: 0xff8f00, accent: 0xffd54f, kind: 'sand', sign: 'PORTAL' },
    knights: { ground: 0x66bb6a, sky: 0x81d4fa, top: 0x1565c0, accent: 0xcfd8dc, kind: 'grass', sign: 'CASTLE' },
    revolution: { ground: 0x8bc34a, sky: 0xbbdefb, top: 0x3949ab, accent: 0xefebe9, kind: 'brick', sign: 'LIBERTY' },
    west: { ground: 0xffcc80, sky: 0xffab40, top: 0xe65100, accent: 0x6d4c41, kind: 'wood', sign: 'SALOON' },
    moon: { ground: 0xb0bec5, sky: 0x0d1333, top: 0x000010, accent: 0x4fc3f7, kind: 'lunar', sign: 'MOON' },
  }
  const pal = palette[eraId] ?? palette.egypt
  root.add(box(92, 0.4, 92, pal.ground, 0, -0.2, 0, pal.kind))
  root.add(box(4, 0.08, 70, 0xd7a15a, 0, 0.05, -8, pal.kind))
  root.add(box(70, 0.08, 4, 0xd7a15a, 0, 0.05, 0, pal.kind))
  floorRing(root, pal.accent, 3.6)
  neonSign(root, pal.sign, pal.accent, 0, 6, -12)
  if (eraId === 'egypt') {
    steppedPyramid(root, colliders, -11, -15, 6, 0xf0c14b)
    steppedPyramid(root, colliders, 9, -17, 4, 0xffd54f)
    stairs(root, colliders, -11, -8.6, 3, 0xffe082, 'sand')
    root.add(box(0.45, 5.2, 0.45, 0xffd54f, -4, 2.6, -12))
    root.add(box(0.45, 5.2, 0.45, 0xffc107, 4.5, 2.6, -12))
    palm(root, 7, -6)
    palm(root, -6, -5)
    palm(root, 12, 2)
    const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 16), mat(0xfff176, { emissive: 0xffa000 }))
    sun.position.set(14, 12, -18)
    root.add(sun)
  } else if (eraId === 'knights') {
    solid(root, colliders, 12, 1.5, 2, 0x90a4ae, 0, 0.75, -14, 'brick')
    solid(root, colliders, 2.4, 7, 2.4, 0x78909c, -6, 3.5, -14, 'brick')
    solid(root, colliders, 2.4, 7, 2.4, 0x78909c, 6, 3.5, -14, 'brick')
    stairs(root, colliders, 0, -10.2, 3, 0xb0bec5, 'brick')
    for (let i = -5; i <= 5; i++) root.add(box(0.7, 0.8, 0.7, 0xb0bec5, i * 1.1, 1.9, -13))
    root.add(box(0.15, 2.2, 1.2, 0xe53935, -6, 7.4, -14))
    root.add(box(0.15, 2.2, 1.2, 0x1e88e5, 6, 7.4, -14))
  } else if (eraId === 'revolution') {
    solid(root, colliders, 10, 4.2, 6, 0xb71c1c, 0, 2.1, -14, 'brick')
    stairs(root, colliders, 0, -9.6, 3, 0xffab91, 'brick')
    solid(root, colliders, 2.2, 7.5, 2.2, 0xefebe9, 6.5, 3.75, -14, 'brick')
    root.add(box(1.4, 0.4, 1.4, 0xffd54f, 6.5, 7.7, -14))
    root.add(box(0.3, 3, 0.3, 0x5d4037, -6, 1.5, 2))
    root.add(box(0.7, 0.4, 0.7, 0xfff176, -6, 3.1, 2))
  } else if (eraId === 'west') {
    solid(root, colliders, 8, 3.2, 5, 0x8d6e63, 0, 1.6, -13, 'wood')
    stairs(root, colliders, 0, -9.2, 3, 0xa1887f, 'wood')
    root.add(box(8.4, 0.3, 1.4, 0x6d4c41, 0, 3.4, -10.4))
    root.add(box(2.2, 0.8, 0.2, 0xffd54f, 0, 2.8, -10.4))
    root.add(box(0.45, 2.4, 0.45, 0x7cb342, -10, 1.2, -4))
    root.add(box(1.3, 0.35, 0.35, 0x558b2f, -10, 2.1, -4))
    root.add(box(0.4, 1.8, 0.4, 0x66bb6a, 11, 0.9, -6))
  } else {
    solid(root, colliders, 3.2, 1.1, 3.2, 0x90a4ae, -6, 0.55, -6, 'lunar')
    solid(root, colliders, 3.2, 1.1, 3.2, 0x78909c, 7, 0.55, -4, 'lunar')
    root.add(box(2.2, 1.4, 2.2, 0xffd54f, 3, 1.3, -12))
    root.add(box(0.18, 1.6, 0.18, 0xffc107, 2.1, 0.8, -11.2))
    root.add(box(0.18, 1.6, 0.18, 0xffc107, 3.9, 0.8, -11.2))
    root.add(box(0.18, 1.6, 0.18, 0xffc107, 2.1, 0.8, -12.8))
    root.add(box(0.18, 1.6, 0.18, 0xffc107, 3.9, 0.8, -12.8))
    const earth = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 18), mat(0x29b6f6, { emissive: 0x0d47a1 }))
    earth.position.set(14, 12, -18)
    root.add(earth)
  }
  const portal = new THREE.Group()
  portal.add(box(2.4, 3.2, 0.4, 0x7c4dff, 0, 1.6, -2))
  portal.add(box(1.4, 2.2, 0.5, 0xea80fc, 0, 1.6, -2))
  root.add(portal)
  const relic = box(0.8, 0.8, 0.8, 0xffd54f, 6, 0.7, -6)
  root.add(relic)
  const clue = box(0.7, 1.1, 0.7, 0xfff8e1, -6, 0.7, -5)
  root.add(clue)
  const coins = addCoins(root, [
    [-8, 2.3, -8],
    [6, 1.3, -6],
    [12, 0.9, 8],
  ])
  const targets: WorldTarget[] = [
    { id: 'portal', label: 'Time Portal', kind: 'portal', x: 0, y: 1.6, z: -2, radius: 3.2 },
    { id: 'relic', label: 'Era Relic', kind: 'relic', x: 6, y: 0.7, z: -6, radius: 2.8 },
    { id: 'clue', label: 'Clue Pedestal', kind: 'clue', x: -6, y: 0.7, z: -5, radius: 2.8 },
  ]
  addLearnNode(root, targets, 'learn-0', 'Era Guide', 0.6, 8.4, pal.accent)
  addLearnNode(root, targets, 'learn-1', 'Landmark Plaque', -3.4, 6.4, 0xfff176)
  addLearnNode(root, targets, 'learn-2', 'Story Stone', 4.6, 4.8, 0x80d8ff)
  solid(root, colliders, 5, 3.2, 4.4, pal.accent, -22, 1.6, 16, pal.kind)
  solid(root, colliders, 5, 3.2, 4.4, pal.accent, 22, 1.6, 14, pal.kind)
  root.add(box(0.52, 1.55, 0.38, 0xffe0b2, -18, 0.8, 8))
  root.add(box(0.52, 1.55, 0.38, 0xffe0b2, 18, 0.8, -4))
  root.add(box(0.5, 0.5, 0.5, 0xffcc80, -18, 1.82, 8))
  root.add(box(0.5, 0.5, 0.5, 0xffcc80, 18, 1.82, -4))
  torch(root, -8, 12)
  torch(root, 8, 12)
  banner(root, -14, -2, pal.accent)
  return {
    root,
    colliders,
    targets,
    coins,
    spawn: new THREE.Vector3(0, 0, 10),
    sky: pal.sky,
    skyTop: pal.top,
    gravity: eraId === 'moon' ? 8 : 22,
    pedestal: { x: eraId === 'egypt' ? -8 : 0, z: eraId === 'egypt' ? -8 : -10, top: 1.4 },
    fighter: null,
    bounds: 43,
    pads: [],
    missions: [],
    objective: { x: 0.6, z: 8.4, label: 'Talk to the Era Guide' },
    rings: [],
    spawnZones: [],
    update: (_dt, time) => {
      portal.rotation.y = time * 1.4
      relic.rotation.y = time
    },
  }
}

function buildRocket(planetId: string, rocketPower: number): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  const onPlanet = planetId !== 'launchpad'
  root.add(box(86, 0.4, 86, onPlanet ? 0x7e57c2 : 0x37474f, 0, -0.2, 0, onPlanet ? 'studs' : 'metal'))
  floorRing(root, 0x00e5ff, 4.4)
  root.add(box(9.2, 0.08, 0.28, 0xf9a825, 0, 0.06, 4.6))
  root.add(box(9.2, 0.08, 0.28, 0x212121, 0, 0.06, -4.6))
  neonSign(root, onPlanet ? 'MINE' : 'LAUNCH', 0x40c4ff, 0, 6.4, -12)
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 16), mat(0xfff176, { emissive: 0xff8f00 }))
  sun.position.set(-16, 13, -20)
  root.add(sun)
  const mars = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 14), mat(0xef5350, { emissive: 0x7f0000 }))
  mars.position.set(15, 11, -18)
  root.add(mars)
  const saturn = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 14), mat(0xffe082, { emissive: 0xf9a825 }))
  saturn.position.set(10, 14, -16)
  root.add(saturn)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.12, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfff8e1 }))
  ring.position.copy(saturn.position)
  ring.rotation.x = 1.1
  root.add(ring)
  solid(root, colliders, 1.2, 1.5, 1.2, 0xcfd8dc, -6, 0.75, 2, 'metal')
  stairs(root, colliders, -6, 4.2, 3, 0x90a4ae, 'metal')
  const rocket = new THREE.Group()
  const height = 7.2 + rocketPower * 0.28
  rocket.add(box(1.7, height, 1.7, 0xf5f5f5, 0, height / 2, 0, 'metal'))
  rocket.add(box(1.75, height * 0.28, 1.75, 0xe53935, 0, height * 0.72, 0))
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 8), mat(0xe53935))
  nose.position.set(0, height + 0.9, 0)
  rocket.add(nose)
  const windowPane = box(0.55, 0.55, 0.12, 0x00e5ff, 0, height * 0.62, 0.9)
  windowPane.material = mat(0x00e5ff, { emissive: 0x00bcd4 })
  rocket.add(windowPane)
  for (const side of [-1, 1]) {
    const fin = box(0.12, 1.6, 1.3, 0xe53935, side * 1.15, 1.1, 0)
    fin.rotation.z = side * 0.45
    rocket.add(fin)
  }
  rocket.add(box(0.7, 0.5, 0.7, 0xff6d00, 0, 0.2, 0))
  if (rocketPower > 2) {
    rocket.add(box(0.45, 2.4, 0.45, 0xeceff1, -1.3, 1.4, 0))
    rocket.add(box(0.45, 2.4, 0.45, 0xeceff1, 1.3, 1.4, 0))
  }
  if (rocketPower > 4) rocket.add(box(0.8, 0.18, 0.8, 0x40c4ff, 0, height * 0.4, 1.05))
  rocket.position.set(0, 0, -2)
  root.add(rocket)
  for (let y = 0.6; y < 8; y += 1.1) {
    root.add(box(0.18, 1.1, 0.18, 0xb0bec5, -3.4, y, -2, 'metal'))
    root.add(box(1.6, 0.1, 0.1, 0x90a4ae, -2.6, y, -2))
  }
  const crystal = box(1, 1.4, 1, 0x40c4ff, 7, 1.5, -6)
  crystal.material = mat(0x40c4ff, { emissive: 0x01579b })
  root.add(crystal)
  solid(root, colliders, 3.4, 1.2, 3.4, 0x7e57c2, 7, 0.6, -6, 'studs')
  solid(root, colliders, 8, 3.4, 2.2, 0x5d4037, -22, 1.7, -16, 'lunar')
  solid(root, colliders, 2.2, 3.4, 8, 0x5d4037, -26, 1.7, -10, 'lunar')
  solid(root, colliders, 6, 1.1, 6, 0x8d6e63, 22, 0.55, 16, 'lunar')
  root.add(box(1.1, 1.6, 1.1, 0x40c4ff, -22, 1.4, -12))
  root.add(box(0.5, 1.1, 0.5, 0x80d8ff, -21.2, 1.2, -11.2))
  root.add(box(0.4, 0.8, 0.4, 0x40c4ff, -22.6, 1.05, -12.6))
  const coins = addCoins(root, [
    [-6, 2.4, 2],
    [7, 2.1, -6],
    [-10, 0.9, 8],
  ])
  const targets: WorldTarget[] = onPlanet
    ? [{ id: 'crystal', label: 'Crystal Vein', kind: 'crystal', x: 7, y: 1.6, z: -6, radius: 3.2 }]
    : [{ id: 'rocket', label: 'Rocket', kind: 'rocket', x: 0, y: 2, z: -2, radius: 3.4 }]
  addLearnNode(root, targets, 'learn-0', 'Scan Beacon', 0.5, 7.4, 0x40c4ff)
  addLearnNode(root, targets, 'learn-1', 'Scan Beacon', -3.2, 5.4, 0x80d8ff)
  addLearnNode(root, targets, 'learn-2', 'Scan Beacon', 5.2, 3.6, 0xfff176)
  return {
    root,
    colliders,
    targets,
    coins,
    spawn: new THREE.Vector3(0, 0, 9),
    sky: onPlanet ? 0x1a237e : 0x0d1333,
    skyTop: 0x000010,
    gravity: onPlanet ? 10 : 22,
    pedestal: { x: 7, z: -6, top: 1.2 },
    fighter: null,
    bounds: 40,
    pads: [],
    missions: [],
    objective: { x: 0.5, z: 7.4, label: 'Scan the Info Beacon' },
    rings: [],
    spawnZones: [],
    update: (_dt, time) => {
      crystal.rotation.y = time * 1.6
    },
  }
}

function buildRivals(): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  const crates: WorldCrate[] = []
  const orbs: WorldOrb[] = []
  const drones: WorldDrone[] = []
  const flags: THREE.Object3D[] = []
  root.add(box(82, 0.4, 82, 0x0d47a1, 0, -0.2, 0, 'neon'))
  root.add(box(18, 0.12, 28, 0x00e5ff, -10, 0.06, -2, 'neon'))
  root.add(box(18, 0.12, 28, 0xff4fd8, 10, 0.06, -2, 'neon'))
  root.add(box(10, 0.16, 8, 0x1565c0, 0, 0.08, 11, 'studs'))
  floorRing(root, 0xfff176, 3.4)
  neonSign(root, 'RIVALS', 0xff4fd8, 0, 6.2, -14)
  root.add(box(0.18, 5.5, 0.18, 0x00e5ff, -3.2, 2.75, -14))
  root.add(box(0.18, 5.5, 0.18, 0xff4fd8, 3.2, 2.75, -14))
  root.add(box(6.8, 0.22, 0.22, 0x00e5ff, 0, 5.5, -14))
  const rivalsCurtain = energyCurtain(root, 0xff4fd8, 0, 2.6, -14)
  for (const z of [-36, 36]) solid(root, colliders, 74, 9.2, 1.8, 0x102040, 0, 4.6, z, 'neon')
  for (const x of [-36, 36]) solid(root, colliders, 1.8, 9.2, 74, 0x0d1b3a, x, 4.6, 0, 'neon')
  root.add(box(72, 0.22, 0.22, 0x00e5ff, 0, 9.3, -36))
  root.add(box(72, 0.22, 0.22, 0xff4fd8, 0, 9.3, 36))
  root.add(box(0.22, 0.22, 72, 0x00e5ff, -36, 9.3, 0))
  root.add(box(0.22, 0.22, 72, 0xff4fd8, 36, 9.3, 0))
  stadiumArch(root, 0, -20, 0x00e5ff)
  stadiumArch(root, 0, 16, 0xff4fd8)
  wavingFlag(root, flags, -14, 12, 0x00e5ff)
  wavingFlag(root, flags, 14, 12, 0xff4fd8)
  wavingFlag(root, flags, -14, -16, 0x00e5ff)
  wavingFlag(root, flags, 14, -16, 0xff4fd8)
  const score = box(7.2, 1.6, 0.2, 0x101828, 0, 10.6, -8)
  root.add(score)
  neonSign(root, 'CYAN VS MAGENTA', 0x00e5ff, 0, 10.6, -7.6, 9.2)
  glowHalo(root, 0x00e5ff, -3.2, 10.6, -8, 0.7)
  glowHalo(root, 0xff4fd8, 3.2, 10.6, -8, 0.7)
  for (const x of [-18, 18]) {
    solid(root, colliders, 1.4, 3.2, 22, x < 0 ? 0x00bcd4 : 0xd81b60, x, 1.6, -4, 'neon')
    root.add(box(0.14, 0.14, 20, x < 0 ? 0x00e5ff : 0xff4fd8, x > 0 ? x - 0.8 : x + 0.8, 3.3, -4))
  }
  solid(root, colliders, 2.6, 1.5, 2.6, 0x00bcd4, -5.2, 0.75, 1.2, 'studs')
  solid(root, colliders, 2.6, 1.5, 2.6, 0xff4fd8, 5.2, 0.75, -0.4, 'studs')
  solid(root, colliders, 2.2, 1.2, 2.2, 0x00e5ff, -2.4, 0.6, -4.2, 'studs')
  solid(root, colliders, 2.2, 1.2, 2.2, 0xff80ab, 2.6, 0.6, -5.4, 'studs')
  stairs(root, colliders, -8, 2.4, 4, 0x00bcd4, 'metal')
  stairs(root, colliders, 8, 2.4, 4, 0xec407a, 'metal')
  solid(root, colliders, 5.2, 0.4, 8, 0x00acc1, -8, 1.6, -3.2, 'metal')
  solid(root, colliders, 5.2, 0.4, 8, 0xd81b60, 8, 1.6, -3.2, 'metal')
  root.add(box(5.4, 0.08, 8.2, 0x00e5ff, -8, 1.84, -3.2))
  root.add(box(5.4, 0.08, 8.2, 0xff4fd8, 8, 1.84, -3.2))
  glowHalo(root, 0x00e5ff, -8, 2.1, -3.2, 1.1)
  glowHalo(root, 0xff4fd8, 8, 2.1, -3.2, 1.1)
  solid(root, colliders, 4, 0.5, 4, 0x3949ab, 0, 0.25, -9.2, 'studs')
  root.add(box(2.6, 0.12, 2.6, 0x76ff03, -12, 0.08, 8))
  root.add(box(2.6, 0.12, 2.6, 0x76ff03, 12, 0.08, 8))
  root.add(box(2.6, 0.12, 2.6, 0x76ff03, 0, 0.08, -16))
  root.add(box(1.8, 0.16, 1.8, 0x69f0ae, -8, 1.9, -3.2))
  root.add(box(1.8, 0.16, 1.8, 0x69f0ae, 8, 1.9, -3.2))
  glowHalo(root, 0x69f0ae, -8, 2.2, -3.2, 0.8)
  glowHalo(root, 0x69f0ae, 8, 2.2, -3.2, 0.8)
  root.add(box(4.2, 0.08, 42, 0x00e5ff, -12, 0.05, -2, 'neon'))
  root.add(box(4.2, 0.08, 42, 0xff4fd8, 12, 0.05, -2, 'neon'))
  floodlight(root, -30, -30)
  floodlight(root, 30, -30)
  floodlight(root, -30, 30)
  floodlight(root, 30, 30)
  makeCrate(root, crates, 'r-crate-1', -3.4, 0, 0.4, 0x00e5ff)
  makeCrate(root, crates, 'r-crate-2', 3.6, 0, -1.6, 0xff4fd8)
  makeCrate(root, crates, 'r-crate-3', 0, 0, -3.2, 0x7c4dff)
  makeCrate(root, crates, 'r-crate-4', -20, 0, 10, 0x00e5ff)
  solid(root, colliders, 8, 0.5, 8, 0x311b92, 0, 0.25, 18, 'neon')
  root.add(box(0.18, 4.2, 0.18, 0x00e5ff, -2.2, 2.3, 21, 'neon'))
  root.add(box(0.18, 4.2, 0.18, 0xff4fd8, 2.2, 2.3, 21, 'neon'))
  root.add(box(4.6, 0.18, 0.18, 0xfff176, 0, 4.4, 21, 'neon'))
  const rivalsReturn = energyCurtain(root, 0x76ff03, 0, 2.2, 21)
  neonSign(root, 'RETURN', 0x76ff03, 0, 5, 21, 4.4)
  neonSign(root, 'SHOWDOWN', 0xfff176, 0, 3.6, 18, 6)
  solid(root, colliders, 2.2, 0.3, 2.2, 0x00e5ff, -10, 3.4, 8, 'metal')
  solid(root, colliders, 2.2, 0.3, 2.2, 0xff4fd8, -7.2, 4.5, 6, 'metal')
  solid(root, colliders, 2.4, 0.35, 2.4, 0xfff176, -4.4, 5.6, 4, 'studs')
  root.add(box(1, 0.8, 0.8, 0xffc107, -4.4, 6.3, 4))
  glowHalo(root, 0xffd54f, -4.4, 6.5, 4, 0.65)
  makeOrb(root, orbs, 'r-orb-shield', 'shield', 0, 1.3, -1.2)
  makeOrb(root, orbs, 'r-orb-speed', 'speed', -9, 1.2, 4)
  makeOrb(root, orbs, 'r-orb-magnet', 'magnet', 9, 1.2, 4)
  makeDrone(root, drones, 'drone-1', -6, 2.6, -2, 0x00e5ff)
  makeDrone(root, drones, 'drone-2', 6, 2.8, -4, 0xff4fd8)
  makeDrone(root, drones, 'drone-3', 0, 3.2, -8, 0xfff176)
  const fighter = makeFighter('Rival Bot', 0xff4fd8, 0, 0, -7, false, 'visor')
  root.add(fighter.group)
  const rivalsChamberZ = 88
  const rivalsChamber = addBossChamber(root, colliders, rivalsChamberZ, 0xff4fd8)
  const coins = addCoins(root, [
    [-5.2, 2.3, 1.2],
    [10, 0.9, 8],
    [-4.4, 6.4, 4],
  ])
  return {
    root,
    colliders,
    targets: [{ id: 'rival', label: 'Rival', kind: 'rival', x: 0, y: 1.2, z: -7, radius: 3.6 }],
    coins,
    spawn: new THREE.Vector3(0, 0, 3.4),
    sky: 0x81d4fa,
    skyTop: 0x4fc3f7,
    gravity: 22,
    pedestal: { x: -5.2, z: 1.2, top: 1.5 },
    fighter,
    bounds: 108,
    pads: [
      { kind: 'speed', x: -12, z: 8, r: 1.4 },
      { kind: 'speed', x: 12, z: 8, r: 1.4 },
      { kind: 'speed', x: 0, z: -16, r: 1.4 },
      { kind: 'jump', x: -8, z: -3.2, r: 1.1, y: 1.8 },
      { kind: 'jump', x: 8, z: -3.2, r: 1.1, y: 1.8 },
    ],
    missions: [],
    objective: { x: 0, z: -7, label: 'Tag the Rival' },
    rings: [],
    spawnZones: [],
    crates,
    orbs,
    drones,
    flags,
    trophy: score,
    crown: null,
    cover: [
      { x: -5.2, z: 1.2 },
      { x: 5.2, z: -0.4 },
      { x: -2.4, z: -4.2 },
      { x: 2.6, z: -5.4 },
    ],
    portals: [
      { id: 'showdown', label: 'BOSS CHAMBER!', x: 0, y: 0, z: -14, r: 2.1, tx: 0, ty: 0, tz: rivalsChamberZ - 5 },
      { id: 'return', label: 'BACK TO DUEL', x: 0, y: 0, z: rivalsChamberZ - 14.2, r: 1.8, tx: 0, ty: 0, tz: -10.5 },
    ],
    chamber: rivalsChamber,
    update: (_dt, time) => {
      rivalsCurtain.material.opacity = 0.28 + Math.sin(time * 4) * 0.12
      rivalsReturn.material.opacity = 0.28 + Math.sin(time * 4.2) * 0.12
      score.position.y = 10.6 + Math.sin(time * 1.2) * 0.12
      for (const flag of flags) flag.rotation.y = Math.sin(time * 3.2 + flag.position.x) * 0.4
      for (const drone of drones) {
        if (drone.hp <= 0) continue
        drone.mesh.position.y = drone.mesh.userData.baseY ?? drone.mesh.position.y
        if (drone.mesh.userData.baseY == null) drone.mesh.userData.baseY = drone.mesh.position.y
        drone.mesh.position.y = drone.mesh.userData.baseY + Math.sin(time * 2.4 + drone.mesh.position.x) * 0.22
        drone.mesh.rotation.y = time * 1.4
      }
    },
  }
}

function buildScience(): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  root.add(box(86, 0.4, 86, 0x3e2723, 0, -0.2, 0, 'studs'))
  solid(root, colliders, 3, 0.4, 16, 0x8d6e63, -12, 0.3, -8, 'studs')
  solid(root, colliders, 3, 0.4, 16, 0x8d6e63, 12, 0.3, -8, 'studs')
  solid(root, colliders, 16, 0.4, 3, 0x8d6e63, 0, 0.3, -18, 'studs')
  solid(root, colliders, 5, 0.5, 5, 0x40c4ff, -22, 0.25, 12, 'studs')
  solid(root, colliders, 5, 0.5, 5, 0x76ff03, 22, 0.25, 12, 'studs')
  solid(root, colliders, 5, 0.5, 5, 0xff7043, 0, 0.25, 24, 'studs')
  root.add(box(0.8, 2.4, 0.8, 0x40c4ff, -22, 1.6, 12))
  root.add(box(0.8, 2.4, 0.8, 0x76ff03, 22, 1.6, 12))
  root.add(box(0.8, 2.4, 0.8, 0xff7043, 0, 1.6, 24))
  floorRing(root, 0xea80fc, 4.6)
  neonSign(root, 'BATTLE', 0x76ff03, 0, 6.2, -13)
  const colors = [0x40c4ff, 0x76ff03, 0xffd54f, 0x40c4ff, 0x76ff03, 0xffd54f]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const x = Math.cos(a) * 9
    const z = Math.sin(a) * 9 - 2
    solid(root, colliders, 1.1, 5.4, 1.1, colors[i], x, 2.7, z, 'studs')
    const crystal = box(0.7, 1.2, 0.7, colors[i], x, 5.8, z)
    crystal.material = mat(colors[i], { emissive: colors[i] })
    root.add(crystal)
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.06, 8, 20),
      new THREE.MeshBasicMaterial({ color: colors[i] }),
    )
    orbit.position.set(x, 4.4, z)
    orbit.rotation.x = 1.2
    root.add(orbit)
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    root.add(box(2.4, 0.7, 2.2, 0x4e342e, Math.cos(a) * 20, 5 + (i % 3), Math.sin(a) * 20, 'studs'))
  }
  stairs(root, colliders, 0, -6.4, 3, 0xffcc80, 'studs')
  solid(root, colliders, 4, 1.2, 4, 0x8d6e63, 0, 0.6, -10, 'studs')
  const fighter = makeFighter('Volt Rival', 0xff7043, 0, 0, -5, false, 'visor')
  root.add(fighter.group)
  const coins = addCoins(root, [
    [-8, 2.4, -4],
    [8, 2.4, -4],
    [11, 0.9, 7],
  ])
  const targets: WorldTarget[] = [{ id: 'fighter', label: 'Opponent', kind: 'fighter', x: 0, y: 1, z: -5, radius: 3.6 }]
  addLearnNode(root, targets, 'learn-0', 'Power Orb', 0, 7.2, 0x76ff03)
  addLearnNode(root, targets, 'learn-1', 'Power Orb', -4.2, 5.2, 0x40c4ff)
  addLearnNode(root, targets, 'learn-2', 'Power Orb', 4.2, 5.2, 0xff7043)
  addLearnNode(root, targets, 'learn-3', 'Power Orb', 0, 3.4, 0xea80fc)
  return {
    root,
    colliders,
    targets,
    coins,
    spawn: new THREE.Vector3(0, 0, 9),
    sky: 0x311b92,
    skyTop: 0x12081f,
    gravity: 22,
    pedestal: { x: 0, z: -10, top: 1.2 },
    fighter,
    bounds: 40,
    pads: [],
    missions: [],
    objective: { x: 0, z: 7.2, label: 'Absorb a Power Orb' },
    rings: [],
    spawnZones: [],
    update: () => undefined,
  }
}
