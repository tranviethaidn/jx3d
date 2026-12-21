---
name: jx3d-qa-release
description: "Verify and release jx3d changes with production builds, browser captures and renderer evidence. Use for regression checks, baseline review, Git handoff, offline exports and authorized deployment."
---

# jx3d QA and Release

Prove the changed scene behavior using current artifacts and identify the exact published state.

Read [verification and release commands](references/verification-and-release.md). Inspect package.json and test scripts because scenarios and output paths can change.

## Scope the evidence

Run npm run build after code changes. Documentation-only changes need relevant link/structure checks rather than a mandatory full scene suite.

For visible scene, renderer, camera or animation changes, inspect the production preview and capture the changed views. Collect page, console and resource errors. Verify the actual backend, input, resize and fallback when affected. Include unpaused evidence for changed motion.

Use a fresh evidence output folder to preserve historical baselines. Pixel variance proves a nonblank image. Pixel difference proves change or similarity at a fixed view. Neither proves architectural quality. Inspect the rendered result against the relevant reference.

The standalone model and courtyard share source. A shared-model edit may require checking both. After an authorized replacement, expecting the entire courtyard to equal the original image is obsolete. Assert intended differences and unchanged areas where meaningful.

## Prepare the handoff

Report the working URL/artifact, observed behavior, tests and limitations. Label requestAnimationFrame measurements and desktop mobile emulation correctly. Update progress and context if the implementation contract changed.

Read git status and the staged diff before committing or pushing. Include project skills, source, docs and selected references. Exclude the upstream skill checkout, generated output, dependencies and private credentials. Follow existing authorization without adding unnecessary approval steps.

CI currently builds static artifacts. Hosting is a separate configuration. For a deployment request, use the selected provider, exact commit and payload, then inspect the published URL. Source repository privacy does not enforce site access. Keep prior release information for rollback.
