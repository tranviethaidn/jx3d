# Renderer constraints and profiling

## Current paths

The courtyard renderer, quality selection, lights and update loop live in [main.ts](../../../src/main.ts). The house viewer owns a separate renderer and can demand-render while static. Use the existing loop in each entry rather than attaching another animation loop to an asset.

The courtyard high tier currently uses a 4096-square sun shadow, MSAA and GTAO. Low tier uses 2048-square shadows and fewer updates. These are current settings, not a performance promise or a mandatory preset for every region. Read the code before changing a budget.

## Non-obvious compatibility checks

GTAO with normals reconstructed from a multisampled depth texture previously caused WGSL textureDimensions errors. The high path now supplies an explicit normal MRT alongside depth. If changing MSAA, MRT or AO, verify that combination on the real renderer. Check draw buffer formats, normals in the expected space, depth sampling and the chosen addon version.

A WebGPURenderer instance can use WebGL2. Inspect its actual backend or the app's metrics rather than inferring from the renderer class. Exercise forced fallback separately with ?webgl and lower-cost paths when relevant.

Do not paste upstream WebGL GLSL, onBeforeCompile, EffectComposer or depth/VFX starter code into the WebGPU node pipeline without adapting it. Build a minimal affected pass when compatibility is uncertain.

For wind and vertex displacement, shadows must use the same positions as the color pass. Changing only the visible material produces drifting shadows.

## Diagnostic order

1. Confirm the canvas has nonzero display and drawing-buffer dimensions, camera clipping and a live render loop.
2. Read shader validation and resource errors. Check material/pass ownership and texture feedback.
3. Compare direct render with the affected post pass bypassed when isolating a pass failure.
4. Verify output transforms, alpha handling and authored-surface preservation.
5. Compare the exact failing view after the fix, including resize or fallback if involved.

## Profile comparable states

Record viewport, DPR, browser, GPU/backend, quality tier, time/seed and camera. Collect frame intervals over a stated period, draw calls, triangles, geometries, textures and memory estimates.

Historical reports around 60 fps are device-specific examples. The world can grow beyond today's counters. Set change-specific budgets from measurements and assess the tradeoff in the same view.

Large foliage batches can lower calls while defeating spatial culling. Texture dimensions, render targets and multisampling affect memory even when material counts are small. Evaluate CPU construction separately from steady-state render cost. Repeated mount/unmount should not accumulate geometry, textures or render targets.

In r184's WebGPURenderer common Info, `render.drawCalls` counts draw calls; `render.calls` counts renderer calls and must not be labeled draw calls. The courtyard and house explicitly set `info.autoReset = false` and reset once before their frame's passes. Read counters after the entire frame, and preserve that boundary when adding reflection, shadow or post passes. `memory.geometries` and `memory.textures` are counts; the available size fields are renderer estimates, not a complete measurement of GPU memory. Do not transplant WebGLRenderer counter semantics or assume FPS is GPU time.

Diagnose one suspected cost at a time in the same view: reduce drawing-buffer resolution to probe fill rate; temporarily disable a shadow or post pass to estimate its contribution; compare visible and hidden spatial batches for culling; inspect CPU frame profiles for update and allocation cost. A change in frame rate alone does not prove a single cause, especially under a frame cap. Investigate first-frame stalls separately from steady-state frames. Restore diagnostic changes and compare visual quality and the real backend before claiming an improvement.
