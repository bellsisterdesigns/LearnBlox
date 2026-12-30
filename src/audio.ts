import type { SfxName } from './types'
import type { WorldId } from './engine3d/types'

let ctx: AudioContext | null = null
let unlocked = false
let musicTimer: number | null = null
let musicGain: GainNode | null = null
let musicStep = 0
let musicWorld: WorldId | null = null
let musicEnabled = true

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function playSilentBuffer(ac: AudioContext) {
  const buffer = ac.createBuffer(1, 1, ac.sampleRate)
  const src = ac.createBufferSource()
  src.buffer = buffer
  src.connect(ac.destination)
  src.start(0)
}

export function unlockAudio(): void {
  const ac = audio()
  if (!ac) return
  if (ac.state === 'suspended') void ac.resume()
  if (!unlocked) {
    playSilentBuffer(ac)
    unlocked = true
  }
}

export function installAudioUnlock(): void {
  if (typeof window === 'undefined') return
  const unlock = () => unlockAudio()
  window.addEventListener('pointerdown', unlock, { passive: true })
  window.addEventListener('touchstart', unlock, { passive: true })
  window.addEventListener('click', unlock, { passive: true })
  window.addEventListener('keydown', unlock)
}

function tone(
  ac: AudioContext,
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  slideTo?: number,
  dest?: AudioNode,
) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), start + duration)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain)
  gain.connect(dest ?? ac.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

function noise(ac: AudioContext, start: number, duration: number, gainValue: number, freq = 900) {
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ac.createBufferSource()
  const filter = ac.createBiquadFilter()
  const gain = ac.createGain()
  src.buffer = buffer
  filter.type = 'lowpass'
  filter.frequency.value = freq
  gain.gain.setValueAtTime(gainValue, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(ac.destination)
  src.start(start)
  src.stop(start + duration + 0.02)
}

export function playSfx(name: SfxName, enabled: boolean): void {
  if (!enabled) return
  unlockAudio()
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime

  switch (name) {
    case 'click':
      tone(ac, 620, t, 0.05, 'square', 0.045)
      tone(ac, 880, t + 0.03, 0.04, 'triangle', 0.03)
      break
    case 'jump':
      tone(ac, 280, t, 0.12, 'square', 0.07, 620)
      noise(ac, t, 0.08, 0.05, 1400)
      break
    case 'land':
      noise(ac, t, 0.08, 0.12, 500)
      tone(ac, 110, t, 0.1, 'triangle', 0.08, 70)
      break
    case 'punch':
      noise(ac, t, 0.1, 0.2, 800)
      tone(ac, 140, t, 0.14, 'square', 0.14, 70)
      tone(ac, 90, t, 0.16, 'sawtooth', 0.08, 50)
      break
    case 'superPunch':
      noise(ac, t, 0.2, 0.28, 700)
      tone(ac, 90, t, 0.28, 'sawtooth', 0.18, 40)
      tone(ac, 180, t + 0.02, 0.2, 'square', 0.12, 60)
      tone(ac, 520, t + 0.05, 0.18, 'square', 0.08, 980)
      break
    case 'laser':
      tone(ac, 980, t, 0.12, 'sawtooth', 0.08, 220)
      tone(ac, 1480, t, 0.08, 'square', 0.05, 440)
      break
    case 'mine':
      noise(ac, t, 0.08, 0.14, 1800)
      tone(ac, 1240, t, 0.07, 'square', 0.07)
      tone(ac, 1860, t + 0.05, 0.1, 'triangle', 0.05, 900)
      break
    case 'portal':
      tone(ac, 420, t, 0.22, 'sine', 0.07, 980)
      tone(ac, 640, t + 0.06, 0.2, 'triangle', 0.05, 1280)
      break
    case 'blast':
      noise(ac, t, 0.28, 0.22, 600)
      tone(ac, 140, t, 0.3, 'sawtooth', 0.12, 50)
      tone(ac, 360, t + 0.08, 0.22, 'square', 0.08, 80)
      break
    case 'hit':
      noise(ac, t, 0.08, 0.14, 1000)
      tone(ac, 240, t, 0.1, 'square', 0.08, 120)
      break
    case 'spawn':
      tone(ac, 220, t, 0.18, 'sawtooth', 0.07, 880)
      tone(ac, 660, t + 0.08, 0.16, 'triangle', 0.06, 1320)
      break
    case 'boss':
      tone(ac, 70, t, 0.4, 'sawtooth', 0.16, 40)
      tone(ac, 140, t + 0.1, 0.3, 'square', 0.1, 90)
      noise(ac, t, 0.28, 0.16, 500)
      break
    case 'coin':
      tone(ac, 880, t, 0.08, 'square', 0.07)
      tone(ac, 1320, t + 0.07, 0.12, 'square', 0.07)
      tone(ac, 1760, t + 0.14, 0.1, 'triangle', 0.05)
      break
    case 'finisher':
      noise(ac, t, 0.28, 0.32, 500)
      tone(ac, 70, t, 0.36, 'sawtooth', 0.2, 36)
      tone(ac, 140, t + 0.04, 0.28, 'square', 0.14, 60)
      tone(ac, 420, t + 0.08, 0.22, 'square', 0.1, 880)
      tone(ac, 880, t + 0.16, 0.24, 'triangle', 0.08, 1320)
      break
    case 'ko':
      tone(ac, 320, t, 0.22, 'sawtooth', 0.1, 80)
      noise(ac, t, 0.2, 0.16, 700)
      tone(ac, 140, t + 0.08, 0.2, 'square', 0.08, 60)
      break
    case 'wrong':
      tone(ac, 180, t, 0.16, 'square', 0.1, 90)
      noise(ac, t, 0.08, 0.08)
      break
    case 'buy':
      tone(ac, 660, t, 0.08, 'triangle', 0.08)
      tone(ac, 990, t + 0.08, 0.12, 'triangle', 0.08)
      break
    case 'charge':
      tone(ac, 300, t, 0.12, 'sawtooth', 0.06, 720)
      break
    case 'fanfare':
      tone(ac, 523, t, 0.12, 'square', 0.07)
      tone(ac, 659, t + 0.12, 0.12, 'square', 0.07)
      tone(ac, 784, t + 0.24, 0.12, 'square', 0.07)
      tone(ac, 1046, t + 0.36, 0.32, 'square', 0.09)
      tone(ac, 1318, t + 0.5, 0.22, 'triangle', 0.06)
      break
    case 'claim':
      tone(ac, 740, t, 0.08, 'triangle', 0.08)
      tone(ac, 988, t + 0.08, 0.1, 'triangle', 0.08)
      tone(ac, 1318, t + 0.16, 0.16, 'triangle', 0.09)
      break
    case 'powerup':
      tone(ac, 392, t, 0.1, 'sawtooth', 0.07, 784)
      tone(ac, 784, t + 0.1, 0.14, 'square', 0.08)
      break
    case 'evolve':
      tone(ac, 440, t, 0.1, 'square', 0.07)
      tone(ac, 554, t + 0.1, 0.1, 'square', 0.07)
      tone(ac, 659, t + 0.2, 0.18, 'square', 0.09)
      break
    case 'emote':
      tone(ac, 620, t, 0.08, 'triangle', 0.07)
      tone(ac, 880, t + 0.08, 0.12, 'square', 0.06)
      break
    case 'respawn':
      tone(ac, 520, t, 0.08, 'square', 0.07, 260)
      tone(ac, 780, t + 0.08, 0.14, 'triangle', 0.08)
      break
  }
}

const THEMES: Record<WorldId, { bpm: number; bass: number[]; lead: number[]; wave: OscillatorType }> = {
  math: { bpm: 118, bass: [98, 98, 110, 87], lead: [392, 494, 587, 494, 440, 392, 330, 392], wave: 'square' },
  history: { bpm: 100, bass: [110, 110, 98, 87], lead: [330, 392, 440, 392, 349, 330, 294, 330], wave: 'triangle' },
  rocket: { bpm: 92, bass: [73, 82, 87, 82], lead: [294, 330, 392, 440, 392, 330, 294, 247], wave: 'sine' },
  rivals: { bpm: 128, bass: [82, 82, 98, 73], lead: [440, 523, 659, 523, 494, 440, 392, 440], wave: 'sawtooth' },
  science: { bpm: 136, bass: [87, 98, 110, 98], lead: [349, 440, 523, 587, 523, 440, 392, 349], wave: 'square' },
}

export function startWorldMusic(worldId: WorldId, enabled: boolean): void {
  musicEnabled = enabled
  stopWorldMusic()
  if (!enabled) return
  unlockAudio()
  const ac = audio()
  if (!ac) return
  musicWorld = worldId
  musicGain = ac.createGain()
  musicGain.gain.value = 0.038
  musicGain.connect(ac.destination)
  musicStep = 0
  const theme = THEMES[worldId]
  const interval = Math.round(60000 / theme.bpm / 2)
  const tick = () => {
    if (!musicGain || !musicWorld) return
    const now = ac.currentTime
    const bass = theme.bass[musicStep % theme.bass.length]
    const lead = theme.lead[musicStep % theme.lead.length]
    tone(ac, bass, now, 0.22, 'triangle', 0.7, undefined, musicGain)
    tone(ac, lead, now, 0.16, theme.wave, 0.45, undefined, musicGain)
    if (musicStep % 2 === 0) tone(ac, bass * 2, now, 0.08, 'square', 0.18, undefined, musicGain)
    musicStep += 1
  }
  tick()
  musicTimer = window.setInterval(tick, interval)
}

export function stopWorldMusic(): void {
  if (musicTimer != null) window.clearInterval(musicTimer)
  musicTimer = null
  musicWorld = null
  if (musicGain) {
    musicGain.disconnect()
    musicGain = null
  }
}

export function setMusicEnabled(enabled: boolean): void {
  musicEnabled = enabled
  if (!enabled) stopWorldMusic()
  else if (musicWorld) startWorldMusic(musicWorld, true)
}

export function isMusicEnabled(): boolean {
  return musicEnabled
}
