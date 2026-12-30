import * as THREE from 'three'
import { OUTFIT_COLORS } from '../shopCatalog'
import type { AvatarLoadout } from '../types'
import { denimTexture, faceTexture, getTexture, outfitTexture, type TexKind } from './textures'

const GLOVE: Record<string, number> = {
  classic: 0xffcc80,
  'power-gloves': 0xe53935,
  'golden-gauntlets': 0xffd54f,
  'lightning-fists': 0x29b6f6,
  'dragon-claws': 0x8e24aa,
}

export function mat(color: number, extras?: THREE.MeshStandardMaterialParameters) {
  const metal = extras?.metalness ?? (extras?.emissive ? 0.18 : 0.04)
  return new THREE.MeshStandardMaterial({
    color,
    roughness: extras?.roughness ?? 0.62,
    metalness: metal,
    envMapIntensity: 0.85,
    ...extras,
  })
}

export function texMat(kind: TexKind, color: number, repeat = 2) {
  const map = getTexture(kind).clone()
  map.repeat.set(repeat, repeat)
  map.needsUpdate = true
  const bump = getTexture(kind).clone()
  bump.repeat.set(repeat, repeat)
  bump.needsUpdate = true
  const metal = kind === 'metal' || kind === 'neon' ? 0.55 : kind === 'lunar' ? 0.12 : 0.05
  const roughness = kind === 'metal' ? 0.32 : kind === 'neon' ? 0.28 : kind === 'grass' ? 0.86 : 0.68
  return new THREE.MeshStandardMaterial({
    color,
    map,
    bumpMap: bump,
    bumpScale: kind === 'studs' || kind === 'arena' ? 0.08 : 0.04,
    roughness,
    metalness: metal,
    envMapIntensity: 0.9,
  })
}

export function box(
  w: number,
  h: number,
  d: number,
  color: number,
  x = 0,
  y = 0,
  z = 0,
  kind?: TexKind,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), kind ? texMat(kind, color, Math.max(1, Math.round(Math.max(w, d) / 2))) : mat(color))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function addOutline(mesh: THREE.Mesh, color = 0x111216) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 }),
  )
  mesh.add(edges)
  return mesh
}

function facePlate(kind: 'hero' | 'enemy' | 'boss' | 'robot' | 'visor' | 'pet', y: number, z: number, scale = 1) {
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62 * scale, 0.62 * scale),
    new THREE.MeshBasicMaterial({ map: faceTexture(kind), transparent: true }),
  )
  plate.position.set(0, y, z)
  return plate
}

function mappedBox(w: number, h: number, d: number, map: THREE.Texture, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: 0.58, metalness: 0.08, envMapIntensity: 0.8 }),
  )
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function coversHair(hat: string) {
  return hat === 'knight-helm' || hat === 'dino-hood' || hat === 'astro-helmet'
}

function wearsHat(hat: string) {
  return Boolean(hat) && hat !== 'none'
}

function addHair(group: THREE.Group, tucked: boolean) {
  const hair = new THREE.Group()
  hair.userData.hair = true
  const brown = 0x6d4c41
  const dark = 0x4e342e
  const light = 0x8d6e63
  hair.add(box(0.68, 0.16, 0.68, brown, 0, tucked ? 2.34 : 2.46, 0))
  hair.add(box(0.6, 0.14, 0.2, dark, 0, 2.34, 0.28))
  if (!tucked) {
    hair.add(box(0.16, 0.34, 0.16, brown, -0.2, 2.66, 0.06))
    hair.add(box(0.14, 0.42, 0.14, light, -0.05, 2.74, -0.04))
    hair.add(box(0.16, 0.36, 0.16, brown, 0.13, 2.7, 0.02))
    hair.add(box(0.13, 0.3, 0.13, dark, 0.24, 2.62, -0.1))
  } else {
    hair.add(box(0.14, 0.1, 0.14, brown, -0.18, 2.4, 0.04))
    hair.add(box(0.12, 0.1, 0.12, light, 0.12, 2.4, -0.02))
  }
  hair.add(box(0.13, 0.2, 0.34, brown, -0.3, 2.28, -0.04))
  hair.add(box(0.13, 0.2, 0.34, brown, 0.3, 2.28, -0.04))
  hair.add(box(0.52, 0.16, 0.16, dark, 0.04, 2.3, -0.28))
  group.add(hair)
}

export function createHeldBlaster(): THREE.Group {
  const gun = new THREE.Group()
  gun.userData.heldBlaster = true
  gun.add(box(0.12, 0.12, 0.42, 0x311b92, 0, 0, 0.08))
  gun.add(box(0.1, 0.1, 0.28, 0x7c4dff, 0, 0.02, 0.38))
  const muzzle = box(0.08, 0.08, 0.12, 0x00e5ff, 0, 0.02, 0.56)
  muzzle.material = mat(0x00e5ff, { emissive: 0x00e5ff, emissiveIntensity: 1.4 })
  gun.add(muzzle)
  gun.add(box(0.08, 0.16, 0.1, 0xff4fd8, 0, -0.1, 0.02))
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.35 }),
  )
  halo.position.set(0, 0.02, 0.62)
  gun.add(halo)
  gun.position.set(0.02, -0.52, 0.18)
  gun.rotation.x = -0.15
  return gun
}

export function createContactShadow(radius = 0.52): THREE.Mesh {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.03
  shadow.userData.contactShadow = true
  shadow.renderOrder = 1
  return shadow
}

export function createAvatar(avatar: AvatarLoadout, held: 'blaster' | null = null): THREE.Group {
  const group = new THREE.Group()
  const accent = OUTFIT_COLORS[avatar.outfit] ?? '#1e88e5'
  const shirt = new THREE.Color(accent).getHex()
  const glove = GLOVE[avatar.gloves] ?? 0xffcc80
  const jacket = outfitTexture(accent)
  const denim = denimTexture()
  const head = addOutline(box(0.66, 0.66, 0.66, 0xffe0b2, 0, 2.08, 0))
  const neck = box(0.22, 0.12, 0.22, 0xffe0b2, 0, 1.7, 0)
  const torso = addOutline(mappedBox(0.74, 0.78, 0.4, jacket, 0, 1.28, 0))
  const leftArm = mappedBox(0.22, 0.78, 0.22, jacket, -0.5, 1.28, 0)
  const rightArm = mappedBox(0.22, 0.78, 0.22, jacket, 0.5, 1.28, 0)
  leftArm.add(box(0.24, 0.1, 0.24, 0xeceff1, 0, -0.42, 0))
  rightArm.add(box(0.24, 0.1, 0.24, 0xeceff1, 0, -0.42, 0))
  const leftHand = box(0.24, 0.2, 0.24, glove, 0, -0.56, 0)
  const rightHand = box(0.24, 0.2, 0.24, glove, 0, -0.56, 0)
  leftArm.add(leftHand)
  rightArm.add(rightHand)
  const leftLeg = mappedBox(0.26, 0.92, 0.26, denim, -0.17, 0.58, 0)
  const rightLeg = mappedBox(0.26, 0.92, 0.26, denim, 0.17, 0.58, 0)
  leftLeg.add(box(0.28, 0.14, 0.36, shirt, 0, -0.5, 0.04))
  rightLeg.add(box(0.28, 0.14, 0.36, shirt, 0, -0.5, 0.04))
  leftLeg.add(box(0.3, 0.06, 0.38, 0xf5f5f5, 0, -0.58, 0.04))
  rightLeg.add(box(0.3, 0.06, 0.38, 0xf5f5f5, 0, -0.58, 0.04))
  leftLeg.add(box(0.18, 0.05, 0.12, 0xfff176, 0, -0.46, 0.2))
  rightLeg.add(box(0.18, 0.05, 0.12, 0xfff176, 0, -0.46, 0.2))
  group.add(head, neck, torso, leftArm, rightArm, leftLeg, rightLeg, facePlate('hero', 2.08, 0.34))
  group.add(box(0.78, 0.16, 0.44, 0x102027, 0, 1.62, 0))
  if (!coversHair(avatar.hat)) addHair(group, wearsHat(avatar.hat))
  addHat(group, avatar.hat)
  if (held === 'blaster') rightArm.add(createHeldBlaster())
  group.add(createContactShadow())
  group.userData.limbs = { leftArm, rightArm, leftLeg, rightLeg, rightHand, torso }
  return group
}

function addHat(group: THREE.Group, hat: string) {
  if (hat === 'gold-crown') {
    group.add(box(0.74, 0.16, 0.74, 0xffd54f, 0, 2.62, 0))
    group.add(box(0.16, 0.22, 0.16, 0xffc107, 0, 2.78, 0))
  } else if (hat === 'knight-helm') {
    group.add(box(0.78, 0.42, 0.78, 0x90a4ae, 0, 2.16, 0))
  } else if (hat === 'dino-hood') {
    group.add(box(0.82, 0.38, 0.82, 0x66bb6a, 0, 2.2, 0))
  } else if (hat === 'astro-helmet') {
    group.add(box(0.84, 0.52, 0.84, 0xb3e5fc, 0, 2.1, 0))
  } else if (hat === 'wizard-hat') {
    group.add(box(0.86, 0.12, 0.86, 0x7e57c2, 0, 2.58, 0))
    group.add(box(0.38, 0.52, 0.38, 0x5e35b1, 0, 2.88, 0))
  } else {
    group.add(box(0.72, 0.22, 0.7, 0xe53935, 0, 2.62, -0.02))
    group.add(box(0.5, 0.08, 0.34, 0xc62828, 0, 2.5, 0.42))
    group.add(box(0.18, 0.08, 0.18, 0xff8a80, 0.22, 2.74, -0.08))
  }
}

export function createPet(stage: number): THREE.Group {
  const group = new THREE.Group()
  const colors = [0xffd54f, 0xbcaaa4, 0xff7043, 0xffca28, 0x7c4dff]
  const color = colors[Math.max(0, Math.min(4, stage - 1))]
  const scale = 0.92 + Math.max(0, stage - 1) * 0.08
  group.add(box(0.62 * scale, 0.44 * scale, 0.78 * scale, color, 0, 0.38, 0))
  group.add(box(0.46 * scale, 0.4 * scale, 0.46 * scale, color, 0, 0.76, 0.22))
  group.add(facePlate('pet', 0.78, 0.46, 0.62))
  group.add(box(0.12, 0.22, 0.1, color, -0.2, 1.02, 0.16))
  group.add(box(0.12, 0.22, 0.1, color, 0.2, 1.02, 0.16))
  group.add(box(0.1, 0.08, 0.12, 0xffcc80, 0, 0.7, 0.46))
  const tail = box(0.12, 0.12, 0.36, color, 0, 0.42, -0.48)
  group.add(tail)
  group.userData.tail = tail
  group.add(box(0.14, 0.24, 0.14, color, -0.18, 0.12, 0.2))
  group.add(box(0.14, 0.24, 0.14, color, 0.18, 0.12, 0.2))
  group.add(createContactShadow(0.38))
  if (stage >= 3) {
    group.add(box(0.12, 0.28, 0.12, 0xffe0b2, -0.16, 1.02, 0.18))
    group.add(box(0.12, 0.28, 0.12, 0xffe0b2, 0.16, 1.02, 0.18))
  }
  if (stage >= 4) {
    group.add(box(0.7, 0.08, 0.18, 0xfff176, 0, 0.58, -0.28))
  }
  if (stage >= 5) {
    group.add(box(0.18, 0.18, 0.18, 0xea80fc, 0, 1.12, 0.22))
  }
  group.userData.petStage = stage
  return group
}

export function createCoin(): THREE.Group {
  const group = new THREE.Group()
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.1, 16),
    mat(0xffca28, { emissive: 0xffa000, metalness: 0.88, roughness: 0.2 }),
  )
  coin.rotation.z = Math.PI / 2
  const mark = box(0.08, 0.28, 0.12, 0xfff8e1, 0, 0, 0)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.045, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff176 }),
  )
  ring.rotation.y = Math.PI / 2
  group.add(coin, mark, ring)
  group.userData.uprightCoin = true
  return group
}

export function createBlockyFoe(color: number, scale = 1, boss = false, face: 'enemy' | 'boss' | 'robot' | 'visor' = 'enemy'): THREE.Group {
  const group = new THREE.Group()
  const s = boss ? Math.max(scale, 1.9) : scale
  const head = addOutline(box(0.64 * s, 0.66 * s, 0.64 * s, 0xffe0b2, 0, 2.02 * s, 0))
  const torso = addOutline(box(0.74 * s, 0.78 * s, 0.42 * s, color, 0, 1.26 * s, 0))
  const leftArm = box(0.22 * s, 0.8 * s, 0.22 * s, color, -0.5 * s, 1.26 * s, 0)
  const rightArm = box(0.22 * s, 0.8 * s, 0.22 * s, color, 0.5 * s, 1.26 * s, 0)
  const leftLeg = box(0.26 * s, 0.94 * s, 0.26 * s, 0x263238, -0.17 * s, 0.5 * s, 0)
  const rightLeg = box(0.26 * s, 0.94 * s, 0.26 * s, 0x263238, 0.17 * s, 0.5 * s, 0)
  group.add(head, torso, leftArm, rightArm, leftLeg, rightLeg, facePlate(boss ? 'boss' : face, 2.02 * s, 0.34 * s, s))
  if (boss) {
    group.add(box(0.34 * s, 0.2 * s, 0.34 * s, 0xffd54f, -0.58 * s, 1.28 * s, 0))
    group.add(box(0.34 * s, 0.2 * s, 0.34 * s, 0xffd54f, 0.58 * s, 1.28 * s, 0))
    group.add(box(0.18 * s, 0.55 * s, 0.18 * s, 0xff1744, -0.22 * s, 2.15 * s, 0))
    group.add(box(0.18 * s, 0.55 * s, 0.18 * s, 0xff1744, 0.22 * s, 2.15 * s, 0))
    group.add(box(1.15 * s, 1.35 * s, 0.12 * s, 0x4a148c, 0, 0.95 * s, -0.38 * s))
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.9 * s, 1.25 * s, 24),
      new THREE.MeshBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
    )
    aura.rotation.x = -Math.PI / 2
    aura.position.y = 0.06
    aura.userData.aura = true
    group.add(aura)
  } else {
    group.add(box(0.78 * s, 0.16 * s, 0.78 * s, 0x212121, 0, 1.96 * s, 0))
    group.add(box(0.22 * s, 0.28 * s, 0.18 * s, 0x00e5ff, 0.42 * s, 0.95 * s, -0.28 * s))
  }
  group.userData.limbs = { leftArm, rightArm, leftLeg, rightLeg }
  group.userData.boss = boss
  group.add(createContactShadow(boss ? 0.9 : 0.5))
  return group
}

export function createFirstPersonTool(
  kind: 'glove' | 'blaster' | 'pickaxe' | 'aura',
  gloveId = 'classic',
): THREE.Group {
  const group = new THREE.Group()
  const glove = GLOVE[gloveId] ?? 0xffcc80
  const sleeve = kind === 'blaster' ? 0x311b92 : kind === 'pickaxe' ? 0x1565c0 : kind === 'aura' ? 0x4a148c : 0x1e88e5
  group.add(box(0.22, 0.22, 0.55, sleeve, 0.32, -0.34, -0.28))
  group.add(box(0.26, 0.1, 0.26, 0xeceff1, 0.32, -0.28, -0.52))
  if (kind === 'blaster') {
    group.add(box(0.16, 0.16, 0.62, 0x7c4dff, 0.32, -0.26, -0.78))
    group.add(box(0.08, 0.08, 0.22, 0x00e5ff, 0.32, -0.26, -1.12))
    group.add(box(0.1, 0.18, 0.12, 0xff4fd8, 0.32, -0.16, -0.7))
  } else if (kind === 'pickaxe') {
    group.add(box(0.08, 0.08, 0.78, 0x8d6e63, 0.32, -0.3, -0.72))
    group.add(box(0.48, 0.1, 0.12, 0xe0e0e0, 0.32, -0.2, -1.08))
    group.add(box(0.12, 0.18, 0.12, 0x40c4ff, 0.32, -0.2, -1.08))
  } else if (kind === 'aura') {
    group.add(box(0.28, 0.22, 0.28, glove, 0.32, -0.3, -0.62))
    group.add(box(0.34, 0.08, 0.34, 0xea80fc, 0.32, -0.2, -0.62))
    group.add(box(0.1, 0.1, 0.1, 0x76ff03, 0.32, -0.16, -0.78))
  } else {
    group.add(box(0.28, 0.22, 0.3, glove, 0.32, -0.3, -0.62))
    group.add(box(0.3, 0.08, 0.18, 0xfff8e1, 0.32, -0.2, -0.7))
    group.add(box(0.08, 0.08, 0.08, 0xffd54f, 0.22, -0.22, -0.78))
    group.add(box(0.08, 0.08, 0.08, 0xffd54f, 0.42, -0.22, -0.78))
  }
  group.userData.baseY = -0.0
  return group
}

export function swingLimbs(
  avatar: THREE.Group,
  t: number,
  moving: boolean,
  jumping = false,
  speed = moving ? 1 : 0,
  punch = 0,
  land = 0,
) {
  const limbs = avatar.userData.limbs as
    | {
        leftArm: THREE.Mesh
        rightArm: THREE.Mesh
        leftLeg: THREE.Mesh
        rightLeg: THREE.Mesh
        torso?: THREE.Mesh
      }
    | undefined
  if (!limbs) return
  const pace = Math.min(1.35, Math.max(0, speed))
  const stride = jumping ? 0 : moving ? Math.sin(t * (8 + pace * 6)) * (0.35 + pace * 0.42) : Math.sin(t * 2.2) * 0.04
  const breathe = moving || jumping ? 0 : Math.sin(t * 2.4) * 0.03
  limbs.leftArm.rotation.x = jumping ? -1.05 : punch > 0 ? 0.2 : stride
  limbs.rightArm.rotation.x = jumping ? -1.05 : punch > 0 ? -1.35 * Math.sin((1 - punch) * Math.PI) : -stride
  limbs.leftArm.rotation.z = jumping ? 0.42 : 0.04
  limbs.rightArm.rotation.z = jumping ? -0.42 : punch > 0 ? -0.2 : -0.04
  limbs.leftLeg.rotation.x = jumping ? 0.7 : -stride
  limbs.rightLeg.rotation.x = jumping ? -0.35 : stride
  if (limbs.torso) limbs.torso.position.y = 1.28 + breathe
  avatar.rotation.x = jumping ? 0.08 : moving ? -0.08 * pace : 0
  avatar.scale.y = land > 0 ? 1 - land * 0.12 : 1
  avatar.scale.x = land > 0 ? 1 + land * 0.06 : 1
  avatar.scale.z = land > 0 ? 1 + land * 0.06 : 1
}

export function applyEmote(avatar: THREE.Group, emote: string, t: number, duration: number) {
  const limbs = avatar.userData.limbs as
    | { leftArm: THREE.Mesh; rightArm: THREE.Mesh; leftLeg: THREE.Mesh; rightLeg: THREE.Mesh }
    | undefined
  if (!limbs) return
  const p = Math.min(1, t / Math.max(0.001, duration))
  const wave = Math.sin(t * 10)
  if (emote === 'wave') {
    limbs.rightArm.rotation.z = -2.2
    limbs.rightArm.rotation.x = wave * 0.55
    limbs.leftArm.rotation.x = 0
  } else if (emote === 'dance') {
    limbs.leftArm.rotation.z = 0.9 + wave * 0.4
    limbs.rightArm.rotation.z = -0.9 - wave * 0.4
    limbs.leftLeg.rotation.x = wave * 0.45
    limbs.rightLeg.rotation.x = -wave * 0.45
    avatar.userData.emoteBob = Math.abs(wave) * 0.18
  } else if (emote === 'backflip') {
    avatar.rotation.x = -p * Math.PI * 2
    limbs.leftArm.rotation.x = -1.2
    limbs.rightArm.rotation.x = -1.2
  } else if (emote === 'flex') {
    limbs.leftArm.rotation.z = 1.7
    limbs.rightArm.rotation.z = -1.7
    limbs.leftArm.rotation.x = -0.4
    limbs.rightArm.rotation.x = -0.4
  } else if (emote === 'spin') {
    avatar.rotation.y += 0.28
    limbs.leftArm.rotation.z = 1.4
    limbs.rightArm.rotation.z = -1.4
    limbs.leftLeg.rotation.x = 0
    limbs.rightLeg.rotation.x = 0
  }
}

export function createNameTag(name: string): THREE.Sprite {
  return createHpBar(name, 1, 1, false)
}

export function createHpBar(name: string, hp: number, maxHp: number, boss: boolean): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = 'rgba(13, 16, 22, 0.82)'
    ctx.fillRect(8, 8, 240, 80)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 24px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(name.slice(0, 16), 128, 34)
    ctx.fillStyle = '#323642'
    ctx.fillRect(24, 50, 208, 22)
    const pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)))
    ctx.fillStyle = boss ? '#ff1744' : pct > 0.35 ? '#00e676' : '#ffd54f'
    ctx.fillRect(24, 50, 208 * pct, 22)
  }
  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(boss ? 2.6 : 1.8, boss ? 0.95 : 0.68, 1)
  sprite.position.y = boss ? 3.6 : 2.15
  sprite.userData.hpBar = true
  return sprite
}

export function updateHpBar(sprite: THREE.Sprite, name: string, hp: number, maxHp: number, boss: boolean) {
  const canvas = (sprite.material as THREE.SpriteMaterial).map?.image as HTMLCanvasElement | undefined
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = 'rgba(13, 16, 22, 0.82)'
  ctx.fillRect(8, 8, 240, 80)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 24px Inter, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(name.slice(0, 16), 128, 34)
  ctx.fillStyle = '#323642'
  ctx.fillRect(24, 50, 208, 22)
  const pct = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)))
  ctx.fillStyle = boss ? '#ff1744' : pct > 0.35 ? '#00e676' : '#ffd54f'
  ctx.fillRect(24, 50, 208 * pct, 22)
  const map = (sprite.material as THREE.SpriteMaterial).map
  if (map) map.needsUpdate = true
}

export function createPopup(text: string, color = '#ffeb3b'): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.font = 'bold 48px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.lineWidth = 8
    ctx.strokeStyle = '#111216'
    ctx.strokeText(text, 128, 62)
    ctx.fillStyle = color
    ctx.fillText(text, 128, 62)
  }
  const texture = new THREE.CanvasTexture(canvas)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }))
  sprite.scale.set(2.2, 0.8, 1)
  return sprite
}
