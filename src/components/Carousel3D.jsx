import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { phones } from '../data/phones'
import { buildPhone } from '../three/phoneModel'

const COUNT = phones.length
const clampPos = (v) => Math.max(0, Math.min(COUNT - 1, v))

export default function Carousel3D({ activeIndex, onIndexChange, onSelect }) {
  const mountRef = useRef(null)
  const stateRef = useRef({
    pos: 2, // start centred on the 5s — a nice middle of the arc
    target: 2,
    dragging: false,
    lastX: 0,
    moved: 0,
    downAt: 0,
    downXY: null,
    wheelLock: 0,
  })
  const cbRef = useRef({ onIndexChange, onSelect })
  cbRef.current = { onIndexChange, onSelect }

  // external index changes (arrows / dots) move the carousel
  useEffect(() => {
    const s = stateRef.current
    if (!s.dragging && Math.round(s.target) !== activeIndex) {
      s.target = activeIndex
    }
  }, [activeIndex])

  useEffect(() => {
    const mount = mountRef.current
    const s = stateRef.current

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.domElement.className = 'carousel-canvas'
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.55

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(0, 0.55, 13.8)
    camera.lookAt(0, 0.1, 0)

    // ---- lights ----
    scene.add(new THREE.AmbientLight(0xffffff, 0.25))
    const key = new THREE.DirectionalLight(0xffffff, 2.4)
    key.position.set(6, 10, 7)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = -12
    key.shadow.camera.right = 12
    key.shadow.camera.top = 8
    key.shadow.camera.bottom = -6
    key.shadow.radius = 6
    key.shadow.bias = -0.0004
    scene.add(key)
    const rim = new THREE.DirectionalLight(0x88aaff, 1.1)
    rim.position.set(-8, 4, -7)
    scene.add(rim)
    const warm = new THREE.PointLight(0xff9f0a, 12, 30)
    warm.position.set(0, -1, 6)
    scene.add(warm)

    // ---- floor: soft radial glow + shadow catcher ----
    const floorCanvas = document.createElement('canvas')
    floorCanvas.width = floorCanvas.height = 512
    const fctx = floorCanvas.getContext('2d')
    const fg = fctx.createRadialGradient(256, 256, 20, 256, 256, 256)
    fg.addColorStop(0, 'rgba(70,80,120,0.55)')
    fg.addColorStop(0.55, 'rgba(40,44,70,0.28)')
    fg.addColorStop(1, 'rgba(0,0,0,0)')
    fctx.fillStyle = fg
    fctx.fillRect(0, 0, 512, 512)
    const floorTex = new THREE.CanvasTexture(floorCanvas)
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(16, 48),
      new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false })
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -2.02
    scene.add(floor)

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 14),
      new THREE.ShadowMaterial({ opacity: 0.32 })
    )
    shadowPlane.rotation.x = -Math.PI / 2
    shadowPlane.position.y = -2.0
    shadowPlane.receiveShadow = true
    scene.add(shadowPlane)

    // ---- phones on the arc ----
    const groups = phones.map((p, i) => {
      const g = buildPhone(p)
      g.userData.index = i
      scene.add(g)
      return g
    })

    const R = 10.5
    const STEP = 0.375
    const layout = (pos, t) => {
      groups.forEach((g, i) => {
        const rel = i - pos
        const a = THREE.MathUtils.clamp(rel, -2.7, 2.7) * STEP
        const extra = Math.max(0, Math.abs(rel) - 2.7)
        const x = Math.sin(a) * R + Math.sign(rel) * extra * 1.5
        const z = (Math.cos(a) - 1) * R - extra * 1.1
        const bob = Math.sin(t * 0.9 + i * 1.7) * 0.045
        g.position.set(x, -0.25 + bob, z)
        g.rotation.y = a * 0.94
        g.rotation.z = Math.sin(t * 0.6 + i) * 0.008
        const sc = 1 - Math.min(Math.abs(rel), 3) * 0.075
        g.scale.setScalar(sc)
        const fade = Math.abs(rel) > 2.85 ? Math.max(0.12, 1 - (Math.abs(rel) - 2.85) * 0.85) : 1
        g.traverse((o) => {
          if (o.isMesh) {
            o.material.transparent = fade < 1
            o.material.opacity = fade
          }
        })
      })
    }

    // ---- interaction ----
    const el = renderer.domElement
    el.tabIndex = 0
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()

    const setPointer = (e) => {
      const rect = el.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    }

    const onDown = (e) => {
      s.dragging = true
      s.moved = 0
      s.lastX = e.clientX
      s.downAt = performance.now()
      s.downXY = { x: e.clientX, y: e.clientY }
      el.setPointerCapture(e.pointerId)
    }
    const onMove = (e) => {
      if (!s.dragging) return
      const dx = e.clientX - s.lastX
      s.lastX = e.clientX
      s.moved += Math.abs(dx)
      s.target = clampPos(s.target - dx / 170)
    }
    const onUp = (e) => {
      if (!s.dragging) return
      s.dragging = false
      const wasClick = s.moved < 7 && performance.now() - s.downAt < 500
      if (wasClick) {
        setPointer(e)
        raycaster.setFromCamera(pointer, camera)
        const hits = raycaster.intersectObjects(groups, true)
        const hit = hits.find((h) => h.object.userData.phoneId)
        if (hit) {
          cbRef.current.onSelect(hit.object.userData.phoneId)
          return
        }
      }
      s.target = clampPos(Math.round(s.target))
      cbRef.current.onIndexChange(Math.round(s.target))
    }
    const onWheel = (e) => {
      e.preventDefault()
      const now = performance.now()
      if (now - s.wheelLock < 260) return
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      if (Math.abs(d) < 4) return
      s.wheelLock = now
      s.target = clampPos(Math.round(s.target) + (d > 0 ? 1 : -1))
      cbRef.current.onIndexChange(Math.round(s.target))
    }
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        s.target = clampPos(Math.round(s.target) + (e.key === 'ArrowRight' ? 1 : -1))
        cbRef.current.onIndexChange(Math.round(s.target))
      } else if (e.key === 'Enter') {
        cbRef.current.onSelect(phones[Math.round(s.target)].id)
      }
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('keydown', onKey)

    // ---- resize ----
    const resize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.position.z = camera.aspect < 0.9 ? 13.8 / Math.max(camera.aspect, 0.45) * 0.82 : 13.8
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    resize()

    // ---- loop ----
    let raf
    const clock = new THREE.Clock()
    let lastReported = Math.round(s.pos)
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      s.pos += (s.target - s.pos) * (s.dragging ? 0.22 : 0.075)
      if (Math.abs(s.target - s.pos) < 0.0005) s.pos = s.target
      layout(s.pos, t)
      const nearest = Math.round(s.pos)
      if (nearest !== lastReported) {
        lastReported = nearest
        cbRef.current.onIndexChange(nearest)
      }
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('keydown', onKey)
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose()
          const mats = Array.isArray(o.material) ? o.material : [o.material]
          mats.forEach((mt) => {
            mt.map?.dispose()
            mt.dispose()
          })
        }
      })
      floorTex.dispose()
      renderer.dispose()
      mount.removeChild(el)
    }
  }, [])

  return <div ref={mountRef} className="absolute inset-0" aria-label="Interactive 3D carousel of six landmark iPhones. Drag to explore, click a phone to open its page." />
}
