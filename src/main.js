import './style.css'
import * as THREE from 'three'

// 1. The scene: the "world" that holds everything
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x1a1410)

// 2. The camera: the visitor's eyes (1.6 m is about eye height)
const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  100
)
camera.position.set(0, 1.6, 4)

// 3. The renderer: draws the scene onto a canvas in the page
const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
document.body.appendChild(renderer.domElement)

// 4. Lights: a warm lamp plus a dim fill light
const lamp = new THREE.PointLight(0xffc27a, 30)
lamp.position.set(2, 3, 2)
scene.add(lamp)
scene.add(new THREE.AmbientLight(0x443322, 1.2))

// 5. An object: a walnut-coloured cube
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0x8b5a2b })
)
cube.position.y = 1.2
scene.add(cube)

// 6. The loop: runs about 60 times a second
function animate() {
  cube.rotation.y += 0.01
  renderer.render(scene, camera)
  requestAnimationFrame(animate)
}
animate()

// 7. Keep it correct when the window changes size
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})