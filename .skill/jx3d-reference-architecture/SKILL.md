---
name: jx3d-reference-architecture
description: "Analyze references and model or refine jx3d buildings, roofs, facades and props. Use for standalone building studies, camera matching and authorized integration of those models into the courtyard."
---

# jx3d Reference Architecture

Reconstruct the supplied forms with controlled 3D geometry. Use the selected image and analysis board to decide the architecture.

Read [modeling and integration](references/modeling-and-integration.md) for geometry, dimensions and placement. Read [visual comparison](references/visual-comparison.md) when judging reference fidelity.

When importing an external model, use [asset integration](references/asset-integration.md) for inspection, loader configuration and ownership.

## Start from visual evidence

Inspect the supplied image, the current model and any analysis sheet. Distinguish observed form from inferred measurements and hidden construction. If dimensions conflict, choose a coherent interpretation from the main massing and explain the discrepancy.

Identify footprint, roof type, ridge directions, roof intersections, pitch, eaves, gables, bay rhythm, wall thickness, openings, plinth and workshop/living relationship. Do not infer national or historical accuracy from a generic timber-and-plaster kit. Describe the actual forms you can support.

Match massing and roof silhouettes before detailed materials. Keep a fixed camera for before/after comparison. Do not distort camera or global light to conceal a local modeling defect.

## Select the requested delivery mode

For standalone preview, use a separate entry and inspect the model from several sides, with roof/cutaway controls where they help evaluate the construction. Keep the full scene unchanged unless integration is requested.

For integration, reuse the model factory and apply placement outside it. Omit presentation-only bases and guides. Preserve its authored materials and check existing foliage, NPC and paths against the new footprint. Retain the independent preview if useful.

Use [rendering](../jx3d-webgpu-rendering/SKILL.md) for shared material or lighting changes and [QA](../jx3d-qa-release/SKILL.md) for browser evidence.

## Evaluate the result

Show the changed building clearly, with the same framing before/after when useful. Inspect ridges, valleys, eaves, ground contact and actual window/door depth. Passing build or small landmark offsets do not establish stylistic fidelity.

For rollback, restore only the rejected work and regenerate the production output. Preserve unrelated user edits. Do not apply the rejected treatment to other buildings.
