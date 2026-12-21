# Project context

## Goal and current state

This project is expanding Ba Lăng Huyện, a Chinese autumn village environment using Three.js and WebGPU. The first scene reconstructs the supplied courtyard image. It is a working interactive 3D environment with unrestricted yaw, camera-relative WASD motion, pointer pan and zoom. There is currently no game loop, navigation system, collision system, persistence, multiplayer or streamed world.

All scene geometry, botanical atlas images and surface noise are generated locally from TypeScript. The entry screen uses an AI-generated photorealistic dawn ferry-wharf scene in `public/ba-lang-dawn.webp` (picked option 4, 2026-12-20; the earlier ink landscape `public/ba-lang.png` is no longer used) and local Dancing Script 700 WOFF2 subsets from @fontsource/dancing-script 5.3.1. The SIL Open Font License is in `public/dancing-script/LICENSE`. The offline packer embeds the artwork, license and fonts. No external generation API is required. The initial implementation did not use Tripo, Gemini or ElevenLabs because credentials were absent. Future asset sourcing is a separate production choice.

## Repository and entry points

Canonical repository is https://github.com/tranviethaidn/jx3d.

Start with `index.html` and `src/main.ts`. Build output lives in ignored `dist`. The standalone scene is regenerated as ignored `artifacts/san-thu.html`. Development runs at port 5188 and production preview at 4188.

An independent building study now has its own `house.html` entry and modules under `src/house`. It follows the owner's new analysis sheet and now replaces the western market through src/market.ts. See [HOUSE_STUDY.md](HOUSE_STUDY.md). The standalone study remains available for inspection. Build the courtyard first and then the house with `vite.house.config.ts`, which preserves the original distribution. Both entries are exported as separate offline HTML files by `scripts/standalone.mjs`.

| Module | Ownership |
| --- | --- |
| `src/space.ts` | Orthographic reference camera and image-to-world conversion |
| `src/controls.ts` and `src/controls.css` | Collapsible Vietnamese controls using the same actions as keyboard input. The CSS is bundled inline for offline playback |
| `src/weather.ts` | Rain geometry, sky and fog, wet paving and road shaders, layer 1 planar reflection pass |
| `src/viewer.ts` | Camera input, presets, portrait framing, animation toggle |
| `src/main.ts` | Assembly, lights, backend, quality tier, render loop and metrics |
| `src/village/` | Perimeter, roads, plaza, gardens, buildings, islands, bridges and wharves with mount/update/dispose |
| `src/village/fauna/` | 108 forest animals split equally among deer, pigs and golden cats, seeded navigation at 30 Hz, rigged models and camera tracking targets |
| `src/ground.ts` | Stone paving, gravel, dirt-road mask and mineral noise |
| `src/masonry.ts` | Batched geometry helpers and seeded RNG |
| `src/gate.ts` | Four-pier, three-opening stone paifang and its steps |
| `src/architecture.ts` | Hall, towers, walls, market, side houses, thatch and props |
| `src/foliage.ts` | Trees, shrubs, flowers, rocks, wind and airborne leaves |
| `src/botany-atlas.ts` | Canvas-generated foliage atlas |
| `src/people.ts` | Chickens, nearby goods and idle motion |
| `src/npc/` | 35 authored NPCs, the standalone character viewer, and placement on village surfaces |
| `src/finish.ts` | TSL weathering, HDR scene pass, GTAO and color grading |

## Spatial and visual contracts

Y is up and XZ is the horizontal ground plane. One unit is an assumed metre. Plaza y is 0, village dirt y is -0.08 and the paifang landing is 0.54. The entrance uses the supplied 10.4 m width and 7.8 m overall height. For the requested slender silhouette, the four posts are now 0.45 m square and the crossbeams sit higher. The central plaza has 20 × 19 aligned square courses at a 0.95 m pitch and separate oblong borders.

The village NPC layer keeps the X/Z anchors from `src/npc/positions.ts` and the model scale from `src/npc/tailoring.ts`. The scene uses half-resolution NPC texture atlases. The standalone viewer retains its original atlases and neutral poses. `footing.ts` indexes the mounted scene's walkable triangles and obstacle edges near those anchors. The standing pose fits the soles to the terrain at the original X/Z. The innkeeper's ankle targets sit 77 mm behind his hips on the narrow stair.

The shared seed and village clock drive `src/npc/schedule.ts`. Free roamers choose successive destinations and turn before walking. Explicit passages in `destinations.ts` guide five vendors through their entrances and a searcher through the ruined wall. The two people at the pharmacy share a conversation clock. The gardener follows the aisle and picks from both planted rows. `martial.ts` provides two forms each for the nine school members and the practitioner at the training grounds. Other daily gestures are in `choreography.ts`. `gait.ts` plants one foot at a time, and `rig.ts` solves the limbs and adjusts hip height for the stairs. Only small carried objects use `work-props.ts`.

Use `?npc=23&still` to inspect an anchor, `?npc=6&work` to follow the Shaolin disciple, or `?npc=31&work` to see the harvest. Pan, move with WASD or reset the camera to leave follow mode. Space pauses or resumes. `window.metrics.npcs` records initial contact data. `window.metrics.npcMotion` reports the current location, action, stance and grip errors. The time sampling and pose inspection hooks require `?npc-check`.

At 1793 × 877 the reference camera uses 46° azimuth from +Z, 28.35° depression and 34.5 pixels per metre in the image plane. The world origin projects near image pixel (860, 397). `at(u, v, y)` returns the position whose projection reaches the supplied image pixel at the supplied elevation. `referenceCamera()` and `setView()` are exported from `space.ts`.

Ground bounds are approximately X -10.72 to 11.15 and Z -9.02 to 9.86 for the plaza. Existing geometry is authored for a fixed location. Preserve this origin and use explicit region transforms when extending into adjacent areas.

Warm directional sunlight and a cooler hemisphere fill establish the look. Desktop uses a 4096² shadow map, MSAA and GTAO. Low tier uses 2048² shadows, updates them on camera motion and once every four frames at rest and omits GTAO. Material color and normals use TSL. Wind deformation is applied through node materials so the shadow path follows the deformation.

The walled village extents are X -67 to 41 m and Z -43 to 52 m. The courtyard remains the default view. Keys 5–9 frame the village and its architectural districts. The expanded lot dimensions come from the workspace layout and the supplied aerial and district images.

The training ground outside the north gate is at world X −33, Z −98, Y 0.38 m. Its terrace, approach and reserved habitat are defined by `src/village/training-site.ts`. The T key, location dropdown and `?view=training` share the same viewer preset. Equipment and scenery are built in `training-gear.ts` and `training.ts`. Sandbags use scene time for their idle swing.

The regional frame in `src/village/coast.ts` has its origin at (-13, 4.5) and its XZ axes rotated 46° about Y. Map u increases rightward and v downward in the M view. Main paths pass through the four existing wall openings. Paths to the north and east terminate at timber wharves. The south road crosses to the peach islands. The west road stops at the western edge. The grid covers 376 × 376 m including water, with an irregular landmass roughly 310 × 320 m. Water is at y = -0.66. Ground, surf and planting are derived from a common signed shore field. The water shader uses the same controllable time as the wind.

Layer 2 bakes a static landing height map for precipitation.ts. Roof generators register channels in runoff.ts. wet-ground.ts handles the puddles. Rain uses the same clock as wind and wildlife. A paused weather edit requests a new frame. The orthographic mirror renders selected shadow casters with separate fill lighting on layer 1. Keep roads, paving and other consumers of its render target off that layer. The cached mirror updates on camera changes and approximately four times per second at rest. Reflections fade to sky at map scale. Rain uses a two-frame desktop shadow interval at rest.

The view in portrait format is intentionally different. It looks along the gateway/hall axis. Keyboard controls and query parameters are documented in the root README.

## Evidence and known limitations

Source reference is [reference.png](../artifacts/reference.png). Initial render is [hero.png](../artifacts/qa/hero.png). The tracked [comparison page](../artifacts/compare.html) can be opened locally and does not need the skill checkout.

The initial [report](../artifacts/qa/report.json) and [evidence notes](../artifacts/final-evidence.md) recorded a successful production run on Windows and Chrome 159, with WebGPU on NVIDIA Ampere. At 1920 × 1080 the measured requestAnimationFrame rate was about 60 fps across three seconds, with 100 draw calls and approximately 1.48 million submitted triangles including extra passes. This is not a mobile or universal hardware benchmark.

Visual differences remain in foliage, roof shape, carving detail, stone wear and hidden surfaces. The original courtyard was composed for its reference view. The camera can now orbit 360° and pan to both docks and the islands. The pitch and target bounds keep the view on the region. Rendering statistics report whole passes and are not simply unique visible mesh counts.

Important technical debt includes large courtyard vegetation batches, a monolithic architecture factory, the lack of a disposal lifecycle for the original courtyard and a broad traversal-based material finishing pass. `finish.ts` identifies some roles by names and shares converted materials by source material. Make those contracts explicit when adding materials with distinct roles. When extending the shore, update the target bounds in `viewer.ts` and the size of the field and traffic mask.

## Extension approach

Project-specific skills live under [.skill](../.skill/README.md). Their catalog and AGENTS.md route tasks to reference architecture, rendering, world expansion, environment, interaction and QA guidance. Keep mutable transforms and measured budgets in source/evidence as the authority. Update the relevant skill only when the implementation contract or reusable workflow changes.

Add a region at a time, with its local origin, bounds, content factory, update callback and cleanup. Keep the initial courtyard camera as a reproducible reference while adding region-specific presets. Start with a representative finished section, then expand the kit.

Introduce region-level batching and frustum culling before increasing world density substantially. Profile shadow coverage, foliage overdraw, GPU memory and frame time as the view expands. Add LOD and loading boundaries where measurements justify them. Decide how shared geometry and materials are owned before implementing unloading.

If gameplay is requested, add it as a separate system using world coordinates and independent collision geometry. The camera reference and rendering setup should remain inspectable without gameplay progress.
