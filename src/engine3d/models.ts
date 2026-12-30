import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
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
    new THREE.MeshBasicMaterial({ map: faceTexture(kind), transparent: kind !== 'hero' }),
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
  return hat === 'knight-helm' || hat === 'dino-hood' || hat === 'astro-helmet' || hat === 'shadow-dominus-hood' || hat === 'neon-visor-helm' || hat === 'frost-knight-helm'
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
  gun.scale.setScalar(1.45)
  gun.position.set(0.2, -0.38, -0.02)
  gun.rotation.set(-0.55, 0.72, 0.18)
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
  const head = new THREE.Mesh(
    new RoundedBoxGeometry(0.68, 0.68, 0.68, 3, 0.08),
    mat(0xf6c7a1, { roughness: 0.55 }),
  )
  head.position.set(0, 2.08, 0)
  head.castShadow = true
  head.receiveShadow = true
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
  addGloveShape(leftArm, avatar.gloves, glove)
  addGloveShape(rightArm, avatar.gloves, glove)
  const leftLeg = mappedBox(0.26, 0.92, 0.26, denim, -0.17, 0.58, 0)
  const rightLeg = mappedBox(0.26, 0.92, 0.26, denim, 0.17, 0.58, 0)
  leftLeg.add(box(0.28, 0.14, 0.36, shirt, 0, -0.5, 0.04))
  rightLeg.add(box(0.28, 0.14, 0.36, shirt, 0, -0.5, 0.04))
  leftLeg.add(box(0.3, 0.06, 0.38, 0xf5f5f5, 0, -0.58, 0.04))
  rightLeg.add(box(0.3, 0.06, 0.38, 0xf5f5f5, 0, -0.58, 0.04))
  leftLeg.add(box(0.18, 0.05, 0.12, 0xfff176, 0, -0.46, 0.2))
  rightLeg.add(box(0.18, 0.05, 0.12, 0xfff176, 0, -0.46, 0.2))
  group.add(head, neck, torso, leftArm, rightArm, leftLeg, rightLeg, facePlate('hero', 2.08, 0.35))
  group.add(box(0.78, 0.16, 0.44, 0x102027, 0, 1.62, 0))
  addOutfitShape(group, avatar.outfit)
  if (!coversHair(avatar.hat)) addHair(group, wearsHat(avatar.hat))
  addHat(group, avatar.hat)
  addAura(group, avatar.effect ?? 'classic-pow')
  if (held === 'blaster') rightArm.add(createHeldBlaster())
  group.add(createContactShadow())
  group.userData.limbs = { leftArm, rightArm, leftLeg, rightLeg, rightHand, torso }
  return group
}

function addHat(group: THREE.Group, hat: string) {
  if (hat === 'gold-crown') {
    group.add(box(0.7, 0.12, 0.7, 0xffd54f, 0, 2.46, 0))
    group.add(box(0.12, 0.28, 0.12, 0xffc107, 0, 2.64, 0.28))
    group.add(box(0.12, 0.34, 0.12, 0xffe082, -0.24, 2.67, 0.18))
    group.add(box(0.12, 0.34, 0.12, 0xffe082, 0.24, 2.67, 0.18))
    group.add(box(0.12, 0.26, 0.12, 0xffc107, -0.28, 2.62, -0.16))
    group.add(box(0.12, 0.26, 0.12, 0xffc107, 0.28, 2.62, -0.16))
    group.add(box(0.1, 0.1, 0.1, 0xff1744, 0, 2.8, 0.28))
  } else if (hat === 'knight-helm') {
    group.add(box(0.78, 0.46, 0.78, 0x90a4ae, 0, 2.18, 0))
    group.add(box(0.62, 0.1, 0.08, 0x37474f, 0, 2.08, 0.38))
    group.add(box(0.1, 0.28, 0.1, 0xcfd8dc, 0, 2.5, 0))
  } else if (hat === 'dino-hood') {
    group.add(box(0.84, 0.4, 0.84, 0x66bb6a, 0, 2.22, 0))
    group.add(box(0.16, 0.28, 0.12, 0x43a047, -0.28, 2.5, 0.1))
    group.add(box(0.16, 0.28, 0.12, 0x43a047, 0.28, 2.5, 0.1))
    group.add(box(0.5, 0.16, 0.28, 0x81c784, 0, 2.08, 0.42))
  } else if (hat === 'astro-helmet') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 14, 12),
      mat(0xb3e5fc, { transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.2 }),
    )
    dome.position.set(0, 2.12, 0)
    group.add(dome)
    group.add(box(0.7, 0.1, 0.7, 0xeceff1, 0, 1.78, 0))
  } else if (hat === 'wizard-hat') {
    group.add(box(0.9, 0.1, 0.9, 0x7e57c2, 0, 2.5, 0))
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 8), mat(0x5e35b1))
    cone.position.set(0, 2.9, 0)
    group.add(cone)
    group.add(box(0.1, 0.1, 0.1, 0xffd54f, 0.12, 2.72, 0.16))
  } else if (hat === 'shadow-dominus-hood') {
    group.add(box(0.86, 0.5, 0.86, 0x1a1028, 0, 2.2, 0))
    group.add(box(0.7, 0.22, 0.18, 0x0d0714, 0, 2.08, 0.4))
    group.add(box(0.18, 0.42, 0.18, 0x311b92, -0.28, 2.52, -0.08))
    group.add(box(0.18, 0.42, 0.18, 0x311b92, 0.28, 2.52, -0.08))
    const gem = box(0.12, 0.12, 0.08, 0xea80fc, 0, 2.28, 0.44)
    gem.material = mat(0xea80fc, { emissive: 0xea80fc, emissiveIntensity: 1.3 })
    group.add(gem)
  } else if (hat === 'mythic-galaxy-crown') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.045, 8, 22),
      mat(0x7c4dff, { emissive: 0x7c4dff, emissiveIntensity: 1.1, metalness: 0.4 }),
    )
    halo.rotation.x = Math.PI / 2
    halo.position.set(0, 2.78, 0)
    halo.userData.haloSpin = true
    group.add(halo)
    const crystal = box(0.14, 0.32, 0.14, 0x80d8ff, 0, 2.98, 0.22)
    crystal.material = mat(0x80d8ff, { emissive: 0x80d8ff, emissiveIntensity: 1.2 })
    group.add(crystal)
    group.add(box(0.12, 0.26, 0.12, 0xea80fc, -0.3, 2.92, 0.06))
    group.add(box(0.12, 0.26, 0.12, 0xfff176, 0.3, 2.92, 0.06))
    group.add(box(0.66, 0.1, 0.66, 0x7c4dff, 0, 2.52, 0))
  } else if (hat === 'neon-visor-helm') {
    group.add(box(0.8, 0.42, 0.8, 0x102040, 0, 2.2, 0))
    const visor = box(0.62, 0.12, 0.08, 0x00e5ff, 0, 2.12, 0.4)
    visor.material = mat(0x00e5ff, { emissive: 0x00e5ff, emissiveIntensity: 1.3 })
    group.add(visor)
    group.add(box(0.1, 0.28, 0.1, 0xff4fd8, -0.28, 2.48, 0))
    group.add(box(0.1, 0.28, 0.1, 0xff4fd8, 0.28, 2.48, 0))
  } else if (hat === 'infernal-horn-crown') {
    group.add(box(0.7, 0.12, 0.7, 0x3e2723, 0, 2.5, 0))
    group.add(box(0.12, 0.42, 0.12, 0xff6f00, -0.26, 2.74, 0))
    group.add(box(0.12, 0.42, 0.12, 0xff6f00, 0.26, 2.74, 0))
    const ember = box(0.12, 0.12, 0.12, 0xff1744, 0, 2.66, 0.28)
    ember.material = mat(0xff1744, { emissive: 0xff6f00, emissiveIntensity: 1.2 })
    group.add(ember)
  } else if (hat === 'frost-knight-helm') {
    group.add(box(0.8, 0.48, 0.8, 0xb3e5fc, 0, 2.2, 0))
    group.add(box(0.62, 0.1, 0.08, 0x0277bd, 0, 2.08, 0.4))
    group.add(box(0.12, 0.34, 0.12, 0xe1f5fe, 0, 2.56, 0))
  } else {
    group.add(box(0.72, 0.2, 0.7, 0xe53935, 0, 2.5, -0.02))
    group.add(box(0.56, 0.06, 0.38, 0xc62828, 0, 2.4, 0.46))
    group.add(box(0.16, 0.08, 0.16, 0xff8a80, 0.22, 2.62, -0.08))
  }
}

function addGloveShape(arm: THREE.Mesh, gloveId: string, color: number) {
  if (gloveId === 'power-gloves') {
    arm.add(box(0.34, 0.3, 0.34, color, 0, -0.58, 0.02))
    arm.add(box(0.16, 0.12, 0.22, 0xffcdd2, 0, -0.5, 0.16))
  } else if (gloveId === 'golden-gauntlets') {
    arm.add(box(0.3, 0.34, 0.28, color, 0, -0.58, 0))
    arm.add(box(0.34, 0.08, 0.32, 0xffe082, 0, -0.4, 0))
  } else if (gloveId === 'lightning-fists') {
    arm.add(box(0.28, 0.24, 0.28, color, 0, -0.56, 0))
    arm.add(box(0.08, 0.22, 0.08, 0xfff176, 0.1, -0.42, 0.08))
    arm.add(box(0.08, 0.18, 0.08, 0x81d4fa, -0.1, -0.4, 0.06))
  } else if (gloveId === 'dragon-claws') {
    arm.add(box(0.26, 0.2, 0.26, color, 0, -0.54, 0))
    arm.add(box(0.06, 0.16, 0.18, 0xce93d8, -0.08, -0.62, 0.16))
    arm.add(box(0.06, 0.16, 0.18, 0xce93d8, 0.08, -0.62, 0.16))
  }
}

function addOutfitShape(group: THREE.Group, outfit: string) {
  if (outfit === 'electric-green') {
    group.add(box(0.78, 0.1, 0.44, 0x69f0ae, 0, 1.52, 0))
    group.add(box(0.18, 0.5, 0.08, 0x00c853, -0.28, 1.2, 0.22))
  } else if (outfit === 'gold-shirt') {
    group.add(box(0.28, 0.16, 0.28, 0xffd54f, -0.42, 1.58, 0))
    group.add(box(0.28, 0.16, 0.28, 0xffd54f, 0.42, 1.58, 0))
    group.add(box(0.2, 0.2, 0.08, 0xffc107, 0, 1.34, 0.22))
  } else if (outfit === 'magma-red') {
    group.add(box(0.16, 0.28, 0.1, 0xff6f00, -0.22, 1.05, 0.22))
    group.add(box(0.16, 0.34, 0.1, 0xff3d00, 0.18, 1.08, 0.22))
  } else if (outfit === 'night-purple') {
    const cape = box(0.7, 0.9, 0.08, 0x4527a0, 0, 1.15, -0.28)
    group.add(cape)
    group.add(box(0.74, 0.12, 0.42, 0x7e57c2, 0, 1.58, 0))
  } else if (outfit === 'slime-lime') {
    group.add(box(0.2, 0.16, 0.12, 0x9ccc65, -0.2, 0.92, 0.2))
    group.add(box(0.16, 0.22, 0.12, 0x7cb342, 0.22, 0.88, 0.2))
  } else if (outfit === 'golden-champion-armor') {
    group.add(box(0.86, 0.22, 0.5, 0xffd54f, 0, 1.58, 0))
    group.add(box(0.34, 0.18, 0.34, 0xffc107, -0.5, 1.58, 0))
    group.add(box(0.34, 0.18, 0.34, 0xffc107, 0.5, 1.58, 0))
    group.add(box(0.28, 0.28, 0.08, 0xffe082, 0, 1.28, 0.24))
    const plate = box(0.7, 0.7, 0.08, 0xffca28, 0, 1.22, -0.26)
    plate.material = mat(0xffca28, { metalness: 0.7, roughness: 0.28, emissive: 0xffa000, emissiveIntensity: 0.25 })
    group.add(plate)
  } else if (outfit === 'neon-cyber-samurai') {
    group.add(box(0.88, 0.16, 0.5, 0x00e5ff, 0, 1.58, 0))
    group.add(box(0.18, 0.7, 0.1, 0xff4fd8, -0.34, 1.22, 0.22))
    group.add(box(0.18, 0.7, 0.1, 0x00e5ff, 0.34, 1.22, 0.22))
    const sash = box(0.12, 0.9, 0.08, 0xff4fd8, 0.08, 1.15, 0.24)
    sash.material = mat(0xff4fd8, { emissive: 0xff4fd8, emissiveIntensity: 0.9 })
    group.add(sash)
    group.add(box(0.78, 0.9, 0.08, 0x102040, 0, 1.15, -0.28))
  } else if (outfit === 'pulse-samurai-armor') {
    group.add(box(0.88, 0.16, 0.5, 0x7c4dff, 0, 1.58, 0))
    group.add(box(0.16, 0.72, 0.1, 0x00e5ff, -0.34, 1.2, 0.22))
    group.add(box(0.16, 0.72, 0.1, 0xff4fd8, 0.34, 1.2, 0.22))
    const sash = box(0.12, 0.88, 0.08, 0xea80fc, 0, 1.16, 0.24)
    sash.material = mat(0xea80fc, { emissive: 0xea80fc, emissiveIntensity: 1 })
    group.add(sash)
  } else if (outfit === 'ember-champion-plate') {
    group.add(box(0.86, 0.22, 0.5, 0xffc107, 0, 1.58, 0))
    group.add(box(0.34, 0.18, 0.34, 0xff6f00, -0.5, 1.58, 0))
    group.add(box(0.34, 0.18, 0.34, 0xff6f00, 0.5, 1.58, 0))
    const core = box(0.22, 0.22, 0.08, 0xff1744, 0, 1.28, 0.24)
    core.material = mat(0xff1744, { emissive: 0xff6f00, emissiveIntensity: 1.1 })
    group.add(core)
  } else if (outfit === 'frost-knight-armor') {
    group.add(box(0.86, 0.2, 0.5, 0xe1f5fe, 0, 1.58, 0))
    group.add(box(0.3, 0.16, 0.3, 0x81d4fa, -0.48, 1.58, 0))
    group.add(box(0.3, 0.16, 0.3, 0x81d4fa, 0.48, 1.58, 0))
    group.add(box(0.72, 0.92, 0.08, 0x4fc3f7, 0, 1.12, -0.28))
  } else {
    group.add(box(0.5, 0.18, 0.2, 0x1565c0, 0, 1.62, -0.08))
  }
}

function addAura(group: THREE.Group, effect: string) {
  if (effect === 'supernova-aura') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff176, transparent: true, opacity: 0.8 }),
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.12
    ring.userData.auraSpin = true
    group.add(ring)
    const burst = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xff8a65, transparent: true, opacity: 0.16, depthWrite: false }),
    )
    burst.position.y = 1.1
    burst.userData.auraPulse = true
    group.add(burst)
  } else if (effect === 'golden-lightning-trail') {
    const trail = new THREE.Group()
    trail.userData.lightningTrail = true
    for (let i = 0; i < 5; i++) {
      const spark = box(0.08, 0.08, 0.28, 0xfff176, (i - 2) * 0.08, 0.4 + i * 0.12, -0.45 - i * 0.16)
      spark.material = mat(0xfff176, { emissive: 0xffd54f, emissiveIntensity: 1.2 })
      trail.add(spark)
    }
    group.add(trail)
  } else if (effect === 'cyan-pulse-aura' || effect === 'magma-nova-aura' || effect === 'frost-aurora') {
    const color = effect === 'cyan-pulse-aura' ? 0x00e5ff : effect === 'magma-nova-aura' ? 0xff6f00 : 0x80d8ff
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }),
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.12
    ring.userData.auraSpin = true
    group.add(ring)
  } else if (effect === 'magenta-blade-trail' || effect === 'gold-ember-trail' || effect === 'phoenix-trail') {
    const color = effect === 'magenta-blade-trail' ? 0xff4fd8 : effect === 'gold-ember-trail' ? 0xffc107 : 0xff8a65
    const trail = new THREE.Group()
    trail.userData.lightningTrail = true
    for (let i = 0; i < 5; i++) {
      const spark = box(0.08, 0.08, 0.28, color, (i - 2) * 0.08, 0.4 + i * 0.12, -0.45 - i * 0.16)
      spark.material = mat(color, { emissive: color, emissiveIntensity: 1.2 })
      trail.add(spark)
    }
    group.add(trail)
  }
}

function petEyes(group: THREE.Group, x: number, y: number, z: number, scale = 1) {
  group.add(box(0.1 * scale, 0.12 * scale, 0.04 * scale, 0xffffff, -x, y, z))
  group.add(box(0.1 * scale, 0.12 * scale, 0.04 * scale, 0xffffff, x, y, z))
  group.add(box(0.06 * scale, 0.08 * scale, 0.03 * scale, 0x1a120c, -x, y - 0.01, z + 0.03))
  group.add(box(0.06 * scale, 0.08 * scale, 0.03 * scale, 0x1a120c, x, y - 0.01, z + 0.03))
  group.add(box(0.03 * scale, 0.03 * scale, 0.02 * scale, 0xffffff, -x - 0.02, y + 0.03, z + 0.05))
  group.add(box(0.03 * scale, 0.03 * scale, 0.02 * scale, 0xffffff, x - 0.02, y + 0.03, z + 0.05))
}

function petLegs(group: THREE.Group, fur: number, scale: number, paw = 0xfffde7) {
  const legs = {
    fl: box(0.12 * scale, 0.28 * scale, 0.12 * scale, fur, -0.14 * scale, 0.16, 0.24),
    fr: box(0.12 * scale, 0.28 * scale, 0.12 * scale, fur, 0.14 * scale, 0.16, 0.24),
    bl: box(0.12 * scale, 0.28 * scale, 0.12 * scale, fur, -0.14 * scale, 0.16, -0.26),
    br: box(0.12 * scale, 0.28 * scale, 0.12 * scale, fur, 0.14 * scale, 0.16, -0.26),
  }
  for (const leg of Object.values(legs)) leg.add(box(0.13 * scale, 0.08 * scale, 0.14 * scale, paw, 0, -0.14, 0.02))
  group.add(legs.fl, legs.fr, legs.bl, legs.br)
  group.userData.legs = legs
}

export function createPet(stage: number, cosmetic = 'companion'): THREE.Group {
  if (cosmetic === 'obsidian-fire-dragon') return createMythicPet('dragon')
  if (cosmetic === 'golden-cyber-wolf') return createMythicPet('wolf')
  if (cosmetic === 'neon-kitsune') return createMythicPet('kitsune')
  if (cosmetic === 'infernal-drake') return createMythicPet('drake')
  if (cosmetic === 'cosmic-phoenix') return createMythicPet('phoenix')
  const group = new THREE.Group()
  if (stage <= 1) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), mat(0xffd54f, { roughness: 0.45 }))
    egg.scale.set(0.85, 1.15, 0.85)
    egg.position.y = 0.48
    egg.castShadow = true
    group.add(egg)
    group.add(box(0.18, 0.08, 0.08, 0xfff8e1, -0.1, 0.58, 0.32))
    group.add(box(0.08, 0.08, 0.04, 0x6d4c41, -0.1, 0.56, 0.38))
    group.add(box(0.08, 0.08, 0.04, 0x6d4c41, 0.1, 0.56, 0.38))
  } else if (stage === 2) {
    const fur = 0xd4a017
    const cream = 0xfff3d6
    group.add(box(0.46, 0.34, 0.78, fur, 0, 0.4, -0.02))
    group.add(box(0.34, 0.16, 0.5, cream, 0, 0.28, 0.02))
    group.add(box(0.32, 0.22, 0.16, cream, 0, 0.4, 0.34))
    group.add(box(0.4, 0.36, 0.38, fur, 0, 0.62, 0.42))
    group.add(box(0.24, 0.16, 0.22, cream, 0, 0.52, 0.68))
    group.add(box(0.1, 0.08, 0.06, 0x212121, 0, 0.56, 0.8))
    group.add(box(0.08, 0.04, 0.1, 0xff8a80, 0, 0.44, 0.76))
    const earL = box(0.12, 0.28, 0.1, 0xb8860b, -0.24, 0.52, 0.4)
    const earR = box(0.12, 0.28, 0.1, 0xb8860b, 0.24, 0.52, 0.4)
    earL.rotation.z = 0.35
    earR.rotation.z = -0.35
    group.add(earL, earR)
    petEyes(group, 0.1, 0.68, 0.6)
    group.add(box(0.36, 0.08, 0.12, 0xe53935, 0, 0.5, 0.28))
    group.add(box(0.08, 0.08, 0.04, 0xffd54f, 0, 0.42, 0.34))
    petLegs(group, fur, 1)
    const tail = new THREE.Group()
    tail.add(box(0.1, 0.1, 0.28, fur, 0, 0.08, -0.12))
    tail.add(box(0.09, 0.16, 0.1, fur, 0, 0.18, -0.24))
    tail.position.set(0, 0.42, -0.42)
    group.add(tail)
    group.userData.tail = tail
  } else if (stage === 3) {
    const fur = 0xff7043
    group.add(box(0.38, 0.3, 0.86, fur, 0, 0.38, -0.04))
    group.add(box(0.28, 0.14, 0.46, 0xffe0b2, 0, 0.28, 0.04))
    group.add(box(0.36, 0.32, 0.34, fur, 0, 0.6, 0.4))
    group.add(box(0.16, 0.12, 0.28, 0xffe0b2, 0, 0.5, 0.66))
    group.add(box(0.08, 0.06, 0.06, 0x212121, 0, 0.52, 0.82))
    const earL = box(0.1, 0.34, 0.08, fur, -0.16, 0.86, 0.36)
    const earR = box(0.1, 0.34, 0.08, fur, 0.16, 0.86, 0.36)
    earL.rotation.z = 0.18
    earR.rotation.z = -0.18
    group.add(earL, earR)
    group.add(box(0.22, 0.04, 0.04, 0xfff8e1, -0.22, 0.52, 0.62))
    group.add(box(0.22, 0.04, 0.04, 0xfff8e1, 0.22, 0.52, 0.62))
    group.add(box(0.4, 0.08, 0.1, 0x29b6f6, 0, 0.74, 0.28))
    petEyes(group, 0.1, 0.64, 0.56, 0.9)
    petLegs(group, fur, 0.92, 0xffe0b2)
    const tail = new THREE.Group()
    tail.add(box(0.16, 0.16, 0.42, fur, 0, 0.1, -0.16))
    tail.add(box(0.2, 0.2, 0.16, 0xffe0b2, 0, 0.16, -0.4))
    tail.position.set(0, 0.4, -0.46)
    group.add(tail)
    group.userData.tail = tail
  } else if (stage === 4) {
    const scale = 0xffc107
    group.add(box(0.5, 0.38, 0.9, scale, 0, 0.46, -0.02))
    group.add(box(0.36, 0.12, 0.5, 0xfff176, 0, 0.3, 0.04))
    group.add(box(0.42, 0.36, 0.4, scale, 0, 0.72, 0.42))
    group.add(box(0.22, 0.16, 0.24, 0xffe082, 0, 0.62, 0.7))
    group.add(box(0.1, 0.28, 0.1, 0xffe082, -0.16, 1.02, 0.34))
    group.add(box(0.1, 0.28, 0.1, 0xffe082, 0.16, 1.02, 0.34))
    petEyes(group, 0.12, 0.76, 0.6)
    petLegs(group, scale, 1, 0xffe082)
    const wingL = box(0.08, 0.42, 0.7, 0xff8f00, -0.42, 0.7, -0.04)
    const wingR = box(0.08, 0.42, 0.7, 0xff8f00, 0.42, 0.7, -0.04)
    wingL.rotation.z = 0.5
    wingR.rotation.z = -0.5
    group.add(wingL, wingR)
    group.userData.wings = { left: wingL, right: wingR }
    const tail = new THREE.Group()
    tail.add(box(0.12, 0.12, 0.46, scale, 0, 0.04, -0.2))
    tail.add(box(0.08, 0.18, 0.08, 0xff6f00, 0, 0.16, -0.42))
    tail.position.set(0, 0.42, -0.48)
    group.add(tail)
    group.userData.tail = tail
  } else {
    group.add(box(0.52, 0.46, 0.4, 0x5c6bc0, 0, 0.62, 0))
    const visor = box(0.4, 0.16, 0.06, 0x00e5ff, 0, 0.68, 0.22)
    visor.material = mat(0x00e5ff, { emissive: 0x00e5ff, emissiveIntensity: 1.2 })
    group.add(visor)
    group.add(box(0.06, 0.28, 0.06, 0x90a4ae, 0, 0.98, 0))
    group.add(box(0.12, 0.12, 0.12, 0xff4fd8, 0, 1.14, 0))
    group.add(box(0.16, 0.28, 0.16, 0x3949ab, -0.36, 0.58, 0))
    group.add(box(0.16, 0.28, 0.16, 0x3949ab, 0.36, 0.58, 0))
    const jetL = box(0.14, 0.22, 0.14, 0x263238, -0.16, 0.42, -0.24)
    const jetR = box(0.14, 0.22, 0.14, 0x263238, 0.16, 0.42, -0.24)
    const flameL = box(0.08, 0.16, 0.08, 0x40c4ff, -0.16, 0.24, -0.24)
    const flameR = box(0.08, 0.16, 0.08, 0x40c4ff, 0.16, 0.24, -0.24)
    flameL.material = mat(0x40c4ff, { emissive: 0x00e5ff, emissiveIntensity: 1.1 })
    flameR.material = mat(0x40c4ff, { emissive: 0x00e5ff, emissiveIntensity: 1.1 })
    group.add(jetL, jetR, flameL, flameR)
    group.userData.hover = true
  }
  group.add(createContactShadow(stage >= 5 ? 0.34 : 0.42))
  group.userData.petStage = stage
  return group
}

function createMythicPet(kind: 'dragon' | 'wolf' | 'kitsune' | 'drake' | 'phoenix'): THREE.Group {
  const group = new THREE.Group()
  if (kind === 'kitsune') {
    const fur = 0x00bcd4
    group.add(box(0.4, 0.32, 0.88, fur, 0, 0.4, -0.04))
    group.add(box(0.34, 0.3, 0.34, fur, 0, 0.62, 0.4))
    group.add(box(0.16, 0.12, 0.26, 0xe0f7fa, 0, 0.52, 0.66))
    const earL = box(0.1, 0.32, 0.08, fur, -0.16, 0.88, 0.36)
    const earR = box(0.1, 0.32, 0.08, fur, 0.16, 0.88, 0.36)
    group.add(earL, earR)
    petEyes(group, 0.1, 0.66, 0.56, 0.9)
    petLegs(group, fur, 0.92, 0xe0f7fa)
    const tail = new THREE.Group()
    tail.add(box(0.12, 0.12, 0.42, fur, -0.08, 0.1, -0.16))
    tail.add(box(0.12, 0.12, 0.42, 0xff4fd8, 0.1, 0.16, -0.18))
    tail.position.set(0, 0.4, -0.46)
    group.add(tail)
    group.userData.tail = tail
  } else if (kind === 'phoenix') {
    group.add(box(0.36, 0.32, 0.7, 0xff8a65, 0, 0.5, 0))
    group.add(box(0.28, 0.26, 0.28, 0xffe082, 0, 0.72, 0.32))
    const wingL = box(0.08, 0.5, 0.86, 0xff7043, -0.4, 0.7, -0.02)
    const wingR = box(0.08, 0.5, 0.86, 0xff7043, 0.4, 0.7, -0.02)
    wingL.material = mat(0xff7043, { emissive: 0xffab40, emissiveIntensity: 0.8 })
    wingR.material = mat(0xff7043, { emissive: 0xffab40, emissiveIntensity: 0.8 })
    wingL.rotation.z = 0.55
    wingR.rotation.z = -0.55
    group.add(wingL, wingR)
    group.userData.wings = { left: wingL, right: wingR }
    petEyes(group, 0.08, 0.76, 0.46, 0.8)
    const tail = new THREE.Group()
    tail.add(box(0.1, 0.1, 0.46, 0xffab40, 0, 0.04, -0.2))
    tail.position.set(0, 0.42, -0.4)
    group.add(tail)
    group.userData.tail = tail
    group.userData.hover = true
  } else if (kind === 'drake' || kind === 'dragon') {
    const hide = kind === 'drake' ? 0xb71c1c : 0x1a1020
    group.add(box(0.52, 0.4, 0.96, hide, 0, 0.48, -0.02))
    group.add(box(0.38, 0.14, 0.52, 0xff6f00, 0, 0.32, 0.04))
    group.add(box(0.44, 0.38, 0.42, hide, 0, 0.74, 0.44))
    group.add(box(0.22, 0.16, 0.26, 0xff8f00, 0, 0.64, 0.72))
    group.add(box(0.1, 0.3, 0.1, 0xff6f00, -0.16, 1.04, 0.36))
    group.add(box(0.1, 0.3, 0.1, 0xff6f00, 0.16, 1.04, 0.36))
    const eyeL = box(0.08, 0.08, 0.04, 0xff1744, -0.12, 0.78, 0.66)
    const eyeR = box(0.08, 0.08, 0.04, 0xff1744, 0.12, 0.78, 0.66)
    eyeL.material = mat(0xff1744, { emissive: 0xff1744, emissiveIntensity: 1.6 })
    eyeR.material = mat(0xff1744, { emissive: 0xff1744, emissiveIntensity: 1.6 })
    group.add(eyeL, eyeR)
    petLegs(group, hide, 1.05, 0xff8f00)
    const wingL = box(0.08, 0.46, 0.78, 0xff3d00, -0.44, 0.74, -0.04)
    const wingR = box(0.08, 0.46, 0.78, 0xff3d00, 0.44, 0.74, -0.04)
    wingL.material = mat(0xff3d00, { emissive: 0xff6f00, emissiveIntensity: 0.7 })
    wingR.material = mat(0xff3d00, { emissive: 0xff6f00, emissiveIntensity: 0.7 })
    wingL.rotation.z = 0.5
    wingR.rotation.z = -0.5
    group.add(wingL, wingR)
    group.userData.wings = { left: wingL, right: wingR }
    const tail = new THREE.Group()
    tail.add(box(0.12, 0.12, 0.5, hide, 0, 0.04, -0.2))
    tail.add(box(0.08, 0.2, 0.08, 0xff6f00, 0, 0.18, -0.46))
    tail.position.set(0, 0.44, -0.5)
    group.add(tail)
    group.userData.tail = tail
  } else {
    const gold = 0xffc107
    group.add(box(0.42, 0.34, 0.9, gold, 0, 0.42, -0.04))
    group.add(box(0.3, 0.14, 0.48, 0xfff8e1, 0, 0.3, 0.04))
    group.add(box(0.38, 0.34, 0.36, gold, 0, 0.64, 0.42))
    group.add(box(0.18, 0.12, 0.28, 0xffe082, 0, 0.54, 0.68))
    const visor = box(0.28, 0.08, 0.06, 0x00e5ff, 0, 0.68, 0.6)
    visor.material = mat(0x00e5ff, { emissive: 0x00e5ff, emissiveIntensity: 1.3 })
    group.add(visor)
    const earL = box(0.1, 0.32, 0.08, gold, -0.16, 0.9, 0.36)
    const earR = box(0.1, 0.32, 0.08, gold, 0.16, 0.9, 0.36)
    group.add(earL, earR)
    group.add(box(0.4, 0.06, 0.08, 0x00e5ff, 0, 0.5, 0.2))
    petLegs(group, gold, 1, 0xfff8e1)
    const tail = new THREE.Group()
    tail.add(box(0.12, 0.12, 0.4, gold, 0, 0.08, -0.16))
    tail.add(box(0.1, 0.16, 0.1, 0x00e5ff, 0, 0.16, -0.38))
    tail.position.set(0, 0.42, -0.48)
    group.add(tail)
    group.userData.tail = tail
  }
  group.add(createContactShadow(0.46))
  group.userData.petCosmetic = kind
  return group
}

export function animateAvatarFx(avatar: THREE.Group, time: number) {
  avatar.traverse((child) => {
    if (child.userData.haloSpin) child.rotation.z = time * 1.4
    if (child.userData.auraSpin) child.rotation.z = time * 2.2
    if (child.userData.auraPulse) child.scale.setScalar(1 + Math.sin(time * 4) * 0.08)
    if (child.userData.lightningTrail) child.rotation.y = Math.sin(time * 10) * 0.2
  })
}

export function animatePet(pet: THREE.Group, time: number, moving: boolean) {
  const legs = pet.userData.legs as
    | { fl: THREE.Mesh; fr: THREE.Mesh; bl: THREE.Mesh; br: THREE.Mesh }
    | undefined
  const tail = pet.userData.tail as THREE.Group | undefined
  const swing = moving ? Math.sin(time * 12) * 0.55 : Math.sin(time * 2.2) * 0.06
  if (legs) {
    legs.fl.rotation.x = swing
    legs.br.rotation.x = swing
    legs.fr.rotation.x = -swing
    legs.bl.rotation.x = -swing
  }
  const wings = pet.userData.wings as { left: THREE.Mesh; right: THREE.Mesh } | undefined
  if (wings) {
    const flap = Math.sin(time * (moving ? 10 : 4)) * 0.35
    wings.left.rotation.z = 0.45 + flap
    wings.right.rotation.z = -0.45 - flap
  }
  if (tail) {
    tail.rotation.y = Math.sin(time * (moving ? 14 : 8)) * 0.7
    tail.rotation.x = -0.45 + Math.sin(time * 6) * 0.08
  }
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
    const eyeL = box(0.12 * s, 0.16 * s, 0.06 * s, 0xff1744, -0.16 * s, 2.08 * s, 0.34 * s)
    const eyeR = box(0.12 * s, 0.16 * s, 0.06 * s, 0xff1744, 0.16 * s, 2.08 * s, 0.34 * s)
    eyeL.material = mat(0xff1744, { emissive: 0xff1744, emissiveIntensity: 1.8 })
    eyeR.material = mat(0xff1744, { emissive: 0xff1744, emissiveIntensity: 1.8 })
    group.add(eyeL, eyeR)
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
    limbs.leftArm.rotation.x = -1.35
    limbs.rightArm.rotation.x = -1.35
    limbs.leftLeg.rotation.x = 1.05
    limbs.rightLeg.rotation.x = 0.85
    avatar.userData.emoteBob = Math.sin(p * Math.PI) * 1.15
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
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: true, depthWrite: false, transparent: true })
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
