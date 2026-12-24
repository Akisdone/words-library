import * as THREE from 'three'

// Room size in metres. Everything else is placed relative to this.
export const ROOM = { width: 12, length: 24, height: 9 }

// A checkered floor drawn with code, so no image download is needed
function makeCheckerTexture(maxAnisotropy) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const half = size / 2

  ctx.fillStyle = '#e6d8bd' // ivory
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#4a2c22' // dark walnut brown
  ctx.fillRect(0, 0, half, half)
  ctx.fillRect(half, half, half, half)

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(ROOM.width / 2, ROOM.length / 2) // one tile = 1 metre
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = maxAnisotropy // keeps tiles sharp at a distance
  return tex
}

// A soft painted sky for the ceiling: gradient plus blurry cloud blobs
function makeSkyTexture() {
  const w = 512
  const h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#9fb7cc') // dusty blue
  g.addColorStop(1, '#e8bfae') // blush
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  for (let i = 0; i < 60; i++) {
    const x = Math.random() * w
    const y = Math.random() * h
    const r = 40 + Math.random() * 90
    const c = ctx.createRadialGradient(x, y, 0, x, y, r)
    c.addColorStop(0, 'rgba(255, 240, 222, 0.35)')
    c.addColorStop(1, 'rgba(255, 240, 222, 0)')
    ctx.fillStyle = c
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function buildRoom(renderer) {
  const room = new THREE.Group()
  const maxAniso = renderer.capabilities.getMaxAnisotropy()

  // Walls: a box seen from the inside (BackSide), in walnut brown
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width, ROOM.height, ROOM.length),
    new THREE.MeshStandardMaterial({
      color: 0x5a3a26,
      roughness: 0.85,
      side: THREE.BackSide,
    })
  )
  walls.position.y = ROOM.height / 2
  room.add(walls)

  // Floor: a flat plane, turned to lie down
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.width, ROOM.length),
    new THREE.MeshStandardMaterial({
      map: makeCheckerTexture(maxAniso),
      roughness: 0.35,
    })
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.01
  room.add(floor)

  // Ceiling: the painted sky, glowing a little by itself
  const skyTex = makeSkyTexture()
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.width, ROOM.length),
    new THREE.MeshStandardMaterial({
      map: skyTex,
      emissiveMap: skyTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.4,
      roughness: 1,
    })
  )
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = ROOM.height - 0.01
  room.add(ceiling)

  // Lights: soft fill plus three warm lamps down the room
  room.add(new THREE.HemisphereLight(0xffe2b8, 0x2a1a10, 0.5))
  for (const z of [6, -2, -10]) {
    const lamp = new THREE.PointLight(0xffb866, 120, 0, 2)
    lamp.position.set(0, 5.5, z)
    room.add(lamp)
  }

  return room
}