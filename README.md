# DEAD ZONE: APOCALYPSE

Mobile-first top-down zombie survival game.

## Rendering engine — Build 011
- Lightweight Canvas 2D renderer; no Three.js/WebGL scene graph.
- High-detail top-down city blocks, roads, weathered rooftops, abandoned vehicles, trees and street props.
- Camera follows the survivor through a large city map.
- Procedurally drawn survivor and infected sprites with shadows, layered clothing, hit flashes and weapon details.
- Gunfire tracers, muzzle flashes, impact particles and persistent blood marks.
- Rendering resolution is capped for mobile performance.

## Controls
- Right-side movement joystick.
- Left-side hold-to-fire button.
- Separate reload button.
- Desktop: WASD, mouse aim, Space to shoot, R to reload.

## Gameplay retained
- Health, ammunition, reload timing, zombie variants, chasing behavior, hit points, kills and threat indicator.
- Zombies remain in the world after defeat.
- This is an incremental engine migration. Actual device performance and visual quality still require testing on the target Android phone.
