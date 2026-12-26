# CTB Project - Allen & Jason

Website for **My Little World**, a CTB social-impact project: a calm, walkable 3D world where players place an object from home and tell its story, to build understanding across regions and cultures.

## Files
- `index.html`: page content
- `style.css`: styles (light and dark)
- `world.js`: the 3D walkable plaza on the opening page (Three.js r128 from cdnjs)
- `viz.js`: section visuals: photo-to-splat morph, world-model demo, timeline, pilot animation
- `play/`: the playable game, opened by the Play tab (`game.js` engine, `stories.js` residents and dialogue, `plaza.glb` plaza exported from Allen’s Blender model; Three.js r180 from jsDelivr)

## Run locally
Run `npx serve .` from this folder. The game does not load from `index.html` opened as a file.

## Deploy
Static site, no build step. On Vercel, import this repo with Framework preset "Other" and leave the build command empty.
