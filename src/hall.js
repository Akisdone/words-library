import * as THREE from 'three'
import { doorOutline } from './door.js'

// Where the walls end and the vault begins (metres)
const SPRING = 9
const GALLERY_Y = 4.2 // top of the lower bookcases
const GALLERY_T = 0.25 // thickness of the gallery floor
const GALLERY_DEPTH = 0.9 // how far the gallery sticks out from the wall
const BAY_LENGTH = 8

const plaster = new THREE.MeshStandardMaterial({
  color: 0xece6d8, roughness: 0.95, side: THREE.DoubleSide,
})
const gold = new THREE.MeshStandardMaterial({
  color: 0xc9a45c, roughness: 0.4, metalness: 0.3,
  emissive: 0xc9a45c, emissiveIntensity: 0.15, side: THREE.DoubleSide,
})
const recess = new THREE.MeshStandardMaterial({
  color: 0xcdbf9f, roughness: 1, side: THREE.DoubleSide,
})
const walnut = new THREE.MeshStandardMaterial({
  color: 0x4a2c1a, roughness: 0.7, side: THREE.DoubleSide,
})
const iron = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.6 })
const ivory = new THREE.MeshStandardMaterial({ color: 0xf3ecdc, roughness: 0.9 })
const windowGlow = new THREE.MeshBasicMaterial({
  color: 0xfff6e0, toneMapped: false, side: THREE.DoubleSide,
})

// The vault is part of a circle through the two wall tops and the crown
function vaultCircle(ROOM) {
  const half = ROOM.width / 2
  const rise = ROOM.height - SPRING
  const R = (half * half + rise * rise) / (2 * rise)
  const cy = ROOM.height - R
  const alpha = Math.asin(half / R)
  return { R, cy, alpha }
}

// The outline of an end wall: straight sides, then the curve of the vault
function endWallShape(ROOM, hole) {
  const { R, cy, alpha } = vaultCircle(ROOM)
  const half = ROOM.width / 2
  const shape = new THREE.Shape()
  shape.moveTo(-half, 0)
  shape.lineTo(half, 0)
  shape.lineTo(half, SPRING)
  const steps = 40
  for (let i = 1; i <= steps; i++) {
    const t = alpha - (i / steps) * 2 * alpha
    shape.lineTo(R * Math.sin(t), cy + R * Math.cos(t))
  }
  shape.lineTo(-half, 0)
  if (hole) shape.holes.push(hole)
  return shape
}

// A flat arch-topped shape, lying in the XY plane
function archShape(width, straight) {
  const r = width / 2
  const s = new THREE.Shape()
  s.moveTo(-r, 0)
  s.lineTo(r, 0)
  s.lineTo(r, straight)
  s.absarc(0, straight, r, 0, Math.PI, false)
  s.lineTo(-r, 0)
  return s
}
function archPanel(width, straight, material) {
  return new THREE.Mesh(
    new THREE.ShapeGeometry(archShape(width, straight), 24),
    material
  )
}

// A curved arch rib that crosses the nave at the edge of each bay
function ribGeometry(R, cy, alpha, thick, depth) {
  const Ri = R - thick
  const steps = 32
  const s = new THREE.Shape()
  for (let i = 0; i <= steps; i++) {
    const t = -alpha + (i / steps) * 2 * alpha
    const x = R * Math.sin(t)
    const y = cy + R * Math.cos(t)
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  for (let i = steps; i >= 0; i--) {
    const t = -alpha + (i / steps) * 2 * alpha
    s.lineTo(Ri * Math.sin(t), cy + Ri * Math.cos(t))
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false })
  g.translate(0, 0, -depth / 2)
  return g
}

// Placeholder painted medallion: soft clouds in a gold ring, clear outside
function makeMedallionTexture() {
  const s = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = s
  const ctx = canvas.getContext('2d')
  const c = s / 2
  const r = s * 0.46

  ctx.save()
  ctx.beginPath()
  ctx.arc(c, c, r, 0, Math.PI * 2)
  ctx.clip()
  const g = ctx.createLinearGradient(0, 0, 0, s)
  g.addColorStop(0, '#a9bfd4') // dusty blue
  g.addColorStop(1, '#ecc7b6') // blush
  ctx.fillStyle = g
  ctx.fillRect(0, 0, s, s)
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * s
    const y = Math.random() * s
    const rr = 30 + Math.random() * 70
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rr)
    rg.addColorStop(0, 'rgba(255, 244, 228, 0.4)')
    rg.addColorStop(1, 'rgba(255, 244, 228, 0)')
    ctx.fillStyle = rg
    ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2)
  }
  ctx.restore()

  ctx.lineWidth = 14
  ctx.strokeStyle = '#c9a45c'
  ctx.beginPath()
  ctx.arc(c, c, r, 0, Math.PI * 2)
  ctx.stroke()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Put a flat panel on a side wall, facing into the room
function onSideWall(mesh, sign, ROOM, y, z, inset) {
  mesh.rotation.y = -sign * Math.PI / 2
  mesh.position.set(sign * (ROOM.width / 2 - inset), y, z)
  return mesh
}

export function buildHall(ROOM) {
  const group = new THREE.Group()
  const half = ROOM.width / 2
  const zNear = ROOM.length / 2
  const zFar = -zNear
  const { R, cy, alpha } = vaultCircle(ROOM)
  const bayCentres = []
  for (let z = zFar + BAY_LENGTH / 2; z < zNear; z += BAY_LENGTH) {
    bayCentres.push(z)
  }

  // ---------- Side walls ----------
  for (const sign of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.length, SPRING), plaster)
    wall.rotation.y = -sign * Math.PI / 2
    wall.position.set(sign * half, SPRING / 2, 0)
    group.add(wall)
  }

  // ---------- End walls ----------
  const far = new THREE.Mesh(
    new THREE.ShapeGeometry(endWallShape(ROOM), 24),
    plaster
  )
  far.position.z = zFar
  group.add(far)

  const near = new THREE.Mesh(
    new THREE.ShapeGeometry(endWallShape(ROOM, doorOutline(new THREE.Path())), 24),
    plaster
  )
  near.rotation.y = Math.PI
  near.position.z = zNear
  group.add(near)

  // ---------- The barrel vault ----------
  const vault = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, ROOM.length, 64, 1, true, Math.PI - alpha, 2 * alpha),
    plaster
  )
  vault.rotation.x = Math.PI / 2
  vault.position.y = cy
  group.add(vault)

  // ---------- Medallions, one per bay ----------
  const medTex = makeMedallionTexture()
  const medMat = new THREE.MeshBasicMaterial({
    map: medTex, transparent: true, side: THREE.DoubleSide,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  })
  const beta = Math.asin(2.2 / R)
  for (const z of bayCentres) {
    const med = new THREE.Mesh(
      new THREE.CylinderGeometry(R - 0.02, R - 0.02, 6.2, 32, 1, true, Math.PI - beta, 2 * beta),
      medMat
    )
    med.rotation.x = Math.PI / 2
    med.position.set(0, cy, z)
    group.add(med)
  }

  // ---------- Arch ribs across the nave, at the edge of each bay ----------
  const ribGeo = ribGeometry(R, cy, alpha, 0.55, 0.7)
  const ribZs = [zFar + 0.35, ...bayCentres.slice(0, -1).map((z) => z + BAY_LENGTH / 2), zNear - 0.35]
  for (const z of ribZs) {
    const rib = new THREE.Mesh(ribGeo, plaster)
    rib.position.z = z
    group.add(rib)
  }

  // ---------- Pilasters above the gallery, and a cornice along the top ----------
  const pilasterH = SPRING - (GALLERY_Y + GALLERY_T)
  for (const sign of [-1, 1]) {
    for (const z of ribZs) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, pilasterH, 0.7), plaster)
      p.position.set(sign * (half - 0.2), GALLERY_Y + GALLERY_T + pilasterH / 2, z)
      group.add(p)
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.85), gold)
      cap.position.set(sign * (half - 0.25), SPRING - 0.125, z)
      group.add(cap)
    }
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, ROOM.length), plaster)
    cornice.position.set(sign * (half - 0.15), SPRING - 0.4, 0)
    group.add(cornice)
  }

  // ---------- Gallery: floor, posts and top rail ----------
  const postsPerSide = Math.floor((ROOM.length - 0.6) / 0.8) + 1
  const posts = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.04, 1.0, 0.04), iron, postsPerSide * 2
  )
  const dummy = new THREE.Object3D()
  let n = 0

  for (const sign of [-1, 1]) {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(GALLERY_DEPTH, GALLERY_T, ROOM.length),
      plaster
    )
    slab.position.set(sign * (half - GALLERY_DEPTH / 2), GALLERY_Y + GALLERY_T / 2, 0)
    group.add(slab)

    const railX = sign * (half - GALLERY_DEPTH + 0.08)
    const railBase = GALLERY_Y + GALLERY_T
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.06, ROOM.length - 0.6),
      gold
    )
    top.position.set(railX, railBase + 1.0, 0)
    group.add(top)

    for (let i = 0; i < postsPerSide; i++) {
      dummy.position.set(railX, railBase + 0.5, zFar + 0.3 + i * 0.8)
      dummy.updateMatrix()
      posts.setMatrixAt(n++, dummy.matrix)
    }
  }
  posts.instanceMatrix.needsUpdate = true
  group.add(posts)

  // ---------- Upper walls: tall arched windows and arched alcoves ----------
  for (const sign of [-1, 1]) {
    for (const zc of bayCentres) {
      // Window: gold frame behind, bright glass in front
      group.add(onSideWall(archPanel(2.24, 2.72, gold), sign, ROOM, 4.93, zc, 0.02))
      group.add(onSideWall(archPanel(2.0, 2.6, windowGlow), sign, ROOM, 5.0, zc, 0.04))

      // Two alcoves for upper shelves, either side of the window
      for (const dz of [-2.5, 2.5]) {
        group.add(onSideWall(archPanel(1.6, 1.9, recess), sign, ROOM, 4.7, zc + dz, 0.02))
      }
    }
  }

  // ---------- Far end: the second door, relief and statue niches ----------
  const doorFrame = archPanel(3.1, 3.55, gold)
  doorFrame.position.set(0, 0, zFar + 0.02)
  group.add(doorFrame)

  const door = archPanel(2.8, 3.4, walnut)
  door.position.set(0, 0, zFar + 0.04)
  group.add(door)

  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 3.4, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x1f120a })
  )
  seam.position.set(0, 1.7, zFar + 0.06)
  group.add(seam)

  const relief = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.7, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.8 })
  )
  relief.position.set(0, 6.6, zFar + 0.04)
  group.add(relief)

  for (const x of [-3.6, 3.6]) {
    const niche = archPanel(1.4, 2.9, recess)
    niche.position.set(x, 0.2, zFar + 0.02)
    group.add(niche)

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 1.1, 20), ivory)
    pedestal.position.set(x, 0.75, zFar + 0.45)
    group.add(pedestal)

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.0, 6, 12), ivory)
    body.position.set(x, 2.08, zFar + 0.45)
    group.add(body)

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), ivory)
    head.position.set(x, 3.05, zFar + 0.45)
    group.add(head)
  }

  return group
}