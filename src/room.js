import * as THREE from 'three'
import { buildEntrance } from './door.js'
import { buildHall } from './hall.js'

// Room size in metres. Everything else is placed relative to this.
export const ROOM = { width: 12, length: 24, height: 12 }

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

export function buildRoom(renderer) {
  const room = new THREE.Group()
  const maxAniso = renderer.capabilities.getMaxAnisotropy()

  // The hall: walls, vault, gallery, windows, far-end door
  room.add(buildHall(ROOM))

  // The doors, the stone outside and the lantern
  const entrance = buildEntrance(ROOM)
  room.add(entrance.group)
  room.userData.entrance = entrance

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

  // Daylight: soft sky light from above, plus a gentle sun from one side
  room.add(new THREE.HemisphereLight(0xfff3e0, 0x6b5a48, 1.1))
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.4)
  sun.position.set(-6, 14, 8)
  room.add(sun)

  // Warm fill lights high up, one per bay
  for (const z of [8, 0, -8]) {
    const lamp = new THREE.PointLight(0xffe0b0, 60, 0, 2)
    lamp.position.set(0, 8, z)
    room.add(lamp)
  }

  return room
}