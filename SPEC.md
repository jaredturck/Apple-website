# Apple Website — Specification

Agreed with Jared, 25 Dec 2026 (spec discussion — no coding until Jared says go).

## Stack & hosting
- Repo: `jaredturck/Apple-website` (private, blank, created by Jared 25 Dec 2026)
- React + Tailwind CSS, frontend only, no backend
- Three.js for the 3D carousel
- Hosted on GitHub Pages, deployed via a GitHub Actions workflow

## Commits
- Jared's GitHub account is a free (non-paid) account; the repo stays private while building and will be made public once the website is built, so GitHub Pages can serve it
- Muse's commits to the repo should identify Muse as co-author: add a `Co-authored-by: Moose (Muse)` trailer to commit messages (Jared's request, 25 Dec 2026)

## Deployment (in scope for Muse to set up)
- A GitHub Actions workflow (`.github/workflows/`) that on push to `main`: installs dependencies, builds the React app, and deploys the build output to GitHub Pages using GitHub's official Pages actions
- Vite `base` path set for the repo name so assets load correctly on Pages
- Caveat to verify at build time: GitHub Pages on a **private** repo requires GitHub Pro (or Team/Enterprise) — if Jared's account doesn't have it, the fallback is making the repo public when he's ready to publish

## Concept
- Homepage centrepiece: an animated 3D carousel in Three.js showing iPhones as 3D models
- User can move between the iPhones in the carousel; clicking one opens that iPhone's page with its cards and information

## Design & aesthetic — the top priority
- The site is a love letter to Apple: its whole purpose is to show off how amazing the iPhones are
- Apple-style design language: clean, polished, design-and-UI-first, the way Apple obsesses over how products look and feel
- Lots of images and visuals throughout; generous use of fancy CSS (smooth animations, transitions, polish)
- Visually pleasing above all — if a page looks plain, it isn't finished

## Carousel behaviour (the centrepiece)
- Layout: a curved arc (Cover Flow style), not a full ring — with six phones a ring looks sparse and half face away; the arc keeps every phone visible, the centre one large and facing the viewer, neighbours angled away (Muse's recommendation, agreed 25 Dec 2026)
- Built in Three.js; each iPhone is a 3D model in the carousel
- Move between phones by swiping/dragging (and scrolling); the carousel animates between them
- Clicking/tapping a phone selects it and loads that phone's page in React, rendering that device's components and information

## The line-up (six landmark models)
1. iPhone (original, 2007) — the beginning; multi-touch
2. iPhone 4 (2010) — glass/steel redesign, Retina display, FaceTime
3. iPhone 5s (2013) — Touch ID, first 64-bit chip
4. iPhone X (2017) — all-screen, Face ID, home button removed
5. iPhone 12 (2020) — 5G, MagSafe, flat-edge design
6. iPhone 17 (2025) — the latest

## 3D models
- Muse creates the models itself (procedurally in Three.js) — Apple's real models can't be used
- Each model should look like its iPhone: proportions, screen, colours, era details (home button / notch / Dynamic Island etc.)

## Per-iPhone page content
- Spec sheet card (display, chip, camera, storage, launch iOS, etc.)
- Paragraph on the main features
- Release info: when it launched, the software it ran
- "Why it was revolutionary" — what made the phone a landmark
- The biggest/best things about the phone
- Fun/interesting facts
- Timeline context (model before/after)

## Imagery
- Generate a couple of images for the site so pages aren't text-only — visually pleasing artwork (e.g. hero/background art, per-era visuals)

## Possible extra (Muse's suggestion, not yet agreed)
- A comparison view: original iPhone vs latest, side by side
