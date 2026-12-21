# Verification and release commands

Run commands from the repository root. Node 24 and the lockfile define the current build environment. The browser scripts currently launch installed Chrome via Playwright. Confirm the runner has that browser or adapt its executable selection.

## Project commands

| Command | Purpose |
| --- | --- |
| npm ci | Install locked dependencies on a fresh checkout |
| npm run dev | Dev server on localhost 5188 |
| npm run build | TypeScript, courtyard build, house build and both offline exports |
| npm run preview | Production preview on localhost 4188 |
| node scripts/verify.mjs http://127.0.0.1:4188/ artifacts/integration-review | Scene, controls, backend, frame intervals, portrait fallback and motion evidence in a separate folder |
| npm run verify:house | Independent house, cutaway, controls, reference image, offline file and current integration check |
| npm run capture | Single courtyard capture from the dev server |
| npm run tour | MP4 camera tour from the production preview |

Use [verify.mjs](../../../scripts/verify.mjs) to inspect exact scenarios and optional output-folder handling. Running npm run verify without an output override writes into artifacts/qa and can replace tracked initial evidence. Preserve the historical hero/report unless intentionally updating the baseline.

[verify-house.mjs](../../../scripts/verify-house.mjs) includes a current integration assertion that the courtyard differs from its original baseline. This is a coarse smoke check. Add task-specific evidence for actual placement, collisions or material preservation when those change.

## Outputs and constraints

[standalone.mjs](../../../scripts/standalone.mjs) currently embeds each entry script and the house CSS/reference image. It assumes the entry bundles are self-contained. If adding code splitting, lazy imports, extra CSS or new asset loads, verify the offline exports instead of assuming inline packaging still works.

The default build first writes the courtyard and then the house with emptyOutDir:false. Keep both entries in dist. Check relative assets on the actual host path. The build preserves Three.js license information.

Ignored output includes dist, standalone HTML files, generated captures and videos. Initial tracked evidence remains under artifacts/qa. New evidence locations should be recorded in progress, along with camera, state, backend and revision.

## Release boundary

[WORKFLOW.md](../../../docs/WORKFLOW.md) is the provider-independent deployment runbook. [build.yml](../../../.github/workflows/build.yml) builds and retains artifacts. It does not currently publish a hosted site.

Never embed a private key or provider token in code or skill files. Confirm the pushed revision if pushing, and the actual reachable URL if deploying. A successful build, push and deployment are separate observations.
