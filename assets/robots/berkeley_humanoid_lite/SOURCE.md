# Berkeley Humanoid Lite model: source and changes

## Where these files come from

- Repository: https://github.com/HybridRobotics/Berkeley-Humanoid-Lite-Assets
- Commit: fc90fedd008b1e56a22e3c5221548d6b24f49707 (2025-09-07)
- Files used: `data/robots/berkeley_humanoid/berkeley_humanoid_lite/urdf/berkeley_humanoid_lite.urdf` and its
  meshes
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0). The changed files in this
  folder are under the same license. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Collision shapes and weights are left out. Joints, axes and limits are unchanged.
2. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 866,274 triangles became 307,916, in 1.04 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder berkeley_humanoid_lite` (the folder holds a checkout of the repository above)
