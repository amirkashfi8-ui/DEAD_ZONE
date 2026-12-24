# DEAD ZONE: APOCALYPSE

Mobile-first 2.5D/3D zombie survival project.

## Current mobile controls — GTA-style
- One movement joystick on the right side.
- One large hold-to-fire button on the left; holding it fires continuously.
- The survivor fires in the direction they are facing. Moving changes facing direction; when stationary, the last facing direction is retained.
- Reload remains a separate button.
- Desktop: WASD moves, mouse aims, Space shoots, R reloads.
- Movement joystick uses a small dead zone, pointer capture, and pointer cancellation handling to reduce accidental movement and stuck inputs.

## Development order
1. Stabilize touch controls, movement, camera follow, combat and mobile performance.
2. Replace procedural-looking city/character assets with authored textured assets and improved lighting.
3. Add zombie archetypes and behavior.
4. Add selected enterable interiors and their loot.
5. Add scavenging, weapons, ammunition, equipment progression, health/medkits and temporary safe spots.
6. Add random missions, day/night, weather, audio and persistence/performance limits for corpses and destructible props.

## Current limitations
The current scene remains an early prototype using procedural Three.js geometry and generated textures. It is not yet a finished production game. Real authored 3D assets, interior scenes, audio, mission progression and persistent save/load are future milestones.
