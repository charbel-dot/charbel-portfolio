/**
 * The room: a cut-away corner of a studio in Lebanon, with a triple-arched
 * window over Beirut and a cedar-green wall. Every object a visitor can
 * open is a group tagged with `userData.spot`.
 */
import * as THREE from 'three'
import { C, box, capsule, mat, sphere } from './kit'
import { buildCharacter, type Rig } from './character'
import { GraphScreen, PhoneScreen, TerminalScreen } from './screens'
import type { SpotId } from './hotspots'

export type Room = {
  scene: THREE.Scene
  spots: Map<SpotId, THREE.Object3D>
  terminal: TerminalScreen
  monitorPanel: THREE.Mesh
  graph: GraphScreen
  phoneScreen: PhoneScreen
  phone: THREE.Group
  screenMat: THREE.MeshStandardMaterial
  rig: Rig
  seat: THREE.Group
  mug: THREE.Group
  mouse: THREE.Mesh
  leds: THREE.Mesh[]
  steam: THREE.Mesh[]
  clouds: THREE.Mesh[]
  orb: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  cityLights: THREE.MeshBasicMaterial
  sea: THREE.MeshBasicMaterial
  hills: THREE.MeshBasicMaterial
  /** Things that glow after dark. */
  neon: { mat: THREE.MeshStandardMaterial; light: THREE.PointLight }
  fairy: THREE.MeshStandardMaterial
  cat: { body: THREE.Object3D; head: THREE.Group; tail: THREE.Object3D; eyes: THREE.Mesh[] }
  /** The light the visitor's pointer carries, and the surfaces it lands on. */
  torch: THREE.PointLight
  shell: THREE.Mesh[]
  lamp: THREE.PointLight
  lampBulb: THREE.MeshStandardMaterial
  sun: THREE.DirectionalLight
  hemi: THREE.HemisphereLight
  sky: THREE.MeshBasicMaterial
  skyline: THREE.MeshBasicMaterial
  plant: THREE.Group
  tallPlant: THREE.Group
  beanbag: THREE.Group
  books: THREE.Mesh[]
  clock: { hour: THREE.Object3D; minute: THREE.Object3D; second: THREE.Object3D }
  surfaces: Record<'wall' | 'side' | 'slat' | 'floor' | 'plinth', THREE.MeshStandardMaterial>
}

function spot(id: SpotId, parent: THREE.Object3D, spots: Map<SpotId, THREE.Object3D>) {
  const g = new THREE.Group()
  g.userData.spot = id
  g.name = id
  parent.add(g)
  spots.set(id, g)
  return g
}

/** A small canvas texture with a few words, for notes and book spines. */
function label(text: string, bg: string, fg: string, w = 256, h = 256, size = 44, lines?: string[]) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')!
  x.fillStyle = bg
  x.fillRect(0, 0, w, h)
  x.fillStyle = fg
  x.font = `600 ${size}px ui-sans-serif, system-ui, sans-serif`
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  const ls = lines ?? [text]
  ls.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (ls.length - 1) / 2) * size * 1.15))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Oak boards, drawn once: rows of planks with staggered joints and a little grain. */
function planks() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const x = c.getContext('2d')!
  const tones = ['#d9b98f', '#d2b085', '#dfc29b', '#cca97c', '#d6b68b']
  const rows = 14
  const h = 1024 / rows
  for (let i = 0; i < rows; i++) {
    let px = -((i * 211) % 380)
    for (let j = 0; px < 1024; j++) {
      const w = 380
      x.fillStyle = tones[(i * 3 + j * 2) % tones.length]
      x.fillRect(px, i * h, w, h)
      x.strokeStyle = 'rgb(120 84 48 / 0.1)'
      for (let g = 1; g < 5; g++) {
        x.beginPath()
        x.moveTo(px, i * h + (g * h) / 5)
        x.bezierCurveTo(px + 120, i * h + (g * h) / 5 + 5, px + 250, i * h + (g * h) / 5 - 5, px + w, i * h + (g * h) / 5)
        x.stroke()
      }
      x.fillStyle = 'rgb(96 64 34 / 0.45)'
      x.fillRect(px, i * h, 2, h)
      px += w
    }
    x.fillStyle = 'rgb(96 64 34 / 0.45)'
    x.fillRect(0, i * h, 1024, 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** One leaf: pointed at both ends, folded along the rib and drooping at the tip. Grows along +y. */
function leaf(w: number, l: number, droop: number) {
  const g = new THREE.PlaneGeometry(w, l, 4, 8)
  g.translate(0, l / 2, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / l
    const px = p.getX(i) * Math.pow(Math.sin(Math.PI * Math.min(0.98, t * 0.92 + 0.06)), 0.8)
    p.setXYZ(i, px, p.getY(i) - droop * t * t * 0.4, droop * t * t - Math.abs(px) * 0.35)
  }
  g.computeVertexNormals()
  return g
}

/** An arch: straight sides, half-round top. (cx, base) is the middle of its foot. */
function arch(cx: number, base: number, w: number, h: number) {
  const p = new THREE.Path()
  const rad = w / 2
  p.moveTo(cx - rad, base)
  p.lineTo(cx + rad, base)
  p.lineTo(cx + rad, base + h - rad)
  p.absarc(cx, base + h - rad, rad, 0, Math.PI, false)
  p.lineTo(cx - rad, base)
  return p
}

export function buildRoom(): Room {
  const scene = new THREE.Scene()
  const spots = new Map<SpotId, THREE.Object3D>()

  /* plinth, floor, walls */
  const plinth = box(4.0, 0.34, 4.0, mat(C.plinth, { roughness: 0.6 }), 0.05)
  plinth.position.y = -0.17
  scene.add(plinth)
  const floor = box(3.8, 0.04, 3.8, mat(0xffffff, { roughness: 0.7, map: planks() }))
  floor.position.y = 0.02
  scene.add(floor)
  // the rug: mint, with a cream band
  ;[
    [1.02, C.mint, 0.045],
    [0.88, 0xfbf6ea, 0.049],
    [0.8, C.mint, 0.053],
  ].forEach(([rad, color, y]) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.012, 64), mat(color, { roughness: 1 }))
    ring.position.set(0.12, y, 0.3)
    ring.receiveShadow = true
    scene.add(ring)
  })
  const back = box(3.84, 3.0, 0.14, mat(C.wall), 0.03)
  back.position.set(0, 1.52, -1.83)
  scene.add(back)
  const left = box(0.14, 3.0, 3.84, mat(C.wallSide), 0.03)
  left.position.set(-1.83, 1.52, 0)
  scene.add(left)
  // slatted wainscot along the green wall
  const slatM = mat(C.slat, { roughness: 0.75 })
  const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.92, 0.05), slatM, 40)
  for (let i = 0; i < 40; i++) slats.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-1.745, 0.5, -1.7 + i * 0.0895))
  slats.castShadow = slats.receiveShadow = true
  scene.add(slats)
  const rail = box(0.07, 0.04, 3.58, slatM)
  rail.position.set(-1.735, 0.98, 0.03)
  scene.add(rail)
  const skirtB = box(3.6, 0.1, 0.03, mat(0xffffff))
  skirtB.position.set(0.08, 0.09, -1.75)
  scene.add(skirtB)

  /* string lights, sagging along the top of the green wall and round the corner */
  const fairy = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: new THREE.Color(0xffd08a), emissiveIntensity: 0.4 })
  const wirePts: THREE.Vector3[] = []
  for (let i = 0; i <= 48; i++) {
    const u = i / 48
    const sag = Math.abs(Math.sin(u * Math.PI * 4)) * 0.13
    const along = u * 4.7
    wirePts.push(along < 3.5 ? new THREE.Vector3(-1.72, 2.92 - sag, 1.78 - along) : new THREE.Vector3(-1.72 + (along - 3.5), 2.92 - sag, -1.72))
  }
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 96, 0.006, 5), mat(C.ink)))
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 10, 8), fairy, 24)
  for (let i = 0; i < 24; i++) {
    const p = wirePts[1 + i * 2]
    bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y - 0.035, p.z))
  }
  scene.add(bulbs)

  /* the </> mark in neon */
  const neonMat = new THREE.MeshStandardMaterial({ color: C.mint, emissive: new THREE.Color(C.mintDeep), emissiveIntensity: 1 })
  const sign = new THREE.Group()
  sign.position.set(-1.7, 2.3, 0.68)
  sign.rotation.y = Math.PI / 2
  scene.add(sign)
  ;[
    [[-0.2, 0.17], [-0.38, 0], [-0.2, -0.17]],
    [[0.07, 0.22], [-0.07, -0.22]],
    [[0.2, 0.17], [0.38, 0], [0.2, -0.17]],
  ].forEach((pts) => {
    const path = new THREE.CurvePath<THREE.Vector3>()
    for (let i = 1; i < pts.length; i++)
      path.add(new THREE.LineCurve3(new THREE.Vector3(pts[i - 1][0], pts[i - 1][1], 0), new THREE.Vector3(pts[i][0], pts[i][1], 0)))
    sign.add(new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.022, 8), neonMat))
    for (const [px, py] of pts) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), neonMat)
      cap.position.set(px, py, 0)
      sign.add(cap)
    }
  })
  const neonLight = new THREE.PointLight(C.mint, 0, 2.6, 1.5)
  neonLight.position.set(-1.35, 2.3, 0.68)
  scene.add(neonLight)

  /* the window: a Lebanese triple arcade over the city, the mountain and the sea */
  const win = spot('window', scene, spots)
  win.position.set(0.72, 1.98, -1.755)
  const face2 = new THREE.Shape()
  face2.moveTo(-0.98, -0.78)
  face2.lineTo(0.98, -0.78)
  face2.lineTo(0.98, 0.84)
  face2.lineTo(-0.98, 0.84)
  face2.holes.push(arch(-0.62, -0.7, 0.54, 1.22), arch(0, -0.7, 0.58, 1.42), arch(0.62, -0.7, 0.54, 1.22))
  const stoneM = mat(0xf0e2c8, { roughness: 0.9 })
  const arcade = new THREE.Mesh(new THREE.ExtrudeGeometry(face2, { depth: 0.09, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 20 }), stoneM)
  arcade.castShadow = arcade.receiveShadow = true
  win.add(arcade)
  for (const x of [-0.32, 0.32]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.94, 16), stoneM)
    col.position.set(x, -0.21, 0.13)
    col.castShadow = true
    win.add(col)
    for (const [y, w] of [
      [0.28, 0.1],
      [-0.68, 0.1],
    ]) {
      const block = box(w, 0.05, 0.09, stoneM, 0.008)
      block.position.set(x, y, 0.13)
      win.add(block)
    }
  }
  const sky = new THREE.MeshBasicMaterial({ color: 0xbfe3f5 })
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.56), sky)
  skyPlane.position.z = 0.006
  win.add(skyPlane)
  const orb = new THREE.Mesh(new THREE.CircleGeometry(0.085, 32) as THREE.BufferGeometry, new THREE.MeshBasicMaterial({ color: 0xfff2c4 }))
  orb.position.z = 0.01
  win.add(orb)
  const hills = new THREE.MeshBasicMaterial({ color: 0xa9c4c6 })
  const ridge = new THREE.Shape()
  ridge.moveTo(-0.95, -0.4)
  ridge.lineTo(-0.95, -0.12)
  ridge.bezierCurveTo(-0.6, 0.08, -0.4, -0.02, -0.15, 0.1)
  ridge.bezierCurveTo(0.1, 0.24, 0.3, 0.06, 0.55, 0.14)
  ridge.bezierCurveTo(0.75, 0.18, 0.85, 0.04, 0.95, 0.0)
  ridge.lineTo(0.95, -0.4)
  const ridgeMesh = new THREE.Mesh(new THREE.ShapeGeometry(ridge), hills)
  ridgeMesh.position.z = 0.014
  win.add(ridgeMesh)
  const puff = new THREE.Shape()
  puff.moveTo(-0.15, 0)
  puff.bezierCurveTo(-0.2, 0.06, -0.1, 0.09, -0.07, 0.06)
  puff.bezierCurveTo(-0.05, 0.13, 0.06, 0.12, 0.06, 0.06)
  puff.bezierCurveTo(0.12, 0.09, 0.19, 0.05, 0.14, 0)
  puff.closePath()
  const puffG = new THREE.ShapeGeometry(puff)
  const clouds: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const cl = new THREE.Mesh(puffG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }))
    cl.scale.setScalar(0.9 + i * 0.2)
    cl.position.set(-0.5 + i * 0.45, 0.42 - i * 0.12, 0.018)
    cl.userData.speed = 0.02 + i * 0.008
    win.add(cl)
    clouds.push(cl)
  }
  const skyline = new THREE.MeshBasicMaterial({ color: 0x9fb3bf })
  const cityLights = new THREE.MeshBasicMaterial({ color: 0xffd98f, transparent: true, opacity: 0 })
  ;[0.2, 0.34, 0.24, 0.46, 0.28, 0.18, 0.38, 0.22, 0.52, 0.27, 0.16, 0.31, 0.22, 0.4].forEach((h, i) => {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.12, h), skyline)
    b.position.set(-0.87 + i * 0.134, -0.44 + h / 2, 0.024)
    win.add(b)
    for (let k = 0; k < Math.floor(h / 0.09); k++) {
      const lit = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.028), cityLights)
      lit.position.set(b.position.x + ((i + k) % 2 ? 0.026 : -0.026), -0.37 + k * 0.085, 0.027)
      win.add(lit)
    }
  })
  const sea = new THREE.MeshBasicMaterial({ color: 0x5d9bb0 })
  const seaPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.36), sea)
  seaPlane.position.set(0, -0.6, 0.03)
  win.add(seaPlane)
  const sill = box(2.1, 0.06, 0.24, stoneM, 0.015)
  sill.position.set(0, -0.8, 0.1)
  win.add(sill)

  /* bookshelf on the left wall: the stack, on the spines */
  const shelfG = spot('books', scene, spots)
  const shelf = box(0.3, 0.05, 1.4, mat(C.wood, { roughness: 0.6 }), 0.012)
  shelf.position.set(-1.62, 2.14, -0.8)
  shelfG.add(shelf)
  const titles = ['WordPress', 'WooCommerce', 'React', 'ERPNext', 'Linux', 'Docker', 'Proxmox']
  const bookColors = ['#2e2e2e', '#bdbdbd', '#a1ffcb', '#8a8a8a', '#232323', '#f6f6f6', '#5fe3a1']
  const books: THREE.Mesh[] = []
  let z = -1.33
  titles.forEach((title, i) => {
    const h = 0.24 + ((i * 37) % 9) / 70
    const w = 0.065 + ((i * 13) % 3) / 90
    const bg = bookColors[i]
    const dark = ['#2e2e2e', '#232323', '#8a8a8a'].includes(bg)
    // the spine (+x face, into the room) carries the title; the other faces share one material
    const spine = label('', bg, dark ? '#f2f2f2' : '#232323', 320, 64, 30, [title])
    const cover = mat(parseInt(bg.slice(1), 16))
    const mats = [new THREE.MeshStandardMaterial({ map: spine, roughness: 0.8 }), cover, cover, cover, cover, cover]
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, h, w), mats)
    b.castShadow = true
    b.position.set(-1.68, 2.17 + h / 2, z + w / 2)
    b.userData.home = b.position.x
    z += w + 0.012
    shelfG.add(b)
    books.push(b)
  })
  // a pot of trailing ivy at the end of the shelf
  const ivyPot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.14, 20), mat(0xfbf6ea))
  ivyPot.position.set(-1.62, 2.235, -0.28)
  ivyPot.castShadow = true
  shelfG.add(ivyPot)
  const ivyG = leaf(0.07, 0.09, 0.03)
  const ivyM = mat(0x58b889, { side: THREE.DoubleSide })
  const ivy = new THREE.InstancedMesh(ivyG, ivyM, 42)
  const o = new THREE.Object3D()
  for (let i = 0; i < 42; i++) {
    const strand = i % 3
    const d = Math.floor(i / 3) / 13
    o.position.set(-1.5 + strand * 0.015, 2.31 - Math.max(0, d - 0.15) * (0.5 + strand * 0.14), -0.38 + strand * 0.1 + Math.sin(d * 7 + strand) * 0.03)
    o.rotation.set(Math.PI + Math.sin(i * 2.1) * 0.7, Math.PI / 2 + Math.sin(i * 1.7) * 0.8, Math.sin(i * 3.3) * 0.7)
    o.updateMatrix()
    ivy.setMatrixAt(i, o.matrix)
  }
  ivy.castShadow = true
  shelfG.add(ivy)
  // rotate the spine text so it reads bottom-to-top
  books.forEach((b) => {
    const m = (b.material as THREE.MeshStandardMaterial[])[0]
    if (m.map) {
      m.map.center.set(0.5, 0.5)
      m.map.rotation = Math.PI / 2
    }
  })

  /* the cedar print */
  const printG = spot('print', scene, spots)
  printG.position.set(-1.74, 1.52, 0.68)
  printG.add(box(0.04, 0.68, 0.52, mat(C.wood, { roughness: 0.6 }), 0.008))
  const art = document.createElement('canvas')
  art.width = 380
  art.height = 520
  const ax = art.getContext('2d')!
  ax.fillStyle = '#fbf6ea'
  ax.fillRect(0, 0, 380, 520)
  ax.fillStyle = '#e8875b'
  ax.beginPath()
  ax.arc(262, 130, 46, 0, Math.PI * 2)
  ax.fill()
  ax.fillStyle = '#5a3f2b'
  ax.fillRect(180, 300, 20, 130)
  ax.fillStyle = '#1f5a43'
  // flat, layered boughs: what makes a cedar read as a cedar
  ;[[96, 150], [150, 196], [196, 246], [232, 298], [250, 352]].forEach(([w, y]) => {
    ax.beginPath()
    ax.moveTo(190 - w / 1.6, y + 16)
    ax.quadraticCurveTo(190 - w / 3, y - 26, 190, y - 34)
    ax.quadraticCurveTo(190 + w / 3, y - 26, 190 + w / 1.6, y + 16)
    ax.quadraticCurveTo(190, y - 2, 190 - w / 1.6, y + 16)
    ax.fill()
  })
  ax.fillRect(70, 430, 240, 6)
  const artT = new THREE.CanvasTexture(art)
  artT.colorSpace = THREE.SRGBColorSpace
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.6), new THREE.MeshStandardMaterial({ map: artT, roughness: 0.9 }))
  paper.rotation.y = Math.PI / 2
  paper.position.x = 0.026
  printG.add(paper)

  /* the clock: hours, minutes and a ticking second hand, all on Beirut time */
  const clockG = spot('clock', scene, spots)
  clockG.position.set(-0.98, 2.2, -1.75)
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 40), mat(0xfafafa))
  face.rotation.x = Math.PI / 2
  clockG.add(face)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 10, 40), mat(C.ink))
  rim.position.z = 0.01
  clockG.add(rim)
  for (let i = 0; i < 12; i++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.012, i % 3 === 0 ? 0.05 : 0.03, 0.01), mat(C.ink))
    const a = (i / 12) * Math.PI * 2
    tick.position.set(Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0.025)
    tick.rotation.z = -a
    clockG.add(tick)
  }
  const hand = (w: number, l: number, color: number, zz: number) => {
    const g = new THREE.Group()
    g.position.z = zz
    const m = box(w, l, 0.008, mat(color))
    m.position.y = l / 2 - 0.02
    m.castShadow = false
    g.add(m)
    clockG.add(g)
    return g
  }
  const clock = { hour: hand(0.022, 0.14, C.ink, 0.03), minute: hand(0.014, 0.2, C.ink, 0.036), second: hand(0.006, 0.21, C.mintDeep, 0.042) }
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 12), mat(C.mintDeep))
  pin.rotation.x = Math.PI / 2
  pin.position.z = 0.048
  clockG.add(pin)

  /* pinboard: notes for the three projects */
  const boardG = spot('board', scene, spots)
  boardG.position.set(-1.745, 1.5, -0.62)
  boardG.add(box(0.04, 0.76, 1.06, mat(C.wood, { roughness: 0.6 }), 0.008))
  const cork = box(0.02, 0.68, 0.98, mat(0xf2e3c9, { roughness: 1 }))
  cork.position.x = 0.014
  boardG.add(cork)
  const notes: [string[], string, string][] = [
    [['HÚM'], '#a1ffcb', '#232323'],
    [['URY', 'POS'], '#ffffff', '#232323'],
    [['Mobi', 'Touch'], '#a1ffcb', '#232323'],
    [['ERP', 'Next'], '#e2e2e2', '#232323'],
    [['open', 'for work'], '#232323', '#a1ffcb'],
    [['Linux'], '#a1ffcb', '#232323'],
  ]
  notes.forEach(([lines, bg, fg], i) => {
    const tex = label('', bg, fg, 256, 256, 58, lines)
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }))
    n.rotation.y = Math.PI / 2
    n.rotation.z = (((i * 17) % 7) / 40 - 0.07) * 1.5
    n.position.set(0.026, 0.18 - Math.floor(i / 3) * 0.28, -0.3 + (i % 3) * 0.3)
    boardG.add(n)
    const tack = sphere(0.012, mat(0xe8875b))
    tack.position.set(0.034, n.position.y + 0.06, n.position.z)
    boardG.add(tack)
  })

  /* beanbag, and the cat that owns it */
  const beanbag = spot('beanbag', scene, spots) as THREE.Group
  beanbag.position.set(-1.12, 0.04, 1.02)
  const beanProfile = [[0, 0], [0.34, 0.01], [0.47, 0.1], [0.48, 0.22], [0.4, 0.36], [0.27, 0.43], [0.12, 0.42], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y))
  const bean = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(beanProfile).getPoints(24), 36), mat(0xe8875b, { roughness: 1 }))
  bean.castShadow = bean.receiveShadow = true
  beanbag.add(bean)
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.482, 0.008, 6, 48), mat(0xc96c42))
  seam.rotation.x = Math.PI / 2
  seam.position.y = 0.17
  beanbag.add(seam)
  const fur = mat(0x34302e, { roughness: 1 })
  const bib = mat(0xfbf6ea, { roughness: 1 })
  const catG = new THREE.Group()
  catG.position.set(0, 0.42, 0)
  catG.rotation.y = 0.75
  beanbag.add(catG)
  const catBody = sphere(0.19, fur, 1.15, 0.62, 0.9)
  catBody.position.y = 0.08
  catG.add(catBody)
  const catHead = new THREE.Group()
  catHead.position.set(0.12, 0.16, 0.13)
  catG.add(catHead)
  catHead.add(sphere(0.088, fur, 1.08, 0.92, 0.95))
  const muzzle = sphere(0.036, bib, 1.25, 0.8, 0.8)
  muzzle.position.set(0, -0.026, 0.07)
  catHead.add(muzzle)
  const catNose = sphere(0.009, mat(0xe8a08c))
  catNose.position.set(0, -0.012, 0.1)
  catHead.add(catNose)
  const eyes: THREE.Mesh[] = []
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.066, 4), fur)
    ear.position.set(side * 0.054, 0.087, 0)
    ear.rotation.z = side * -0.25
    ear.castShadow = true
    catHead.add(ear)
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 10), new THREE.MeshStandardMaterial({ color: C.mint, emissive: new THREE.Color(C.mintDeep), emissiveIntensity: 0.5 }))
    eye.position.set(side * 0.036, 0.016, 0.073)
    eye.scale.y = 0.12
    catHead.add(eye)
    eyes.push(eye)
    const paw = sphere(0.032, bib, 1, 0.7, 1.4)
    paw.position.set(0.12 + side * 0.045, 0.03, 0.21)
    catG.add(paw)
  }
  const tail = new THREE.Group()
  tail.position.set(-0.17, 0.06, 0.03)
  catG.add(tail)
  const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.1, 0, 0.09), new THREE.Vector3(-0.06, 0.01, 0.2), new THREE.Vector3(0.05, 0.02, 0.23)])
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 0.024, 8), fur)
  tailMesh.castShadow = true
  tail.add(tailMesh)
  const cat = { body: catBody, head: catHead, tail, eyes }

  /* tall plant in the back-left corner */
  const tallPlant = new THREE.Group()
  tallPlant.position.set(-1.4, 0.04, -1.4)
  scene.add(tallPlant)
  const tallPot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 28), mat(0xfbf6ea))
  tallPot.position.y = 0.18
  tallPot.castShadow = true
  tallPlant.add(tallPot)
  for (let i = 0; i < 15; i++) {
    const ring = Math.floor(i / 5)
    const blade = new THREE.Mesh(leaf(0.24 - ring * 0.03, 0.62 + ring * 0.2, 0.42 - ring * 0.12), mat([0x2f7d5a, 0x3f9a6e, 0x55b384][i % 3], { side: THREE.DoubleSide, roughness: 0.6 }))
    blade.position.y = 0.34
    blade.rotation.order = 'YXZ'
    blade.rotation.y = i * 2.4
    blade.rotation.x = 0.75 - ring * 0.27
    blade.castShadow = true
    tallPlant.add(blade)
  }

  /* desk */
  const desk = new THREE.Group()
  desk.position.set(0.05, 0, -1.08)
  scene.add(desk)
  const top = box(2.1, 0.06, 0.9, mat(C.wood, { roughness: 0.55 }), 0.025)
  top.position.y = 0.92
  desk.add(top)
  for (const [x, zz] of [
    [-1, -0.38],
    [1, -0.38],
    [-1, 0.38],
    [1, 0.38],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.02, 0.88, 14), mat(C.wood, { roughness: 0.55 }))
    leg.castShadow = true
    leg.rotation.z = x * 0.06
    leg.position.set(x * 0.97, 0.46, zz)
    desk.add(leg)
  }
  // drawers, and a felt mat under the keyboard
  const drawers = box(0.44, 0.5, 0.62, mat(0xfbf6ea), 0.02)
  drawers.position.set(-0.7, 0.63, -0.06)
  desk.add(drawers)
  for (const y of [0.76, 0.6, 0.45]) {
    const pull = box(0.14, 0.018, 0.02, mat(C.wood))
    pull.position.set(-0.7, y, 0.27)
    desk.add(pull)
  }
  const felt = box(1.02, 0.008, 0.36, mat(C.slat, { roughness: 1 }))
  felt.position.set(0.13, 0.952, 0.14)
  desk.add(felt)
  // a brass rakweh, for the coffee
  const brass = mat(0xc9964a, { metalness: 0.55, roughness: 0.32 })
  const rakweh = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.055, 0], [0.06, 0.03], [0.036, 0.08], [0.05, 0.12], [0.044, 0.12], [0.03, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 24), brass)
  rakweh.position.set(-0.86, 0.95, 0.26)
  rakweh.castShadow = true
  desk.add(rakweh)
  const grip = capsule(0.009, 0.15, brass)
  grip.rotation.z = 1.15
  grip.position.set(-0.95, 1.09, 0.26)
  desk.add(grip)
  // cable tray under the desk
  const tray = box(1.2, 0.05, 0.12, mat(C.ink))
  tray.position.set(0, 0.82, -0.32)
  desk.add(tray)

  /* the main monitor (opens the terminal) */
  const monitorG = spot('monitor', desk, spots)
  const stand = box(0.08, 0.32, 0.06, mat(C.ink))
  stand.position.set(0, 1.11, -0.2)
  monitorG.add(stand)
  const foot = box(0.34, 0.025, 0.22, mat(C.ink))
  foot.position.set(0, 0.96, -0.18)
  monitorG.add(foot)
  const bezel = box(1.08, 0.66, 0.05, mat(0x1a1a1a, { roughness: 0.4 }), 0.015)
  bezel.position.set(0, 1.42, -0.2)
  monitorG.add(bezel)
  const terminal = new TerminalScreen()
  const screenMat = new THREE.MeshStandardMaterial({
    map: terminal.texture,
    emissiveMap: terminal.texture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.9,
    roughness: 0.35,
  })
  const monitorPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.585), screenMat)
  monitorPanel.position.set(0, 1.42, -0.172)
  monitorG.add(monitorPanel)

  /* second, vertical screen: the server's load (opens the server card) */
  const serverG = spot('server', scene, spots)
  const vert = new THREE.Group()
  vert.position.set(0.82, 0, -1.22)
  vert.rotation.y = -0.42
  serverG.add(vert)
  const vStand = box(0.06, 0.3, 0.05, mat(C.ink))
  vStand.position.set(0, 1.1, 0)
  vert.add(vStand)
  const vFoot = box(0.26, 0.02, 0.18, mat(C.ink))
  vFoot.position.set(0, 0.96, 0.01)
  vert.add(vFoot)
  const vBezel = box(0.36, 0.6, 0.04, mat(0x1a1a1a, { roughness: 0.4 }), 0.012)
  vBezel.position.set(0, 1.42, 0)
  vert.add(vBezel)
  const graph = new GraphScreen()
  const vScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.54),
    new THREE.MeshStandardMaterial({ map: graph.texture, emissiveMap: graph.texture, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.85 }),
  )
  vScreen.position.set(0, 1.42, 0.022)
  vert.add(vScreen)

  /* keyboard, mouse */
  const kb = box(0.62, 0.025, 0.2, mat(0x2a2a2a), 0.008)
  kb.position.set(0, 0.965, 0.12)
  desk.add(kb)
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.036, 0.012, 0.034), mat(0xe9e9e9, { roughness: 0.6 }), 56)
  const m4 = new THREE.Matrix4()
  let k = 0
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 14; c++) {
      m4.makeTranslation(-0.27 + c * 0.0415, 0.983, 0.055 + r * 0.043)
      keys.setMatrixAt(k++, m4)
    }
  desk.add(keys)
  const pad = box(0.26, 0.006, 0.22, mat(C.mint, { roughness: 1 }))
  pad.position.set(0.48, 0.96, 0.14)
  desk.add(pad)
  const mouse = sphere(0.045, mat(0xe9e9e9), 0.75, 0.4, 1.1)
  mouse.position.set(0.48, 0.965, 0.14)
  mouse.userData.home = mouse.position.clone()
  desk.add(mouse)

  /* the mug (a toy: he takes a sip) */
  const mugSpot = spot('mug', desk, spots)
  const mug = new THREE.Group()
  mug.position.set(-0.62, 1.01, 0.12)
  mugSpot.add(mug)
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.12, 24), mat(C.mint))
  cup.castShadow = true
  mug.add(cup)
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.048, 20), mat(0x3b2416))
  coffee.rotation.x = -Math.PI / 2
  coffee.position.y = 0.05
  mug.add(coffee)
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 16), mat(C.mint))
  handle.position.x = -0.06
  handle.rotation.y = Math.PI / 2
  mug.add(handle)
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })
  const steam: THREE.Mesh[] = []
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), steamMat.clone())
    s.userData.phase = i / 4
    mug.add(s)
    steam.push(s)
  }

  /* the phone (opens the contact card); buzzes now and then */
  const phoneSpot = spot('phone', desk, spots)
  const phone = new THREE.Group()
  phone.position.set(-0.42, 0.955, 0.26)
  phone.rotation.y = 0.35
  phoneSpot.add(phone)
  phone.add(box(0.09, 0.012, 0.18, mat(0x1a1a1a, { roughness: 0.3 }), 0.005))
  const phoneScreen = new PhoneScreen()
  const pScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 0.165),
    new THREE.MeshStandardMaterial({ map: phoneScreen.texture, emissiveMap: phoneScreen.texture, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1 }),
  )
  pScreen.rotation.x = -Math.PI / 2
  pScreen.position.y = 0.007
  phone.add(pScreen)

  /* desk lamp (a toy: switches on and off) */
  const lampG = spot('lamp', desk, spots)
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 24), mat(C.ink))
  lampBase.position.set(-0.85, 0.965, -0.25)
  lampG.add(lampBase)
  const arm1 = capsule(0.014, 0.42, mat(C.ink))
  arm1.position.set(-0.85, 1.19, -0.27)
  arm1.rotation.x = -0.25
  lampG.add(arm1)
  const arm2 = capsule(0.014, 0.34, mat(C.ink))
  arm2.position.set(-0.78, 1.43, -0.18)
  arm2.rotation.z = -1.1
  arm2.rotation.x = 0.3
  lampG.add(arm2)
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 20, 1, true), mat(C.ink, { side: THREE.DoubleSide }))
  shade.position.set(-0.64, 1.45, -0.12)
  shade.rotation.z = 0.5
  lampG.add(shade)
  const lampBulb = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: new THREE.Color(0xffe2a8), emissiveIntensity: 0 })
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), lampBulb)
  bulb.position.set(-0.62, 1.41, -0.11)
  lampG.add(bulb)
  const lamp = new THREE.PointLight(0xffd9a0, 0, 3.2, 1.6)
  lamp.position.set(-0.6, 1.35, -0.05)
  desk.add(lamp)

  /* small plant on the desk (a toy: it wiggles) */
  const plantSpot = spot('plant', desk, spots)
  const plant = new THREE.Group()
  plant.position.set(0.95, 0.95, 0.22)
  plantSpot.add(plant)
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.056, 0.12, 20), mat(0xe8875b))
  pot.position.y = 0.06
  pot.castShadow = true
  plant.add(pot)
  for (let i = 0; i < 9; i++) {
    const blade = new THREE.Mesh(leaf(0.07, 0.24 + (i % 3) * 0.04, 0.08), mat(i % 2 ? 0x3f9a6e : 0x58b889, { side: THREE.DoubleSide }))
    blade.position.y = 0.11
    blade.rotation.order = 'YXZ'
    blade.rotation.y = i * 2.4
    blade.rotation.x = 0.2 + (i % 3) * 0.22
    blade.castShadow = true
    plant.add(blade)
  }

  /* the rack beside the desk (part of the server spot): open frame, lit units, patch leads */
  const rackM = mat(0x232725, { roughness: 0.45 })
  const RX = 1.46
  const RZ = -1.2
  for (const dx of [-0.21, 0.21])
    for (const dz of [-0.25, 0.25]) {
      const post = box(0.035, 1.0, 0.035, rackM)
      post.position.set(RX + dx, 0.54, RZ + dz)
      serverG.add(post)
    }
  for (const y of [0.07, 1.03]) {
    const slab = box(0.48, 0.035, 0.56, rackM, 0.01)
    slab.position.set(RX, y, RZ)
    serverG.add(slab)
  }
  const leds: THREE.Mesh[] = []
  for (let i = 0; i < 6; i++) {
    const y = 0.92 - i * 0.145
    const unit = box(0.37, 0.115, 0.48, mat(i % 2 ? 0x3a403d : 0x2c312f, { roughness: 0.5 }), 0.008)
    unit.position.set(RX, y, RZ + 0.01)
    serverG.add(unit)
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(i % 2 ? 0.2 : 0.09, 0.016, 0.01),
      new THREE.MeshStandardMaterial({ color: C.mint, emissive: new THREE.Color(C.mintDeep), emissiveIntensity: 1.2 }),
    )
    led.position.set(RX - 0.05, y + 0.02, RZ + 0.262)
    led.userData.rate = 2 + ((i * 7) % 5)
    led.userData.phase = i * 1.3
    serverG.add(led)
    leds.push(led)
    if (i < 5) {
      const lead = new THREE.CatmullRomCurve3([new THREE.Vector3(RX + 0.12, y - 0.02, RZ + 0.25), new THREE.Vector3(RX + 0.16, y - 0.07, RZ + 0.33), new THREE.Vector3(RX + 0.12, y - 0.16, RZ + 0.25)])
      serverG.add(new THREE.Mesh(new THREE.TubeGeometry(lead, 12, 0.008, 6), mat(i % 2 ? 0xe8875b : C.mint)))
    }
  }

  /* chair and the developer (Charbel) */
  const seat = new THREE.Group()
  seat.position.set(0.05, 0, -0.08)
  scene.add(seat)
  const chairM = mat(C.ink, { roughness: 0.6 })
  const cushion = box(0.56, 0.08, 0.52, chairM, 0.03)
  cushion.position.y = 0.5
  seat.add(cushion)
  const backrest = box(0.5, 0.42, 0.06, chairM, 0.03)
  backrest.position.set(0, 0.84, 0.3)
  backrest.rotation.x = -0.1
  seat.add(backrest)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 12), mat(0x9a9a9a, { metalness: 0.5, roughness: 0.3 }))
  pole.position.y = 0.28
  seat.add(pole)
  for (let i = 0; i < 5; i++) {
    const legM = box(0.32, 0.03, 0.05, chairM)
    const a = (i / 5) * Math.PI * 2
    legM.position.set(Math.cos(a) * 0.16, 0.08, Math.sin(a) * 0.16)
    legM.rotation.y = -a
    seat.add(legM)
    const wheel = sphere(0.03, chairM)
    wheel.position.set(Math.cos(a) * 0.3, 0.04, -Math.sin(a) * 0.3)
    seat.add(wheel)
  }
  const charbel = spot('charbel', seat, spots)
  const rig = buildCharacter()
  rig.root.position.set(0, 0, -0.02)
  charbel.add(rig.root)

  /* light */
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d8d8, 1.4)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xffffff, 2.2)
  sun.position.set(3.5, 6, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.02
  scene.add(sun)
  const torch = new THREE.PointLight(0xd8ffe9, 0, 2.4, 1.3)
  scene.add(torch)

  return {
    scene,
    spots,
    terminal,
    monitorPanel,
    graph,
    phoneScreen,
    phone,
    screenMat,
    rig,
    seat,
    mug,
    mouse,
    leds,
    steam,
    clouds,
    orb,
    cityLights,
    sea,
    hills,
    neon: { mat: neonMat, light: neonLight },
    fairy,
    cat,
    torch,
    shell: [back, left, floor],
    lamp,
    lampBulb,
    sun,
    hemi,
    sky,
    skyline,
    plant,
    tallPlant,
    beanbag,
    books,
    clock,
    surfaces: {
      wall: back.material as THREE.MeshStandardMaterial,
      side: left.material as THREE.MeshStandardMaterial,
      slat: slatM,
      floor: floor.material as THREE.MeshStandardMaterial,
      plinth: plinth.material as THREE.MeshStandardMaterial,
    },
  }
}
