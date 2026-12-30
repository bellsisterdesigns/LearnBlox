import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { emoteById } from '../engine3d/emotes'
import { animateAvatarFx, applyEmote, createAvatar, createPet, swingLimbs } from '../engine3d/models'
import { applyRendererLook, applySkyEnvironment } from '../engine3d/renderLook'
import type { AvatarLoadout } from '../types'

export function ShopStage({
  avatar,
  petStage,
  emoteId,
  previewing,
}: {
  avatar: AvatarLoadout
  petStage: number
  emoteId: string | null
  previewing: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const yawRef = useRef(0.45)
  const dragRef = useRef<{ id: number; x: number } | null>(null)
  const avatarRef = useRef(avatar)
  const petStageRef = useRef(petStage)
  const emoteRef = useRef(emoteId)
  avatarRef.current = avatar
  petStageRef.current = petStage
  emoteRef.current = emoteId

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    applyRendererLook(renderer, 1.05)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30)
    try {
      applySkyEnvironment(renderer, scene, 0x90caf9, 0x1b2430)
    } catch {
      // Keep the dressing room running if the environment probe fails.
    }
    scene.add(new THREE.HemisphereLight(0xd6ecff, 0x334155, 1.15))
    const sun = new THREE.DirectionalLight(0xfff8e1, 1.15)
    sun.position.set(3, 6, 4)
    sun.castShadow = true
    scene.add(sun)
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.3, 0.28, 20),
      new THREE.MeshLambertMaterial({ color: 0x3d4454 }),
    )
    pedestal.position.y = 0.14
    pedestal.receiveShadow = true
    scene.add(pedestal)
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.05, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x76ff03 }),
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.3
    scene.add(ring)

    let player = createAvatar(avatarRef.current)
    player.position.y = 0.28
    scene.add(player)
    let pet = createPet(petStageRef.current, avatarRef.current.pet)
    pet.position.set(1.15, 0.34, 0.35)
    scene.add(pet)
    let worn = `${avatarRef.current.hat}|${avatarRef.current.gloves}|${avatarRef.current.outfit}|${avatarRef.current.effect}|${avatarRef.current.pet}`
    let petKey = `${petStageRef.current}|${avatarRef.current.pet}`

    let raf = 0
    let emoteT = 0
    let lastEmote = emoteRef.current
    const clock = new THREE.Clock()
    const resize = () => {
      const width = canvas.clientWidth || 280
      const height = canvas.clientHeight || 280
      renderer.setSize(width, height, false)
      camera.aspect = width / Math.max(1, height)
      camera.updateProjectionMatrix()
    }
    resize()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.033, clock.getDelta())
      const time = clock.elapsedTime
      const nextWorn = `${avatarRef.current.hat}|${avatarRef.current.gloves}|${avatarRef.current.outfit}|${avatarRef.current.effect}|${avatarRef.current.pet}`
      if (nextWorn !== worn) {
        scene.remove(player)
        player = createAvatar(avatarRef.current)
        player.position.y = 0.28
        scene.add(player)
        worn = nextWorn
      }
      const nextPetKey = `${petStageRef.current}|${avatarRef.current.pet}`
      if (nextPetKey !== petKey) {
        scene.remove(pet)
        pet = createPet(petStageRef.current, avatarRef.current.pet)
        pet.position.set(1.15, 0.34, 0.35)
        scene.add(pet)
        petKey = nextPetKey
      }
      if (emoteRef.current !== lastEmote) {
        emoteT = 0
        lastEmote = emoteRef.current
      }
      if (!dragRef.current) yawRef.current += dt * 0.45
      player.rotation.y = yawRef.current
      pet.rotation.y = yawRef.current
      pet.position.y = 0.34 + Math.abs(Math.sin(time * 8)) * 0.16
      if (emoteRef.current) {
        const def = emoteById(emoteRef.current)
        emoteT += dt
        const duration = def?.duration ?? 1.6
        applyEmote(player, emoteRef.current, emoteT % duration, duration)
        if (emoteRef.current === 'backflip') {
          const theta = player.rotation.x
          player.position.y = 0.28 + 1.15 * (1 - Math.cos(theta)) + Number(player.userData.emoteBob ?? 0)
        } else {
          player.position.y = 0.28
        }
      } else {
        player.rotation.x = 0
        player.position.y = 0.28
        swingLimbs(player, time, false)
      }
      animateAvatarFx(player, time)
      camera.position.set(3.8, 2.7, 5.8)
      camera.lookAt(0.1, 1.55, 0)
      renderer.render(scene, camera)
    }
    tick()
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      renderer.dispose()
    }
  }, [])

  return (
    <div className="shop-stage" data-testid="shop-stage">
      {previewing ? (
        <span className="shop-previewing" data-testid="shop-previewing">
          Previewing
        </span>
      ) : null}
      <canvas
        ref={canvasRef}
        className="shop-stage-canvas"
        data-testid="shop-stage-canvas"
        onPointerDown={(event) => {
          dragRef.current = { id: event.pointerId, x: event.clientX }
          try {
            event.currentTarget.setPointerCapture(event.pointerId)
          } catch {
            // Synthetic pointers may not capture.
          }
        }}
        onPointerMove={(event) => {
          if (!dragRef.current || dragRef.current.id !== event.pointerId) return
          yawRef.current += (event.clientX - dragRef.current.x) * 0.01
          dragRef.current.x = event.clientX
        }}
        onPointerUp={() => {
          dragRef.current = null
        }}
        onPointerCancel={() => {
          dragRef.current = null
        }}
      />
      <small>Drag to rotate · live try-on</small>
    </div>
  )
}
