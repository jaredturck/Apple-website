import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { phones } from '../data/phones'
import { buildPhone } from '../three/phoneModel'

const COUNT = phones.length
const clampPos = (v) => Math.max(0, Math.min(COUNT - 1, v))
const FLOOR_Y = -2.0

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
    // --- external (dot / arrow) navigation bookkeeping ---
    // lastExternal is the last index the parent knows about (set both when
    // the parent changes it and when we report a change). programmatic is
    // the index an external change is animating towards; while it is set,
    // the animation loop must NOT report intermediate phones back to the
    // parent — that feedback used to hijack dot navigation half-way.
    lastExternal: 2,
    programmatic: null,
    // --- idle auto-rotate ---
    lastInteract: 0,
    lastAuto: 0,
    autoDir: 1,
  })
  const cbRef = useRef({ onIndexChange, onSelect })
  cbRef.current = { onIndexChange, onSelect }

  // external index changes (arrows / dots) move the carousel
  useEffect(() => {
    const s = stateRef.current
    if (activeIndex === s.lastExternal) return // echo of our own report
    s.lastExternal = activeIndex
    if (!s.dragging) {
      s.target = clampPos(activeIndex)
      s.programmatic = activeIndex
    }
  }, [activeIndex])

  useEffect(() => {
    const mount = mountRef.current
    const s = stateRef.current
    s.lastInteract = performance.now()
    s.lastAuto = performance.now()

    const report = (i) => {
      s.lastExternal = i
      cbRef.current.onIndexChange(i)
    }
    const interacted = () => {
      s.lastInteract = performance.now()
      s.programmatic = null
    }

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
    scene.environmentIntensity = 0.6

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(0, 0.55, 13.8)
    camera.lookAt(0, 0.1, 0)

    // ---- lights ----
    scene.add(new THREE.AmbientLight(0xffffff, 0.25))
    const key = new THREE.DirectionalLight(0xffffff, 2.6)
    key.position.set(5, 9, 8)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = -12
    key.shadow.camera.right = 12
    key.shadow.camera.top = 8
    key.shadow.camera.bottom = -6
    key.shadow.radius = 8
    key.shadow.bias = -0.0004
    scene.add(key)
    const rim = new THREE.DirectionalLight(0x88aaff, 1.1)
    rim.position.set(-8, 4, -7)
    scene.add(rim)
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.5)
    fill.position.set(-6, 3, 9)
    scene.add(fill)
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
    floor.position.y = FLOOR_Y - 0.02
    floor.renderOrder = 0
    scene.add(floor)

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 14),
      new THREE.ShadowMaterial({ opacity: 0.22 })
    )
    shadowPlane.rotation.x = -Math.PI / 2
    shadowPlane.position.y = FLOOR_Y
    shadowPlane.receiveShadow = true
    scene.add(shadowPlane)

    // ---- per-phone contact-shadow blobs: a soft dark ellipse that stays
    // directly under each phone, so the phones read as standing on the
    // floor instead of floating above a detached directional shadow ----
    const blobCanvas = document.createElement('canvas')
    blobCanvas.width = blobCanvas.height = 256
    const bctx = blobCanvas.getContext('2d')
    const bg = bctx.createRadialGradient(128, 128, 8, 128, 128, 128)
    bg.addColorStop(0, 'rgba(0,0,0,0.62)')
    bg.addColorStop(0.55, 'rgba(0,0,0,0.30)')
    bg.addColorStop(1, 'rgba(0,0,0,0)')
    bctx.fillStyle = bg
    bctx.fillRect(0, 0, 256, 256)
    const blobTex = new THREE.CanvasTexture(blobCanvas)

    // ---- phones on the arc ----
    const groups = phones.map((p, i) => {
      const g = buildPhone(p)
      g.userData.index = i
      scene.add(g)
      return g
    })
    const blobs = groups.map((g) => {
      const b = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.5, depthWrite: false })
      )
      b.rotation.x = -Math.PI / 2
      b.position.y = FLOOR_Y + 0.015
      b.renderOrder = 1
      b.scale.set(g.userData.width * 1.5, 0.95, 1)
      scene.add(b)
      return b
    })

    // Flattened arc: a wider radius and smaller step keep the centre three
    // phones' screens legible, with even spacing all the way along.
    const R = 11
    const STEP = 0.26
    const layout = (pos, t) => {
      groups.forEach((g, i) => {
        const rel = i - pos
        const a = THREE.MathUtils.clamp(rel, -3, 3) * STEP
        const extra = Math.max(0, Math.abs(rel) - 3)
        const x = Math.sin(a) * R + Math.sign(rel) * extra * 1.35
        const z = (Math.cos(a) - 1) * R - extra * 0.9
        const bob = Math.sin(t * 0.9 + i * 1.7) * 0.03
        // every phone stands on the same floor line, whatever its height
        const y = FLOOR_Y + 0.14 + g.userData.halfHeight + bob
        g.position.set(x, y, z)
        g.rotation.y = a * 0.82
        g.rotation.z = Math.sin(t * 0.6 + i) * 0.008
        const sc = 1 - Math.min(Math.abs(rel), 3.2) * 0.06
        g.scale.setScalar(sc)
        const fade = Math.abs(rel) > 3.05 ? Math.max(0.1, 1 - (Math.abs(rel) - 3.05) * 0.8) : 1
        g.traverse((o) => {
          if (o.isMesh) {
            const mats = Array.isArray(o.material) ? o.material : [o.material]
            mats.forEach((mt) => {
              mt.transparent = fade < 1
              mt.opacity = fade
            })
          }
        })
        const blob = blobs[i]
        blob.position.x = x
        blob.position.z = z + 0.03
        blob.material.opacity = 0.52 * fade * (1 - Math.min(Math.abs(rel), 3) * 0.07)
        const bs = g.userData.width * 1.5 * sc
        blob.scale.set(bs, 0.95 * sc, 1)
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
      interacted()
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
      interacted()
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
      report(Math.round(s.target))
    }
    const onWheel = (e) => {
      e.preventDefault()
      interacted()
      const now = performance.now()
      if (now - s.wheelLock < 260) return
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      if (Math.abs(d) < 4) return
      s.wheelLock = now
      s.target = clampPos(Math.round(s.target) + (d > 0 ? 1 : -1))
      report(Math.round(s.target))
    }
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        interacted()
        s.target = clampPos(Math.round(s.target) + (e.key === 'ArrowRight' ? 1 : -1))
        report(Math.round(s.target))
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
      const now = performance.now()

      // gentle auto-rotate after ~5s idle, stepping every ~3.6s and
      // ping-ponging at the ends; any interaction resets the idle timer,
      // so it never fights the drag / wheel / keyboard controls
      if (!s.dragging && s.programmatic === null && now - s.lastInteract > 5000 && now - s.lastAuto > 3600) {
        let next = Math.round(s.target) + s.autoDir
        if (next > COUNT - 1 || next < 0) {
          s.autoDir *= -1
          next = Math.round(s.target) + s.autoDir
        }
        s.target = clampPos(next)
        s.lastAuto = now
      }

      const ease = s.dragging ? 0.22 : s.programmatic !== null ? 0.11 : 0.08
      s.pos += (s.target - s.pos) * ease
      if (Math.abs(s.target - s.pos) < 0.0005) s.pos = s.target
      layout(s.pos, t)

      const nearest = Math.round(s.pos)
      if (nearest !== lastReported) {
        lastReported = nearest
        if (s.programmatic === null) {
          report(nearest)
        } else if (nearest === s.programmatic) {
          // external move has arrived — hand control back
          s.programmatic = null
          report(nearest)
        }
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
      blobTex.dispose()
      renderer.dispose()
      mount.removeChild(el)
    }
  }, [])

  return <div ref={mountRef} className="absolute inset-0" aria-label="Interactive 3D carousel of six landmark iPhones. Drag to explore, click a phone to open its page." />
}
