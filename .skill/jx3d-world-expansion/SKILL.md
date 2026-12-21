---
name: jx3d-world-expansion
description: "Extend jx3d with adjacent streets, terrain, courtyards or regions. Use for region placement, ground transitions, spatial batching, culling and resource lifecycle during world growth."
---

# jx3d World Expansion

Add the requested area while retaining coherent scale, access and rendering cost.

Read [project context](../../docs/PROJECT_CONTEXT.md) and [region integration](references/region-integration.md). Inspect actual camera bounds, ground, shadow coverage and neighboring content before deciding the new area is visible.

## Layout and integrate

Choose a local origin, footprint, elevation and connection to existing routes. Use world coordinates for new regions. The existing at(u,v,y) helper is useful for matching the original image, not for making a larger world depend on image pixels.

Build a representative region section with its real materials before multiplying content. Shared architectural kits should retain the silhouettes and functional layouts requested for those places. Avoid cloning the courtyard market as every future building.

Keep rendering content separate from gameplay state or collision proxies. If navigation or gameplay is requested, define its walkable area and update ownership explicitly.

## Scale with the scene

Use region-level groups and spatial batches. Decide ownership of shared geometry/materials/textures and cleanup for region-owned resources. Add culling, LOD, loading or pooling when the world size and measurements justify them.

Update camera movement limits, presets and relevant test views when new content lies beyond the original courtyard. Inspect sun shadow coverage and ground transitions at the new extents. Global shadows and full-world vegetation batches need reassessment as regions grow.

Use [reference-architecture](../jx3d-reference-architecture/SKILL.md) for new buildings, [environment-life](../jx3d-environment-life/SKILL.md) for planting and [qa-release](../jx3d-qa-release/SKILL.md) for integration evidence.

Deliver an inspectable new area, its connection to the current location and a clear handoff of bounds, resource ownership and remaining work.
