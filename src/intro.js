import * as THREE from 'three'
import gsap from 'gsap'
import { ui } from './ui.js'
import { startAmbience, playCreak } from './sounds.js'

// Replace this with your own line
const INTRO_LINE = 'Every book I have read lives behind this door.'

export function setupIntro({ camera, renderer, entrance }) {
  const dom = renderer.domElement
  const look = new THREE.Vector3(0, 2.4, 12) // what the camera is looking at
  let active = true
  let opening = false

  // Start outside, in front of the door, with walking switched off
  ui.locked = true
  document.body.classList.add('intro-active')
  camera.position.set(0, 1.7, 17.5)
  camera.lookAt(look)

  const overlay = document.createElement('div')
  overlay.className = 'intro'
  overlay.innerHTML = `
    <div>
      <h1>Words the Library</h1>
      <p class="intro-line"></p>
    </div>
    <button class="intro-enter">Tap the door to enter</button>`
  overlay.querySelector('.intro-line').textContent = INTRO_LINE
  document.body.appendChild(overlay)

  // Tapping the door (or the button) opens it
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()

  function isOverDoor(e) {
    const rect = dom.getBoundingClientRect()
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(pointer, camera)
    return raycaster.intersectObjects(entrance.leaves, true).length > 0
  }

  dom.addEventListener('click', (e) => {
    if (active && !opening && isOverDoor(e)) open()
  })
  dom.addEventListener('pointermove', (e) => {
    if (!active || opening || e.pointerType !== 'mouse') return
    dom.style.cursor = isOverDoor(e) ? 'pointer' : ''
  })
  overlay.querySelector('.intro-enter').addEventListener('click', open)

  function open() {
    if (opening) return
    opening = true
    startAmbience()
    playCreak()
    dom.style.cursor = ''
    overlay.style.pointerEvents = 'none'

    const tl = gsap.timeline({ onComplete: finish })
    tl.to(overlay, { opacity: 0, duration: 0.8 }, 0)
    tl.to(entrance.pivots.left.rotation, { y: Math.PI / 2, duration: 2.4, ease: 'power2.inOut' }, 0.2)
    tl.to(entrance.pivots.right.rotation, { y: -Math.PI / 2, duration: 2.4, ease: 'power2.inOut' }, 0.2)
    tl.to(entrance.leak.material, { opacity: 0, duration: 1.2 }, 0.2)
    tl.to(camera.position, { y: 1.6, z: 10, duration: 4.2, ease: 'power2.inOut' }, 1.0)
    tl.to(look, { y: 2.6, z: 0, duration: 4.2, ease: 'power2.inOut' }, 1.0)
  }

  function finish() {
    active = false
    overlay.remove()
    document.body.classList.remove('intro-active')
    ui.locked = false // walking and looking switch on
  }

  return {
    update() {
      if (active) camera.lookAt(look) // called every frame
    },
  }
}