import './style.css'
import * as THREE from 'three'
import { buildRoom } from './room.js'

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x1a1410)
scene.fog = new THREE.FogExp2(0x1a1410, 0.02) // distance fades into warm dark

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  100
)
camera.position.set(0, 1.6, 10) // eye height, near the "door" end

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.toneMapping = THREE.ACESFilmicToneMapping // softer, more filmic light
document.body.appendChild(renderer.domElement)

scene.add(buildRoom(renderer))

// For now the camera drifts gently so you can judge the room.
// Real walking comes in the next step.
function animate() {
  const t = performance.now() / 1000
  camera.position.x = Math.sin(t * 0.3) * 0.5
  camera.lookAt(0, 2.6, -10)
  renderer.render(scene, camera)
  requestAnimationFrame(animate)
}
animate()

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})