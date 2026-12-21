import * as THREE from 'three'
import { buildDevices } from './device-model'

export type DeviceScene = {
  open: () => void
  setReducedMotion: (reduced: boolean) => void
  dispose: () => void
}

type SceneOptions = {
  reduced: boolean
  desktop: HTMLDivElement
  mobile: HTMLDivElement
  onOpen: () => void
  onError: () => void
}

export function createDeviceScene(host: HTMLDivElement, options: SceneOptions): DeviceScene {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
  if (!context) throw new Error('WebGL 2 unavailable')
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.className = 'device-webgl'

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-3.7, 3.7, 2.15, -2.15, 0.1, 100)
  camera.position.set(0, 1.8, 12)
  scene.add(new THREE.HemisphereLight('#e5eaff', '#465368', 1.65))
  const key = new THREE.DirectionalLight('#ffffff', 2.2)
  key.position.set(-3, 7, 4)
  scene.add(key)
  const rim = new THREE.DirectionalLight('#aec7ff', 1.1)
  rim.position.set(5, 3, -4)
  scene.add(rim)
  const devices = buildDevices()
  scene.add(devices.root)
  host.append(renderer.domElement)

  let disposed = false
  let reduced = options.reduced
  let progress = reduced ? 1 : 0
  let target = progress
  let frame = 0
  let opened = false
  let visible = true
  let previousTime = 0
  let width = 0
  let height = 0
  const { desktop, mobile } = options
  function contextLost(event: Event) {
    event.preventDefault()
    options.onError()
  }
  renderer.domElement.addEventListener('webglcontextlost', contextLost)

  // Orthographic projection is affine. Map each real screen's origin and axes
  // directly to CSS pixels, avoiding nested perspective layers around iframes.
  const point = new THREE.Vector3()
  function align(element: HTMLElement, anchor: THREE.Object3D, unitsPerPixel: number) {
    const axes = anchor.matrixWorld.elements
    point.setFromMatrixPosition(anchor.matrixWorld).project(camera)
    const scale = (width / (camera.right - camera.left)) * unitsPerPixel
    const a = axes[0] * scale
    const b = -axes[1] * scale
    const c = -axes[4] * scale
    const d = axes[5] * scale
    const x = ((1 + point.x) * width - a * element.offsetWidth - c * element.offsetHeight) / 2
    const y = ((1 - point.y) * height - b * element.offsetWidth - d * element.offsetHeight) / 2
    element.style.transform = `matrix(${a},${b},${c},${d},${x},${y})`
  }

  function render() {
    if (disposed || !width || !height) return
    const eased = progress * progress * (3 - 2 * progress)
    const remaining = 1 - eased
    // Finish face-on, with a slight elevation to show the keyboard and hinge.
    const elevation = 0.036 + 0.48 * remaining
    devices.laptop.position.set(-0.86, 0.015 + 0.86 * remaining, 0)
    devices.laptop.rotation.set(elevation, -0.068 * remaining, 0)
    devices.lid.rotation.x = -(Math.PI / 2 + elevation) * eased
    devices.phone.position.set(2.84, 1.35 + 0.38 * eased, 0.95)
    devices.phone.rotation.set(0, -0.34 * remaining, -0.05 * remaining)
    devices.phone.scale.setScalar(0.9 + 0.1 * eased)

    renderer.render(scene, camera)
    align(desktop, devices.desktopAnchor, 5.24 / 1440)
    align(mobile, devices.mobileAnchor, 1.18 / 390)
    desktop.style.opacity = String(THREE.MathUtils.smoothstep(progress, 0.55, 0.8))
    mobile.style.opacity = String(THREE.MathUtils.smoothstep(progress, 0.25, 0.65))
    host.dataset.renderer = 'webgl'
    host.dataset.openProgress = progress.toFixed(3)
    if (progress === 1 && !opened) {
      opened = true
      host.dataset.opened = 'true'
      options.onOpen()
    }
  }

  function tick(time: number) {
    frame = 0
    if (disposed) return
    const delta = Math.min(80, previousTime ? time - previousTime : 16.7)
    previousTime = time
    progress = reduced ? 1 : Math.min(target, progress + delta / 1100)
    render()
    if ((visible || target === 1) && target > progress) frame = requestAnimationFrame(tick)
  }
  function schedule() {
    if (!frame && !disposed && progress !== target) {
      previousTime = 0
      frame = requestAnimationFrame(tick)
    }
  }
  function onScroll() {
    if (opened || reduced || disposed || target === 1) return
    const y = host.getBoundingClientRect().top / window.innerHeight
    // A single scroll into reading position completes the reveal, including
    // entry via a hash link. A shallow scroll still exposes the manual control.
    target = Math.max(target, y < 0.69 ? 1 : (0.88 - y) * 1.35)
    if (visible) schedule()
  }
  function resize() {
    if (disposed) return
    const bounds = host.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    if (!width || !height) return
    camera.right = Math.max(3.7, (2.15 * width) / height)
    camera.left = -camera.right
    camera.top = (camera.right * height) / width
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setSize(width, height, false)
    render()
    onScroll()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(host)
  const intersection = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting)
    if (visible) {
      onScroll()
      schedule()
    } else if (frame && target !== 1) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  intersection.observe(host)
  window.addEventListener('scroll', onScroll, { passive: true })
  resize()
  return {
    open() {
      target = 1
      schedule()
    },
    setReducedMotion(value) {
      reduced = value
      if (value) target = 1
      schedule()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersection.disconnect()
      window.removeEventListener('scroll', onScroll)
      renderer.domElement.removeEventListener('webglcontextlost', contextLost)
      const geometries = new Set<THREE.BufferGeometry>()
      const materials = new Set<THREE.Material>()
      const textures = new Set<THREE.Texture>()
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return
        geometries.add(object.geometry)
        if (object instanceof THREE.InstancedMesh) object.dispose()
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          materials.add(material)
        }
      })
      for (const material of materials) {
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) textures.add(value)
        }
        material.dispose()
      }
      textures.forEach((texture) => texture.dispose())
      geometries.forEach((geometry) => geometry.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
