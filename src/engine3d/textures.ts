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
    studs(ctx, size, base, stud, 'rgba(0,0,0,0.22)')
    if (kind === 'grass') {
      ctx.strokeStyle = 'rgba(27,94,32,0.35)'
      for (let i = 0; i < 40; i++) {
        const x = (i * 17) % size
        const y = (i * 29) % size
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + 2, y - 6)
        ctx.stroke()
      }
    }
    if (kind === 'sand') {
      ctx.fillStyle = 'rgba(255,236,179,0.18)'
      for (let i = 0; i < 80; i++) ctx.fillRect((i * 13) % size, (i * 19) % size, 2, 2)
    }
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
    ctx.fillStyle = '#6d4c41'
    ctx.fillRect(0, 0, size, size)
    for (let y = 0; y < 4; y++) {
      const oy = y * 32
      const shift = y % 2 ? 16 : 0
      for (let x = -1; x < 5; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#a1887f' : '#8d6e63'
        ctx.fillRect(x * 32 + shift + 2, oy + 2, 28, 28)
        ctx.fillStyle = 'rgba(255,255,255,0.12)'
        ctx.fillRect(x * 32 + shift + 2, oy + 2, 28, 4)
      }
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
    ctx.fillStyle = '#fff176'
    for (let y = 0; y <= 4; y++) {
      for (let x = 0; x <= 4; x++) ctx.fillRect(x * 32 - 2, y * 32 - 2, 4, 4)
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
    ctx.fillStyle = '#607d8b'
    ctx.fillRect(0, 0, size, size)
    for (let y = 0; y < size; y += 3) {
      ctx.fillStyle = y % 6 ? '#78909c' : '#90a4ae'
      ctx.fillRect(0, y, size, 2)
    }
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    ctx.fillRect(0, 0, size, 8)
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

export function outfitTexture(accent: string): THREE.CanvasTexture {
  const key = `outfit:${accent}`
  const hit = cache.get(key)
  if (hit) return hit
  const node = canvas(128)
  const ctx = node.getContext('2d')!
  ctx.fillStyle = '#1b2430'
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 38, 128)
  ctx.fillRect(90, 0, 38, 128)
  ctx.fillStyle = '#263445'
  ctx.fillRect(38, 0, 52, 128)
  ctx.fillStyle = '#f5fbff'
  ctx.fillRect(36, 0, 6, 128)
  ctx.fillRect(86, 0, 6, 128)
  ctx.fillStyle = '#80deea'
  ctx.fillRect(58, 0, 12, 128)
  ctx.fillStyle = '#eceff1'
  ctx.fillRect(40, 8, 48, 14)
  ctx.fillStyle = accent
  ctx.fillRect(46, 28, 36, 52)
  ctx.fillStyle = '#fff176'
  ctx.beginPath()
  ctx.moveTo(64, 34)
  ctx.lineTo(54, 58)
  ctx.lineTo(64, 54)
  ctx.lineTo(58, 76)
  ctx.lineTo(78, 48)
  ctx.lineTo(66, 52)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(8, 18, 22, 6)
  ctx.fillRect(98, 18, 22, 6)
  ctx.fillRect(8, 96, 22, 8)
  ctx.fillRect(98, 96, 22, 8)
  const texture = new THREE.CanvasTexture(node)
  texture.magFilter = THREE.NearestFilter
  texture.minFilter = THREE.NearestFilter
  texture.colorSpace = THREE.SRGBColorSpace
  cache.set(key, texture)
  return texture
}

export function denimTexture(): THREE.CanvasTexture {
  const key = 'denim'
  const hit = cache.get(key)
  if (hit) return hit
  const node = canvas(64)
  const ctx = node.getContext('2d')!
  ctx.fillStyle = '#1a237e'
  ctx.fillRect(0, 0, 64, 64)
  ctx.strokeStyle = 'rgba(144,164,174,0.35)'
  ctx.lineWidth = 1
  for (let i = 0; i < 64; i += 4) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 8, 64)
    ctx.stroke()
  }
  ctx.fillStyle = '#0d1642'
  ctx.fillRect(0, 0, 64, 8)
  ctx.fillStyle = '#ffd54f'
  ctx.fillRect(26, 2, 12, 5)
  ctx.fillStyle = '#283593'
  ctx.fillRect(10, 34, 18, 12)
  ctx.fillRect(36, 34, 18, 12)
  const texture = new THREE.CanvasTexture(node)
  texture.magFilter = THREE.NearestFilter
  texture.minFilter = THREE.NearestFilter
  texture.colorSpace = THREE.SRGBColorSpace
  cache.set(key, texture)
  return texture
}

export function faceTexture(kind: 'hero' | 'enemy' | 'boss' | 'robot' | 'visor' | 'pet'): THREE.CanvasTexture {
  const key = `face:${kind}`
  const hit = cache.get(key)
  if (hit) return hit
  const node = canvas(128)
  const ctx = node.getContext('2d')!
  ctx.clearRect(0, 0, 128, 128)
  if (kind === 'pet') {
    ctx.fillStyle = '#3e2723'
    ctx.fillRect(34, 46, 16, 18)
    ctx.fillRect(78, 46, 16, 18)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(38, 50, 6, 6)
    ctx.fillRect(82, 50, 6, 6)
    ctx.fillStyle = '#5d4037'
    ctx.beginPath()
    ctx.ellipse(64, 78, 10, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ff8a80'
    ctx.beginPath()
    ctx.ellipse(64, 92, 8, 5, 0, 0, Math.PI)
    ctx.fill()
  } else if (kind === 'robot' || kind === 'visor') {
    ctx.fillStyle = kind === 'visor' ? '#00e5ff' : '#263238'
    ctx.fillRect(18, 42, 92, 28)
    ctx.fillStyle = '#e0f7fa'
    ctx.fillRect(28, 50, 22, 12)
    ctx.fillRect(78, 50, 22, 12)
  } else if (kind === 'hero') {
    ctx.fillStyle = '#1a237e'
    ctx.beginPath()
    ctx.ellipse(42, 54, 11, 13, 0, 0, Math.PI * 2)
    ctx.ellipse(86, 54, 11, 13, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(46, 50, 4, 0, Math.PI * 2)
    ctx.arc(90, 50, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#4e342e'
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(28, 34)
    ctx.lineTo(54, 30)
    ctx.moveTo(100, 34)
    ctx.lineTo(74, 30)
    ctx.stroke()
    ctx.strokeStyle = '#ef6c00'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(64, 74, 20, 0.12 * Math.PI, 0.88 * Math.PI)
    ctx.stroke()
    ctx.fillStyle = '#ffcc80'
    ctx.fillRect(58, 78, 12, 4)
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
    ctx.arc(64, 92, 20, 1.15 * Math.PI, 1.85 * Math.PI)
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
