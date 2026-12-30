import type { SfxName } from './types'

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(
  ac: AudioContext,
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  slideTo?: number,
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
  gain.connect(ac.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

function noise(ac: AudioContext, start: number, duration: number, gainValue: number) {
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ac.createBufferSource()
  const filter = ac.createBiquadFilter()
  const gain = ac.createGain()
  src.buffer = buffer
  filter.type = 'lowpass'
  filter.frequency.value = 900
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
  const ac = audio()
  if (!ac) return
  const t = ac.currentTime

  switch (name) {
    case 'click':
      tone(ac, 520, t, 0.06, 'square', 0.04)
      break
    case 'punch':
      noise(ac, t, 0.09, 0.18)
      tone(ac, 140, t, 0.12, 'square', 0.12, 70)
      break
    case 'superPunch':
      noise(ac, t, 0.16, 0.24)
      tone(ac, 180, t, 0.18, 'sawtooth', 0.14, 60)
      tone(ac, 420, t + 0.04, 0.16, 'square', 0.08, 880)
      break
    case 'coin':
      tone(ac, 880, t, 0.08, 'square', 0.07)
      tone(ac, 1320, t + 0.07, 0.12, 'square', 0.07)
      break
    case 'ko':
      tone(ac, 320, t, 0.22, 'sawtooth', 0.1, 80)
      noise(ac, t, 0.18, 0.12)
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
      tone(ac, 1046, t + 0.36, 0.28, 'square', 0.09)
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

export function unlockAudio(): void {
  audio()
}
