# Region integration

## Existing boundaries

[viewer.ts](../../../src/viewer.ts) clamps movement around the initial courtyard and maintains separate portrait framing. Extending geometry alone will not necessarily make the new area reachable. [main.ts](../../../src/main.ts) also configures the sun shadow camera for the original bounds.

[ground.ts](../../../src/ground.ts) owns plaza, roads and mineral surfaces. Continue path width, elevation and boundary materials into new regions. Check the seams from ground level as well as the reference view.

[architecture.ts](../../../src/architecture.ts) and [foliage.ts](../../../src/foliage.ts) contain large batches. New content should not automatically join those full-world batches. The house factory and [market.ts](../../../src/market.ts) demonstrate the separation of asset content and placement.

## A proportionate region contract

For content that needs independent loading or editing, expose a root group, world/local bounds, an optional update callback and a dispose function. State who adds the root to the parent. State whether the caller supplies delta time or accumulated elapsed time. Existing people and foliage callbacks use accumulated seconds.

Share references to reusable kits through an owner or registry. Dispose an asset's own geometry and textures on removal. Do not dispose shared materials that another mounted region still uses. Detach lights, listeners and update callbacks as well as meshes.

For one small static extension, a group and cleanup can be enough. Implement asynchronous loading, caches or streaming only when they address a real requirement.

## Visibility and navigation

Connect roads and entrances to usable space. Check prop and tree footprints against door swings, walkways and collision proxies if present. Preserve named courtyard presets and add region presets when needed.

Test near/far clipping, pan bounds, portrait behavior and shadow clipping. Label an intentional camera change in comparison captures. Do not compensate for a misplaced asset by moving the reference camera globally.

## Deterministic construction

Use independent seeded generators for new regions and major compounds. Editing tree density in one region should not unexpectedly rearrange another. Legacy architecture stores downstream RNG state after the market replacement. Treat this as compatibility debt and preserve it until deliberately refactored.

Inspect initialization spikes and retained resources as well as average frame rate. A screenshot with the camera facing away is useful evidence that culling is effective.
