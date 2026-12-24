import * as THREE from 'three'
import { ui } from './ui.js'

const EYE_HEIGHT = 1.6
const WALK_SPEED = 3 // metres per second
const RUN_SPEED = 5
const TURN_SPEED = 1.8 // radians per second, for the left/right arrow keys
const LOOK_SENSITIVITY = 0.004
const MAX_PITCH = 1.2 // stops you flipping upside down

export function createControls(camera, dom, room) {
  camera.rotation.order = 'YXZ' // turn left/right first, then tilt up/down
  camera.position.y = EYE_HEIGHT

  const state = { yaw: 0, pitch: 0.1, moveX: 0, moveZ: 0 }
  const keys = new Set()
  const hint = makeHint()

  // ---------- Keyboard ----------
  window.addEventListener('keydown', (e) => {
    keys.add(e.code)
    hideHint()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => keys.clear())

  // ---------- Drag to look ----------
  let lookId = null
  let lastX = 0
  let lastY = 0

  dom.addEventListener('pointerdown', (e) => {
    if (ui.locked) return
    if (lookId !== null) return
    lookId = e.pointerId
    lastX = e.clientX
    lastY = e.clientY
    dom.setPointerCapture(e.pointerId)
    hideHint()
  })

  dom.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return
    state.yaw -= (e.clientX - lastX) * LOOK_SENSITIVITY
    state.pitch -= (e.clientY - lastY) * LOOK_SENSITIVITY
    state.pitch = THREE.MathUtils.clamp(state.pitch, -MAX_PITCH, MAX_PITCH)
    lastX = e.clientX
    lastY = e.clientY
  })

  const endLook = (e) => {
    if (e.pointerId === lookId) lookId = null
  }
  dom.addEventListener('pointerup', endLook)
  dom.addEventListener('pointercancel', endLook)

  // ---------- Touch joystick (phones, or add ?joystick to the URL to test) ----------
  const isTouch =
    window.matchMedia('(pointer: coarse)').matches ||
    location.search.includes('joystick')
  if (isTouch) makeJoystick()

  function makeJoystick() {
    const base = document.createElement('div')
    base.className = 'joy'
    const knob = document.createElement('div')
    knob.className = 'joy-knob'
    base.appendChild(knob)
    document.body.appendChild(base)

    const RADIUS = 45
    let joyId = null

    const setStick = (e) => {
      const r = base.getBoundingClientRect()
      let dx = e.clientX - (r.left + r.width / 2)
      let dy = e.clientY - (r.top + r.height / 2)
      const len = Math.hypot(dx, dy)
      if (len > RADIUS) {
        dx = (dx / len) * RADIUS
        dy = (dy / len) * RADIUS
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`
      state.moveX = dx / RADIUS
      state.moveZ = -dy / RADIUS // pushing up = walk forward
    }

    base.addEventListener('pointerdown', (e) => {
      joyId = e.pointerId
      base.setPointerCapture(joyId)
      setStick(e)
      hideHint()
    })
    base.addEventListener('pointermove', (e) => {
      if (e.pointerId === joyId) setStick(e)
    })
    const endStick = (e) => {
      if (e.pointerId !== joyId) return
      joyId = null
      knob.style.transform = 'translate(0, 0)'
      state.moveX = 0
      state.moveZ = 0
    }
    base.addEventListener('pointerup', endStick)
    base.addEventListener('pointercancel', endStick)
  }

  // ---------- Hint text ----------
  function makeHint() {
    const el = document.createElement('div')
    el.className = 'hint'
    el.textContent = isTouchDevice()
      ? 'Drag to look · use the stick to walk'
      : 'Drag to look · W A S D or arrow keys to walk'
    document.body.appendChild(el)
    return el
  }
  function isTouchDevice() {
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      location.search.includes('joystick')
    )
  }
  function hideHint() {
    hint.classList.add('hidden')
  }

  // ---------- Update, called every frame ----------
  function update(dt) {
    if (ui.locked) return
    let forward = state.moveZ
    let strafe = state.moveX

    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1
    if (keys.has('KeyD')) strafe += 1
    if (keys.has('KeyA')) strafe -= 1
    if (keys.has('ArrowLeft')) state.yaw += TURN_SPEED * dt
    if (keys.has('ArrowRight')) state.yaw -= TURN_SPEED * dt

    // Diagonal movement shouldn't be faster than straight movement
    const len = Math.hypot(forward, strafe)
    if (len > 1) {
      forward /= len
      strafe /= len
    }

    const speed =
      keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN_SPEED : WALK_SPEED
    const sin = Math.sin(state.yaw)
    const cos = Math.cos(state.yaw)

    camera.position.x += (-sin * forward + cos * strafe) * speed * dt
    camera.position.z += (-cos * forward - sin * strafe) * speed * dt

    // Walls: stay inside the room, 0.6 m from each wall
    const maxX = room.width / 2 - 0.6
    const maxZ = room.length / 2 - 0.6
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -maxX, maxX)
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -maxZ, maxZ)
    camera.position.y = EYE_HEIGHT

    camera.rotation.set(state.pitch, state.yaw, 0)
  }

  return { update }
}