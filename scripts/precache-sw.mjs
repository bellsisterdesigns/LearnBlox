import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dist = join(process.cwd(), 'dist')
const assets = readdirSync(join(dist, 'assets')).map((file) => `./assets/${file}`)
const files = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './favicon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-192-maskable.png',
  './icon-512-maskable.png',
  './apple-touch-icon.png',
  ...assets,
]

const swPath = join(dist, 'sw.js')
const source = readFileSync(swPath, 'utf8')
const next = source
  .replace("const CACHE = 'learnblox-v1'", "const CACHE = 'learnblox-v2'")
  .replace(/cache\.addAll\(\[[^\]]*\]\)/, `cache.addAll(${JSON.stringify(files)})`)
writeFileSync(swPath, next)
console.log(`Precached ${files.length} LearnBlox assets`)
