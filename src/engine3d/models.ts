import * as THREE from 'three'
import { OUTFIT_COLORS } from '../shopCatalog'
import type { AvatarLoadout } from '../types'
import { faceTexture, getTexture, type TexKind } from './textures'

const GLOVE: Record<string, number> = {
  classic: 0xffcc80,
  'power-gloves': 0xe53935,
  'golden-gauntlets': 0xffd54f,
  'lightning-fists': 0x29b6f6,
  'dragon-claws': 0x8e24aa,
}

export function mat(color: number, extras?: THREE.MeshLambertMaterialParameters) {
  return new THREE.MeshLambertMaterial({ color, ...extras })
}

export function texMat(kind: TexKind, color: number, repeat = 2) {
  const map = getTexture(kind).clone()
  map.repeat.set(repeat, repeat)
  map.needsUpdate = true
  return new THREE.MeshLambertMaterial({ color, map })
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

function facePlate(kind: 'hero' | 'enemy' | 'boss' | 'robot' | 'visor', y: number, z: number, scale = 1) {
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62 * scale, 0.62 * scale),
    new THREE.MeshBasicMaterial({ map: faceTexture(kind), transparent: true }),
  )
  plate.position.set(0, y, z)
  return plate
}

export function createAvatar(avatar: AvatarLoadout): THREE.Group {
  const group = new THREE.Group()
  const shirt = new THREE.Color(OUTFIT_COLORS[avatar.outfit] ?? '#1e88e5').getHex()
  const glove = GLOVE[avatar.gloves] ?? 0xffcc80
  const head = addOutline(box(0.72, 0.72, 0.72, 0xffe0b2, 0, 1.62, 0))
  const neck = box(0.28, 0.12, 0.28, 0xffe0b2, 0, 1.22, 0)
  const torso = addOutline(box(0.92, 0.88, 0.48, shirt, 0, 0.78, 0))
  const leftArm = box(0.28, 0.82, 0.28, shirt, -0.62, 0.8, 0)
  const rightArm = box(0.28, 0.82, 0.28, shirt, 0.62, 0.8, 0)
  const leftHand = box(0.3, 0.22, 0.3, glove, -0.62, 0.34, 0)
  const rightHand = box(0.3, 0.22, 0.3, glove, 0.62, 0.34, 0)
  const leftLeg = box(0.32, 0.78, 0.32, 0x1565c0, -0.22, 0.39, 0)
  const rightLeg = box(0.32, 0.78, 0.32, 0x1565c0, 0.22, 0.39, 0)
  group.add(head, neck, torso, leftArm, rightArm, leftHand, rightHand, leftLeg, rightLeg, facePlate('hero', 1.62, 0.37))
  addHat(group, avatar.hat)
  group.userData.limbs = { leftArm, rightArm, leftLeg, rightLeg, rightHand }
  return group
}

function addHat(group: THREE.Group, hat: string) {
  if (hat === 'gold-crown') {
    group.add(box(0.78, 0.16, 0.78, 0xffd54f, 0, 1.98, 0))
    group.add(box(0.16, 0.22, 0.16, 0xffc107, 0, 2.12, 0))
  } else if (hat === 'knight-helm') {
    group.add(box(0.82, 0.4, 0.82, 0x90a4ae, 0, 1.78, 0))
  } else if (hat === 'dino-hood') {
    group.add(box(0.86, 0.36, 0.86, 0x66bb6a, 0, 1.82, 0))
  } else if (hat === 'astro-helmet') {
    group.add(box(0.88, 0.5, 0.88, 0xb3e5fc, 0, 1.7, 0))
  } else if (hat === 'wizard-hat') {
    group.add(box(0.9, 0.12, 0.9, 0x7e57c2, 0, 1.92, 0))
    group.add(box(0.4, 0.5, 0.4, 0x5e35b1, 0, 2.2, 0))
  } else {
    group.add(box(0.78, 0.16, 0.78, 0xe53935, 0, 1.96, 0))
    group.add(box(0.4, 0.1, 0.28, 0xc62828, 0.28, 1.9, 0.2))
  }
}

export function createPet(stage: number): THREE.Group {
  const group = new THREE.Group()
  const colors = [0xffd54f, 0xbcaaa4, 0xff7043, 0xffca28, 0x7c4dff]
  const color = colors[Math.max(0, Math.min(4, stage - 1))]
  group.add(box(0.55, 0.4, 0.7, color, 0, 0.35, 0))
  group.add(box(0.4, 0.35, 0.4, color, 0, 0.7, 0.2))
  group.add(facePlate('hero', 0.72, 0.42, 0.55))
  group.add(box(0.12, 0.22, 0.12, color, -0.16, 0.12, 0.18))
  group.add(box(0.12, 0.22, 0.12, color, 0.16, 0.12, 0.18))
  return group
}

export function createCoin(): THREE.Group {
  const group = new THREE.Group()
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.1, 16),
    mat(0xffca28, { emissive: 0xffa000 }),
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
  const head = addOutline(box(0.7 * s, 0.7 * s, 0.7 * s, 0xffe0b2, 0, 1.55 * s, 0))
  const torso = addOutline(box(0.95 * s, 0.95 * s, 0.55 * s, color, 0, 0.85 * s, 0))
  const leftArm = box(0.3 * s, 0.85 * s, 0.3 * s, color, -0.65 * s, 0.85 * s, 0)
  const rightArm = box(0.3 * s, 0.85 * s, 0.3 * s, color, 0.65 * s, 0.85 * s, 0)
  const leftLeg = box(0.34 * s, 0.8 * s, 0.34 * s, 0x263238, -0.22 * s, 0.4 * s, 0)
  const rightLeg = box(0.34 * s, 0.8 * s, 0.34 * s, 0x263238, 0.22 * s, 0.4 * s, 0)
  group.add(head, torso, leftArm, rightArm, leftLeg, rightLeg, facePlate(boss ? 'boss' : face, 1.55 * s, 0.36 * s, s))
  if (boss) {
    group.add(box(0.42 * s, 0.22 * s, 0.42 * s, 0xffd54f, -0.72 * s, 1.28 * s, 0))
    group.add(box(0.42 * s, 0.22 * s, 0.42 * s, 0xffd54f, 0.72 * s, 1.28 * s, 0))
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

export function swingLimbs(avatar: THREE.Group, t: number, moving: boolean) {
  const limbs = avatar.userData.limbs as
    | { leftArm: THREE.Mesh; rightArm: THREE.Mesh; leftLeg: THREE.Mesh; rightLeg: THREE.Mesh }
    | undefined
  if (!limbs) return
  const swing = moving ? Math.sin(t * 10) * 0.55 : 0
  limbs.leftArm.rotation.x = swing
  limbs.rightArm.rotation.x = -swing
  limbs.leftArm.rotation.z = 0
  limbs.rightArm.rotation.z = 0
  limbs.leftLeg.rotation.x = -swing
  limbs.rightLeg.rotation.x = swing
  avatar.rotation.x = 0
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
  sprite.scale.set(boss ? 3.2 : 2.4, boss ? 1.15 : 0.9, 1)
  sprite.position.y = boss ? 4.4 : 2.45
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
