---
name: jx3d-environment-life
description: "Author jx3d trees, planting, rocks, villagers and ambient motion. Use for foliage density, seasons, wind, leaves, NPC appearance or scene-specific environmental effects."
---

# jx3d Environment Life

Make landscape and inhabitants support the authored architecture and open circulation.

Inspect [foliage.ts](../../src/foliage.ts), [botanical atlas](../../src/botany-atlas.ts), [people.ts](../../src/people.ts) and the changed region. Their callbacks take accumulated seconds. Use seeded construction and keep ?still reproducible.

## Plant with a purpose

Place trees for silhouette, composition and dappled light. Balance branch visibility and canopy gaps. Dense leaf cards can create an opaque crown and costly alpha overdraw even at low triangle counts.

Group shrubs, grass, flowers, rock and litter by soil edge, wall base and shade. Check actual roots and volumes against new building footprints. Removing visible leaves alone may leave trunks or shadows crossing the building.

Preserve courtyard open space when the task adds peripheral planting. For expansion, use region-level batches instead of extending a single global vegetation mesh.

## Motion and inhabitants

Wind should vary by plant position and branch weight, with matching color and shadow deformation. Reuse geometry and scratch objects in repeated updates. Respect reduced-motion and frozen-time paths.

For villagers, prioritize scale, clothing silhouette, feet, position and activity appropriate to the place. Existing idle motion is not a walking controller or a rigged animation system. Add those systems only when requested. Keep character/contact shadows grounded after moving or rescaling the building.

For imported clips, an AnimationMixer advances with delta seconds, not accumulated seconds. Integrate it into the existing controllable clock and pause/still behavior; do not start a second render loop. Manage each animated root's actions and stop them before uncaching its mixer root on disposal. Inspect clip transitions, root movement and foot contact in unpaused captures. Test repeated mounting and cleanup without disposing resources shared with other instances.

Ambient effects such as leaves or light dust should support the scene. Combat VFX and event-driven audio require an actual user-requested feature and a renderer-compatible design.

Use [rendering](../jx3d-webgpu-rendering/SKILL.md) for alpha/shadow or shader failures. Capture short unpaused evidence for movement, and inspect foot sliding, repeated synchronized motion, leaf intersections and shadow separation.
