import * as THREE from 'three'
import type { Collider, WorldId, WorldTarget } from './types'
import { box, createBlockyFoe, createCoin, mat } from './models'

export interface BuiltWorld {
  root: THREE.Group
  colliders: Collider[]
  targets: WorldTarget[]
  coins: { id: string; mesh: THREE.Group }[]
  spawn: THREE.Vector3
  sky: number
  gravity: number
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
) {
  const mesh = box(w, h, d, color, x, y, z)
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

function waypoint(root: THREE.Group, x: number, z: number, color = 0xffeb3b) {
  root.add(box(0.4, 0.08, 0.4, color, x, 0.06, z))
}

function addSpawnPad(world: BuiltWorld): BuiltWorld {
  world.root.add(box(2.6, 0.12, 2.6, 0x29b6f6, world.spawn.x, 0.06, world.spawn.z))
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
  root.add(box(48, 0.4, 48, 0x8d6e63, 0, -0.2, 0))
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    solid(root, colliders, 2.2, 2.4, 2.2, 0x90a4ae, Math.cos(a) * 18, 1.2, Math.sin(a) * 18)
    root.add(createBlockyFoe(i % 2 ? 0xe53935 : 0x1e88e5, 0.55))
    root.children[root.children.length - 1].position.set(Math.cos(a) * 16.2, 2.4, Math.sin(a) * 16.2)
  }
  solid(root, colliders, 6, 1.2, 6, 0xa1887f, -8, 0.6, -6)
  solid(root, colliders, 3, 2.2, 3, 0x78909c, 8, 1.1, -4)
  const enemy = createBlockyFoe(0x66bb6a, 1.15)
  enemy.position.set(0, 0, -4)
  root.add(enemy)
  for (let z = 6; z >= -2; z -= 2) waypoint(root, 0, z)
  const coins = addCoins(root, [
    [-8, 1.6, -6],
    [8, 2.6, -4],
    [12, 0.6, 8],
  ])
  return {
    root,
    colliders,
    targets: [{ id: 'enemy', label: 'Enemy', kind: 'enemy', x: 0, y: 1, z: -4, radius: 2.4 }],
    coins,
    spawn: new THREE.Vector3(0, 0, 8),
    sky: 0x4fc3f7,
    gravity: 22,
    update: (_dt, time) => {
      enemy.position.x = Math.sin(time * 0.6) * 1.4
      enemy.lookAt(0, 1, 8)
    },
  }
}

function buildHistory(eraId: string): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  const palette: Record<string, { ground: number; sky: number; accent: number }> = {
    egypt: { ground: 0xd7a15a, sky: 0xffe082, accent: 0xf9a825 },
    knights: { ground: 0x7cb342, sky: 0x90caf9, accent: 0x90a4ae },
    revolution: { ground: 0x8d6e63, sky: 0xbbdefb, accent: 0xefebe9 },
    west: { ground: 0xa1887f, sky: 0xffcc80, accent: 0x6d4c41 },
    moon: { ground: 0x9e9e9e, sky: 0x212121, accent: 0x4fc3f7 },
  }
  const pal = palette[eraId] ?? palette.egypt
  root.add(box(52, 0.4, 52, pal.ground, 0, -0.2, 0))
  if (eraId === 'egypt') {
    solid(root, colliders, 8, 6, 8, pal.accent, -10, 3, -10)
    solid(root, colliders, 6, 4.5, 6, 0xffb300, 10, 2.25, -8)
    solid(root, colliders, 0.6, 3, 0.6, 0x6d4c41, -4, 1.5, 4)
    root.add(box(2.2, 0.5, 2.2, 0x43a047, -4, 3.1, 4))
  } else if (eraId === 'knights') {
    solid(root, colliders, 12, 6, 10, pal.accent, 0, 3, -12)
    solid(root, colliders, 3, 8, 3, 0x78909c, -7, 4, -10)
    solid(root, colliders, 3, 8, 3, 0x78909c, 7, 4, -10)
  } else if (eraId === 'revolution') {
    solid(root, colliders, 10, 5, 8, pal.accent, 0, 2.5, -11)
    solid(root, colliders, 0.4, 3, 0.4, 0x5d4037, -6, 1.5, 2)
    root.add(box(0.8, 0.5, 0.8, 0xffcc80, -6, 3.1, 2))
  } else if (eraId === 'west') {
    solid(root, colliders, 8, 3.5, 6, pal.accent, 0, 1.75, -10)
    solid(root, colliders, 5, 4, 5, 0x8d6e63, -12, 2, -6)
    solid(root, colliders, 5, 5, 5, 0x6d4c41, 12, 2.5, -4)
  } else {
    solid(root, colliders, 4, 0.6, 4, 0x757575, -6, 0.3, -6)
    solid(root, colliders, 5, 0.5, 5, 0x616161, 8, 0.25, -3)
    root.add(box(2.4, 2.4, 2.4, 0x4fc3f7, 14, 10, -16))
  }
  const portal = new THREE.Group()
  portal.add(box(2.4, 3.2, 0.4, 0x7c4dff, 0, 1.6, -2))
  portal.add(box(1.4, 2.2, 0.5, 0xea80fc, 0, 1.6, -2))
  root.add(portal)
  const relic = box(0.8, 0.8, 0.8, 0xffd54f, 6, 0.5, -6)
  root.add(relic)
  const clue = box(0.7, 1.1, 0.7, 0xfff8e1, -6, 0.55, -5)
  root.add(clue)
  for (let z = 8; z >= 0; z -= 2) waypoint(root, 0, z, 0xea80fc)
  const coins = addCoins(root, [
    [-10, 6.4, -10],
    [6, 1.2, -6],
    [12, 0.6, 8],
  ])
  return {
    root,
    colliders,
    targets: [
      { id: 'portal', label: 'Time Portal', kind: 'portal', x: 0, y: 1.6, z: -2, radius: 2.6 },
      { id: 'relic', label: 'Era Relic', kind: 'relic', x: 6, y: 0.5, z: -6, radius: 2.2 },
      { id: 'clue', label: 'Clue Pedestal', kind: 'clue', x: -6, y: 0.55, z: -5, radius: 2.2 },
    ],
    coins,
    spawn: new THREE.Vector3(0, 0, 10),
    sky: pal.sky,
    gravity: eraId === 'moon' ? 8 : 22,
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
  const ground = onPlanet ? 0x6d4c41 : 0x455a64
  root.add(box(52, 0.4, 52, ground, 0, -0.2, 0))
  solid(root, colliders, 1.2, 8, 1.2, 0x90a4ae, -6, 4, 2)
  solid(root, colliders, 3, 0.4, 1, 0x78909c, -4.2, 6.2, 2)
  const rocket = new THREE.Group()
  const height = 4 + rocketPower * 0.25
  rocket.add(box(1.4, height, 1.4, 0x90caf9, 0, height / 2, 0))
  rocket.add(box(1.5, 0.6, 1.5, 0xeceff1, 0, height + 0.2, 0))
  rocket.add(box(0.5, 0.8 + rocketPower * 0.08, 0.5, 0xff7043, 0, 0.3, 0))
  if (rocketPower > 2) rocket.add(box(0.4, 1.4, 0.4, 0x78909c, -1, 1.2, 0))
  if (rocketPower > 4) rocket.add(box(0.4, 1.4, 0.4, 0x78909c, 1, 1.2, 0))
  rocket.position.set(0, 0, -2)
  root.add(rocket)
  const crystal = box(1, 1.4, 1, 0x40c4ff, 7, 0.8, -6)
  crystal.material = mat(0x40c4ff, { emissive: 0x01579b })
  root.add(crystal)
  solid(root, colliders, 4, 1.4, 4, 0x5d4037, 7, 0.7, -6)
  for (let z = 8; z >= 0; z -= 2) waypoint(root, onPlanet ? 7 : 0, z, 0x80d8ff)
  const coins = addCoins(root, [
    [-6, 8.4, 2],
    [7, 1.8, -6],
    [-10, 0.6, 8],
  ])
  return {
    root,
    colliders,
    targets: onPlanet
      ? [{ id: 'crystal', label: 'Crystal Vein', kind: 'crystal', x: 7, y: 1.4, z: -6, radius: 2.6 }]
      : [{ id: 'rocket', label: 'Rocket', kind: 'rocket', x: 0, y: 2, z: -2, radius: 3 }],
    coins,
    spawn: new THREE.Vector3(0, 0, 9),
    sky: onPlanet ? 0x1a237e : 0x0d1333,
    gravity: onPlanet ? 10 : 22,
    update: (_dt, time) => {
      crystal.rotation.y = time * 1.6
    },
  }
}

function buildRivals(): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  root.add(box(48, 0.4, 48, 0x1a237e, 0, -0.2, 0))
  for (let i = -4; i <= 4; i++) {
    root.add(box(48, 0.04, 0.08, 0x7c4dff, 0, 0.03, i * 4))
    root.add(box(0.08, 0.04, 48, 0x00e5ff, i * 4, 0.03, 0))
  }
  solid(root, colliders, 2.4, 2.2, 2.4, 0x5c6bc0, -5, 1.1, 0)
  solid(root, colliders, 2.4, 2.2, 2.4, 0x5c6bc0, 5, 1.1, -2)
  solid(root, colliders, 3, 1.4, 3, 0x3949ab, 0, 0.7, -8)
  const rival = createBlockyFoe(0x7c4dff, 1.05)
  rival.position.set(0, 0, -6)
  root.add(rival)
  for (let z = 7; z >= -3; z -= 2) waypoint(root, 0, z, 0x00e5ff)
  const coins = addCoins(root, [
    [-5, 2.6, 0],
    [5, 2.6, -2],
    [10, 0.6, 8],
  ])
  return {
    root,
    colliders,
    targets: [{ id: 'rival', label: 'Rival', kind: 'rival', x: 0, y: 1, z: -6, radius: 2.6 }],
    coins,
    spawn: new THREE.Vector3(0, 0, 9),
    sky: 0x0d1333,
    gravity: 22,
    update: (_dt, time) => {
      rival.position.x = Math.sin(time * 0.8) * 3
    },
  }
}

function buildScience(): BuiltWorld {
  const root = new THREE.Group()
  const colliders: Collider[] = []
  root.add(box(48, 0.4, 48, 0x3e2723, 0, -0.2, 0))
  solid(root, colliders, 1.4, 7, 1.4, 0x7c4dff, -8, 3.5, -4)
  solid(root, colliders, 1.4, 7, 1.4, 0x40c4ff, 8, 3.5, -4)
  solid(root, colliders, 5, 0.8, 5, 0x5d4037, 0, 0.4, -10)
  const foe = createBlockyFoe(0xff7043, 1.1)
  foe.position.set(0, 0, -5)
  root.add(foe)
  for (let z = 7; z >= -2; z -= 2) waypoint(root, 0, z, 0xea80fc)
  const coins = addCoins(root, [
    [-8, 7.4, -4],
    [8, 7.4, -4],
    [11, 0.6, 7],
  ])
  return {
    root,
    colliders,
    targets: [{ id: 'fighter', label: 'Opponent', kind: 'fighter', x: 0, y: 1, z: -5, radius: 2.6 }],
    coins,
    spawn: new THREE.Vector3(0, 0, 9),
    sky: 0x1a1030,
    gravity: 22,
    update: (_dt, time) => {
      foe.position.x = Math.sin(time * 0.7) * 2
    },
  }
}
