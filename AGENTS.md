# Working on jx3d

Read [project context](docs/PROJECT_CONTEXT.md) and [development and deployment](docs/WORKFLOW.md) before substantial changes. Keep [progress](artifacts/game-progress.md) current when work spans sessions. The user's current request sets the scope.

## Project intent

This is an expanding Three.js / WebGPU environment project. The autumn courtyard is the first authored location and visual reference. Future work can add adjacent streets, buildings, interiors, regions and gameplay when requested. Preserve this location and its reference camera while expanding unless the user requests a redesign.

## Implementation

- TypeScript, Vite, npm lockfile, Three.js r184. Import scene classes from `three/webgpu` and shader nodes from `three/tsl`.
- Y is up, XZ is ground, one unit represents an assumed metre. Reference camera and pixel-to-world conversion live in `src/space.ts`. Use world coordinates for new regions. The image conversion is for courtyard matching.
- Initialize `WebGPURenderer` before rendering. Check the actual backend. New materials and post effects must support the selected renderer. WebGL recipes using `onBeforeCompile` or `EffectComposer` require deliberate adaptation.
- Separate rendering, region content, animation and input. A new region should expose an explicit mount/update/dispose contract. Introduce this as needed, avoid speculative systems or a rewrite of the existing scene.
- Reuse geometry, materials and atlases. Batch repeated objects. For an expanding world, divide batches spatially so culling can discard distant regions. Dispose region resources on unload, track ownership of shared resources.
- Keep deterministic seeds and a controllable time for repeatable captures. Preserve `?still`, `?low`, `?webgl`, camera reset and `window.metrics` when changing the viewer.
- Before changing shared interfaces during parallel work, assign file ownership and agree on coordinate, lighting and lifecycle contracts. Do not overwrite another worker's edits.

## Validation

Run `npm run build` after code changes. For renderer, scene, animation or camera changes, inspect the affected scene in a real browser and capture evidence. `npm run verify` targets the production preview on port 4188 and writes `artifacts/qa`. The script requires Chrome. Modify scenarios when a feature changes, preserving meaningful courtyard coverage.

The stored hero image and report describe the initial courtyard baseline. New runs overwrite local evidence. Review changes before committing replacement evidence. FPS is device-dependent, the initial report is a comparison point rather than a guaranteed result.

## Git and release

- Canonical repo is https://github.com/tranviethaidn/jx3d.
- Use `codex/` branches for new work. Default PRs to draft. Follow the user's authorization for pushes and deployment.
- Never commit SSH private keys, API keys, `.env`, `node_modules`, `dist`, or the local `threejs-game-skills` checkout. SSH authentication is configured locally and must be set up separately on another machine.
- CI builds the static distribution and retains it as an artifact. Hosting is not configured yet. Consult the deployment runbook before configuring a provider.

## Optional skills

Use the project-local pack in [.skill/README.md](.skill/README.md) for relevant work. For broad scene tasks, start with [.skill/jx3d-scene-director/SKILL.md](.skill/jx3d-scene-director/SKILL.md). For a narrow task, read only the matching specialist from the catalog. Routine documentation edits do not require loading scene skills.

The `.skill` location is the user's project-specific choice. A runner may not discover it automatically, so read the linked files directly when needed. Do not assume these skills are globally installed. Their instructions support the user's requested scope and do not imply permission to publish code or deploy a site.

The pack adapts https://github.com/majidmanzarpour/threejs-game-skills at reference commit `def2d5b`. The upstream checkout remains optional and ignored. This project pack works without it. Attribution is in [.skill/PROVENANCE.md](.skill/PROVENANCE.md). Validate pack changes with `python .skill/scripts/validate_pack.py`.
