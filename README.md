#  iPhone Legacy — A Love Letter to the iPhone

A fan-made tribute to six landmark iPhones, from the original iPhone of 2007 to
iPhone 17. Explore them in an interactive **3D carousel** (Three.js), then dive
into each phone's story — its specs, its features, and why it changed the world.

**Live site:** https://jaredturck.github.io/Apple-website/

## The six icons

| Year | Model | Why it's here |
|------|-------|---------------|
| 2007 | iPhone | The original. Multi-touch changes everything |
| 2010 | iPhone 4 | Glass-and-steel design icon, Retina display, FaceTime |
| 2013 | iPhone 5s | Touch ID and the first 64-bit smartphone chip |
| 2017 | iPhone X | All-screen design, Face ID, goodbye home button |
| 2020 | iPhone 12 | 5G, MagSafe and the flat-edge design reset |
| 2025 | iPhone 17 | ProMotion for everyone — the new standard |

## Highlights

- **Procedural 3D models** — every iPhone in the carousel is generated in code
  with Three.js (rounded bodies, canvas-painted home screens, era details like
  the chrome bezel, Touch ID ring, notch and Dynamic Island). No Apple assets.
- **Cover-Flow-style arc carousel** — drag, scroll or use the arrows; click any
  phone to open its page.
- **Rich detail pages** — spec sheet, feature story, "Why it was
  revolutionary", best bits, fun facts, and prev/next timeline navigation.
- **Apple-style design** — SF Pro system typography, glassmorphism, gradient
  accents, scroll-reveal animations and a 2007-vs-2025 comparison table.

## Tech

- React + Vite, Tailwind CSS v4, Three.js
- Hash-based routing (works perfectly on GitHub Pages)
- Deployed automatically to GitHub Pages by GitHub Actions on every push to
  `main` (`.github/workflows/deploy.yml`)

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build   # outputs to dist/
```

---

Unofficial fan project — not affiliated with or endorsed by Apple Inc.
iPhone and related marks are trademarks of Apple Inc.

Co-authored-by: Moose (Muse)
