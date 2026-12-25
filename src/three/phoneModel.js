import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const S = 0.021 // mm → scene units

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

function roundedPlane(w, h, r, material) {
  const geo = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 24)
  return new THREE.Mesh(geo, material)
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const ICON_COLORS = [
  '#5ac8fa', '#4cd964', '#ffcc00', '#ff9500', '#ff3b30', '#5856d6',
  '#ff2d55', '#af52de', '#30b0c7', '#a2845e', '#8e8e93', '#007aff',
  '#34c759', '#64d2ff', '#ff6482', '#bf5af2',
]

/** Canvas-generated era wallpaper + home-screen texture. */
export function makeScreenTexture(phone) {
  const m = phone.model3d
  const W = 512
  const aspect = phone.id === 'iphone-2007' || phone.id === 'iphone-4' ? 480 / 320 : 16 / 9
  const H = Math.round(W * (m.screenStyle === 'bezel' ? 1 / aspect : (m.height / m.width) * 0.94))
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // wallpaper gradient
  const g = ctx.createLinearGradient(0, 0, W * 0.3, H)
  g.addColorStop(0, m.wallpaper[0])
  g.addColorStop(1, m.wallpaper[1])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  // soft light blobs
  for (let i = 0; i < 5; i++) {
    const bx = Math.random() * W
    const by = Math.random() * H
    const br = 90 + Math.random() * 160
    const rg = ctx.createRadialGradient(bx, by, 0, bx, by, br)
    rg.addColorStop(0, 'rgba(255,255,255,0.20)')
    rg.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = rg
    ctx.fillRect(bx - br, by - br, br * 2, br * 2)
  }

  const full = m.screenStyle === 'full'
  const pad = full ? 34 : 30
  const top = full ? 64 : 40

  // status bar
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.font = `600 ${full ? 30 : 26}px -apple-system, sans-serif`
  ctx.textAlign = 'left'
  ctx.fillText('9:41', pad, top)
  ctx.textAlign = 'right'
  ctx.fillText('▂▄▆', W - pad, top)

  // app icon grid
  const cols = 4
  const gap = 26
  const icon = (W - pad * 2 - gap * (cols - 1)) / cols
  const rows = full ? 6 : 4
  let n = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = pad + c * (icon + gap)
      const y = top + 34 + r * (icon + gap + 16)
      if (y + icon > H - icon - 60) break
      const ig = ctx.createLinearGradient(x, y, x + icon, y + icon)
      const col = ICON_COLORS[n % ICON_COLORS.length]
      ig.addColorStop(0, col)
      ig.addColorStop(1, shade(col, -28))
      ctx.fillStyle = ig
      roundRectPath(ctx, x, y, icon, icon, icon * 0.24)
      ctx.fill()
      // simple glyph
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.beginPath()
      if (n % 3 === 0) ctx.arc(x + icon / 2, y + icon / 2, icon * 0.2, 0, Math.PI * 2)
      else if (n % 3 === 1) ctx.rect(x + icon * 0.3, y + icon * 0.3, icon * 0.4, icon * 0.4)
      else {
        ctx.moveTo(x + icon / 2, y + icon * 0.28)
        ctx.lineTo(x + icon * 0.74, y + icon * 0.7)
        ctx.lineTo(x + icon * 0.26, y + icon * 0.7)
      }
      ctx.fill()
      n++
    }
  }

  // dock
  const dockH = icon + 26
  ctx.fillStyle = 'rgba(255,255,255,0.22)'
  roundRectPath(ctx, 14, H - dockH - 12, W - 28, dockH, 26)
  ctx.fill()
  for (let c = 0; c < cols; c++) {
    const x = pad + c * (icon + gap)
    const y = H - dockH + 1
    ctx.fillStyle = ICON_COLORS[(c * 5 + 2) % ICON_COLORS.length]
    roundRectPath(ctx, x, y, icon, icon, icon * 0.24)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, (n >> 16) + amt))
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt))
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt))
  return `rgb(${r},${g},${b})`
}

function lens(r, ringColor = '#c9ccd4') {
  const grp = new THREE.Group()
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.035, 40),
    new THREE.MeshStandardMaterial({ color: ringColor, metalness: 1, roughness: 0.25 })
  )
  ring.rotation.x = Math.PI / 2
  grp.add(ring)
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.045, 40),
    new THREE.MeshPhysicalMaterial({ color: '#0a1020', metalness: 0.4, roughness: 0.1, clearcoat: 1 })
  )
  glass.rotation.x = Math.PI / 2
  glass.position.z = 0.004
  grp.add(glass)
  const pupil = new THREE.Mesh(
    new THREE.CircleGeometry(r * 0.34, 32),
    new THREE.MeshStandardMaterial({ color: '#1b3a6b', metalness: 0.6, roughness: 0.15 })
  )
  pupil.position.z = 0.028
  grp.add(pupil)
  return grp
}

/** Build one procedural iPhone model from its data entry. */
export function buildPhone(phone) {
  const m = phone.model3d
  const W = m.width * S
  const H = m.height * S
  const D = m.depth * S
  const R = Math.min(m.radius * S, D * 0.49)
  const group = new THREE.Group()
  group.userData.phoneId = phone.id

  const tag = (mesh) => {
    mesh.userData.phoneId = phone.id
    return mesh
  }

  // ---- body ----
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: m.body, metalness: m.bodyMetalness, roughness: m.bodyRoughness, clearcoat: 0.6, clearcoatRoughness: 0.3,
  })
  const body = tag(new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, R), bodyMat))
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const front = D / 2
  const back = -D / 2

  // ---- front glass ----
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#050507', metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.06,
  })
  const frontGlass = tag(roundedPlane(W * 0.985, H * 0.99, R * 0.92, glassMat))
  frontGlass.position.z = front + 0.0022
  group.add(frontGlass)

  // ---- screen ----
  const tex = makeScreenTexture(phone)
  const screenMat = new THREE.MeshBasicMaterial({ map: tex })
  let sw, sh, sy = 0
  if (m.screenStyle === 'bezel') {
    const fiveS = phone.id === 'iphone-5s'
    sw = W * 0.82
    sh = H * (fiveS ? 0.685 : 0.625)
    sy = H * 0.045
  } else {
    sw = W * 0.925
    sh = H * 0.962
  }
  const screen = tag(roundedPlane(sw, sh, m.screenStyle === 'bezel' ? 0.008 : R * 0.8, screenMat))
  screen.position.set(0, sy, front + 0.0045)
  group.add(screen)

  // ---- notch / dynamic island ----
  if (m.notch === 'notch') {
    const notchMat = new THREE.MeshBasicMaterial({ color: '#000000' })
    const notch = tag(roundedPlane(W * 0.52, H * 0.026, 0.03, notchMat))
    notch.position.set(0, sh / 2 - H * 0.012, front + 0.006)
    group.add(notch)
  } else if (m.notch === 'island') {
    const islandMat = new THREE.MeshBasicMaterial({ color: '#000000' })
    const island = tag(roundedPlane(W * 0.34, H * 0.021, 0.05, islandMat))
    island.position.set(0, sh / 2 - H * 0.032, front + 0.006)
    group.add(island)
    const camDot = new THREE.Mesh(
      new THREE.CircleGeometry(W * 0.028, 20),
      new THREE.MeshStandardMaterial({ color: '#12233f', roughness: 0.2, metalness: 0.5 })
    )
    camDot.position.set(W * 0.115, sh / 2 - H * 0.032, front + 0.007)
    group.add(camDot)
  }

  // ---- home button / speaker (bezel era) ----
  if (m.speaker) {
    const slit = new THREE.Mesh(
      new THREE.BoxGeometry(W * 0.22, 0.012, 0.004),
      new THREE.MeshStandardMaterial({ color: '#1a1a1c', roughness: 0.6 })
    )
    slit.position.set(0, H * 0.435, front + 0.004)
    group.add(slit)
    const fcam = new THREE.Mesh(
      new THREE.CircleGeometry(W * 0.02, 16),
      new THREE.MeshStandardMaterial({ color: '#14213d', roughness: 0.3 })
    )
    fcam.position.set(-W * 0.17, H * 0.435, front + 0.004)
    group.add(fcam)
  }
  if (m.homeButton) {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(W * 0.088, W * 0.088, 0.012, 40),
      new THREE.MeshPhysicalMaterial({ color: '#0c0c0e', roughness: 0.15, clearcoat: 1 })
    )
    btn.rotation.x = Math.PI / 2
    btn.position.set(0, -H * 0.415, front + 0.004)
    group.add(tag(btn))
    if (m.touchIdRing) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(W * 0.088, 0.008, 12, 48),
        new THREE.MeshStandardMaterial({ color: '#d8c690', metalness: 1, roughness: 0.22 })
      )
      ring.position.set(0, -H * 0.415, front + 0.008)
      group.add(ring)
    }
  }

  // ---- back panel ----
  const backMat = new THREE.MeshPhysicalMaterial({
    color: m.backPanel, metalness: m.bodyMetalness * 0.8, roughness: m.bodyRoughness + 0.08, clearcoat: 0.5,
  })
  const backPanel = tag(roundedPlane(W * 0.985, H * 0.99, R * 0.92, backMat))
  backPanel.rotation.y = Math.PI
  backPanel.position.z = back - 0.0022
  group.add(backPanel)

  if (m.backBand) {
    const bandMat = new THREE.MeshStandardMaterial({ color: m.backBand, roughness: 0.5, metalness: 0.3 })
    const band = roundedPlane(W * 0.985, H * 0.3, R * 0.6, bandMat)
    band.rotation.y = Math.PI
    band.position.set(0, -H * 0.345, back - 0.0035)
    group.add(band)
  }

  // ---- rear cameras ----
  const camZ = back - 0.012
  if (m.cameras === 'single-topleft') {
    const l = lens(W * 0.052)
    l.position.set(-W * 0.33, H * 0.415, camZ)
    l.rotation.y = Math.PI
    group.add(tag(l))
    if (m.flash) {
      const f = new THREE.Mesh(
        new THREE.CircleGeometry(W * 0.032, 20),
        new THREE.MeshStandardMaterial({ color: '#f5eeda', roughness: 0.35, emissive: '#443f2c', emissiveIntensity: 0.4 })
      )
      f.position.set(-W * 0.13, H * 0.415, back - 0.004)
      f.rotation.y = Math.PI
      group.add(f)
    }
  } else if (m.cameras === 'vertical-pill') {
    const plateMat = new THREE.MeshPhysicalMaterial({
      color: m.backPanel, metalness: 0.6, roughness: 0.25, clearcoat: 0.8,
    })
    const plate = tag(new THREE.Mesh(new RoundedBoxGeometry(W * 0.27, H * 0.17, 0.03, 3, 0.035), plateMat))
    plate.position.set(-W * 0.29, H * 0.375, back - 0.012)
    group.add(plate)
    const l1 = lens(W * 0.075); l1.position.set(-W * 0.29, H * 0.425, camZ - 0.014); l1.rotation.y = Math.PI
    const l2 = lens(W * 0.075); l2.position.set(-W * 0.29, H * 0.325, camZ - 0.014); l2.rotation.y = Math.PI
    group.add(tag(l1), tag(l2))
    if (m.flash) {
      const f = new THREE.Mesh(
        new THREE.CircleGeometry(W * 0.03, 20),
        new THREE.MeshStandardMaterial({ color: '#f5eeda', roughness: 0.35, emissive: '#443f2c', emissiveIntensity: 0.4 })
      )
      f.position.set(-W * 0.1, H * 0.425, back - 0.004)
      f.rotation.y = Math.PI
      group.add(f)
    }
  } else if (m.cameras === 'square-dual') {
    const plateMat = new THREE.MeshPhysicalMaterial({
      color: shade2(m.backPanel, 18), metalness: 0.5, roughness: 0.3, clearcoat: 0.7,
    })
    const plate = tag(new THREE.Mesh(new RoundedBoxGeometry(W * 0.36, W * 0.36, 0.03, 3, 0.045), plateMat))
    plate.position.set(-W * 0.26, H * 0.5 - W * 0.24, back - 0.012)
    group.add(plate)
    const cy = H * 0.5 - W * 0.24
    const l1 = lens(W * 0.082); l1.position.set(-W * 0.33, cy + W * 0.085, camZ - 0.014); l1.rotation.y = Math.PI
    const l2 = lens(W * 0.082); l2.position.set(-W * 0.33, cy - W * 0.085, camZ - 0.014); l2.rotation.y = Math.PI
    group.add(tag(l1), tag(l2))
    if (m.flash) {
      const f = new THREE.Mesh(
        new THREE.CircleGeometry(W * 0.034, 20),
        new THREE.MeshStandardMaterial({ color: '#f5eeda', roughness: 0.35, emissive: '#443f2c', emissiveIntensity: 0.4 })
      )
      f.position.set(-W * 0.17, cy + W * 0.085, back - 0.016)
      f.rotation.y = Math.PI
      group.add(f)
    }
  }

  // ---- side buttons ----
  const btnMat = new THREE.MeshStandardMaterial({ color: m.frame, metalness: 1, roughness: 0.3 })
  const addButton = (side, y, len) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.014, len, D * 0.32), btnMat)
    b.position.set(side * (W / 2 + 0.004), y, 0)
    group.add(b)
  }
  addButton(-1, H * 0.28, 0.055) // volume up
  addButton(-1, H * 0.185, 0.055) // volume down
  addButton(-1, H * 0.375, 0.03) // mute switch
  addButton(1, H * 0.3, 0.085) // power

  group.traverse((o) => {
    if (o.isMesh) o.userData.phoneId = phone.id
  })
  return group
}

function shade2(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, (n >> 16) + amt))
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt))
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt))
  return (r << 16) | (g << 8) | b
}
