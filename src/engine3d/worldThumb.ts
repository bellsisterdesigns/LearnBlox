import * as THREE from 'three'
import type { AvatarLoadout } from '../types'
import { applyRendererLook, applySkyEnvironment, worldFog, worldLights } from './renderLook'
import { createAvatar, createPet } from './models'
import type { WorldId } from './types'
import { buildWorld } from './worlds'

const cache = new Map<string, string>()
let renderer: THREE.WebGLRenderer | null = null
let canvas: HTMLCanvasElement | null = null

const WORLD_FOR_GAME: Record<string, WorldId> = {
  'math-brawl': 'math',
  'history-quest': 'history',
  'rocket-sim': 'rocket',
  'math-rivals': 'rivals',
  'science-battlegrounds': 'science',
}

const SHOTS: Record<WorldId, { cam: [number, number, number]; look: [number, number, number] }> = {
  math: { cam: [3.4, 2.6, 12.2], look: [0.2, 1.5, 4] },
  history: { cam: [8.5, 4.6, 16], look: [-3, 2.2, -8] },
  rocket: { cam: [7.4, 4.2, 15], look: [0, 3.2, -2] },
  rivals: { cam: [3.6, 2.7, 14.4], look: [0.1, 1.5, 6] },
  science: { cam: [6.8, 4.2, 15], look: [0, 1.6, -4] },
}

function getRenderer() {
  if (renderer && canvas) return { renderer, canvas }
  canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 360
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true })
  renderer.setSize(640, 360, false)
  applyRendererLook(renderer)
  return { renderer, canvas }
}

function paintSky(worldId: WorldId, top: number, bottom: number) {
  const node = document.createElement('canvas')
  node.width = 512
  node.height = 256
  const ctx = node.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 0, 256)
  if (worldId === 'history') {
    gradient.addColorStop(0, '#ff8a65')
    gradient.addColorStop(1, '#ffe0b2')
  } else if (worldId === 'rocket') {
    gradient.addColorStop(0, '#02030a')
    gradient.addColorStop(1, '#311b92')
  } else if (worldId === 'rivals') {
    gradient.addColorStop(0, '#4fc3f7')
    gradient.addColorStop(1, '#e1f5fe')
  } else if (worldId === 'science') {
    gradient.addColorStop(0, '#4a148c')
    gradient.addColorStop(1, '#ea80fc')
  } else {
    gradient.addColorStop(0, `#${top.toString(16).padStart(6, '0')}`)
    gradient.addColorStop(1, `#${bottom.toString(16).padStart(6, '0')}`)
  }
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 512, 256)
  if (worldId === 'rocket') {
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 70; i++) ctx.fillRect((i * 47) % 512, (i * 29) % 170, 2, 2)
  }
  if (worldId === 'math' || worldId === 'history' || worldId === 'rivals') {
    ctx.fillStyle = worldId === 'history' ? '#ff7043' : '#fff176'
    ctx.beginPath()
    ctx.arc(400, 54, 22, 0, Math.PI * 2)
    ctx.fill()
  }
  const texture = new THREE.CanvasTexture(node)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function worldThumbKey(gameId: string, avatar: AvatarLoadout, petStage: number) {
  return [gameId, avatar.hat, avatar.gloves, avatar.outfit, petStage].join('|')
}

export function renderWorldThumb(gameId: string, avatar: AvatarLoadout, petStage: number): string | null {
  const worldId = WORLD_FOR_GAME[gameId]
  if (!worldId) return null
  const key = worldThumbKey(gameId, avatar, petStage)
  const hit = cache.get(key)
  if (hit) return hit

  const { renderer: gl, canvas: node } = getRenderer()
  const world = buildWorld(worldId, {})
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(48, 640 / 360, 0.1, 240)
  const lights = worldLights(worldId)
  scene.add(new THREE.HemisphereLight(lights.sky, lights.ground, lights.hemi))
  const sun = new THREE.DirectionalLight(lights.sun, lights.sunI)
  sun.position.set(10, 18, 8)
  sun.castShadow = true
  scene.add(sun)
  scene.add(world.root)
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(150, 24, 16),
    new THREE.MeshBasicMaterial({ map: paintSky(worldId, world.skyTop, world.sky), side: THREE.BackSide }),
  )
  scene.add(sky)
  applySkyEnvironment(gl, scene, world.skyTop, world.sky)
  scene.fog = worldFog(worldId, world.sky)

  const player = createAvatar(avatar)
  player.position.copy(world.spawn)
  player.rotation.y = Math.PI * 0.15
  scene.add(player)
  const pet = createPet(petStage, avatar.pet)
  pet.position.set(world.spawn.x + 1.2, 0.1, world.spawn.z + 0.6)
  scene.add(pet)

  const shot = SHOTS[worldId]
  camera.position.set(...shot.cam)
  camera.lookAt(...shot.look)
  gl.render(scene, camera)
  const url = node.toDataURL('image/jpeg', 0.86)
  cache.set(key, url)

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
  })
  return url
}
