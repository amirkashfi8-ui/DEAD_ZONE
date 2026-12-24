# DEAD ZONE: APOCALYPSE

A mobile-first, isometric 3D zombie-survival prototype built with Three.js.

## Play locally
Serve this folder over HTTP (ES modules require a web server):
`python -m http.server 8000`, then open `http://localhost:8000`.

## Publish with GitHub Pages
1. Open **Settings → Pages**.
2. Select **Deploy from a branch**.
3. Choose branch **main** and folder **/(root)**, then Save.
4. Open the published Pages URL after deployment completes.

## Controls
- Mobile: left virtual stick to move, FIRE to shoot, RELOAD to reload.
- Desktop: WASD to move, Space to shoot, R to reload.
- Tap/click the field to aim.

## Build 002 update
- Added layered field gear to the survivor silhouette: armored vest, shoulder plates, radio pack, straps, belt and sidearm detail.
- Added distinct infected damage accents, glowing eyes, exposed-bone detail and more readable silhouettes.
- Updated the service-worker cache version so installed copies can receive the new build.

## Prototype scope
Isometric 3D scene, atmospheric fog and rain, procedural survivor/zombie meshes, basic pursuit AI, health/ammo/kills HUD, and touch controls.

## Important
This is an early playable prototype, not a finished AAA game. Character and environment meshes are procedural placeholders. Further milestones include authored 3D assets, animation rigs, collision/navigation, audio, weapon feedback, and mission progression. Three.js is loaded from jsDelivr, so an internet connection is required on first load.