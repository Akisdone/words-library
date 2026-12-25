import * as THREE from 'three'
import gsap from 'gsap'
import { ui } from './ui.js'
import { playPage } from './sounds.js'

const REST_GLOW = 0.12

export function setupBookInteraction({ camera, renderer, bookMeshes }) {
  const dom = renderer.domElement
  const raycaster = new THREE.Raycaster()
  raycaster.far = 8 // only books within reach can be picked
  const pointer = new THREE.Vector2()

  let hovered = null
  let active = null
  let home = null
  const overlay = buildOverlay()

  // ---------- Which book is under this screen position? ----------
  function pick(clientX, clientY) {
    const rect = dom.getBoundingClientRect()
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(bookMeshes, false)[0]
    return hit ? hit.object : null
  }

// ---------- Hover glow and title label (mouse only) ----------//
  const tip = document.createElement('div')
  tip.className = 'tip'
  document.body.appendChild(tip)

  dom.addEventListener('pointermove', (e) => {
    if (ui.locked || e.pointerType !== 'mouse') return
    const book = pick(e.clientX, e.clientY)
    if (book !== hovered) {
      if (hovered) hovered.material.emissiveIntensity = REST_GLOW
      hovered = book
      if (hovered) hovered.material.emissiveIntensity = 0.5
      dom.style.cursor = hovered ? 'pointer' : ''
      tip.textContent = hovered ? hovered.userData.book.title : ''
      tip.classList.toggle('show', !!hovered)
    }
    if (hovered) {
      tip.style.left = e.clientX + 14 + 'px'
      tip.style.top = e.clientY + 14 + 'px'
    }
  })

  // ---------- Tap (not drag) opens a book ----------
  let down = null
  dom.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now() }
  })
  dom.addEventListener('pointerup', (e) => {
    if (!down || ui.locked) return
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
    const quick = performance.now() - down.t < 600
    down = null
    if (moved < 8 && quick) {
      const book = pick(e.clientX, e.clientY)
      if (book) openBook(book)
    }
  })

  // ---------- Open: lift off the shelf, float to eye level ----------
  function openBook(mesh) {
    playPage()
    tip.classList.remove('show')
    ui.locked = true
    active = mesh
    home = { pos: mesh.position.clone(), quat: mesh.quaternion.clone() }

    const forward = new THREE.Vector3()
    camera.getWorldDirection(forward)
    const target = camera.position.clone().add(forward.multiplyScalar(0.8))
    target.y -= 0.05

    const q0 = mesh.quaternion.clone()
    const q1 = camera.quaternion.clone() // face the same way as the camera
    const t = { v: 0 }

    gsap.to(mesh.material, { emissiveIntensity: 0.5, duration: 0.6 })
    gsap.to(mesh.position, {
      x: target.x, y: target.y, z: target.z,
      duration: 0.9, ease: 'power3.inOut',
    })
    gsap.to(t, {
      v: 1, duration: 0.9, ease: 'power3.inOut',
      onUpdate: () => mesh.quaternion.slerpQuaternions(q0, q1, t.v),
      onComplete: () => {
        // a gentle floating bob while it's open
        gsap.to(mesh.position, {
          y: '+=0.03', duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut',
        })
        showOverlay(mesh.userData.book)
      },
    })
  }

  // ---------- Close: fly back to its exact gap on the shelf ----------
  function closeBook() {
    if (!active) return
    playPage()
    const mesh = active
    hideOverlay()
    gsap.killTweensOf(mesh.position)

    const q0 = mesh.quaternion.clone()
    const t = { v: 0 }
    gsap.to(mesh.position, {
      x: home.pos.x, y: home.pos.y, z: home.pos.z,
      duration: 0.8, delay: 0.25, ease: 'power3.inOut',
    })
    gsap.to(t, {
      v: 1, duration: 0.8, delay: 0.25, ease: 'power3.inOut',
      onUpdate: () => mesh.quaternion.slerpQuaternions(q0, home.quat, t.v),
      onComplete: () => {
        gsap.to(mesh.material, { emissiveIntensity: REST_GLOW, duration: 0.3 })
        active = null
        ui.locked = false
      },
    })
  }

  // ---------- The open-book overlay (plain HTML) ----------
  function buildOverlay() {
    const el = document.createElement('div')
    el.className = 'book-overlay'
    el.innerHTML = `
      <div class="spread">
        <button class="ribbon" aria-label="Close book"></button>
        <div class="page left">
          <p class="kicker">Words the Library</p>
          <h2 class="b-title"></h2>
          <p class="b-author"></p>
          <p class="b-date"></p>
        </div>
        <div class="page right">
          <p class="label">What I thought</p>
          <p class="b-note"></p>
          <p class="b-rating"></p>
        </div>
      </div>`
    document.body.appendChild(el)
    el.querySelector('.ribbon').addEventListener('click', closeBook)
    el.addEventListener('click', (e) => {
      if (e.target === el) closeBook() // clicking the dark backdrop closes it
    })
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') closeBook()
    })
    return el
  }
  function showOverlay(book) {
    const statusText = {
      Completed: 'Finished reading',
      Reading: 'Reading now',
      'Not started': 'On my to-read pile',
    }
    overlay.querySelector('.b-title').textContent = book.title
    overlay.querySelector('.b-author').textContent = book.author
      ? 'by ' + book.author
      : ''
    overlay.querySelector('.b-date').textContent =
      statusText[book.status] || book.status
    overlay.querySelector('.b-note').textContent =
      book.note || 'My thoughts on this one are coming soon.'
    overlay.querySelector('.b-rating').textContent = book.rating
      ? '★'.repeat(book.rating) + '☆'.repeat(5 - book.rating)
      : ''
    overlay.classList.add('open')
    gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.4 })
    gsap.fromTo(
      overlay.querySelector('.spread'),
      { scale: 0.92, y: 20 },
      { scale: 1, y: 0, duration: 0.5, ease: 'power2.out' }
    )
  }

  function hideOverlay() {
    gsap.to(overlay, {
      opacity: 0, duration: 0.25,
      onComplete: () => overlay.classList.remove('open'),
    })
  }
}