# Provenance and adaptation

Source repository is https://github.com/majidmanzarpour/threejs-game-skills at reference commit def2d5b. Original author is Majid Manzarpour. Its MIT notice is retained in UPSTREAM-LICENSE.txt. This pack contains project-specific rewritten instructions. It does not vendor the upstream scaffold, generators, VFX kit or credential helpers.

Additional technical guidance was adapted from https://github.com/CloudAI-X/threejs-skills at commit 0e181866f095b5f06d005133876e926515390d95. Its MIT notice is retained in CLOUD-AI-X-LICENSE.txt. The source targets r186 and primarily illustrates WebGL; the guidance here is rewritten for the project's installed r184 WebGPURenderer and existing lifecycle, with version-sensitive APIs checked against the installed package.

CloudAI-X's textures and performance skills informed the rendering references; its loaders and asset-pipeline skills informed external asset integration; its animation skill informed imported-clip lifecycle and timing. These are task-scoped references, not a new runtime dependency or an instruction to adopt upstream example code unchanged.

| Project skill | Upstream guidance adapted |
| --- | --- |
| jx3d-scene-director | threejs-game-director |
| jx3d-reference-architecture | threejs-aaa-graphics-builder, asset sourcing guidance |
| jx3d-webgpu-rendering | threejs-aaa-graphics-builder, threejs-debug-profiler |
| jx3d-world-expansion | threejs-gameplay-systems level organization, graphics batching |
| jx3d-environment-life | graphics foliage and animation guidance, scoped environmental VFX |
| jx3d-interaction | threejs-gameplay-systems, threejs-game-ui-designer |
| jx3d-qa-release | threejs-qa-release, threejs-debug-profiler |

## Deliberate adaptations

jx3d is currently an environment and architecture viewer. A request to model a building or extend a street does not require inventing a game loop, combat, rewards, audio or HUD.

Three.js r184 WebGPURenderer, TSL and RenderPipeline are the implementation path. Upstream GLSL onBeforeCompile, EffectComposer and VFX starter code need renderer-specific adaptation before reuse.

Reference fidelity is assessed through roof form, massing, facade rhythm, material scale and actual rendered comparisons. A few projected landmarks or a generic numerical score cannot establish architectural fidelity. The rejected market trial is useful evidence about that model, not a rule that all future previews must await separate approval.

The house preview and scene integration share a model factory. Presentation-only geometry, placement transforms and scene finishing require explicit handling. Current transforms and measured budgets are read from code and fresh evidence instead of frozen into each skill.

No provider API, paid generation account or optional upstream checkout is required. Source assets can come from local code, authored files or supported generators when appropriate to the request. Availability and authorization govern external services.

The pack preserves bounded, relevant validation, resource ownership, evidence and progress notes. Generic score quotas, mandatory premium claims and unconditional worker spawning are omitted.
