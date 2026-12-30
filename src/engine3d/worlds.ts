import * as THREE from 'three'
import type { Collider, WorldId, WorldTarget } from './types'
import { addOutline, box, createBlockyFoe, createCoin, createHpBar, mat } from './models'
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
  update: (dt: number, time: number) => void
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
  return mesh
}

function addCoins(root: THREE.Group, spots: [number, number, number][]) {
  return spots.map((spot, i) => {
    const mesh = createCoin()
    mesh.position.set(spot[0], spot[1], spot[2])
    root.add(mesh)
    return { id: `coin-${i + 1}`, mesh }
  })
}

function neonSign(root: THREE.Group, text: string, color: number, x: number, y: number, z: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = 'rgba(8,10,16,0.15)'
    ctx.fillRect(0, 0, 512, 128)
    ctx.font = 'bold 72px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.shadowColor = `#${color.toString(16).padStart(6, '0')}`
    ctx.shadowBlur = 24
    ctx.fillStyle = '#ffffff'
    ctx.fillText(text, 256, 86)
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }))
  sprite.scale.set(6.4, 1.6, 1)
  sprite.position.set(x, y, z)
  root.add(sprite)
  root.add(box(6.6, 0.12, 0.12, color, x, y - 0.85, z))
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
  if (worldId === 'history') return addSpawnPad(buildHistory(opts.eraId ?? 'egypt'))
  if (worldId === 'rocket') return addSpawnPad(buildRocket(opts.planetId ?? 'launchpad', opts.rocketPower ?? 0))
  if (worldId === 'rivals') return addSpawnPad(buildRivals())
  if (worldId === 'science') return addSpawnPad(buildScience())
  return addSpawnPad(buildMath())
}

function buildMath(): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  root.add(box(48, 0.4, 48, 0x43a047, 0, -0.2, 0, 'grass'))
  root.add(box(16, 0.08, 16, 0xe53935, 0, 0.04, -2, 'arena'))
  floorRing(root, 0xffd54f, 5.2)
  neonSign(root, 'ARENA', 0xffd54f, 0, 6.2, -14)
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
  floodlight(root, -15, -15)
  floodlight(root, 15, -15)
  floodlight(root, -15, 15)
  floodlight(root, 15, 15)
  solid(root, colliders, 3.2, 1.2, 3.2, 0x66bb6a, 4.4, 0.6, 4.6, 'grass')
  stairs(root, colliders, -6.5, -2, 3, 0xffca28, 'studs')
  solid(root, colliders, 3.4, 1.2, 3.4, 0x29b6f6, -6.5, 0.6, -5.4, 'studs')
  for (const x of [-14, 14]) {
    root.add(box(0.4, 8, 0.4, 0xeceff1, x, 4, -14))
    root.add(box(1.4, 0.3, 1.4, 0xfff176, x, 8.1, -14))
  }
  const fighter = makeFighter('Slime Block', 0x66bb6a, 4.4, 1.2, 4.6)
  root.add(fighter.group)
  const coins = addCoins(root, [
    [4.4, 2.1, 4.6],
    [-6.5, 2.1, -5.4],
    [12, 0.9, 8],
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
    update: () => undefined,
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
  root.add(box(52, 0.4, 52, pal.ground, 0, -0.2, 0, pal.kind))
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
  root.add(box(52, 0.4, 52, onPlanet ? 0x7e57c2 : 0x37474f, 0, -0.2, 0, onPlanet ? 'studs' : 'metal'))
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
    update: (_dt, time) => {
      crystal.rotation.y = time * 1.6
    },
  }
}

function buildRivals(): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  root.add(box(48, 0.4, 48, 0x1a237e, 0, -0.2, 0, 'neon'))
  floorRing(root, 0x00e5ff, 4.4)
  neonSign(root, 'DUELS', 0xff4fd8, 0, 6.2, -13)
  root.add(box(0.18, 5.5, 0.18, 0x00e5ff, -3.2, 2.75, -12))
  root.add(box(0.18, 5.5, 0.18, 0xff4fd8, 3.2, 2.75, -12))
  root.add(box(6.8, 0.22, 0.22, 0x00e5ff, 0, 5.5, -12))
  for (const x of [-16, 16]) {
    solid(root, colliders, 1.2, 2.4, 18, 0x311b92, x, 1.2, -2, 'neon')
    root.add(box(0.12, 0.12, 16, 0x00e5ff, x > 0 ? x - 0.7 : x + 0.7, 2.5, -2))
  }
  solid(root, colliders, 2.4, 1.3, 2.4, 0x7c4dff, -5, 0.65, 0, 'neon')
  solid(root, colliders, 2.4, 1.3, 2.4, 0x00bcd4, 5, 0.65, -2, 'neon')
  root.add(box(2.5, 0.08, 2.5, 0xff4fd8, -5, 1.34, 0))
  root.add(box(2.5, 0.08, 2.5, 0x00e5ff, 5, 1.34, -2))
  stairs(root, colliders, 0, -5.2, 3, 0x5c6bc0, 'neon')
  solid(root, colliders, 3, 1.2, 3, 0x3949ab, 0, 0.6, -8.4, 'neon')
  const fighter = makeFighter('Rival Bot', 0x7c4dff, 0, 0, -6, false, 'visor')
  root.add(fighter.group)
  const coins = addCoins(root, [
    [-5, 2.2, 0],
    [5, 2.2, -2],
    [10, 0.9, 8],
  ])
  return {
    root,
    colliders,
    targets: [{ id: 'rival', label: 'Rival', kind: 'rival', x: 0, y: 1, z: -6, radius: 3.6 }],
    coins,
    spawn: new THREE.Vector3(0, 0, 9),
    sky: 0x0d1333,
    skyTop: 0x000010,
    gravity: 22,
    pedestal: { x: -5, z: 0, top: 1.3 },
    fighter,
    update: () => undefined,
  }
}

function buildScience(): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  root.add(box(48, 0.4, 48, 0x5d4037, 0, -0.2, 0, 'studs'))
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
    update: () => undefined,
  }
}
