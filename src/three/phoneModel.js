import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const S = 0.021 // mm → scene units

// ---------------------------------------------------------------------------
// geometry helpers
// ---------------------------------------------------------------------------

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

/**
 * ShapeGeometry UVs are the raw shape XY coordinates, NOT normalised 0..1 —
 * that was the bug that squeezed every home-screen texture into one corner
 * of the display. Remap them from the geometry bounding box.
 */
function normalizeUVs(geo) {
  geo.computeBoundingBox()
  const bb = geo.boundingBox
  const sx = bb.max.x - bb.min.x || 1
  const sy = bb.max.y - bb.min.y || 1
  const pos = geo.attributes.position
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - bb.min.x) / sx
    uv[i * 2 + 1] = (pos.getY(i) - bb.min.y) / sy
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geo
}

function roundedPlane(w, h, r, material, normalize = false) {
  const geo = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 24)
  if (normalize) normalizeUVs(geo)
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

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, (n >> 16) + amt))
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt))
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt))
  return `rgb(${r},${g},${b})`
}

function shade2(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, (n >> 16) + amt))
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt))
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt))
  return (r << 16) | (g << 8) | b
}

// deterministic pseudo-random (stable wallpapers between reloads)
function hashStr(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function seededRand(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------------------------------------------------------------------------
// home-screen app catalog — [label, gradient top, gradient bottom, glyph]
// ---------------------------------------------------------------------------

const APPS = {
  phone: ['Phone', '#67e07e', '#0dbc2c', 'phone'],
  mail: ['Mail', '#5ac8fa', '#0a5cff', 'mail'],
  safari: ['Safari', '#ffffff', '#e9f4ff', 'compass'],
  ipod: ['iPod', '#ffb347', '#ff7b00', 'music'],
  music: ['Music', '#ffffff', '#f2f2f2', 'music'],
  text: ['Text', '#65e07f', '#0ac72e', 'chat'],
  messages: ['Messages', '#65e07f', '#0ac72e', 'chat'],
  calendar: ['Calendar', '#ffffff', '#e8e8e8', 'cal'],
  photos: ['Photos', '#ffffff', '#e8e8e8', 'photo'],
  camera: ['Camera', '#e8e8ea', '#8e8e96', 'cam'],
  youtube: ['YouTube', '#ffffff', '#ececec', 'yt'],
  stocks: ['Stocks', '#2b6cff', '#0a2a8f', 'chart'],
  maps: ['Maps', '#7ee787', '#1fae4e', 'map'],
  weather: ['Weather', '#4a90ff', '#1c4fd6', 'weather'],
  notes: ['Notes', '#ffffff', '#f2f2f2', 'note'],
  clock: ['Clock', '#ffffff', '#e8e8e8', 'clock'],
  calculator: ['Calculator', '#48484d', '#17171a', 'calc'],
  settings: ['Settings', '#d1d1d6', '#8e8e96', 'gear'],
  itunes: ['iTunes', '#e56bd8', '#8e44ec', 'disc'],
  store: ['App Store', '#19b5fe', '#0a5cff', 'store'],
  compass: ['Compass', '#ffffff', '#e8e8e8', 'compass'],
  contacts: ['Contacts', '#c7c7cc', '#8e8e96', 'person'],
  videos: ['Videos', '#5ac8fa', '#0a84ff', 'video'],
  reminders: ['Reminders', '#ffffff', '#f2f2f2', 'remind'],
  gamecenter: ['Game Center', '#ffffff', '#f2f2f2', 'game'],
  newsstand: ['Newsstand', '#ff9f0a', '#ff6a00', 'news'],
  facetime: ['FaceTime', '#65e07f', '#0ac72e', 'video'],
  wallet: ['Wallet', '#48484d', '#17171a', 'wallet'],
  health: ['Health', '#ffffff', '#f2f2f2', 'heart'],
  home: ['Home', '#ffcc00', '#ff9500', 'home'],
  files: ['Files', '#ffffff', '#f2f2f2', 'folder'],
  tv: ['TV', '#48484d', '#000000', 'tv'],
  podcasts: ['Podcasts', '#b06be8', '#7d2ae8', 'pod'],
  watch: ['Watch', '#48484d', '#17171a', 'watchface'],
  tips: ['Tips', '#ffcc00', '#ff9500', 'bulb'],
  news: ['News', '#ff6482', '#ff2d55', 'news'],
  books: ['Books', '#ff9f0a', '#ff6a00', 'book'],
  translate: ['Translate', '#5ac8fa', '#0a84ff', 'globe'],
  findmy: ['Find My', '#65e07f', '#0ac72e', 'pin'],
}

// Per-generation home screens: gloss = skeuomorphic era, classic = centred
// clock status bar; modern = flat icons, edge-to-edge status bar.
const ERAS = {
  'iphone-2007': {
    style: 'gloss', bar: 'classic', rows: 4, fiveG: false,
    grid: ['text', 'calendar', 'photos', 'camera', 'youtube', 'stocks', 'maps', 'weather',
      'notes', 'clock', 'calculator', 'settings', 'itunes', 'contacts', 'compass', 'safari'],
    dock: ['phone', 'mail', 'safari', 'ipod'],
  },
  'iphone-4': {
    style: 'gloss', bar: 'classic', rows: 4, fiveG: false,
    grid: ['messages', 'calendar', 'photos', 'camera', 'youtube', 'stocks', 'maps', 'weather',
      'notes', 'clock', 'calculator', 'settings', 'itunes', 'store', 'compass', 'gamecenter'],
    dock: ['phone', 'mail', 'safari', 'ipod'],
  },
  'iphone-5s': {
    style: 'gloss', bar: 'classic', rows: 5, fiveG: false,
    grid: ['messages', 'calendar', 'photos', 'camera', 'weather', 'clock', 'maps', 'videos',
      'notes', 'reminders', 'stocks', 'gamecenter', 'newsstand', 'itunes', 'store', 'settings',
      'facetime', 'calculator', 'compass', 'contacts'],
    dock: ['phone', 'mail', 'safari', 'music'],
  },
  'iphone-x': {
    style: 'flat', bar: 'modern', rows: 6, fiveG: false,
    grid: ['facetime', 'calendar', 'photos', 'camera', 'mail', 'clock', 'maps', 'weather',
      'notes', 'reminders', 'stocks', 'tv', 'store', 'settings', 'health', 'wallet',
      'home', 'files', 'messages', 'music', 'podcasts', 'watch', 'news', 'books'],
    dock: ['phone', 'safari', 'messages', 'music'],
  },
  'iphone-12': {
    style: 'flat', bar: 'modern', rows: 6, fiveG: true,
    grid: ['facetime', 'calendar', 'photos', 'camera', 'mail', 'clock', 'maps', 'weather',
      'notes', 'reminders', 'stocks', 'tv', 'store', 'settings', 'health', 'wallet',
      'home', 'files', 'translate', 'findmy', 'messages', 'music', 'podcasts', 'watch'],
    dock: ['phone', 'safari', 'messages', 'music'],
  },
  'iphone-17': {
    style: 'flat', bar: 'modern', rows: 6, fiveG: true,
    grid: ['facetime', 'calendar', 'photos', 'camera', 'mail', 'clock', 'maps', 'weather',
      'notes', 'reminders', 'stocks', 'tv', 'store', 'settings', 'health', 'wallet',
      'home', 'files', 'translate', 'findmy', 'books', 'news', 'podcasts', 'watch'],
    dock: ['phone', 'safari', 'messages', 'music'],
  },
}

// ---------------------------------------------------------------------------
// icon glyphs — drawn inside a unit box at (x, y, size)
// ---------------------------------------------------------------------------

const FG = 'rgba(255,255,255,0.96)'

function drawGlyph(ctx, glyph, x, y, s) {
  const cx = x + s / 2
  const cy = y + s / 2
  ctx.save()
  switch (glyph) {
    case 'phone': {
      ctx.translate(x, y)
      ctx.scale(s, s)
      ctx.beginPath()
      ctx.moveTo(0.28, 0.1)
      ctx.bezierCurveTo(0.33, 0.1, 0.37, 0.13, 0.39, 0.18)
      ctx.lineTo(0.43, 0.3)
      ctx.bezierCurveTo(0.44, 0.34, 0.43, 0.38, 0.4, 0.41)
      ctx.lineTo(0.35, 0.45)
      ctx.bezierCurveTo(0.4, 0.55, 0.48, 0.63, 0.58, 0.68)
      ctx.lineTo(0.62, 0.63)
      ctx.bezierCurveTo(0.65, 0.6, 0.69, 0.59, 0.73, 0.6)
      ctx.lineTo(0.85, 0.65)
      ctx.bezierCurveTo(0.9, 0.67, 0.91, 0.72, 0.9, 0.77)
      ctx.bezierCurveTo(0.88, 0.84, 0.82, 0.89, 0.75, 0.9)
      ctx.bezierCurveTo(0.6, 0.92, 0.42, 0.84, 0.31, 0.72)
      ctx.bezierCurveTo(0.19, 0.59, 0.11, 0.42, 0.12, 0.27)
      ctx.bezierCurveTo(0.13, 0.18, 0.19, 0.11, 0.28, 0.1)
      ctx.closePath()
      ctx.fillStyle = FG
      ctx.fill()
      break
    }
    case 'mail': {
      ctx.strokeStyle = FG
      ctx.lineWidth = s * 0.05
      ctx.lineJoin = 'round'
      roundRectPath(ctx, x + s * 0.14, y + s * 0.27, s * 0.72, s * 0.48, s * 0.05)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.17, y + s * 0.31)
      ctx.lineTo(cx, y + s * 0.55)
      ctx.lineTo(x + s * 0.83, y + s * 0.31)
      ctx.stroke()
      break
    }
    case 'compass': {
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.35, 0, Math.PI * 2)
      ctx.strokeStyle = '#0a84ff'
      ctx.lineWidth = s * 0.045
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx, y + s * 0.24)
      ctx.lineTo(x + s * 0.6, cy)
      ctx.lineTo(cx, cy)
      ctx.closePath()
      ctx.fillStyle = '#ff3b30'
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(cx, y + s * 0.76)
      ctx.lineTo(x + s * 0.4, cy)
      ctx.lineTo(cx, cy)
      ctx.closePath()
      ctx.fillStyle = '#c7c7cc'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.045, 0, Math.PI * 2)
      ctx.fillStyle = '#1c1c1e'
      ctx.fill()
      break
    }
    case 'music': {
      ctx.fillStyle = '#ff2d55'
      ctx.beginPath()
      ctx.ellipse(x + s * 0.4, y + s * 0.68, s * 0.12, s * 0.09, -0.35, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(x + s * 0.76, y + s * 0.6, s * 0.12, s * 0.09, -0.35, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(x + s * 0.5, y + s * 0.22, s * 0.045, s * 0.44)
      ctx.fillRect(x + s * 0.86, y + s * 0.14, s * 0.045, s * 0.44)
      ctx.beginPath()
      ctx.moveTo(x + s * 0.5, y + s * 0.22)
      ctx.lineTo(x + s * 0.905, y + s * 0.14)
      ctx.lineTo(x + s * 0.905, y + s * 0.3)
      ctx.lineTo(x + s * 0.5, y + s * 0.38)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'chat': {
      roundRectPath(ctx, x + s * 0.15, y + s * 0.2, s * 0.7, s * 0.52, s * 0.17)
      ctx.fillStyle = FG
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.3, y + s * 0.68)
      ctx.lineTo(x + s * 0.3, y + s * 0.88)
      ctx.lineTo(x + s * 0.48, y + s * 0.68)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'cal': {
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ff3b30'
      ctx.font = `700 ${s * 0.21}px -apple-system, sans-serif`
      ctx.fillText('Tue', cx, y + s * 0.34)
      ctx.fillStyle = '#1c1c1e'
      ctx.font = `300 ${s * 0.55}px -apple-system, sans-serif`
      ctx.fillText('9', cx, y + s * 0.86)
      break
    }
    case 'photo': {
      const petals = ['#ff9500', '#ffd60a', '#63e07c', '#30b0c7', '#0a84ff', '#bf5af2', '#ff6482', '#ff3b30']
      for (let i = 0; i < 8; i++) {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate((i * Math.PI) / 4)
        ctx.beginPath()
        ctx.ellipse(0, -s * 0.17, s * 0.075, s * 0.17, 0, 0, Math.PI * 2)
        ctx.fillStyle = petals[i]
        ctx.globalAlpha = 0.75
        ctx.fill()
        ctx.restore()
      }
      break
    }
    case 'cam': {
      ctx.fillStyle = '#3a3a40'
      roundRectPath(ctx, x + s * 0.36, y + s * 0.22, s * 0.28, s * 0.1, s * 0.03)
      ctx.fill()
      roundRectPath(ctx, x + s * 0.12, y + s * 0.3, s * 0.76, s * 0.46, s * 0.08)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.53, s * 0.16, 0, Math.PI * 2)
      ctx.fillStyle = '#11131c'
      ctx.fill()
      ctx.strokeStyle = '#9adfff'
      ctx.lineWidth = s * 0.02
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x + s * 0.79, y + s * 0.4, s * 0.035, 0, Math.PI * 2)
      ctx.fillStyle = '#ff3b30'
      ctx.fill()
      break
    }
    case 'yt': {
      roundRectPath(ctx, x + s * 0.13, y + s * 0.24, s * 0.74, s * 0.52, s * 0.12)
      ctx.fillStyle = '#ff0000'
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.42, y + s * 0.36)
      ctx.lineTo(x + s * 0.42, y + s * 0.64)
      ctx.lineTo(x + s * 0.64, y + s * 0.5)
      ctx.closePath()
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      break
    }
    case 'chart': {
      ctx.strokeStyle = FG
      ctx.lineWidth = s * 0.05
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x + s * 0.16, y + s * 0.78)
      ctx.lineTo(x + s * 0.84, y + s * 0.78)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.2, y + s * 0.66)
      ctx.lineTo(x + s * 0.38, y + s * 0.48)
      ctx.lineTo(x + s * 0.52, y + s * 0.58)
      ctx.lineTo(x + s * 0.68, y + s * 0.32)
      ctx.lineTo(x + s * 0.8, y + s * 0.4)
      ctx.stroke()
      break
    }
    case 'map': {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'
      ctx.lineWidth = s * 0.06
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x + s * 0.08, y + s * 0.74)
      ctx.lineTo(x + s * 0.44, y + s * 0.56)
      ctx.lineTo(x + s * 0.92, y + s * 0.64)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.3, y + s * 0.14)
      ctx.lineTo(x + s * 0.42, y + s * 0.56)
      ctx.lineTo(x + s * 0.36, y + s * 0.9)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.68, y + s * 0.47)
      ctx.lineTo(x + s * 0.68, y + s * 0.22)
      ctx.arc(x + s * 0.68, y + s * 0.22, s * 0.1, Math.PI, 0)
      ctx.closePath()
      ctx.fillStyle = '#ff3b30'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(x + s * 0.68, y + s * 0.22, s * 0.042, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      break
    }
    case 'weather': {
      ctx.beginPath()
      ctx.arc(x + s * 0.37, y + s * 0.36, s * 0.14, 0, Math.PI * 2)
      ctx.fillStyle = '#ffd60a'
      ctx.fill()
      ctx.fillStyle = FG
      ctx.beginPath()
      ctx.arc(x + s * 0.55, y + s * 0.6, s * 0.14, 0, Math.PI * 2)
      ctx.arc(x + s * 0.7, y + s * 0.63, s * 0.1, 0, Math.PI * 2)
      ctx.fill()
      roundRectPath(ctx, x + s * 0.41, y + s * 0.58, s * 0.4, s * 0.14, s * 0.07)
      ctx.fill()
      break
    }
    case 'note': {
      ctx.fillStyle = '#ffd60a'
      ctx.fillRect(x, y, s, s * 0.26)
      ctx.fillStyle = '#b8b8bd'
      for (let i = 0; i < 3; i++) {
        roundRectPath(ctx, x + s * 0.18, y + s * (0.42 + i * 0.17), s * 0.64, s * 0.05, s * 0.025)
        ctx.fill()
      }
      break
    }
    case 'clock':
    case 'watchface': {
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.36, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.strokeStyle = '#111113'
      ctx.lineWidth = s * 0.04
      ctx.stroke()
      ctx.strokeStyle = '#111113'
      ctx.lineWidth = s * 0.05
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx, y + s * 0.28)
      ctx.moveTo(cx, cy)
      ctx.lineTo(x + s * 0.66, y + s * 0.58)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.04, 0, Math.PI * 2)
      ctx.fillStyle = '#ff9500'
      ctx.fill()
      break
    }
    case 'calc': {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          roundRectPath(ctx, x + s * (0.19 + c * 0.24), y + s * (0.19 + r * 0.24), s * 0.15, s * 0.15, s * 0.04)
          ctx.fillStyle = c === 2 ? '#ff9f0a' : FG
          ctx.fill()
        }
      }
      break
    }
    case 'gear': {
      ctx.fillStyle = FG
      for (let i = 0; i < 8; i++) {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate((i * Math.PI) / 4)
        ctx.fillRect(-s * 0.05, -s * 0.42, s * 0.1, s * 0.18)
        ctx.restore()
      }
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.27, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.11, 0, Math.PI * 2)
      ctx.fillStyle = '#a7a7ad'
      ctx.fill()
      break
    }
    case 'disc': {
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.31, 0, Math.PI * 2)
      ctx.strokeStyle = FG
      ctx.lineWidth = s * 0.09
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.07, 0, Math.PI * 2)
      ctx.fillStyle = FG
      ctx.fill()
      break
    }
    case 'store': {
      ctx.strokeStyle = FG
      ctx.lineWidth = s * 0.075
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x + s * 0.27, y + s * 0.75)
      ctx.lineTo(x + s * 0.5, y + s * 0.25)
      ctx.lineTo(x + s * 0.73, y + s * 0.75)
      ctx.moveTo(x + s * 0.35, y + s * 0.57)
      ctx.lineTo(x + s * 0.65, y + s * 0.57)
      ctx.stroke()
      break
    }
    case 'video': {
      roundRectPath(ctx, x + s * 0.13, y + s * 0.3, s * 0.5, s * 0.42, s * 0.07)
      ctx.fillStyle = FG
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.63, y + s * 0.4)
      ctx.lineTo(x + s * 0.87, y + s * 0.28)
      ctx.lineTo(x + s * 0.87, y + s * 0.74)
      ctx.lineTo(x + s * 0.63, y + s * 0.62)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'heart': {
      ctx.beginPath()
      ctx.moveTo(cx, y + s * 0.84)
      ctx.bezierCurveTo(x + s * 0.08, y + s * 0.56, x + s * 0.15, y + s * 0.13, cx, y + s * 0.31)
      ctx.bezierCurveTo(x + s * 0.85, y + s * 0.13, x + s * 0.92, y + s * 0.56, cx, y + s * 0.84)
      ctx.closePath()
      ctx.fillStyle = '#ff2d55'
      ctx.fill()
      break
    }
    case 'wallet': {
      const cols = ['#ff9f0a', '#ff6482', '#5ac8fa']
      cols.forEach((col, i) => {
        roundRectPath(ctx, x + s * (0.18 + i * 0.05), y + s * (0.2 + i * 0.18), s * 0.64, s * 0.13, s * 0.05)
        ctx.fillStyle = col
        ctx.fill()
      })
      break
    }
    case 'home': {
      ctx.beginPath()
      ctx.moveTo(cx, y + s * 0.17)
      ctx.lineTo(x + s * 0.84, y + s * 0.5)
      ctx.lineTo(x + s * 0.16, y + s * 0.5)
      ctx.closePath()
      ctx.fillStyle = FG
      ctx.fill()
      roundRectPath(ctx, x + s * 0.3, y + s * 0.48, s * 0.4, s * 0.32, s * 0.03)
      ctx.fill()
      break
    }
    case 'folder': {
      roundRectPath(ctx, x + s * 0.14, y + s * 0.24, s * 0.34, s * 0.13, s * 0.04)
      ctx.fillStyle = '#ffd60a'
      ctx.fill()
      roundRectPath(ctx, x + s * 0.12, y + s * 0.34, s * 0.76, s * 0.44, s * 0.06)
      ctx.fillStyle = '#ffcc00'
      ctx.fill()
      break
    }
    case 'tv': {
      roundRectPath(ctx, x + s * 0.13, y + s * 0.22, s * 0.74, s * 0.56, s * 0.09)
      ctx.fillStyle = '#111113'
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.43, y + s * 0.37)
      ctx.lineTo(x + s * 0.43, y + s * 0.63)
      ctx.lineTo(x + s * 0.63, y + s * 0.5)
      ctx.closePath()
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      break
    }
    case 'pod': {
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.38, s * 0.09, 0, Math.PI * 2)
      ctx.fillStyle = FG
      ctx.fill()
      ctx.strokeStyle = FG
      ctx.lineWidth = s * 0.045
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.38, s * 0.2, Math.PI * 1.2, Math.PI * 1.8)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.38, s * 0.31, Math.PI * 1.2, Math.PI * 1.8)
      ctx.stroke()
      roundRectPath(ctx, x + s * 0.46, y + s * 0.6, s * 0.08, s * 0.16, s * 0.04)
      ctx.fill()
      break
    }
    case 'remind': {
      const cols = ['#ff9f0a', '#5ac8fa', '#ff6482']
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.arc(x + s * 0.25, y + s * (0.3 + i * 0.21), s * 0.055, 0, Math.PI * 2)
        ctx.fillStyle = cols[i]
        ctx.fill()
        roundRectPath(ctx, x + s * 0.37, y + s * (0.27 + i * 0.21), s * 0.47, s * 0.055, s * 0.027)
        ctx.fillStyle = '#c7c7cc'
        ctx.fill()
      }
      break
    }
    case 'game': {
      const cols = ['#ff6482', '#ffd60a', '#63e07c', '#5ac8fa']
      const pts = [[0.36, 0.36], [0.64, 0.36], [0.36, 0.64], [0.64, 0.64]]
      pts.forEach(([px, py], i) => {
        ctx.beginPath()
        ctx.arc(x + s * px, y + s * py, s * 0.14, 0, Math.PI * 2)
        ctx.fillStyle = cols[i]
        ctx.globalAlpha = 0.9
        ctx.fill()
        ctx.globalAlpha = 1
      })
      break
    }
    case 'news': {
      roundRectPath(ctx, x + s * 0.16, y + s * 0.18, s * 0.68, s * 0.15, s * 0.04)
      ctx.fillStyle = '#ff3b30'
      ctx.fill()
      ctx.fillStyle = '#b8b8bd'
      for (let i = 0; i < 3; i++) {
        roundRectPath(ctx, x + s * 0.16, y + s * (0.44 + i * 0.15), s * (i === 2 ? 0.45 : 0.68), s * 0.06, s * 0.03)
        ctx.fill()
      }
      break
    }
    case 'book': {
      roundRectPath(ctx, x + s * 0.15, y + s * 0.22, s * 0.33, s * 0.54, s * 0.05)
      ctx.fillStyle = FG
      ctx.fill()
      roundRectPath(ctx, x + s * 0.52, y + s * 0.22, s * 0.33, s * 0.54, s * 0.05)
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      ctx.fill()
      break
    }
    case 'globe': {
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.33, 0, Math.PI * 2)
      ctx.strokeStyle = FG
      ctx.lineWidth = s * 0.045
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(cx, cy, s * 0.15, s * 0.33, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.17, cy)
      ctx.lineTo(x + s * 0.83, cy)
      ctx.stroke()
      break
    }
    case 'pin': {
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.38, s * 0.16, 0, Math.PI * 2)
      ctx.fillStyle = '#30d158'
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x + s * 0.37, y + s * 0.46)
      ctx.lineTo(x + s * 0.63, y + s * 0.46)
      ctx.lineTo(cx, y + s * 0.8)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.38, s * 0.065, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      break
    }
    case 'person': {
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.36, s * 0.13, 0, Math.PI * 2)
      ctx.fillStyle = FG
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.86, s * 0.24, Math.PI, 0)
      ctx.fill()
      break
    }
    case 'bulb': {
      ctx.beginPath()
      ctx.arc(cx, y + s * 0.43, s * 0.18, 0, Math.PI * 2)
      ctx.fillStyle = FG
      ctx.fill()
      ctx.fillRect(x + s * 0.43, y + s * 0.63, s * 0.14, s * 0.05)
      ctx.fillRect(x + s * 0.45, y + s * 0.72, s * 0.1, s * 0.05)
      break
    }
    default: {
      ctx.beginPath()
      ctx.arc(cx, cy, s * 0.2, 0, Math.PI * 2)
      ctx.fillStyle = FG
      ctx.fill()
    }
  }
  ctx.restore()
}

function drawIcon(ctx, app, x, y, size, gloss) {
  const [, c1, c2, glyph] = app
  const r = size * 0.235
  const g = ctx.createLinearGradient(x, y, x, y + size)
  g.addColorStop(0, c1)
  g.addColorStop(1, c2)
  roundRectPath(ctx, x, y, size, size, r)
  ctx.fillStyle = g
  ctx.fill()
  ctx.save()
  roundRectPath(ctx, x, y, size, size, r)
  ctx.clip()
  drawGlyph(ctx, glyph, x, y, size)
  if (gloss) {
    // skeuomorphic sheen: bright top half fading down, slight floor shade
    const sheen = ctx.createLinearGradient(x, y, x, y + size)
    sheen.addColorStop(0, 'rgba(255,255,255,0.42)')
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.10)')
    sheen.addColorStop(0.55, 'rgba(255,255,255,0)')
    sheen.addColorStop(1, 'rgba(0,0,0,0.10)')
    ctx.fillStyle = sheen
    ctx.fillRect(x, y, size, size)
  } else {
    const shadeGrad = ctx.createLinearGradient(x, y, x, y + size)
    shadeGrad.addColorStop(0, 'rgba(255,255,255,0.10)')
    shadeGrad.addColorStop(1, 'rgba(0,0,0,0.06)')
    ctx.fillStyle = shadeGrad
    ctx.fillRect(x, y, size, size)
  }
  ctx.restore()
  roundRectPath(ctx, x, y, size, size, r)
  ctx.strokeStyle = 'rgba(0,0,0,0.14)'
  ctx.lineWidth = 1
  ctx.stroke()
}

function drawLabel(ctx, label, cx, y, size, gloss) {
  ctx.font = `500 ${size * (label.length > 9 ? 0.155 : 0.18)}px -apple-system, sans-serif`
  ctx.textAlign = 'center'
  if (gloss) {
    ctx.shadowColor = 'rgba(0,0,0,0.55)'
    ctx.shadowBlur = 3
    ctx.shadowOffsetY = 1
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 2
  }
  ctx.fillStyle = 'rgba(255,255,255,0.97)'
  ctx.fillText(label, cx, y)
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
}

// ---------------------------------------------------------------------------
// status bars
// ---------------------------------------------------------------------------

function drawSignalBars(ctx, x, baseY, h, color, count = 5) {
  ctx.fillStyle = color
  for (let i = 0; i < count; i++) {
    const bh = h * (0.35 + 0.65 * ((i + 1) / count))
    ctx.fillRect(x + i * (h * 0.32), baseY - bh, h * 0.2, bh)
  }
}

function drawBattery(ctx, x, y, w, h, dark) {
  ctx.strokeStyle = dark ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 1.4
  roundRectPath(ctx, x, y, w, h, h * 0.3)
  ctx.stroke()
  ctx.fillStyle = dark ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.55)'
  ctx.fillRect(x + w + 1.5, y + h * 0.3, 2.4, h * 0.4)
  ctx.fillStyle = dark ? 'rgba(0,0,0,0.75)' : 'rgba(255,255,255,0.95)'
  roundRectPath(ctx, x + 2, y + 2, (w - 4) * 0.68, h - 4, (h - 4) * 0.25)
  ctx.fill()
}

function drawStatusBar(ctx, W, H, era, notch) {
  const white = 'rgba(255,255,255,0.96)'
  if (era.bar === 'classic') {
    const sbH = Math.round(Math.min(46, Math.max(30, H * 0.045)))
    ctx.fillStyle = 'rgba(0,0,0,0.38)'
    ctx.fillRect(0, 0, W, sbH)
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fillRect(0, sbH, W, 1)
    drawSignalBars(ctx, W * 0.035, sbH * 0.72, sbH * 0.52, white, 5)
    ctx.fillStyle = white
    ctx.font = `700 ${sbH * 0.52}px -apple-system, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('9:41', W / 2, sbH * 0.74)
    drawBattery(ctx, W * 0.965 - 30, sbH * 0.26, 30, sbH * 0.48, false)
    return sbH
  }
  // modern: time left of the notch/island, cluster on the right
  const sbH = Math.round(Math.min(62, Math.max(42, H * 0.052)))
  ctx.fillStyle = white
  ctx.font = `600 ${sbH * 0.44}px -apple-system, sans-serif`
  ctx.textAlign = 'left'
  ctx.fillText('9:41', W * 0.115, sbH * 0.78)
  const baseY = sbH * 0.78
  let rx = W * 0.885
  drawBattery(ctx, rx - 27, baseY - sbH * 0.3, 27, sbH * 0.34, false)
  rx -= 38
  // wifi fan
  ctx.strokeStyle = white
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.arc(rx - 8, baseY, 4.5 + i * 4.5, Math.PI * 1.28, Math.PI * 1.72)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(rx - 8, baseY, 1.8, 0, Math.PI * 2)
  ctx.fillStyle = white
  ctx.fill()
  rx -= 30
  if (era.fiveG) {
    ctx.font = `600 ${sbH * 0.36}px -apple-system, sans-serif`
    ctx.textAlign = 'right'
    ctx.fillText('5G', rx, baseY)
    rx -= ctx.measureText('5G').width + 7
  }
  drawSignalBars(ctx, rx - 4 * (sbH * 0.36 * 0.32) - sbH * 0.36 * 0.2, baseY, sbH * 0.36, white, 4)
  return sbH
}

// ---------------------------------------------------------------------------
// the home-screen texture — canvas aspect matches the screen plane exactly,
// and the plane geometry carries normalised UVs, so the artwork fills the
// whole display edge to edge.
// ---------------------------------------------------------------------------

export function makeScreenTexture(phone, aspect) {
  const m = phone.model3d
  const era = ERAS[phone.id] || ERAS['iphone-x']
  const W = 512
  const H = Math.max(340, Math.round(W * aspect))
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const rand = seededRand(hashStr(phone.id))

  // wallpaper
  const g = ctx.createLinearGradient(0, 0, W * 0.3, H)
  g.addColorStop(0, m.wallpaper[0])
  g.addColorStop(1, m.wallpaper[1])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 5; i++) {
    const bx = rand() * W
    const by = rand() * H
    const br = 90 + rand() * 170
    const rg = ctx.createRadialGradient(bx, by, 0, bx, by, br)
    rg.addColorStop(0, 'rgba(255,255,255,0.20)')
    rg.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = rg
    ctx.fillRect(bx - br, by - br, br * 2, br * 2)
  }

  const gloss = era.style === 'gloss'
  const modern = era.bar === 'modern'
  const sbH = drawStatusBar(ctx, W, H, era, m.notch)

  // layout metrics — identical proportions for every generation, so icon
  // size is consistent across the whole line-up
  const pad = W * 0.082
  const gapX = W * 0.055
  const cols = 4
  const icon = (W - pad * 2 - gapX * (cols - 1)) / cols
  const labelH = icon * 0.27
  const rowPitch = icon + labelH + W * 0.032

  // dock first (grid must fit above it)
  const dockPad = W * 0.055
  const dockH = icon + dockPad
  const dockY = H - dockH - H * (modern ? 0.017 : 0.014)
  const dockX = W * 0.028
  ctx.fillStyle = gloss ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.22)'
  roundRectPath(ctx, dockX, dockY, W - dockX * 2, dockH, dockH * 0.26)
  ctx.fill()
  if (gloss) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)'
    ctx.fillRect(dockX + 8, dockY, W - dockX * 2 - 16, 1.5)
  }

  const dotsSpace = modern ? H * 0.016 + 8 : 0
  const gridTop = sbH + H * (m.notch === 'notch' ? 0.05 : m.notch === 'island' ? 0.045 : 0.028)
  const gridBottomLimit = dockY - dotsSpace - H * 0.008
  const rowsFit = Math.max(1, Math.floor((gridBottomLimit - gridTop + rowPitch - icon - labelH) / rowPitch))
  const rows = Math.min(era.rows, rowsFit, Math.ceil(era.grid.length / cols))

  let n = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = era.grid[n]
      if (!key) break
      const x = pad + c * (icon + gapX)
      const y = gridTop + r * rowPitch
      drawIcon(ctx, APPS[key], x, y, icon, gloss)
      drawLabel(ctx, APPS[key][0], x + icon / 2, y + icon + labelH * 0.82, icon, gloss)
      n++
    }
  }

  // page dots (modern)
  if (modern) {
    const dy = dockY - H * 0.016
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.arc(W / 2 + (i - 1) * 16, dy, i === 0 ? 4 : 3.4, 0, Math.PI * 2)
      ctx.fillStyle = i === 0 ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.4)'
      ctx.fill()
    }
  }

  // dock icons
  era.dock.forEach((key, c) => {
    const x = pad + c * (icon + gapX)
    const y = dockY + (dockH - icon) / 2
    drawIcon(ctx, APPS[key], x, y, icon, gloss)
  })

  // home indicator (full-screen era)
  if (modern) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    roundRectPath(ctx, (W - W * 0.36) / 2, H - 11, W * 0.36, 5.5, 2.75)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ---------------------------------------------------------------------------
// 3D model
// ---------------------------------------------------------------------------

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
  const glint = new THREE.Mesh(
    new THREE.CircleGeometry(r * 0.1, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
  )
  glint.position.set(r * 0.22, r * 0.24, 0.03)
  grp.add(glint)
  return grp
}

/** Build one procedural iPhone model from its data entry. */
export function buildPhone(phone) {
  const m = phone.model3d
  const W = m.width * S
  const H = m.height * S
  const D = m.depth * S
  const planR = m.radius * S
  const group = new THREE.Group()
  group.userData.phoneId = phone.id
  group.userData.halfHeight = H / 2
  group.userData.width = W

  const tag = (mesh) => {
    mesh.userData.phoneId = phone.id
    return mesh
  }

  // ---- body: extruded plan shape, so the corner radius is the real one and
  // the sides stay flat where the era calls for it. ExtrudeGeometry puts the
  // caps in material group 0 and the side walls + bevel in group 1, which
  // gives a genuine metal frame band distinct from the front/back faces. ----
  const bevel = Math.min((m.edgeBevel ?? 1.2) * S, D * 0.42)
  const capMat = new THREE.MeshPhysicalMaterial({
    color: m.backPanel, metalness: m.bodyMetalness * 0.55, roughness: m.bodyRoughness + 0.05,
    clearcoat: 0.7, clearcoatRoughness: 0.25, envMapIntensity: 0.9,
  })
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: m.frame, metalness: 1.0, roughness: m.frameRoughness ?? 0.3,
    clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 1.25,
  })
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(W, H, planR), {
    depth: D - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: 3,
    curveSegments: 24,
  })
  bodyGeo.translate(0, 0, -(D / 2 - bevel))
  const body = tag(new THREE.Mesh(bodyGeo, [capMat, frameMat]))
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  const front = D / 2
  const back = -D / 2

  // ---- screen geometry first: the texture canvas matches its aspect ----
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

  // ---- front glass ----
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#050507', metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1,
  })
  const frontGlass = tag(roundedPlane(W * 0.985, H * 0.99, planR * 0.94, glassMat))
  frontGlass.position.z = front + 0.0016
  group.add(frontGlass)

  // ---- screen: glossy, self-lit, clearcoat glass over the artwork ----
  const tex = makeScreenTexture(phone, sh / sw)
  const screenMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.48,
    roughness: 0.32,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    envMapIntensity: 0.75,
  })
  const screen = tag(roundedPlane(sw, sh, m.screenStyle === 'bezel' ? 0.008 : planR * 0.8, screenMat, true))
  screen.position.set(0, sy, front + 0.0042)
  group.add(screen)

  // ---- notch / dynamic island ----
  if (m.notch === 'notch') {
    const notchMat = new THREE.MeshBasicMaterial({ color: '#000000' })
    const notch = tag(roundedPlane(W * 0.52, H * 0.026, 0.03, notchMat))
    notch.position.set(0, sy + sh / 2 - H * 0.012, front + 0.006)
    group.add(notch)
    // earpiece slit inside the notch
    const slit = new THREE.Mesh(
      new THREE.BoxGeometry(W * 0.16, 0.008, 0.003),
      new THREE.MeshStandardMaterial({ color: '#1c1c20', roughness: 0.7 })
    )
    slit.position.set(-W * 0.05, sy + sh / 2 - H * 0.012, front + 0.0075)
    group.add(slit)
  } else if (m.notch === 'island') {
    const islandMat = new THREE.MeshBasicMaterial({ color: '#000000' })
    const island = tag(roundedPlane(W * 0.34, H * 0.021, 0.05, islandMat))
    island.position.set(0, sy + sh / 2 - H * 0.032, front + 0.006)
    group.add(island)
    const camDot = new THREE.Mesh(
      new THREE.CircleGeometry(W * 0.028, 20),
      new THREE.MeshStandardMaterial({ color: '#12233f', roughness: 0.2, metalness: 0.5 })
    )
    camDot.position.set(W * 0.115, sy + sh / 2 - H * 0.032, front + 0.007)
    group.add(camDot)
  }

  // ---- earpiece / front camera (bezel era) ----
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
    fcam.position.set(phone.id === 'iphone-2007' ? W * 0.17 : -W * 0.17, H * 0.435, front + 0.004)
    if (phone.id !== 'iphone-2007') group.add(fcam) // the original had no front camera
  }

  // ---- home button: near-flush, with a printed square glyph on the early
  // models and the Touch ID ring on the 5s ----
  if (m.homeButton) {
    const ringSeat = new THREE.Mesh(
      new THREE.CylinderGeometry(W * 0.098, W * 0.098, 0.006, 40),
      new THREE.MeshStandardMaterial({ color: '#232326', roughness: 0.5, metalness: 0.4 })
    )
    ringSeat.rotation.x = Math.PI / 2
    ringSeat.position.set(0, -H * 0.415, front + 0.002)
    group.add(ringSeat)
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(W * 0.088, W * 0.088, 0.009, 40),
      new THREE.MeshPhysicalMaterial({ color: '#0c0c0e', roughness: 0.15, clearcoat: 1 })
    )
    btn.rotation.x = Math.PI / 2
    btn.position.set(0, -H * 0.415, front + 0.0035)
    group.add(tag(btn))
    if (m.touchIdRing) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(W * 0.088, 0.008, 12, 48),
        new THREE.MeshStandardMaterial({ color: '#d8c690', metalness: 1, roughness: 0.22 })
      )
      ring.position.set(0, -H * 0.415, front + 0.007)
      group.add(ring)
    } else {
      const glyph = roundedPlane(W * 0.038, W * 0.038, 0.006, new THREE.MeshBasicMaterial({ color: '#5a5b60' }))
      glyph.position.set(0, -H * 0.415, front + 0.0085)
      group.add(glyph)
    }
  }

  // ---- back panel ----
  const backMat = new THREE.MeshPhysicalMaterial({
    color: m.backPanel, metalness: m.bodyMetalness * 0.8, roughness: m.bodyRoughness + 0.08,
    clearcoat: 0.5, envMapIntensity: 0.8,
  })
  const backPanel = tag(roundedPlane(W * 0.985, H * 0.99, planR * 0.94, backMat))
  backPanel.rotation.y = Math.PI
  backPanel.position.z = back - 0.0016
  group.add(backPanel)

  if (m.backBand) {
    const bandMat = new THREE.MeshStandardMaterial({ color: m.backBand, roughness: 0.5, metalness: 0.3 })
    const band = roundedPlane(W * 0.985, H * 0.3, planR * 0.6, bandMat)
    band.rotation.y = Math.PI
    band.position.set(0, -H * 0.345, back - 0.003)
    group.add(band)
  }

  // ---- rear cameras ----
  const camZ = back - 0.012
  const flashMesh = (r) => new THREE.Mesh(
    new THREE.CircleGeometry(r, 20),
    new THREE.MeshStandardMaterial({ color: '#f5eeda', roughness: 0.35, emissive: '#443f2c', emissiveIntensity: 0.4 })
  )
  if (m.cameras === 'single-topleft') {
    const l = lens(W * 0.052)
    l.position.set(-W * 0.33, H * 0.415, camZ)
    l.rotation.y = Math.PI
    group.add(tag(l))
    if (m.flash) {
      const f = flashMesh(W * 0.032)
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
      const f = flashMesh(W * 0.03)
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
      const f = flashMesh(W * 0.034)
      f.position.set(-W * 0.17, cy + W * 0.085, back - 0.016)
      f.rotation.y = Math.PI
      group.add(f)
      const mic = new THREE.Mesh(
        new THREE.CircleGeometry(W * 0.012, 12),
        new THREE.MeshStandardMaterial({ color: '#101014', roughness: 0.7 })
      )
      mic.position.set(-W * 0.17, cy - W * 0.085, back - 0.016)
      mic.rotation.y = Math.PI
      group.add(mic)
    }
  }

  // ---- side buttons: thin pills sitting on the frame edge ----
  const btnMat = new THREE.MeshStandardMaterial({ color: m.frame, metalness: 1, roughness: 0.3 })
  const addButton = (side, y, len, thick = 0.02) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.016, len, thick), btnMat)
    b.position.set(side * (W / 2 + 0.003), y, 0)
    group.add(b)
  }
  addButton(-1, H * 0.375, 0.032, 0.016) // mute switch / action button
  addButton(-1, H * 0.28, 0.055) // volume up
  addButton(-1, H * 0.185, 0.055) // volume down
  addButton(1, H * 0.3, 0.085) // power / side button

  // ---- bottom edge: charging port + speaker holes ----
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0a0a0c', roughness: 0.7, metalness: 0.2 })
  const widePort = phone.id === 'iphone-2007' || phone.id === 'iphone-4'
  const port = new THREE.Mesh(new THREE.BoxGeometry(W * (widePort ? 0.3 : 0.15), 0.018, D * 0.42), darkMat)
  port.position.set(0, -H / 2 - 0.002, 0)
  group.add(port)
  if (!widePort) {
    for (let i = 0; i < 5; i++) {
      for (const sideSign of [-1, 1]) {
        const hole = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.014, 0.013), darkMat)
        hole.position.set(sideSign * (W * 0.24 + i * W * 0.055), -H / 2 - 0.002, 0)
        group.add(hole)
      }
    }
  } else if (phone.id === 'iphone-4') {
    for (const sideSign of [-1, 1]) {
      const grill = new THREE.Mesh(new THREE.BoxGeometry(W * 0.16, 0.014, D * 0.3), darkMat)
      grill.position.set(sideSign * W * 0.3, -H / 2 - 0.002, 0)
      group.add(grill)
    }
  }

  group.traverse((o) => {
    if (o.isMesh) o.userData.phoneId = phone.id
  })
  return group
}
