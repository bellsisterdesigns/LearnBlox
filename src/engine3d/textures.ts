import * as THREE from 'three'

export type TexKind =
  | 'studs'
  | 'arena'
  | 'brick'
  | 'neon'
  | 'sand'
  | 'lunar'
  | 'wood'
  | 'hazard'
  | 'grass'
  | 'metal'

const cache = new Map<string, THREE.CanvasTexture>()

function canvas(size = 128) {
  const node = document.createElement('canvas')
  node.width = size
  node.height = size
  return node
}

function studs(ctx: CanvasRenderingContext2D, size: number, base: string, stud: string, bevel: string) {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)
  const step = size / 4
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const cx = x * step + step / 2
      const cy = y * step + step / 2
      ctx.beginPath()
      ctx.fillStyle = bevel
      ctx.arc(cx + 1.2, cy + 1.4, step * 0.28, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.fillStyle = stud
      ctx.arc(cx, cy, step * 0.26, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.fillStyle = 'rgba(255,255,255,0.28)'
      ctx.arc(cx - 2, cy - 2, step * 0.1, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function paint(kind: TexKind, tint: string): HTMLCanvasElement {
  const size = 128
  const node = canvas(size)
  const ctx = node.getContext('2d')!
  if (kind === 'studs' || kind === 'grass' || kind === 'sand' || kind === 'lunar') {
    const base = kind === 'grass' ? '#43a047' : kind === 'sand' ? '#e0b15a' : kind === 'lunar' ? '#9e9e9e' : tint
    const stud = kind === 'lunar' ? '#bdbdbd' : kind === 'sand' ? '#f0c878' : kind === 'grass' ? '#66bb6a' : tint
    studs(ctx, size, base, stud, 'rgba(0,0,0,0.18)')
    if (kind === 'lunar') {
      ctx.fillStyle = 'rgba(80,80,80,0.35)'
      ctx.beginPath()
      ctx.arc(36, 48, 16, 0, Math.PI * 2)
      ctx.arc(92, 88, 12, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (kind === 'arena') {
    studs(ctx, size, '#c62828', '#e53935', 'rgba(0,0,0,0.2)')
    ctx.strokeStyle = '#ffd54f'
    ctx.lineWidth = 8
    ctx.strokeRect(10, 10, size - 20, size - 20)
  } else if (kind === 'brick') {
    ctx.fillStyle = '#8d6e63'
    ctx.fillRect(0, 0, size, size)
    ctx.strokeStyle = '#5d4037'
    ctx.lineWidth = 3
    for (let y = 0; y < 4; y++) {
      const oy = y * 32
      ctx.strokeRect(0, oy, size, 32)
      const shift = y % 2 ? 16 : 0
      for (let x = -1; x < 5; x++) ctx.strokeRect(x * 32 + shift, oy, 32, 32)
    }
  } else if (kind === 'neon') {
    ctx.fillStyle = '#0d1333'
    ctx.fillRect(0, 0, size, size)
    ctx.strokeStyle = '#00e5ff'
    ctx.lineWidth = 2
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath()
      ctx.moveTo(i * 32, 0)
      ctx.lineTo(i * 32, size)
      ctx.stroke()
      ctx.strokeStyle = i % 2 ? '#ff4fd8' : '#00e5ff'
      ctx.beginPath()
      ctx.moveTo(0, i * 32)
      ctx.lineTo(size, i * 32)
      ctx.stroke()
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#8d6e63'
    ctx.fillRect(0, 0, size, size)
    ctx.strokeStyle = '#6d4c41'
    for (let y = 8; y < size; y += 16) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(size, y + 4)
      ctx.stroke()
    }
  } else if (kind === 'hazard') {
    ctx.fillStyle = '#f9a825'
    ctx.fillRect(0, 0, size, size)
    ctx.fillStyle = '#212121'
    for (let i = -size; i < size * 2; i += 24) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i + 12, 0)
      ctx.lineTo(i + 12 - size, size)
      ctx.lineTo(i - size, size)
      ctx.fill()
    }
  } else {
    studs(ctx, size, '#78909c', '#90a4ae', 'rgba(0,0,0,0.22)')
  }
  return node
}

export function getTexture(kind: TexKind, tint = '#90a4ae'): THREE.CanvasTexture {
  const key = `${kind}:${tint}`
  const hit = cache.get(key)
  if (hit) return hit
  const texture = new THREE.CanvasTexture(paint(kind, tint))
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.NearestFilter
  texture.minFilter = THREE.NearestFilter
  texture.colorSpace = THREE.SRGBColorSpace
  texture.repeat.set(2, 2)
  cache.set(key, texture)
  return texture
}

export function faceTexture(kind: 'hero' | 'enemy' | 'boss' | 'robot' | 'visor'): THREE.CanvasTexture {
  const key = `face:${kind}`
  const hit = cache.get(key)
  if (hit) return hit
  const node = canvas(128)
  const ctx = node.getContext('2d')!
  ctx.clearRect(0, 0, 128, 128)
  if (kind === 'robot' || kind === 'visor') {
    ctx.fillStyle = kind === 'visor' ? '#00e5ff' : '#263238'
    ctx.fillRect(18, 42, 92, 28)
    ctx.fillStyle = '#e0f7fa'
    ctx.fillRect(28, 50, 22, 12)
    ctx.fillRect(78, 50, 22, 12)
  } else {
    ctx.fillStyle = '#1a237e'
    ctx.beginPath()
    ctx.ellipse(42, 52, 10, 14, 0, 0, Math.PI * 2)
    ctx.ellipse(86, 52, 10, 14, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(46, 48, 3.5, 0, Math.PI * 2)
    ctx.arc(90, 48, 3.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = kind === 'boss' ? '#b71c1c' : '#5d4037'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(28, 34)
    ctx.lineTo(54, kind === 'enemy' || kind === 'boss' ? 40 : 32)
    ctx.moveTo(100, 34)
    ctx.lineTo(74, kind === 'enemy' || kind === 'boss' ? 40 : 32)
    ctx.stroke()
    ctx.strokeStyle = kind === 'boss' ? '#ffeb3b' : '#ef6c00'
    ctx.lineWidth = 6
    ctx.beginPath()
    if (kind === 'hero') ctx.arc(64, 78, 22, 0.15 * Math.PI, 0.85 * Math.PI)
    else ctx.arc(64, 92, 20, 1.15 * Math.PI, 1.85 * Math.PI)
    ctx.stroke()
    if (kind === 'boss') {
      ctx.fillStyle = '#ff1744'
      ctx.beginPath()
      ctx.arc(42, 52, 6, 0, Math.PI * 2)
      ctx.arc(86, 52, 6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const texture = new THREE.CanvasTexture(node)
  texture.magFilter = THREE.NearestFilter
  texture.colorSpace = THREE.SRGBColorSpace
  cache.set(key, texture)
  return texture
}
