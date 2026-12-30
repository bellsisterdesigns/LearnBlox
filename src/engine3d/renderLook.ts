import * as THREE from 'three'
import type { WorldId } from './types'

export function applyRendererLook(renderer: THREE.WebGLRenderer, exposure = 1.08) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = exposure
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
}

export function applySkyEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene, top: number, bottom: number) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 32)
    gradient.addColorStop(0, `#${top.toString(16).padStart(6, '0')}`)
    gradient.addColorStop(1, `#${bottom.toString(16).padStart(6, '0')}`)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 32, 32)
  }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(8, 16, 12),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), side: THREE.BackSide }),
  )
  envScene.add(sky)
  envScene.add(new THREE.HemisphereLight(top, bottom, 1))
  try {
    const target = pmrem.fromScene(envScene, 0.04)
    scene.environment = target.texture
    pmrem.dispose()
    return target
  } catch {
    pmrem.dispose()
    return new THREE.WebGLRenderTarget(1, 1)
  }
}

export function worldFog(worldId: WorldId, sky: number) {
  if (worldId === 'rocket') return new THREE.FogExp2(sky, 0.012)
  if (worldId === 'rivals') return new THREE.FogExp2(0x12081f, 0.014)
  if (worldId === 'science') return new THREE.FogExp2(0x1a1030, 0.013)
  if (worldId === 'history') return new THREE.Fog(sky, 36, 118)
  return new THREE.Fog(sky, 40, 128)
}

export function worldLights(worldId: WorldId) {
  if (worldId === 'history') return { sky: 0xffe0b2, ground: 0x8d6e63, sun: 0xffcc80, hemi: 1.05, sunI: 1.2 }
  if (worldId === 'rocket') return { sky: 0x90caf9, ground: 0x1a237e, sun: 0xe3f2fd, hemi: 0.85, sunI: 0.95 }
  if (worldId === 'rivals') return { sky: 0x80d8ff, ground: 0x1a237e, sun: 0xea80fc, hemi: 0.9, sunI: 0.85 }
  if (worldId === 'science') return { sky: 0xea80fc, ground: 0x311b92, sun: 0xfff59d, hemi: 0.95, sunI: 1.05 }
  return { sky: 0xb3e5fc, ground: 0x558b2f, sun: 0xfff8e1, hemi: 1.15, sunI: 1.2 }
}
