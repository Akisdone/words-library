import * as THREE from 'three'

// Doorway: 3.2 m wide, with straight sides to 3.6 m and a round arch above
const D = { half: 1.6, straight: 3.6 }
const ARCH_TOP = D.straight + D.half

export function doorOutline(path) {
  path.moveTo(-D.half, 0)
  path.lineTo(D.half, 0)
  path.lineTo(D.half, D.straight)
  path.absarc(0, D.straight, D.half, 0, Math.PI, false)
  path.lineTo(-D.half, 0)
  return path
}

// A flat wall standing on y = 0, centred on x, with the doorway cut out
function wallWithDoor(width, height, material) {
  const shape = new THREE.Shape()
  shape.moveTo(-width / 2, 0)
  shape.lineTo(width / 2, 0)
  shape.lineTo(width / 2, height)
  shape.lineTo(-width / 2, height)
  shape.lineTo(-width / 2, 0)
  shape.holes.push(doorOutline(new THREE.Path()))
  return new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), material)
}

// The four inside walls of the room
export function buildWalls(ROOM) {
  const group = new THREE.Group()
  const { width, length, height } = ROOM
  const mat = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.85 })

  const far = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat)
  far.position.set(0, height / 2, -length / 2)

  const left = new THREE.Mesh(new THREE.PlaneGeometry(length, height), mat)
  left.rotation.y = Math.PI / 2
  left.position.set(-width / 2, height / 2, 0)

  const right = new THREE.Mesh(new THREE.PlaneGeometry(length, height), mat)
  right.rotation.y = -Math.PI / 2
  right.position.set(width / 2, height / 2, 0)

  const near = wallWithDoor(width, height, mat)
  near.rotation.y = Math.PI // turn it to face into the room
  near.position.set(0, 0, length / 2)

  group.add(far, left, right, near)
  return group
}

// Everything outside and around the doorway, plus the two door leaves
export function buildEntrance(ROOM) {
  const group = new THREE.Group()
  const z = ROOM.length / 2

  // Stone wall seen from outside
  const stone = new THREE.MeshStandardMaterial({ color: 0x2e2824, roughness: 1 })
  const facade = wallWithDoor(60, 14, stone)
  facade.position.set(0, 0, z + 0.06)
  group.add(facade)

  // Gold arch frame around the doorway
  const frameShape = new THREE.Shape()
  frameShape.moveTo(-1.85, 0)
  frameShape.lineTo(1.85, 0)
  frameShape.lineTo(1.85, D.straight)
  frameShape.absarc(0, D.straight, 1.85, 0, Math.PI, false)
  frameShape.lineTo(-1.85, 0)
  frameShape.holes.push(doorOutline(new THREE.Path()))
  const gold = new THREE.MeshStandardMaterial({
    color: 0xc9a45c, emissive: 0xc9a45c, emissiveIntensity: 0.25,
    metalness: 0.3, roughness: 0.4, side: THREE.DoubleSide,
  })
  const frame = new THREE.Mesh(new THREE.ShapeGeometry(frameShape, 24), gold)
  frame.position.set(0, 0, z + 0.09)
  group.add(frame)

  // Dark ground outside
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 40),
    new THREE.MeshStandardMaterial({ color: 0x1c1814, roughness: 1 })
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, 0, z + 20)
  group.add(ground)

  // A lantern above the door, and light leaking out under it
  const lantern = new THREE.PointLight(0xffb866, 25, 0, 2)
  lantern.position.set(0, 4.6, z + 2.5)
  group.add(lantern)

  const leak = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.6),
    new THREE.MeshBasicMaterial({
      color: 0xffb866, transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  )
  leak.rotation.x = -Math.PI / 2
  leak.position.set(0, 0.03, z + 0.9)
  group.add(leak)

  // The two door leaves
  const leafShape = new THREE.Shape()
  leafShape.moveTo(0, 0)
  leafShape.lineTo(D.half, 0)
  leafShape.lineTo(D.half, ARCH_TOP)
  for (let i = 1; i <= 16; i++) {
    const a = Math.PI / 2 + (i / 16) * (Math.PI / 2)
    leafShape.lineTo(D.half + D.half * Math.cos(a), D.straight + D.half * Math.sin(a))
  }
  leafShape.lineTo(0, 0)

  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.12, bevelEnabled: false, curveSegments: 12,
  })
  leafGeo.translate(0, 0, -0.06)

  const wood = new THREE.MeshStandardMaterial({
    color: 0x4a2c1a, roughness: 0.7, side: THREE.DoubleSide,
  })
  const brass = new THREE.MeshStandardMaterial({
    color: 0xc9a45c, emissive: 0xc9a45c, emissiveIntensity: 0.2,
    metalness: 0.3, roughness: 0.35,
  })

  function makeLeaf(side) {
    // side -1 = left leaf (hinge on the left), +1 = right leaf
    const pivot = new THREE.Group()
    pivot.position.set(side * D.half, 0, z)
    const leaf = new THREE.Mesh(leafGeo, wood)
    if (side === 1) leaf.scale.x = -1 // mirror it for the right side
    for (const dz of [0.1, -0.1]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), brass)
      knob.position.set(1.35, 1.4, dz)
      leaf.add(knob)
    }
    pivot.add(leaf)
    group.add(pivot)
    return { pivot, leaf }
  }

  const left = makeLeaf(-1)
  const right = makeLeaf(1)

  return {
    group,
    leak,
    leaves: [left.leaf, right.leaf],
    pivots: { left: left.pivot, right: right.pivot },
  }
}