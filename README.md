# DEAD ZONE: APOCALYPSE

Mobile-first 3D zombie survival prototype built with Three.js.

## Build 004 — controls and combat foundation
- Reworked the survivor into an articulated humanoid with pivoted arms and legs.
- Added a visible handgun mounted to the right hand and aligned with the character's aim.
- Added independent left movement and right aiming touch sticks; movement is camera-relative.
- Character turns toward the aim direction while moving independently.
- Added firing-lane hit detection, bullet tracers, muzzle flash, blood particles and impact stains.
- Improved zombie movement animation and camera follow/occlusion handling.
- Preserved health, ammunition, reload, kill counter, threat indicator and desktop WASD/Space/R controls.

## Controls
- Mobile: left stick moves, right stick aims, FIRE shoots, RELOAD reloads.
- Desktop: WASD moves, mouse aims, Space shoots, R reloads.

## Publish with GitHub Pages
Use Settings → Pages → Deploy from a branch → main → /(root).

## Prototype scope and limitations
This is a substantial gameplay foundation update, not a finished AAA production. Character geometry remains procedural; authored scanned assets, advanced skeletal animation, navigation mesh, audio, weapon inventory, missions and save progression remain future milestones. Three.js is loaded from jsDelivr, so an internet connection is required on first load.
