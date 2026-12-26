import * as THREE from 'three'
import { ROOM } from './room.js'

const SHELF = {
  depth: 0.6, // how far the bookcase sticks out from the wall
  rowGap: 0.6, // vertical space per shelf
  rows: 7,
  zStart: -11.5, // bookcases run from the far end...
  zEnd: 9.5, // ...to near the door, leaving the door end clear
  dividerEvery: 1.5, // a vertical board every 1.5 m
}

// Seeded random numbers: the same library every time the page loads
function makeRandom(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FILLER_COLOURS = [
  '#6b2d2d', '#2f4a3a', '#3b3a5a', '#8a6a3a',
  '#5a4030', '#d8c9a8', '#7a4a5a', '#2d3f4f',
].map((c) => new THREE.Color(c))

// Spine colour for each shelf row of your own books
const ROW_COLOUR = {
  2: '#c9a45c', // 5 stars: gold, at eye level
  1: '#e2d3b0', // 4 stars: cream
  0: '#b5654a', // 3 stars and below: rust
  3: '#7e9a8a', // reading now: sage
  4: '#6f7f95', // to-read pile: grey-blue
}

// Which shelf row each group of your books lives on
function groupBooks(books) {
  const done = books.filter((b) => b.status === 'Completed')
  return {
    2: done.filter((b) => b.rating >= 5),
    1: done.filter((b) => b.rating === 4),
    0: done.filter((b) => b.rating <= 3),
    3: books.filter((b) => b.status === 'Reading'),
    4: books.filter((b) => b.status === 'Not started'),
  }
}

// A book's spine width, a little wider for longer titles
const widthOf = (b) => 0.05 + Math.min(b.title.length, 30) * 0.001

export function buildShelves(books) {
  const group = new THREE.Group()
  const rand = makeRandom(42)
  const length = SHELF.zEnd - SHELF.zStart
  const midZ = (SHELF.zStart + SHELF.zEnd) / 2
  const stackHeight = SHELF.rows * SHELF.rowGap
  
  const wood = new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.8 })
  const fillers = [] // background books, drawn as one instanced mesh
  const bookMeshes = [] // your real books, one mesh each

  // Work out where each row of your books starts, so they end near the door
  const groups = groupBooks(books)
  const startZ = {}
  for (const [row, list] of Object.entries(groups)) {
    const used = list.reduce((sum, b) => sum + widthOf(b) + 0.004, 0)
    const dividers = Math.ceil(used / SHELF.dividerEvery) + 1
    startZ[row] = SHELF.zEnd - 0.3 - used - dividers * 0.08
  }

  for (const sign of [-1, 1]) {
    // sign -1 = left wall, +1 = right wall
    const caseX = sign * (ROOM.width / 2 - SHELF.depth / 2)

    // Horizontal planks
    for (let i = 0; i <= SHELF.rows; i++) {
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(SHELF.depth, 0.05, length),
        wood
      )
      plank.position.set(caseX, i * SHELF.rowGap, midZ)
      group.add(plank)
    }

    // Vertical dividers
    const dividerCount = Math.round(length / SHELF.dividerEvery)
    for (let k = 0; k <= dividerCount; k++) {
      const divider = new THREE.Mesh(
        new THREE.BoxGeometry(SHELF.depth, stackHeight, 0.05),
        wood
      )
      divider.position.set(
        caseX,
        stackHeight / 2,
        SHELF.zStart + k * SHELF.dividerEvery
      )
      group.add(divider)
    }

    // Your books go on the right wall only
    const queues = {}
    if (sign === 1) {
      for (const [row, list] of Object.entries(groups)) queues[row] = [...list]
    }

    for (let r = 0; r < SHELF.rows; r++) {
      const baseY = r * SHELF.rowGap + 0.025
      const queue = queues[r]
      let z = SHELF.zStart + 0.06

      while (z < SHELF.zEnd - 0.1) {
        const isReal = queue && queue.length > 0 && z >= startZ[r]
        const book = isReal ? queue[0] : null
        const w = isReal ? widthOf(book) : 0.04 + rand() * 0.05

        // Don't let a book overlap a divider board
        const k = Math.round((z - SHELF.zStart) / SHELF.dividerEvery)
        const dz = SHELF.zStart + k * SHELF.dividerEvery
        if (z < dz + 0.03 && z + w > dz - 0.03) {
          z = dz + 0.04
          continue
        }

        // Occasionally leave a gap on the shelf
        if (!isReal && rand() < 0.04) {
          z += 0.15 + rand() * 0.25
          continue
        }

        const h = isReal ? 0.4 + (book.title.length % 6) * 0.015 : 0.3 + rand() * 0.22
        const d = isReal ? 0.26 : 0.22 + rand() * 0.08
        const inset = 0.02 + rand() * 0.03 // some books sit slightly back
        const x = caseX - sign * (SHELF.depth / 2 - d / 2 - inset)
        const y = baseY + h / 2

        if (isReal) {
          queue.shift()
          const colour = new THREE.Color(ROW_COLOUR[r]).offsetHSL(
            0, 0, (rand() - 0.5) * 0.08
          )
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(d, h, w),
            new THREE.MeshStandardMaterial({
              color: colour,
              emissive: colour,
              emissiveIntensity: 0.12,
              roughness: 0.7,
            })
          )
          mesh.position.set(x, y, z + w / 2)
          mesh.userData.book = book // used for clicking and labels
          group.add(mesh)
          bookMeshes.push(mesh)
        } else {
          fillers.push({
            x, y, z: z + w / 2,
            sx: d, sy: h, sz: w,
            colour: FILLER_COLOURS[Math.floor(rand() * FILLER_COLOURS.length)],
          })
        }
        z += w + 0.004
      }
    }

    // Warn if any of your books didn't fit on their shelf
    for (const [row, left] of Object.entries(queues)) {
      if (left.length) console.warn(`Row ${row}: ${left.length} books did not fit`)
    }
  }

  // All background books in one go (one draw call)
  const instanced = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.9 }),
    fillers.length
  )
  const dummy = new THREE.Object3D()
  fillers.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z)
    dummy.scale.set(b.sx, b.sy, b.sz)
    dummy.updateMatrix()
    instanced.setMatrixAt(i, dummy.matrix)
    instanced.setColorAt(i, b.colour)
  })
  instanced.instanceMatrix.needsUpdate = true
  instanced.instanceColor.needsUpdate = true
  group.add(instanced)

  return { group, bookMeshes }
}