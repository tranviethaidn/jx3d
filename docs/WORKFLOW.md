# Development and deployment

## Starting on another machine

Clone https://github.com/tranviethaidn/jx3d. SSH settings and private keys are machine-local; never copy keys into the project or documentation.

Use Node 24 and `npm ci` to reproduce dependencies. Read `AGENTS.md`, `docs/PROJECT_CONTEXT.md` and `artifacts/game-progress.md`. Inspect `git status` before editing so existing work is preserved. Create a `codex/` branch for a new task.

The project-local skill catalog is [.skill/README.md](../.skill/README.md), linked from AGENTS.md. Read the relevant skill directly if the runner does not support discovery from this custom directory. Run `python .skill/scripts/validate_pack.py` after pack changes. These documentation checks do not require a scene rebuild.

The optional upstream skill repository can be fetched with `git clone https://github.com/majidmanzarpour/threejs-game-skills.git threejs-game-skills`. That path is ignored. The app, CI and project-local skills do not require it.

## Local iteration

Run `npm run dev` and open http://127.0.0.1:5188/. Use `?still` for deterministic image checks. `?webgl&low` exercises the reduced rendering path. Record the actual backend from `window.metrics` when reporting WebGPU validation.

For substantive work, update the progress note with the requested scope, decisions, files changed, outstanding defects and next steps. When working in parallel, agree on interfaces and separate file ownership. Keep shared camera, rendering and input edits coordinated.

## Validation before handoff

1. Run `npm run build`. This typechecks the source, builds `dist`, creates a standalone HTML and copies the Three.js license.
2. Run `npm run preview` and inspect http://127.0.0.1:4188/.
3. For scene, camera and rendering changes, run `npm run verify`. It launches installed Chrome, tests desktop WebGPU and a portrait WebGL2 fallback, exercises camera controls and captures real animation. Headless WebGPU support depends on the host. Document limitations if the runner cannot provide a real GPU.
4. Inspect affected screenshots and motion. A passing variance check proves an image was drawn, not that it matches the reference or looks correct. Compare the courtyard at the original aspect ratio and inspect changed regions separately.
5. Review `git diff` and staged files. Update context when interfaces or assumptions change. Update evidence when measured behavior changes.

`npm run capture` targets dev port 5188. `npm run tour` records a short MP4 from production preview. Generated captures and media are local. The tracked hero and report are initial baseline evidence. Commit their replacements only when intentionally updating that baseline, with an explanation of the new revision and environment.

## CI and build artifacts

`.github/workflows/build.yml` builds on pushes, pull requests and manual dispatch. It installs locked dependencies and retains `dist` plus standalone HTML as a workflow artifact. Browser visual tests stay local until a CI runner with a verified GPU/backend is configured. CI build success alone does not establish visual correctness.

Download the artifact from the successful workflow run for the intended commit. The static hosting payload is the contents of `dist`, including `index.html`, `assets` and `three-LICENSE.txt`. The standalone HTML is an additional local preview option.

## Deployment to a static host

No hosting provider, domain or automatic publication is configured. Select the target based on hosting and access requirements.

Serve the contents of `dist` over HTTPS, or localhost during development. Relative asset paths are already enabled in `vite.config.ts` so a subdirectory can host the current app. Preserve the relationship between `index.html` and `assets`. There is no backend, database or server environment variable required for the current scene.

For a release, build the exact commit, upload the payload to the chosen host using its normal deployment mechanism, then check the published URL in a browser. Confirm a real WebGPU backend where available, the WebGL2 fallback, camera controls, asset loading and the intended access policy. Record commit, build run, URL, browser, backend and outstanding defects in the progress note or release notes.

Keep the previous release artifact to allow rollback. Restore that known-good static payload or redeploy its commit if a release fails. Provider tokens belong in GitHub Actions secrets or the host's secret store.

## Git handoff



Commit source, lockfile, docs, reference image and intentionally selected baseline evidence. Keep generated bundles, recordings, dependencies and the whole skill checkout excluded. `git check-ignore` and `git status --ignored` can verify exclusions. Before pushing, check the branch, diff and staged paths. Follow the user's authorization for publishing code or releases. New PRs default to draft.
