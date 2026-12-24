import './style.css'
import * as THREE from 'three'
import { buildRoom, ROOM } from './room.js'
import { createControls } from './controls.js'
import { buildShelves } from './shelves.js'
import { books } from './books.js'
import { setupBookInteraction } from './interaction.js'
import { setupIntro } from './intro.js'
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x1a1410)
scene.fog = new THREE.FogExp2(0x1a1410, 0.02)

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  100
)
camera.position.set(0, 1.6, 10)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.toneMapping = THREE.ACESFilmicToneMapping
document.body.appendChild(renderer.domElement)


const room = buildRoom(renderer)
scene.add(room)
const shelves = buildShelves(books)
scene.add(shelves.group)

const controls = createControls(camera, renderer.domElement, ROOM)
setupBookInteraction({
  camera,
  renderer,
  bookMeshes: shelves.bookMeshes,
})
const intro = setupIntro({
  camera,
  renderer,
  entrance: room.userData.entrance,
})
const clock = new THREE.Clock()

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05) // cap, so a lag spike can't teleport you
  controls.update(dt)
  intro.update()
  renderer.render(scene, camera)
  requestAnimationFrame(animate)
}
animate()

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})