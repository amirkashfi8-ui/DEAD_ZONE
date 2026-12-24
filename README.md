# DEAD ZONE: APOCALYPSE

Mobile-first 3D zombie survival prototype built with Three.js.

## Build 005 — mobile controls and city pass
- Mobile controls are reversed as requested: the right-side stick moves the survivor.
- Dragging on the left side aims; holding the touch fires automatically. There is no separate fire button or second aiming stick.
- Expanded the playable street and city footprint, moved building rows farther from the road and widened player movement bounds.
- Improved environmental lighting, shadow coverage, exposure and atmospheric fog.
- Buildings intersecting the camera-to-player sightline are hidden together so they cannot cover the survivor.
- Defeated zombies remain on the ground as persistent corpses.
- Preserved reload, health, ammunition, kill counter, threat indicator and desktop WASD/mouse/Space/R controls.

## Controls
- Mobile: right stick moves; touch and drag on the left side to aim and fire; RELOAD button reloads.
- Desktop: WASD moves, mouse aims, Space shoots, R reloads.

## Publish with GitHub Pages
Use Settings → Pages → Deploy from a branch → main → /(root).

## Prototype scope and limitations
This is still a prototype, not a finished AAA production. Character and environment assets are currently procedural Three.js geometry. High-end character models, authored zombie rigs and animation, detailed environment assets, navigation mesh, audio and mission progression remain future milestones. Three.js is loaded from jsDelivr, so an internet connection is required on first load.
