import * as THREE from 'three'
import { OUTFIT_COLORS } from '../shopCatalog'
import type { AvatarLoadout } from '../types'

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

export function box(
  w: number,
  h: number,
  d: number,
  color: number,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color))
  mesh.position.set(x, y, z)
  mesh.castShadow = false
  mesh.receiveShadow = false
  return mesh
}

export function createAvatar(avatar: AvatarLoadout): THREE.Group {
  const group = new THREE.Group()
  const shirt = new THREE.Color(OUTFIT_COLORS[avatar.outfit] ?? '#1e88e5').getHex()
  const glove = GLOVE[avatar.gloves] ?? 0xffcc80
  const head = box(0.7, 0.7, 0.7, 0xffe0b2, 0, 1.55, 0)
  const torso = box(0.9, 0.9, 0.5, shirt, 0, 0.85, 0)
  const leftArm = box(0.28, 0.85, 0.28, shirt, -0.62, 0.85, 0)
  const rightArm = box(0.28, 0.85, 0.28, shirt, 0.62, 0.85, 0)
  const leftHand = box(0.3, 0.22, 0.3, glove, -0.62, 0.38, 0)
  const rightHand = box(0.3, 0.22, 0.3, glove, 0.62, 0.38, 0)
  const leftLeg = box(0.32, 0.8, 0.32, 0x1565c0, -0.22, 0.4, 0)
  const rightLeg = box(0.32, 0.8, 0.32, 0x1565c0, 0.22, 0.4, 0)
  const eyeL = box(0.12, 0.12, 0.06, 0x1a237e, -0.16, 1.6, 0.34)
  const eyeR = box(0.12, 0.12, 0.06, 0x1a237e, 0.16, 1.6, 0.34)
  const mouth = box(0.28, 0.06, 0.06, 0xef6c00, 0, 1.4, 0.34)
  group.add(head, torso, leftArm, rightArm, leftHand, rightHand, leftLeg, rightLeg, eyeL, eyeR, mouth)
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
  group.add(box(0.08, 0.08, 0.06, 0x1a237e, -0.1, 0.74, 0.4))
  group.add(box(0.08, 0.08, 0.06, 0x1a237e, 0.1, 0.74, 0.4))
  group.add(box(0.12, 0.22, 0.12, color, -0.16, 0.12, 0.18))
  group.add(box(0.12, 0.22, 0.12, color, 0.16, 0.12, 0.18))
  return group
}

export function createCoin(): THREE.Group {
  const group = new THREE.Group()
  const coin = box(0.45, 0.45, 0.12, 0xffca28)
  const mark = box(0.16, 0.22, 0.14, 0xfff8e1)
  group.add(coin, mark)
  return group
}

export function createBlockyFoe(color: number, scale = 1): THREE.Group {
  const group = new THREE.Group()
  group.add(box(0.7 * scale, 0.7 * scale, 0.7 * scale, 0xffe0b2, 0, 1.55 * scale, 0))
  group.add(box(0.95 * scale, 0.95 * scale, 0.55 * scale, color, 0, 0.85 * scale, 0))
  group.add(box(0.3 * scale, 0.85 * scale, 0.3 * scale, color, -0.65 * scale, 0.85 * scale, 0))
  group.add(box(0.3 * scale, 0.85 * scale, 0.3 * scale, color, 0.65 * scale, 0.85 * scale, 0))
  group.add(box(0.34 * scale, 0.8 * scale, 0.34 * scale, 0x37474f, -0.22 * scale, 0.4 * scale, 0))
  group.add(box(0.34 * scale, 0.8 * scale, 0.34 * scale, 0x37474f, 0.22 * scale, 0.4 * scale, 0))
  group.add(box(0.12 * scale, 0.12 * scale, 0.06 * scale, 0x1a237e, -0.16 * scale, 1.6 * scale, 0.34 * scale))
  group.add(box(0.12 * scale, 0.12 * scale, 0.06 * scale, 0x1a237e, 0.16 * scale, 1.6 * scale, 0.34 * scale))
  return group
}

export function createFirstPersonTool(kind: 'glove' | 'blaster' | 'pickaxe'): THREE.Group {
  const group = new THREE.Group()
  if (kind === 'blaster') {
    group.add(box(0.18, 0.18, 0.55, 0x7c4dff, 0.28, -0.22, -0.55))
    group.add(box(0.1, 0.1, 0.2, 0x00e5ff, 0.28, -0.22, -0.9))
  } else if (kind === 'pickaxe') {
    group.add(box(0.08, 0.08, 0.7, 0x8d6e63, 0.3, -0.28, -0.5))
    group.add(box(0.42, 0.1, 0.1, 0x90a4ae, 0.3, -0.18, -0.82))
  } else {
    group.add(box(0.22, 0.22, 0.28, 0xffcc80, 0.28, -0.28, -0.45))
  }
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
    avatar.rotation.y += 0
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
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = 'rgba(13, 27, 42, 0.78)'
    ctx.fillRect(8, 10, 240, 44)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px Nunito, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(name.slice(0, 16), 128, 34)
  }
  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(2.3, 0.58, 1)
  sprite.position.y = 2.38
  return sprite
}
