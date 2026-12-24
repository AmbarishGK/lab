# OpenArm model: source and changes

## Where these files come from

- Repository: https://github.com/enactic/openarm_description
- Commit: 1717c4fa8948cb8156fb1eea48307f5634a269e2 (2026-12-08)
- Files used: `assets/robot/openarm_v2.0/urdf/example/v2.urdf` and the meshes it uses
- License: Apache License 2.0. A copy is in `LICENSE.txt` in this folder.

Robot and company names are used only to say what the model is. This site
is not made by or connected to the companies that make these robots.

## What was changed

These are modified versions of the upstream files.

1. Left out: the five frames inside the ZED Mini camera. Its mesh is in another package (`zed_description`). The
   page's config.js has the place of the left lens instead, worked out from that file: 1.325 cm above and 3.15
   cm to the left of the camera link.
2. Collision shapes, weights and control settings are left out. Joints, axes and limits are unchanged.
3. Meshes: the visual meshes were baked into one GLB file per link with their colors by `tools/urdf_to_web.py`,
   then simplified and compressed with `tools/compress-glb.mjs` (meshoptimizer: weld, simplify, quantize,
   `EXT_meshopt_compression`). 229,668 triangles became 160,028, in 0.60 MB of GLB.

To rebuild: `sh tools/build-buildable-robots.sh /path/to/folder openarm` (the folder holds a checkout of the repository above)
