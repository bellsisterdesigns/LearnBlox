import * as THREE from 'three'
import type { AvatarLoadout } from '../types'
import { emoteById } from './emotes'
import { applyEmote, createAvatar, createPet, swingLimbs } from './models'

const cache = new Map<string, string>()
let renderer: THREE.WebGLRenderer | null = null
let canvas: HTMLCanvasElement | null = null

function getRenderer() {
  if (renderer && canvas) return { renderer, canvas }
  canvas = document.createElement('canvas')
  canvas.width = 192
  canvas.height = 192
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(192, 192, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.setClearColor(0x000000, 0)
  return { renderer, canvas }
}

function paintBackdrop(ctx: CanvasRenderingContext2D, accent: string) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 192)
  gradient.addColorStop(0, '#2a3140')
  gradient.addColorStop(1, '#151922')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 192, 192)
  ctx.fillStyle = accent
  ctx.globalAlpha = 0.22
  ctx.beginPath()
  ctx.ellipse(96, 168, 58, 14, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

export function shopThumbKey(parts: Array<string | number>) {
  return parts.join('|')
}

export function renderShopThumb(options: {
  key: string
  avatar: AvatarLoadout
  petStage?: number
  emoteId?: string
  accent?: string
  showPetOnly?: boolean
}): string {
  const hit = cache.get(options.key)
  if (hit) return hit
  const { renderer: gl, canvas: node } = getRenderer()
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.2))
  const sun = new THREE.DirectionalLight(0xffffff, 1.05)
  sun.position.set(2.4, 4.2, 3.2)
  scene.add(sun)

  if (options.showPetOnly) {
    const pet = createPet(options.petStage ?? 1)
    pet.position.set(0, 0.1, 0)
    scene.add(pet)
    camera.position.set(1.8, 1.45, 2.5)
    camera.lookAt(0, 0.62, 0)
  } else {
    const avatar = createAvatar(options.avatar)
    scene.add(avatar)
    if (options.emoteId) {
      const def = emoteById(options.emoteId)
      applyEmote(avatar, options.emoteId, (def?.duration ?? 1.4) * 0.45, def?.duration ?? 1.4)
    } else {
      swingLimbs(avatar, 0.4, false)
    }
    if (options.petStage) {
      const pet = createPet(options.petStage)
      pet.position.set(0.85, 0.05, 0.35)
      scene.add(pet)
    }
    camera.position.set(2.85, 2.45, 4.85)
    camera.lookAt(0, 1.42, 0)
  }

  gl.render(scene, camera)
  const out = document.createElement('canvas')
  out.width = 192
  out.height = 192
  const ctx = out.getContext('2d')
  if (ctx) {
    paintBackdrop(ctx, options.accent ?? '#4fc3f7')
    ctx.drawImage(node, 0, 0)
  }
  const url = out.toDataURL('image/png')
  cache.set(options.key, url)
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
  })
  return url
}
