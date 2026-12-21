# Current project handoff

## Intent

Expand the current Three.js / WebGPU autumn courtyard into a substantially larger scene. Keep the initial location and reference view as a visual baseline while adding regions.

## Weather controls and offline build

The options panel now groups sunrise, noon and the original afternoon under Nắng, regular rain and gusty storms under Mưa, and separate 0–100% snowfall and coverage sliders under Tuyết. The rain and snow particles share a seed buffer and an overhead height map. The snow material uses slope, exposure and wear to keep sheltered surfaces and paths readable. Coverage is manual and stays fixed over time. Storm gusts animate branches and leaf tips along the rain direction. The UI retains each group's settings during the session.

Rebuilt `artifacts/san-thu.html` and checked the local file in an offline Chrome context. The default courtyard capture matched the training build byte for byte. All five [verification scenarios](integration-review/seasons-check/report.json) passed, including WebGPU, an emulated touch viewport with WebGL2, and the two snow sliders at opposite extremes. See [storm and snow video](integration-review/seasons/weather.mp4), [dawn](integration-review/seasons/dawn.png), [noon](integration-review/seasons/noon.png), [afternoon](integration-review/seasons/afternoon.png) and [snow controls](integration-review/seasons/snow-ui.png). No commit or deployment.

## North training ground

Added a graded forest terrace and a dirt spur off the north road at the marked location. T, the location menu or `?view=training` opens the yard. Six wrapped posts, four wooden dummies and three gently swinging cloth bags surround the open drill space. Props are environmental and have no combat handling. The site is excluded from animal routes.

Production build, [five Chrome scenarios](integration-review/training-check/report.json), offline sun and rain inspection and three 300-second wildlife simulations passed. See [approach](integration-review/yard/north.png), [equipment tour](integration-review/yard/training.mp4) and [wet ground](integration-review/yard/wet.png). Local edits only, no commit or deployment.

## Rain detail pass

Added seeded wind-driven drops with a static overhead landing map, roof channels and ballistic runoff, wet highlights and angle-dependent filtered reflections with wave distortion. Roof spray uses approximate contact heights for small obstacles. The [Chrome suite](integration-review/downpour/report.json) passed across WebGPU and WebGL2. Rebuilt and recorded [the hall and square](integration-review/rain.mp4) after clamping the edge opacity on runoff. Local changes only.

## Weather and controls

The collapsible Tùy chọn menu in Ba Lăng Huyện provides sun and rain, intensity and a reflection switch, camera actions, destinations, wildlife tracking and animation pause. Press H to hide or show everything and Esc to collapse the panel. Touch users can hide the interface and tap the scene to recover it. Try `?rain&ui=open` or `?rain&ui=0`. Sunshine remains the default.

The seeded rain triangles and puddle rings share scene time. Wet roads and courtyard stones use TSL and a cached planar reflection of architecture and vegetation. The mirror fades to a sky approximation at distant zooms. Reflection quality is reduced on the low tier. [Offline WebGPU test](integration-review/rain-offline/report.json) covered rain, full intensity, reflections, sunshine, the gate view, hiding the UI and pausing. [Desktop rain](integration-review/rain-offline/rain-ui.png) and [touch UI](integration-review/rain-final/mobile-rain-ui.png) show the result.

The initial [full-quality Chrome run](integration-review/rain-final/report.json) under sustained GPU load had two timeouts and an animal movement check that sampled before enough simulation time elapsed. Mobile WebGL2 checks passed. The test now waits for the simulation clock before measuring travel. The [targeted high-tier WebGPU check](integration-review/rain-high/report.json) also passed on the production preview. The [low-tier rerun](integration-review/rain-low/report.json) passed all five scenarios without warnings. Restoring sunshine exactly reproduced the reference luma. Rain with reflections measured 59.95 RAF fps over three seconds at 1920 × 1080, but concurrent GPU load fluctuated substantially so these timings are unsuitable for mode comparisons. Build succeeded. No deployment was performed.

## Ba Lăng Huyện

The latest gate pass keeps the 10.4 m landing and 7.8 m overall height, narrows shafts from 60 to 45 cm, reduces the stone bases and roof mass, and raises the underside of the carved crossbeams. The old stone finish includes damp streaking and mottled lichen. Wildlife now totals 108 animals, 36 per species. The previous 54-animal entry below is historical.

The entry screen uses a new original ink landscape, local Vietnamese Dancing Script type, red seal, sword ornament and loading bar. Loading tracks scene construction milestones and ends after the first rendered frame. The production bundle and offline HTML include all artwork and font resources. No deployment was performed.

Build, [production Chrome verification](integration-review/ba-lang/report.json), offline desktop and portrait checks and three 300-second navigation simulations passed. A separate desktop Chrome WebGPU 1920 × 1080 courtyard sample recorded [48.25 RAF fps](integration-review/ba-lang/isolated.json) with the doubled population. This is lower than the earlier 54-animal run. [Loading screen](integration-review/ba-lang/loading.png) and [gate](integration-review/ba-lang/paifang.png) show the current artwork.

## Forest wildlife

Added 18 spotted deer (stags and does), 18 white pigs and 18 golden cats to the outer forest in `src/village/fauna`. Four shared mesh templates, one coat atlas and individual skeletons animate gait, grazing, sniffing, ear flicks and tails. The first three animals start together in an open glade. Others spawn across the woods. F follows successive animals. WASD releases the camera. Use `?view=forest` or append `&seed=2308` to change the distribution. No combat or HUD was added.

Build passed. `node scripts/verify-wildlife.mjs` ran three five-minute simulations, including a deterministic replay. After increasing clearance for spawning, every animal moved and sampled positions stayed clear of the village, water, trees, large rocks, road surfaces and other animals. Checks use approximate footprints. The follow view thins foreground foliage. See local captures under `artifacts/integration-review/wildlife`. Work remains local.

## Paifang, village and coastal expansion · 2026-12-19

The newest five supplied images govern the gateway, paving zones, mixed orchard, west ruin and larger region. The original courtyard still opens at its calibrated angle. Human NPCs are gone. Yard goods and chickens remain. Village roofs, woodwork, attached wings, masonry, open-sided work areas, walls, plantings and the cart yard follow the earlier aerial references.

- `src/gate.ts` and `src/paifang-relief.ts` implement a 10.4 m wide limestone paifang. The 3.6 m landing excludes the steps, the 7.8 m height starts at the dirt and the 2.4 / 3.8 / 2.4 m bay measures are interpreted as column centre spacings. Reliefs include dragons, clouds, flower crests, scroll bases, brackets and stone tiles.
- `src/village/plaza.ts` aligns square paving at 0.95 m pitch in both directions. Perimeter and hall walks use longer rectangular stones. Surface wear includes uneven joints, chips, fractures, patina and broken moss patches.
- `src/village/orchard.ts` contains the bamboo enclosure, central aisle, 22 varied trees and four intercropped vegetables in raised beds. The western pair retains the right building and the left wing has exposed broken rafters, a fallen roof, irregular wall and rubble in `ruin.ts`.
- `coast.ts`, `paths.ts`, `waterfront.ts` and `landings.ts` share the illustrated map frame. North and east paths reach roofed wharves with moored sampans. The south path crosses to the peach islands. Five footbridges link the banks and islands. The west road reaches the outer edge. The 376 m square terrain grid and 534 m world-space road texture cover the rotated footprint. The new terrain dimensions and the precise shoreline are inferred from the supplied perspective.
- `src/viewer.ts` supports camera-relative WASD and continuous drag yaw. M or `?view=map` frames the region. N, E, I and V go to north wharf, east wharf, the main bridge and west road. O shows the orchard. Home returns to the courtyard. The sun follows the current target, and leaf normals light both sides during an orbit. Movement is a camera control, with no collision or player simulation.

Production build and Chrome 159 verification passed. [Report](integration-review/coastal/report.json) has zero browser errors and warnings. Four quarter turns, WASD, Home with zero luminance difference, animation and portrait WebGL2 emulation passed. At the 1920 × 1080 courtyard, desktop WebGPU recorded 305 draws, 5.17M submitted triangles and 59.95 requestAnimationFrame fps in this three-second sample. Full-map rendering is heavier. Real mobile performance has not been measured. Vite reports its usual chunk-size advisory. [Offline route checks](integration-review/coastal/offline.json) followed all four routes with camera key events, checked ten bridge ends and loaded `artifacts/san-thu.html` in offline Chrome. [Regional view](integration-review/coastal/offline-map.png), [court](integration-review/coastal/hero.png), [gate](integration-review/coastal/paifang.png), [orchard](integration-review/coastal/orchard.png), [ruin](integration-review/coastal/west-lane.png) and other images are local. Production preview runs at 4188 while the preview process is active. No push or deployment was performed.

## Village exterior finish · 2026-12-18

Used Master Plan v5 as encoded in `src/village/types.ts`, the latest aerial overview (`Mossy Stone Village Aerial View.png`), and the district images under `artifacts/scene reference`. Kept the 108 × 95 m walled footprint, gate approaches, plaza reference camera, installed rural house and rear compound.

Replaced the seven outer-lot massing studies with batched exterior models in `src/village/buildings.ts`. The kit adds coursed tile and thatched roofs, eave trim, lattice, plinths and entries. Lot-specific work includes academy veranda and paved skywell, a masonry well with timber support and bucket, an open workshop with fractured stone walls and rafters next door, a post-supported balcony, wagon sheds with a spoked cart and a stone cottage with a chimney, wheel and stepping stones. Each lot keeps a separate cullable mesh and uses the village layer disposal contract.

Keys 5–9 cover the overview, academy, west lane, orchard and sheds, and southeast cottage. `Home` restores the courtyard. The production browser suite now captures all five village views as well as the original courtyard, input, motion and fallback coverage. See `artifacts/integration-review/village-finish-final/report.json` for current measurements and captures. Chrome 159 passed with zero errors or warnings. Desktop WebGPU at 1920 × 1080 recorded 210 draws, 4.70M submitted triangles and 59.95 requestAnimationFrame fps over three seconds. Forced WebGL2 passed in portrait emulation. Home returned to identical pixels within the run. Against the previous integration hero, 1.66% of pixels changed by more than five luminance levels. Historical baseline evidence remains in `artifacts/qa`.

The finish covers exterior scene viewing. Wall details and dimensions are inferred from the supplied images. Earlier work and this finish are local on `codex/standalone-rural-house`, with the remote-tracking `origin/main` at `acf0b1d` when checked.

## Earlier work

- Added seven project-local skills under `.skill`, adapted from the upstream threejs-game-skills workflows for this repository. AGENTS.md routes agents to the catalog. The pack includes relevant references, UI metadata, provenance/license and a self-contained structural/link validator. No global skill installation is required.

- Interactive courtyard, architecture, paifang, ground, foliage, people and environmental motion are implemented.
- Production build and standalone offline HTML were verified.
- Initial visual and input checks passed on desktop Chrome WebGPU and portrait WebGL2 emulation. Evidence is in `artifacts/qa/hero.png`, `artifacts/qa/report.json` and `artifacts/final-evidence.md`.
- Added root agent instructions, project context, a development/deployment runbook and build CI.
- The skill checkout remains local and is ignored, along with repeatable build and video output.

## Earlier requests and integration

The first market refinement was rejected and requested its full rollback. That trial was removed, returning the courtyard to its published baseline.

An earlier request was to rebuild the house independently from a newly supplied architecture analysis sheet, without inserting it into the courtyard. Branch `codex/standalone-rural-house` adds `house.html`, `src/house`, its reference image, an offline export and targeted verification. Read `docs/HOUSE_STUDY.md` for inferred geometry. Build and `npm run verify:house` passed on production WebGPU and forced WebGL2, including offline loading, cutaway controls and unchanged courtyard pixels. Generated evidence is local under `artifacts/house-review`. The old market was then replaced with this house, adjusting the house's position and dimensions in the courtyard to match the reference image. Integration is implemented through `src/market.ts` at scale `(0.72, 0.88, 0.77)` and yaw `0.008`, with workshop midpoint `(10.7, 0, 6.2)` anchored at reference pixel `(403, 235)` (`y = -0.08`). Presentation-only geometry is excluded and authored materials preserved. The eastern courtyard shrub at `(554, 276)` and nearby planting beds in `src/foliage.ts` sit cleanly outside the resized east gable.

Following full village reference mapping (`X ∈ [-67, +41] m`, `Z ∈ [-43, +52] m`, 4 cardinal gates), the 4-stage village expansion foundation was implemented and refined under `src/village/` and `src/`:
1. **Natural dry-stone perimeter (`src/village/perimeter.ts`)**: Four spatially batched irregular stacked-fieldstone wall runs (`Masonry.stone`) with undulating crest height, loose cobbles, organic rubble corner clusters, and widened boulder gate heads at the 4 open gates (`North`, `South`, `West`, `East`).
2. **Terrain, roads & ground cover (`src/ground.ts`, `src/finish.ts`, `src/village/terrain.ts`)**: Expanded ground plane and `roadMask` to `220 × 220 m` (`2048 × 2048`), routed the NW road cleanly west of `Kho sau chợ` toward `Minh Đức Thư Viện`, added 7 tilled orchard rows, wooden fences, road-shoulder river-pebble gravel, elliptical shrub/wildflower clumps, grass swathes, leaf litter, and gate-clear garden boulders.
3. **Inner-focused multi-scale trees (`src/village/trees.ts`, `src/village/foliage-kit.ts`, `src/foliage.ts`)**: Relocated colliding off-screen courtyard trees/beds/rocks (including clearing the East Gate boulders) and populated multi-scale inner village groves (hero canopy giants `7.6–10.4 m`, medium groves `4.6–6.9 m`, understory saplings `2.1–3.6 m`, `7 × 6` orchard trees, red maples, pink blossoms) with a lighter outer framing belt.
4. **Rear compound & blockouts (`src/architecture.ts`, `src/village/blockouts.ts`)**: Rebuilt `Khu Hậu Viện Chính Điện` directly in `src/architecture.ts` using authored courtyard assets (`wallWorld`, `houseWorld`, West orange wing, `Hậu Đường`, corner pavilions, 2 inner shrines, casks/jars) and initially added massing blockouts for `Kho sau chợ` (`5.4 × 3.5 m` beside `Chợ chữ L`), `Minh Đức Thư Viện` (scaled `-10%`), `Nhà Tranh & Giếng Đá`, `Cụm Tây Hoang Phế`, `Nhà 2 Tầng Ban Công Gỗ`, `Chuồng Xe Mái Tranh`, and `Nhà Đá Bánh Xe`.

Camera pan/zoom bounds (`src/viewer.ts`, including preset `Digit5` full-village overview) and sun shadow coverage (`src/main.ts`) were expanded to cover the full village while preserving the `Home` courtyard framing. The independent viewer remains available. Changes have not been pushed. Integration evidence is generated in `artifacts/integration-review`.

On the next expansion task, inspect the current scene and request, choose region bounds and module ownership, then implement one coherent section. Introduce lifecycle and spatial batching as the expansion requires them. Extend viewer limits with the world bounds.

## Known limitations

The prior integration validation passed `npm run build`, production WebGPU/WebGL2 browser coverage (`verify.mjs`), camera controls, motion and targeted zone/overview captures. At `1920 × 1080` WebGPU, desktop recorded `210` draw calls, `~4.59M` triangles (including shadow/post passes), and `59.954 requestAnimationFrame fps` (`medianMs: 16.7, p95Ms: 16.8`). Mobile `WebGL2` (`?webgl&low`) recorded `61` draw calls. Evidence is in `artifacts/integration-review/report.json`, `hero.png`, `village-overview.png`, and `view-a`..`view-d`. The tracked original baseline remains historical.

Foliage, fine carvings, roofs and hidden surfaces remain approximations from a single image. There is no region loader/disposal architecture or collision system. Mobile evidence comes from desktop browser emulation. The deployment provider and public URL are not selected.

### Isolated NPC study
Võ sư uses src/npc/model.ts and the supplied sheet. Static, +Z facing, feet at zero, no courtyard import. Run npm run build:npc for artifacts/npc.html, then node scripts/check-npc.mjs for Chrome captures. Checked WebGPU and WebGL2. Profile UV seams, ears and fingers need further detailing before close-up animation.

### NPC positions (Ba Lăng huyện)
35 NPC positions were mapped from the nubagame Ba Lăng huyện map (34 blue markers, big house = northern library) plus 35. Thủ khố between 12 and 16, then hand-adjusted and approved on 2026-12-20. Coordinates live in `src/npc/positions.ts` (`npcPositions`: id, name, map pixel x/y on the 1600x1000 `?view=map` capture, and scene ground `worldX/worldZ`). Renames: 5 Đệ tử Cái Bang, 13 Chủ tạp hoá, 14 Dã tẩu. Future NPC loading should use `worldX/worldZ` directly and not move these positions without approval. NPCs were placed in the scene with daily animation routines on 2026-12-21 (commit 63264f9). Character sheets for all 35 NPCs (WebP, approved 2026-12-20; Thư sinh 3 is a young scholar with fan in Song-Jin dress, Thủ khố an old man with white hair and beard) live in `src/npc/character-sheets/` named by the same ids, with `manifest.json` mapping.

### Standalone NPC collection · 35 characters

Fast-forwarded codex/standalone-npc to bf4a78a. The local NPC work now uses the 35 WebP sheets in src/npc/character-sheets, in manifest order. #32 is Xa phu Đinh. Neither src/npc/positions.ts nor the courtyard imports changed. No placement, rig or animation in this pass.

- src/npc/model.ts exports createNpc(id) with root (+Z forward, feet at 0, Y up, metres), stature, height including headwear, and dispose(). The standalone viewer switches one character at a time.
- src/npc/tailoring.ts defines estimated stature and measured atlas landmarks. src/npc/body.ts builds proportions, garments, arms, hands and feet. src/npc/heads.ts models faces and headwear. src/npc/props.ts adds attached items for 11 characters.
- Statures are artistic estimates because the sheets use independent framing. #9 is 1.24 m and #29 is 1.20 m at the crown, with 5.65 head lengths per child versus about 7 to 7.5 for adults. The viewer defaults to a shared scale. Toggle Cùng tỉ lệ to fill the frame instead. Change estimates in tailoring.ts without changing the UV landmarks.
- Run npm run build then npm run build:npc. Open artifacts/npc.html offline, or npc.html?id=32 in Vite. The standalone build embeds all 35 sheets, about 11 MB in total. Run node scripts/check-npc.mjs for the new viewer. Build and Chrome passed for 140 WebGPU desktop captures and WebGL2 mobile emulation (#35, #9). Local results in artifacts/npc-qa include front.png, quarter.png, side.png, rear.png, scale.png and report.json.
- Limits: static geometry, atlas projection and fitted clothing. Some angled views show stretched cloth, baked lighting or simplified finger grips. A walking character will need rigging, skinning and animation checks.

### NPC placement in the village

Mounted all 35 models in the main scene at the approved X/Z in src/npc/positions.ts. The authored adult and child statures carry over from the standalone viewer. The village layer owns each model and disposes its geometry, texture and materials. In the village, texture atlases are 896 px wide and the meshes use fewer subdivisions. The standalone viewer retains its full geometry and source atlases. The offline scene embeds the atlas data and is about 12 MB.

Placement samples the rendered terrain, plaza paving, paifang platform, and applicable building steps and decks. It fits a shallow slope under both soles and searches nearby headings at the same anchor if a foot crosses a joint or step. #4 stands on the library steps at about 0.192 m and #23 stands on the paifang at 0.540 m. #12 stands on the dirt just outside the north paving edge. Query ?npc=23&still frames a resident without changing the reference camera preset.

Run node scripts/verify-village-npcs.mjs against production preview. The browser report in artifacts/npc-village checks the 35 anchors and statures, measures three contacts per sole, and captures the village on WebGPU plus the portrait WebGL2 fallback. Maximum sampled contact error was about 2 mm. Some village plants in the foreground naturally obscure parts of a character from certain angles.

The full production regression passed with ?low after camera input checks were changed to wait for the expected browser state. See artifacts/npc-village/courtyard-low/report.json. The desktop low run measured 59.95 requestAnimationFrame fps at 1920 × 1080 on this host. The earlier High run was slow and missed several fixed-delay interaction checks. High remains unverified on the revised harness.

### NPC activities and village movement

The latest revision removes the stationary NPC tables, stands, bag, extra cart, practice tools and anvil. The original scenery remains, including the shop display table, actual handcart and training yard. All 35 residents start at their authored anchors with their existing stature. Free movement uses seeded choices of heading, distance, pace and rest, followed by a turn toward the next destination. The route planner samples the rendered surfaces and checks static obstacles. NPCs also leave space around their neighbours' home zones. It does not simulate crowds or dynamic collisions with animals.

IDs 2, 5, 6, 12, 16, 18, 21, 23, 26 and 27 each have two forms with arm combinations, hip shifts, stance changes and individual foot targets. IDs 4, 10, 13, 14 and 32 face the street or plaza and visit their buildings. ID 15 enters the western ruin, crouches to search and walks back out. IDs 25 and 28 meet and exchange questions and answers. ID 31 turns toward four beds along the garden aisle and lifts greens from the crop. The greens use a hand prop. The planted crops remain available for later cycles. IDs 8 and 9 exchange signals beside the well. Other daily gestures and held items are in choreography.ts and work-props.ts.

The innkeeper has a slight ankle offset to fit the middle tread. To keep the original anchors, the fence by the well was set back 0.39 m and shore stones near the scholar were reduced. One section of the collapsed sill and a few pieces of debris and brush were cleared for the searcher's passage. Roofs and nearby foliage can hide a character at certain angles. Skirts follow the rig with simplified skinning.

The offline scene is artifacts/san-thu.html. Add ?npc=6&work, ?npc=25&work, ?npc=15&work or ?npc=31&work to follow a resident. The scene clock, Space, ?still, camera reset and the standalone character study remain available.

Run node scripts/verify-village-npcs.mjs and node scripts/verify-npc-animation.mjs against production preview. Chrome WebGPU sampled 96 seconds at 24 Hz for all 35 residents. The default seed produced 6 to 8 distinct exercise stops per practitioner. Both actions were observed for every resident. The two pharmacy roles alternated for 54 seconds across three visits. Stance drift was below 0.001 mm, measured sole support error peaked at 2.11 mm, and the maximum rigid hand socket error was 0.17 mm. The checks also covered zone limits, forward travel, entry and exit, nearby obstacles, and the portrait WebGL2 fallback. Local evidence is in artifacts/npc-village/routines.

The production Low regression passed on WebGPU with Chrome and on WebGL2 with a portrait mobile viewport. The original camera and the forest, weather, entrance and motion checks passed. See artifacts/npc-village/routines/courtyard/report.json. The offline WebGPU recording in artifacts/npc-village/routines/activities.mp4 is a 52.6 second selection of timed excerpts from the live schedules. The captures in main.png and variations.png isolate the two gestures for each resident.
