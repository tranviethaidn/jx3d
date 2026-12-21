# External asset integration

Use this workflow when an actual imported model is requested; procedural assets need no new loader pipeline. Establish the source and usage rights, then inspect bounds, units, orientation, geometry, material maps, animations, embedded dependencies and glTF required extensions. Compare the asset in a neutral preview and the intended scene lighting; preserve the courtyard reference camera and the asset's authored appearance.

## Inspect, load and validate

For glTF/GLB, inspect and validate the original and any optimized output with an appropriate glTF tool. Compare file size, geometry, texture resolution, appearance and animation before choosing compression. Keep the original source; do not assume a smaller file reduces draw calls or GPU memory. Record the chosen tool version and command when a reproducible transformation is needed.

Use the r184 `GLTFLoader` from `three/addons/loaders/GLTFLoader.js`. Configure only decoders required by the asset: Draco through `setDRACOLoader`, meshopt through `setMeshoptDecoder`, and KTX2 through `setKTX2Loader`. For KTX2, initialize the existing WebGPURenderer first, provide the appropriate transcoder files, and call `detectSupport(renderer)` before loading. Ensure decoder/transcoder files are included and reachable in production and in any requested offline export. Check the actual backend and test fallback when relevant; do not assume a WebGL-only recipe is compatible.

Load asynchronously with explicit error handling and respect the region's lifetime: if loading completes after the region is removed, do not attach the stale result; release resources owned by that result. Check scale, Y-up placement and world bounds before integrating. Account for the project's finishing pass, texture color spaces and glTF orientation rather than replacing all imported materials. Inspect the model under the same scene lighting and shadows as nearby objects.

## Ownership and animation

State whether geometry, materials, textures, decoder workers and loaded sources are shared or region-owned. Remove update callbacks and dispose owned resources when the last user releases them; material disposal does not dispose textures. Dispose loader/decoder workers only when their owner is finished. For skinned clones, use a skeleton-aware clone strategy and verify independent poses while preserving intended shared-resource ownership.

If clips are used, integrate mixer delta time with the existing scene clock, pause and deterministic capture. Stop actions and uncache the animated root before releasing it. Inspect transition timing, feet, root motion, silhouette and shadow contact in motion; a still image cannot establish animation quality. Validate the production build, browser load, console/network errors and requested offline export after integration.
