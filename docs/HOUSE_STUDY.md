# Independent rural-house study

An architecture analysis sheet was supplied after a trial change to the market in the full courtyard was rejected. The model was first built independently. The shared factory under src/house is now used by src/market.ts to replace the entire old market compound.

## Opening the model

Open `/house.html` on the dev server at port 5188 or the production preview at port 4188. `npm run build` creates both entries and exports `artifacts/house-preview.html`, a single-file offline copy containing the model code, styling and reference image. The house viewer offers orbit, pan, zoom, five view presets, roof removal, an external-wall cutaway and dimension guides.

The reference sheet is kept in `public/references/rural-house-analysis.png`. Its drawings and labels are design input. The 3D model uses the interpreted geometry below.

## Dimensional interpretation

| Quantity | Model |
| --- | --- |
| Overall width along X | 15.20 m |
| Overall depth along Z | 9.80 m |
| Main bar depth | 6.20 m |
| Projecting wing width | 6.20 m |
| Wing projection beyond main bar | 3.60 m |
| Computed L-shaped floor area | 116.56 m² |
| Ground / interior floor | Y = 0 |
| Nominal eaves / ridge | Y = 2.70 / 4.40 m |
| Main roof pitch before curvature | 28.74° |
| Primary X structural grid | 0, 3.2, 6.2, 9.2, 12.2, 15.2 m |

The 118 m² annotation is approximate. Some drawing labels do not sum consistently. The chosen footprint uses a 15.2 × 6.2 bar and a 6.2 × 3.6 projection, matching the L-shaped massing and staying near the annotated area. It is an interpretation rather than a surveyed construction drawing.

## Geometry and materials

`model.ts` assembles separate foundation, frame, external-wall, interior and roof groups, with an explicit disposal function. `roof.ts` builds intersecting gables along X and Z. Individual tile polygons are clipped to the same valley boundaries so overlapping roof surfaces do not accumulate. The model has restrained ridge and verge tiles, round rafter ends, post bases and timber trusses.

`props.ts` adds workshop tables, pottery, shelves, cloth rails, baskets and living/service furnishings. Their placement is interpreted from the axonometric view and floor plan, adjusted so the workshop remains visible under the eaves. Some rear and western windows are shallow inset window assemblies over the wall. The front wing window has an actual opening. Full wall thickness and opening construction can be refined after visual review.

`materials.ts` generates local wood grain, plaster weathering and mineral surfaces using seeded canvas textures. All geometry is 3D. The analysis image is only displayed in the reference dialog. No model-generation service or image-to-3D conversion was used.

## Build and validation

`vite.house.config.ts` builds this single entry after the original courtyard build without clearing `dist`. This keeps the existing courtyard bundle stable for offline export. The courtyard uses the shared model at scale (0.72, 0.88, 0.77), yaw 0.008 radians, with its workshop midpoint anchored at reference pixel (403, 235). Its local presentation island and gravel are omitted. Authored textures are preserved through the scene finishing pass. Nearby planting beds near the east gable were nudged slightly clear of the wall footprint while restoring the foreground shrub at (554, 276).

`npm run verify:house` tests the production preview. It captures the house, cutaway and orthographic presets, checks orbit/zoom/reset and the reference dialog, tests a mobile-sized WebGL2 path, loads the offline file with networking disabled and confirms the courtyard now differs from its historical reference render after the authorized market replacement.

The completed local run passed with no browser errors. It reported WebGPU, 33 draw calls and 523,416 submitted triangles including shadow and post passes for the initial house view. The earlier independent-only check recorded zero courtyard difference. Integration is verified in a separate run after the replacement. Generated report and images are in ignored `artifacts/house-review`. Mobile coverage is browser emulation, not hardware testing.

The result is an architectural preview for review. It preserves the supplied overall dimensions and massing, while surface wear, interior layout, hidden joinery and window construction remain approximations.
