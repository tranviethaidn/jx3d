---
name: jx3d-interaction
description: "Edit jx3d camera controls, model inspection UI and input behavior. Use for courtyard navigation, house cutaways, responsive viewers and explicitly requested gameplay interaction."
---

# jx3d Interaction

Keep the scene easy to inspect without losing the requested framing or duplicating state.

Inspect [courtyard viewer](../../src/viewer.ts), [house viewer](../../src/house/main.ts), [house UI](../../house.html) and [styles](../../src/house/style.css) for the affected entry. The two viewers intentionally use different control systems.

## Preserve inspection behavior

The courtyard has reference reset, numbered landmark presets, pan/zoom/orbit, frozen time and reduced motion. Portrait framing looks along the gateway/hall axis. Reference screenshots should use the original desktop aspect ratio.

The standalone house uses OrbitControls, view presets, roof/facade toggles, dimension guides and a reference dialog. Keep UI state tied to actual group visibility. Check the current integrated asset when changing a shared model.

For input changes, test pointer capture/release/cancel, right-drag or Shift-pan, wheel/pinch and blur cleanup. Avoid stale gesture state when a pointer leaves or the window loses focus. Check browser scrolling and keyboard focus around controls.

On resize, update camera projection and renderer buffer size together. Treat CSS dimensions and DPR as separate quantities. UI may change layout for narrow viewports while preserving usable touch targets and inspection controls.

## Requested gameplay

If the request adds actual gameplay, identify the player's action, feedback, objective and state lifecycle. Use independent gameplay state and collision proxies. Extend the existing entry or add an explicit mode without forcing architecture previews into a game loop.

Validate the changed interaction in a real browser and at the relevant viewport sizes. For camera expansion, coordinate with [world-expansion](../jx3d-world-expansion/SKILL.md). For production controls and evidence, use [qa-release](../jx3d-qa-release/SKILL.md).
