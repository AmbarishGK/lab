# ORCA hand model: source and changes

## Where these files come from

- Repository: https://github.com/orcahand/orcahand_description
- Commit: 78580a550c30cf03e3d984380227eeeca4d06b26 (2026-11-12)
- Files used: `v1/models/urdf/orcahand_right.urdf` and the meshes it uses
- License: MIT License. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Collision shapes, weights and actuator settings are left out. Joints, axes and limits are unchanged.
2. A fixed `mount` link turns the hand so the palm faces the default camera.
3. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 81,998 triangles became 44,774, in 0.17 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder orca_hand` (the folder holds a checkout of the repository above)
