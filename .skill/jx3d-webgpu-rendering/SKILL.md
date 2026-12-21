---
name: jx3d-webgpu-rendering
description: "Implement and debug jx3d WebGPU materials, lighting, shadows and post processing. Use for renderer failures, shader compatibility and measured CPU/GPU or memory optimization."
---

# jx3d WebGPU Rendering

Use the existing Three.js r184 renderer and test the actual backend.

Inspect [main.ts](../../src/main.ts), [finish.ts](../../src/finish.ts) and, for the independent viewer, [house main](../../src/house/main.ts). Read [renderer constraints](references/renderer-constraints.md) for pass/depth issues and profiling.

For texture changes, read [texture handling](references/textures.md). For imported models and compressed assets, read [asset integration](../jx3d-reference-architecture/references/asset-integration.md).

## Keep renderer behavior explicit

Import scene classes from three/webgpu and nodes from three/tsl. Initialize the renderer before submitting frames. Use RenderPipeline for node-based post and render through the pipeline once per intended frame.

Preserve the distinct color pipelines of the courtyard and studio unless the task changes them. The courtyard uses custom grading. The independent house uses ACES exposure. Match final output deliberately, avoiding a second tone or color-space conversion.

Preserve authored model textures through scene-wide finishing. If a material conversion is required, carry the intended map, normal/bump, alpha, side and roughness behavior. Avoid turning a local texture fix into a global grade change.

## Diagnose and measure

Reproduce the same URL, resolution, DPR, state and backend. Collect console/page/network errors before adjusting effects. Fix the root cause in the owning pass or material and retest that path.

Measure production frame intervals and renderer counters. Change the suspected bottleneck, then compare the same scenario and image. Check alpha overdraw and shadow cost before assuming triangle count is the cause. Full renderer counters include additional passes.

Use [environment-life](../jx3d-environment-life/SKILL.md) for foliage geometry and [qa-release](../jx3d-qa-release/SKILL.md) for evidence. GPU timing, requestAnimationFrame rate and renderer memory estimates should be labeled separately.
