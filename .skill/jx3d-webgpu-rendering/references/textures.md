# Textures in jx3d

Use the project's Three.js r184 imports from `three/webgpu`. Check [botany-atlas.ts](../../../src/botany-atlas.ts), material finishing and the actual texture source before changing a shared atlas. Preserve the existing tone and output pipeline.

## Color and UVs

Tag ordinary authored color images and canvas color atlases as `SRGBColorSpace`; normal, roughness, metalness, alpha, bump and other non-color data normally stay `NoColorSpace`. HDR linear sources need their appropriate linear color space. `GLTFLoader` assigns color spaces to its own textures; don't blanket-override imported maps. Inspect the source's encoding rather than deciding by file extension alone.

Check the mesh UV channel, atlas orientation, wrapping and transforms before modifying material color or scene grading. For a texture loaded separately and applied to a glTF material, match glTF orientation (`flipY = false` for ordinary textures); `ImageBitmap` has separate orientation handling at bitmap creation. Configure upload settings before first use; mark the texture for update when upload-affecting settings change. When adding a map to an already rendered material, check whether the material also needs recompilation.

## Quality, size and cleanup

Use mipmaps where appropriate to reduce distant shimmer. Atlas padding and edge bleed matter with filtering and mip levels; inspect close and distant foliage as well as shadows. Check texture dimensions, channels, format and mip levels before increasing resolution. As a rough uncompressed RGBA8 estimate, width × height × 4 bytes plus roughly one third for a complete mip chain excludes other copies, compression, render targets and backend overhead; actual GPU usage differs.

Track who owns each texture. Disposing a material does not dispose its maps; dispose a texture only after its last owner is finished. Render targets have their own lifecycle. For changes to atlas loading, color or alpha, inspect representative views on the actual backend and the affected fallback, and compare errors and memory estimates across repeated mount/unmount when applicable.
