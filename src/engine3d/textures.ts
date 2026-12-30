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
  const ctx = node.getContext('2d')
  if (ctx) ctx.imageSmoothingEnabled = true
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
  const size = 256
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
    ctx.lineWidth = 14
    ctx.strokeRect(18, 18, size - 36, size - 36)
  } else if (kind === 'brick') {
    ctx.fillStyle = '#6d4c41'
    ctx.fillRect(0, 0, size, size)
    for (let y = 0; y < 4; y++) {
      const oy = y * 64
      const shift = y % 2 ? 32 : 0
      for (let x = -1; x < 5; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#a1887f' : '#8d6e63'
        ctx.fillRect(x * 64 + shift + 3, oy + 3, 58, 58)
        ctx.fillStyle = 'rgba(255,255,255,0.12)'
        ctx.fillRect(x * 64 + shift + 3, oy + 3, 58, 8)
      }
    }
  } else if (kind === 'neon') {
    ctx.fillStyle = '#0d1333'
    ctx.fillRect(0, 0, size, size)
    ctx.strokeStyle = '#00e5ff'
    ctx.lineWidth = 3
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath()
      ctx.moveTo(i * 64, 0)
      ctx.lineTo(i * 64, size)
      ctx.stroke()
      ctx.strokeStyle = i % 2 ? '#ff4fd8' : '#00e5ff'
      ctx.beginPath()
      ctx.moveTo(0, i * 64)
      ctx.lineTo(size, i * 64)
      ctx.stroke()
    }
    ctx.fillStyle = '#fff176'
    for (let y = 0; y <= 4; y++) {
      for (let x = 0; x <= 4; x++) ctx.fillRect(x * 64 - 3, y * 64 - 3, 6, 6)
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#8d6e63'
    ctx.fillRect(0, 0, size, size)
    ctx.strokeStyle = '#6d4c41'
    for (let y = 12; y < size; y += 28) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(size, y + 8)
      ctx.stroke()
    }
  } else if (kind === 'hazard') {
    ctx.fillStyle = '#f9a825'
    ctx.fillRect(0, 0, size, size)
    ctx.fillStyle = '#212121'
    for (let i = -size; i < size * 2; i += 42) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i + 20, 0)
      ctx.lineTo(i + 20 - size, size)
      ctx.lineTo(i - size, size)
      ctx.fill()
    }
  } else {
    ctx.fillStyle = '#607d8b'
    ctx.fillRect(0, 0, size, size)
    for (let y = 0; y < size; y += 4) {
      ctx.fillStyle = y % 8 ? '#78909c' : '#90a4ae'
      ctx.fillRect(0, y, size, 2)
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fillRect(0, 0, size, 14)
    ctx.fillStyle = 'rgba(0,0,0,0.12)'
    ctx.fillRect(0, size - 10, size, 10)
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
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.colorSpace = THREE.SRGBColorSpace
  texture.repeat.set(2, 2)
  cache.set(key, texture)
  return texture
}

export function outfitTexture(accent: string): THREE.CanvasTexture {
  const key = `outfit:${accent}`
  const hit = cache.get(key)
  if (hit) return hit
  const node = canvas(256)
  const ctx = node.getContext('2d')!
  ctx.fillStyle = '#1b2430'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 76, 256)
  ctx.fillRect(180, 0, 76, 256)
  ctx.fillStyle = '#263445'
  ctx.fillRect(76, 0, 104, 256)
  ctx.fillStyle = '#f5fbff'
  ctx.fillRect(72, 0, 12, 256)
  ctx.fillRect(172, 0, 12, 256)
  ctx.fillStyle = '#80deea'
  ctx.fillRect(116, 0, 24, 256)
  ctx.fillStyle = '#eceff1'
  ctx.fillRect(80, 16, 96, 28)
  ctx.fillStyle = accent
  ctx.fillRect(92, 56, 72, 104)
  ctx.fillStyle = '#fff176'
  ctx.beginPath()
  ctx.moveTo(128, 68)
  ctx.lineTo(108, 116)
  ctx.lineTo(128, 108)
  ctx.lineTo(116, 152)
  ctx.lineTo(156, 96)
  ctx.lineTo(132, 104)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(16, 36, 44, 12)
  ctx.fillRect(196, 36, 44, 12)
  ctx.fillRect(16, 192, 44, 16)
  ctx.fillRect(196, 192, 44, 16)
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.fillRect(84, 20, 28, 8)
  const texture = new THREE.CanvasTexture(node)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.colorSpace = THREE.SRGBColorSpace
  cache.set(key, texture)
  return texture
}

export function denimTexture(): THREE.CanvasTexture {
  const key = 'denim'
  const hit = cache.get(key)
  if (hit) return hit
  const node = canvas(128)
  const ctx = node.getContext('2d')!
  ctx.fillStyle = '#1a237e'
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = 'rgba(144,164,174,0.35)'
  ctx.lineWidth = 1.5
  for (let i = 0; i < 128; i += 6) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 14, 128)
    ctx.stroke()
  }
  ctx.fillStyle = '#0d1642'
  ctx.fillRect(0, 0, 128, 16)
  ctx.fillStyle = '#ffd54f'
  ctx.fillRect(52, 4, 24, 10)
  ctx.fillStyle = '#283593'
  ctx.fillRect(20, 68, 36, 24)
  ctx.fillRect(72, 68, 36, 24)
  const texture = new THREE.CanvasTexture(node)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.colorSpace = THREE.SRGBColorSpace
  cache.set(key, texture)
  return texture
}

export function faceTexture(kind: 'hero' | 'enemy' | 'boss' | 'robot' | 'visor' | 'pet'): THREE.CanvasTexture {
  const key = `face:${kind}`
  const hit = cache.get(key)
  if (hit) return hit
  const node = canvas(256)
  const ctx = node.getContext('2d')!
  ctx.clearRect(0, 0, 256, 256)
  const eye = (x: number, y: number, iris: string) => {
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.ellipse(x, y, 28, 32, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = iris
    ctx.beginPath()
    ctx.ellipse(x + 2, y + 2, 16, 20, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#102027'
    ctx.beginPath()
    ctx.ellipse(x + 3, y + 3, 8, 11, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(x - 6, y - 8, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x + 8, y + 8, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }
  if (kind === 'pet') {
    eye(78, 108, '#5d4037')
    eye(178, 108, '#5d4037')
    ctx.fillStyle = '#5d4037'
    ctx.beginPath()
    ctx.ellipse(128, 162, 18, 12, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ff8a80'
    ctx.beginPath()
    ctx.ellipse(128, 188, 16, 10, 0, 0, Math.PI)
    ctx.fill()
  } else if (kind === 'robot' || kind === 'visor') {
    ctx.fillStyle = kind === 'visor' ? '#00e5ff' : '#263238'
    roundRect(ctx, 28, 84, 200, 62, 18)
    ctx.fill()
    ctx.fillStyle = '#e0f7fa'
    roundRect(ctx, 48, 100, 52, 28, 8)
    ctx.fill()
    roundRect(ctx, 156, 100, 52, 28, 8)
    ctx.fill()
  } else if (kind === 'hero') {
    eye(86, 112, '#1565c0')
    eye(170, 112, '#1565c0')
    ctx.strokeStyle = '#4e342e'
    ctx.lineWidth = 8
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(52, 68)
    ctx.quadraticCurveTo(86, 52, 118, 66)
    ctx.moveTo(204, 68)
    ctx.quadraticCurveTo(170, 52, 138, 66)
    ctx.stroke()
    ctx.strokeStyle = '#ef6c00'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(128, 148, 42, 0.15 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
    ctx.fillStyle = '#ffcc80'
    ctx.beginPath()
    ctx.ellipse(128, 168, 16, 6, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,138,128,0.35)'
    ctx.beginPath()
    ctx.ellipse(58, 148, 14, 8, 0, 0, Math.PI * 2)
    ctx.ellipse(198, 148, 14, 8, 0, 0, Math.PI * 2)
    ctx.fill()
  } else {
    eye(86, 108, kind === 'boss' ? '#b71c1c' : '#3949ab')
    eye(170, 108, kind === 'boss' ? '#b71c1c' : '#3949ab')
    ctx.strokeStyle = kind === 'boss' ? '#b71c1c' : '#5d4037'
    ctx.lineWidth = 8
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(52, 64)
    ctx.lineTo(118, kind === 'enemy' || kind === 'boss' ? 82 : 62)
    ctx.moveTo(204, 64)
    ctx.lineTo(138, kind === 'enemy' || kind === 'boss' ? 82 : 62)
    ctx.stroke()
    ctx.strokeStyle = kind === 'boss' ? '#ffeb3b' : '#ef6c00'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(128, 188, 40, 1.15 * Math.PI, 1.85 * Math.PI)
    ctx.stroke()
  }
  const texture = new THREE.CanvasTexture(node)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearFilter
  texture.colorSpace = THREE.SRGBColorSpace
  cache.set(key, texture)
  return texture
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
