import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/** Hinged laptop and phone with independent live screen anchors. */
export function buildDevices() {
  const root = new THREE.Group()
  const metal = new THREE.MeshPhongMaterial({ color: '#a7adb7', specular: '#646972', shininess: 30 })
  const edge = new THREE.MeshPhongMaterial({ color: '#cdd2db', specular: '#eceef2', shininess: 60 })
  const dark = new THREE.MeshBasicMaterial({ color: '#090a0d' })
  const keyMaterial = new THREE.MeshPhongMaterial({ color: '#1e2025', specular: '#131518', shininess: 8 })
  function box(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    r: number,
    material: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, r), material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  // RoundedBox clamps every radius to half the thickness, making thin phones
  // almost square. Extrude a rounded outline instead, then bevel only its edge.
  function slab(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    r: number,
    material: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const s = new THREE.Shape(),
      l = -w / 2,
      b = -h / 2
    s.moveTo(l + r, b)
    s.lineTo(l + w - r, b)
    s.quadraticCurveTo(l + w, b, l + w, b + r)
    s.lineTo(l + w, b + h - r)
    s.quadraticCurveTo(l + w, b + h, l + w - r, b + h)
    s.lineTo(l + r, b + h)
    s.quadraticCurveTo(l, b + h, l, b + h - r)
    s.lineTo(l, b + r)
    s.quadraticCurveTo(l, b, l + r, b)
    const bevel = Math.min(0.006, d / 4)
    const geometry = new THREE.ExtrudeGeometry(s, {
      depth: d - 2 * bevel,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 10,
    })
    geometry.translate(0, 0, -d / 2 + bevel)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const laptop = new THREE.Group()
  root.add(laptop)
  slab(laptop, 5.4, 3.6, 0.095, 0.13, metal, 0, 0.0225).rotation.x = Math.PI / 2
  slab(laptop, 5.34, 3.53, 0.018, 0.12, edge, 0, 0.073).rotation.x = Math.PI / 2
  box(laptop, 4.54, 0.014, 1.64, 0.09, dark, 0, 0.085, -0.62)

  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.292, 0.014, 0.225, 1, 0.005), keyMaterial, 78)
  const dummy = new THREE.Object3D()
  let index = 0
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 13; column++) {
      if (row === 5 && column >= 4 && column <= 8) continue
      dummy.position.set((column - 6) * 0.327, 0.101, -1.32 + row * 0.258)
      dummy.updateMatrix()
      keys.setMatrixAt(index++, dummy.matrix)
    }
  }
  keys.count = index
  laptop.add(keys)
  box(laptop, 1.54, 0.015, 0.216, 0.005, keyMaterial, 0, 0.101, -0.03)
  // Etched legends are a local texture laid over the physical keycaps.
  const legends = document.createElement('canvas')
  legends.width = 1024
  legends.height = 380
  const ctx = legends.getContext('2d')
  if (ctx) {
    const rows = [
      'esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12',
      '` 1 2 3 4 5 6 7 8 9 0 – =',
      '⇥ Q W E R T Y U I O P [ ]',
      "⌃ A S D F G H J K L ; ' ↵",
      '⇧ Z X C V B N M , . / ↑ ⇧',
      'fn ⌃ ⌥ ⌘ · · · · · ⌘ ← ↓ →',
    ]
    ctx.scale(0.5, 0.5)
    ctx.fillStyle = '#e2e4ea'
    ctx.font = '27px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    rows.forEach((row, y) =>
      row.split(' ').forEach((letter, x) => {
        if (letter !== '·') ctx.fillText(letter, 83 + x * 157, 58 + y * 126)
      }),
    )
    const texture = new THREE.CanvasTexture(legends)
    texture.colorSpace = THREE.SRGBColorSpace
    const labels = new THREE.Mesh(
      new THREE.PlaneGeometry(4.24, 1.55),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    )
    labels.rotation.x = -Math.PI / 2
    labels.position.set(0, 0.109, -0.67)
    laptop.add(labels)
  }
  box(laptop, 2.07, 0.009, 1.13, 0.055, dark, 0, 0.085, 0.94)
  box(laptop, 2.05, 0.012, 1.11, 0.055, metal, 0, 0.093, 0.94)
  // Speaker perforations, side ports, front cutout and a physical hinge.
  const speakerCanvas = document.createElement('canvas')
  speakerCanvas.width = 64
  speakerCanvas.height = 256
  const speakerCtx = speakerCanvas.getContext('2d')
  if (speakerCtx) {
    speakerCtx.fillStyle = '#15161b'
    for (let y = 4; y < 252; y += 7)
      for (let x = 4; x < 62; x += 7) {
        speakerCtx.beginPath()
        speakerCtx.arc(x, y, 1.1, 0, Math.PI * 2)
        speakerCtx.fill()
      }
    const texture = new THREE.CanvasTexture(speakerCanvas)
    for (const x of [-2.49, 2.49]) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 1.59),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
      )
      mesh.rotation.x = -Math.PI / 2
      mesh.position.set(x, 0.09, -0.65)
      laptop.add(mesh)
    }
  }
  for (const x of [-2.696, 2.696])
    for (const z of [-1.2, -0.77]) box(laptop, 0.012, 0.035, 0.18, 0.008, dark, x, 0, z)
  box(laptop, 0.72, 0.036, 0.025, 0.015, keyMaterial, 0, 0.055, 1.8)
  const hingeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.063, 4.85, 16), dark)
  hingeRod.rotation.z = Math.PI / 2
  hingeRod.position.set(0, 0.11, -1.69)
  laptop.add(hingeRod)
  const lid = new THREE.Group()
  lid.position.set(0, 0.153, -1.73)
  laptop.add(lid)
  slab(lid, 5.4, 3.57, 0.105, 0.13, metal, 0, 0.018, 1.76).rotation.x = Math.PI / 2
  slab(lid, 5.31, 3.47, 0.017, 0.11, edge, 0, -0.039, 1.76).rotation.x = Math.PI / 2
  slab(lid, 5.36, 3.52, 0.022, 0.115, dark, 0, -0.05, 1.76).rotation.x = Math.PI / 2
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(5.24, 3.275),
    new THREE.MeshBasicMaterial({ color: '#030406' }),
  )
  screen.rotation.x = Math.PI / 2
  screen.position.set(0, -0.066, 1.78)
  lid.add(screen)
  // Three extruded strokes echo the studio mark on the closed lid.
  for (let i = -1; i <= 1; i++) {
    const stroke = slab(lid, 0.053, i === 0 ? 0.37 : 0.23, 0.006, 0.015, dark, i * 0.102, 0.075, 1.78)
    stroke.rotation.x = -Math.PI / 2
    stroke.rotateZ(-0.32)
  }
  const desktopAnchor = new THREE.Object3D()
  desktopAnchor.position.copy(screen.position)
  desktopAnchor.position.y -= 0.004
  desktopAnchor.rotation.x = Math.PI / 2
  lid.add(desktopAnchor)
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.017, 12, 8),
    new THREE.MeshBasicMaterial({ color: '#22314a' }),
  )
  lens.position.set(0, -0.062, 3.47)
  lid.add(lens)

  const phone = new THREE.Group()
  root.add(phone)
  const phoneMetal = new THREE.MeshPhongMaterial({ color: '#acaeaf', specular: '#70767a', shininess: 36 })
  const polished = new THREE.MeshPhongMaterial({ color: '#e1e2e5', specular: '#f0f3f5', shininess: 60 })
  slab(phone, 1.29, 2.69, 0.16, 0.215, phoneMetal)
  slab(phone, 1.274, 2.674, 0.013, 0.21, polished, 0, 0, 0.078)
  slab(phone, 1.24, 2.636, 0.02, 0.195, dark, 0, 0, 0.092)
  // Fine antenna breaks separate the titanium band without outlining the display.
  for (const y of [-1.02, 1.02])
    for (const x of [-0.645, 0.645]) box(phone, 0.006, 0.016, 0.132, 0.002, dark, x, y, 0)
  box(phone, 0.025, 0.11, 0.049, 0.01, phoneMetal, -0.65, 0.83, 0.005)
  box(phone, 0.025, 0.27, 0.049, 0.01, phoneMetal, -0.65, 0.47, 0.005)
  box(phone, 0.025, 0.21, 0.049, 0.01, phoneMetal, -0.65, 0.13, 0.005)
  box(phone, 0.025, 0.38, 0.049, 0.01, phoneMetal, 0.65, 0.26, 0.005)
  const mobileAnchor = new THREE.Object3D()
  mobileAnchor.position.set(0, 0, 0.108)
  phone.add(mobileAnchor)
  phone.position.set(3.12, 1.31, 0.95)
  phone.rotation.set(-0.025, -0.17, -0.035)
  return { root, laptop, lid, phone, desktopAnchor, mobileAnchor }
}
