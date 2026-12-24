# DEAD ZONE — APOCALYPSE

## Rebuild 001 — Foundation
A clean mobile-first Canvas 2D foundation. The previous implementation remains available in Git history.

### New foundation
- Fixed city grid with clearly separated road corridors, sidewalks and building parcels.
- Building footprints are solid and share their geometry with player/zombie collision checks.
- Abandoned vehicles are generated only on road lanes and block movement.
- Crosswalks, curbs, lane markings and distinct asphalt/concrete surfaces.
- Mobile-first portrait layout with right-side movement joystick and left-side fire/reload.
- Lightweight Canvas renderer with capped device pixel ratio.

### Current scope
This is the foundation pass: city layout, movement, collision, basic combat, health and ammunition. Interior spaces, mission progression, day/night and persistent saves are not yet implemented.

### Controls
- Mobile: right joystick to move; hold FIRE to shoot; RELOAD above FIRE.
- Desktop: WASD to move, mouse to aim, Space to shoot, R to reload.

### Test status
Code has been committed to GitHub. Real-device visual, collision and performance testing is still required.
